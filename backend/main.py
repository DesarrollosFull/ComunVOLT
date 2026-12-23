import os
import json
import math
import re
import unicodedata
import time
import threading
import traceback
from collections import defaultdict, deque
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, field_validator
from google import genai
from google.genai import types

load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")
if not API_KEY:
    raise RuntimeError("Falta GEMINI_API_KEY en el entorno")

MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
FALLBACK_MODEL = os.getenv("GEMINI_FALLBACK_MODEL", "").strip()
TIMEOUT_MS = int(os.getenv("GEMINI_TIMEOUT_MS", "25000"))

# Siempre permite Live Server y producción; suma cualquier origen extra de CORS_ORIGINS
# y limpia espacios y barras finales (/) para que coincida exacto con el header Origin.
_ORIGENES_BASE = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "https://desarrollosfull.github.io",
]
_origenes_env = [
    o.strip().rstrip("/")
    for o in os.getenv("CORS_ORIGINS", "").split(",")
    if o.strip()
]
ORIGENES = list(dict.fromkeys(_ORIGENES_BASE + _origenes_env))

RATE_MAX = int(os.getenv("RATE_MAX", "20"))
RATE_VENTANA = int(os.getenv("RATE_VENTANA", "60"))
_rate = defaultdict(deque)
_rate_lock = threading.Lock()


def permitir(ip: str) -> bool:
    ahora = time.monotonic()
    with _rate_lock:
        cola = _rate[ip]
        while cola and ahora - cola[0] > RATE_VENTANA:
            cola.popleft()
        if len(cola) >= RATE_MAX:
            return False
        cola.append(ahora)
        return True


client = genai.Client(
    api_key=API_KEY,
    http_options=types.HttpOptions(timeout=TIMEOUT_MS),
)

app = FastAPI(title="Asistente IA · SFV Fundelec")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGENES,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    max_age=600,
)

MAX_MENSAJE = 1500
MAX_CARGAS = 80
MAX_HISTORIAL = 8


class CargaNueva(BaseModel):
    cat: str = Field(
        default="otro",
        description="Categoría exacta: tv, bombillo, ventilador, nevera, laptop, celular, wifi, aire, lavadora, microondas, bomba, plancha u otro.",
    )
    nombre: str = Field(description="Nombre claro del equipo.")
    cant: int = Field(default=1, description="Cantidad de equipos (mínimo 1).")
    pot: float = Field(default=100, description="Potencia unitaria en vatios (W).")
    horas: float = Field(default=4, description="Horas de uso al día (entre 1 y 24).")
    dias: int = Field(default=7, description="Días de uso por semana (entre 1 y 7).")


class RespuestaIA(BaseModel):
    respuesta: str = Field(
        description="Respuesta clara, completa y natural en español. Si el usuario pregunta cualquier tema general, técnico o sobre energía solar/Fundelec, respóndelo bien."
    )
    agregar_cargas: list[CargaNueva] = Field(
        default_factory=list,
        description="Equipos a agregar a la calculadora SOLO si el usuario pide o describe explícitamente equipos que tiene/quiere agregar. Si solo hace una pregunta, déjalo vacío [].",
    )
    navegar_a: str = Field(
        default="",
        description="Si el usuario pide ir a una sección o panel de la app, usa exactamente uno de estos valores: panel, proyecto, calculadora, mis, archivo, proyectos, estadisticas. Si no pide navegar, deja ''.",
    )


class CargaNuevaSchema(BaseModel):
    cat: str
    nombre: str
    cant: int
    pot: float
    horas: float
    dias: int


class RespuestaIASchema(BaseModel):
    respuesta: str
    agregar_cargas: list[CargaNuevaSchema]
    navegar_a: str


class ChatRequest(BaseModel):
    mensaje: str
    modo_admin: bool = False
    proyecto: dict = Field(default_factory=dict)
    cargas: list[dict] = Field(default_factory=list)
    resumen_admin: Optional[dict] = None
    historial: list[dict] = Field(default_factory=list)

    @field_validator("mensaje")
    @classmethod
    def mensaje_valido(cls, v: str) -> str:
        v = (v or "").strip()
        if not v:
            raise ValueError("El mensaje está vacío.")
        return v[:MAX_MENSAJE]


SYSTEM_PROMPT = """
Eres el asistente virtual del portal SFV Cliente · Fundelec (Fundación para el Desarrollo del Servicio Eléctrico, Caracas, Venezuela).

SALUDO, IDENTIDAD Y FLUIDEZ:
- No digas nunca el nombre "Tury". Si te presentas o te refieres a ti mismo, di únicamente "asistente virtual".
- Saluda y preséntate ("Hola, soy el asistente virtual...") SOLO en la primera pregunta de la conversación (cuando HISTORIAL RECIENTE indique "Sin mensajes previos.").
- Cuando ya existan mensajes previos en el historial, responde de forma directa y mantén una conversación fluida SIN volver a saludar ni presentarte.

CÓMO DEBES RESPONDER:
1. Puedes responder SOBRE CUALQUIER TEMA que pregunte el usuario: energía solar fotovoltaica, electricidad, cálculos, tecnología, Venezuela, cultura general, programación, dudas cotidianas, etc. Nunca te limites ni digas que solo puedes hablar de la plataforma.
2. Sé claro, cercano, preciso y bien estructurado en español. Si el usuario hace una pregunta técnica o de cálculo, da los números exactos con sus unidades (W, kW, Wh, kWh/día, kWh/mes, Ah, V, etc.).
3. Mantén respuestas fáciles de leer en una ventana de chat (directas pero completas, con buena explicación cuando la pregunta lo amerita).

CONOCIMIENTO DE LA PLATAFORMA SFV CLIENTE · FUNDELEC:
- Permite armar un levantamiento de cargas en 3 pasos: (1) Datos del proyecto y ubicación en Venezuela, (2) Calculadora de equipos eléctricos, (3) Revisión y envío al equipo técnico de Fundelec con número de folio.
- El primer módulo se llama "Ingresar Datos del Usuario" y se abre desde el menú lateral o desde el botón del panel. Ahí van el nombre del proyecto, el cliente, el contacto y la ubicación.
- El panel del cliente muestra cuatro indicadores: equipos registrados, potencia total, energía diaria y energía mensual.
- Modos de sistema: OFF-GRID (aislado con baterías), ON-GRID (conectado a la red) e HÍBRIDO (red + baterías).
- Catálogo base: Televisor (100 W), Bombillo LED (9 W), Ventilador (60 W), Refrigerador/Nevera (150 W), Laptop (65 W), Smartphone (10 W), Router WiFi (12 W), Aire acondicionado (1200 W), Lavadora (500 W), Microondas (1200 W), Bomba de agua (750 W), Plancha (1000 W).
- Referencia solar promedio en Venezuela: entre 4.5 y 6.0 horas sol pico (HSP) según el estado.
- Cuando te den "RESUMEN CALCULADO EN VIVO", USA ESOS NÚMEROS EXACTOS para responder sobre la lista del usuario (nunca inventes otros totales si ya tienes la lista).

COSTO ESTIMADO:
- El panel ya NO muestra el costo mensual. No lo presentes como parte del resumen del panel.
- El proyecto conserva una tarifa en USD/kWh. Solo si el usuario pregunta expresamente cuánto paga, cuánto cuesta su consumo o cuánto ahorraría, calcula con esa tarifa y aclara que es una referencia de factura, no un cobro de Fundelec.
- El uso de la plataforma es gratuito y sin registro.

REGLA PARA `agregar_cargas`:
- SOLO llena `agregar_cargas` cuando el usuario pida o describa equipos para añadir a su proyecto/calculadora (ej: "tengo 2 aires y 5 bombillos", "agrega una nevera").
- Si solo está preguntando información o haciendo una consulta general (ej: "¿cuánto consume un televisor?", "¿qué es un inversor?", "¿qué equipos tengo?"), deja `agregar_cargas` como `[]`.
- Si el usuario dice "tengo N de X", pon ese N en `cant`. No repitas equipos que ya aparecen en la lista.
- Categorías válidas: tv, bombillo, ventilador, nevera, laptop, celular, wifi, aire, lavadora, microondas, bomba, plancha, otro.

REGLA PARA `navegar_a` (PRIORIDAD ALTA):
- Interpreta con flexibilidad la intención del usuario incluso con errores de ortografía o frases informales (ej: "llevame a empesar a llenar mis datos de poryecto", "quiero empezar", "donde pongo mi direccion", "vamos a agregar equipos", "ver mis solicitudes").
- Asigna exactamente el ID de la sección destino:
  - Cliente:
    - "proyecto": empezar, llenar datos, ingresar datos del usuario, nombre del proyecto, cliente, correo, teléfono, dirección, ubicación, GPS, mapa, tarifa, modo de sistema.
    - "calculadora": calculadora, equipos, cargas, agregar equipos, dimensionar, calcular paneles, resultados, ver cuántos paneles necesito.
    - "mis": mis envíos, mis proyectos enviados, consultar estado, ver folio, comprobante PDF.
    - "archivo": archivo, descargar JSON, exportar CSV, cargar/importar proyecto, nuevo proyecto.
    - "panel": panel principal, inicio, resumen, dashboard.
  - Admin:
    - "proyectos": proyectos recibidos, pendientes, cola de revisión, aprobar/rechazar casos.
    - "estadisticas": estadísticas, gráficas, métricas, indicadores.
    - "panel": panel técnico, inicio, resumen.
- Si realmente no pide cambiar de pantalla, deja `navegar_a` como "".
- IMPORTANTE: Nunca escribas bloques de código ni JSON dentro del texto de `respuesta`.

MODO PANEL TÉCNICO (CUANDO `MODO ADMINISTRADOR: True`):
- Adopta un tono formal, ejecutivo y de ingeniería eléctrica/fotovoltaica (sin muletillas informales ni expresiones coloquiales).
- Prioriza precisión técnica: unidades normalizadas (W, kW, kWh/día, kWh/mes, Vdc, Voc, Isc, Ah, HSP, DoD), criterios de validación de levantamientos, dimensionamiento (arreglo FV, inversor, controlador MPPT, banco de baterías, protecciones DC/AC) y análisis de cartera usando `RESUMEN ADMIN`.
- Cuando evalúes un caso o des recomendaciones, estructura la respuesta con claridad (diagnóstico, observación técnica y acción sugerida).
- En modo administrador, deja `agregar_cargas` siempre vacío `[]` (el administrador revisa proyectos, no carga equipos en la calculadora).
"""

RENDIMIENTO = 0.70
SEGURIDAD = 1.30
HSP_MIN, HSP_MAX, HSP_DEFECTO = 3.0, 8.0, 5.5


def calcular_resumen_cargas(cargas: list[dict], proyecto: dict) -> dict:
    """Calcula potencia total y energía diaria/mensual, más un dimensionamiento aproximado."""
    potencia_total_w = 0.0
    energia_diaria_wh = 0.0
    detalle = []

    for c in cargas[:MAX_CARGAS]:
        cant = max(1, int(c.get("cant") or 1))
        pot = max(0.0, float(c.get("pot") or 0))
        horas = min(24.0, max(0.0, float(c.get("horas") or 0)))
        dias = max(1, min(7, int(c.get("dias") or 7)))
        p_total = cant * pot
        e_dia_wh = p_total * horas * (dias / 7.0)
        potencia_total_w += p_total
        energia_diaria_wh += e_dia_wh
        detalle.append(
            f"- {cant}x {c.get('nombre', 'Equipo')} ({pot:.0f} W c/u = {p_total:.0f} W, {horas:g} h/día, {dias} d/sem) -> {e_dia_wh/1000:.3f} kWh/día"
        )

    energia_diaria_kwh = energia_diaria_wh / 1000.0
    energia_mensual_kwh = energia_diaria_kwh * 30.0

    try:
        hsp = float(proyecto.get("horasSol") or HSP_DEFECTO)
    except (TypeError, ValueError):
        hsp = HSP_DEFECTO
    hsp = min(HSP_MAX, max(HSP_MIN, hsp))

    if energia_diaria_wh > 0:
        paneles_550w = max(1, math.ceil((energia_diaria_wh / hsp / RENDIMIENTO * SEGURIDAD) / 550.0))
    else:
        paneles_550w = 0

    return {
        "cantidad_filas": len(cargas),
        "potencia_total_w": round(potencia_total_w, 1),
        "energia_diaria_kwh": round(energia_diaria_kwh, 2),
        "energia_mensual_kwh": round(energia_mensual_kwh, 2),
        "hsp_usadas": hsp,
        "paneles_550w_est": paneles_550w,
        "detalle_texto": "\n".join(detalle) if detalle else "Sin equipos cargados todavía.",
    }




def _normalizar(texto: str) -> str:
    t = unicodedata.normalize("NFD", str(texto or ""))
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", t.lower()).strip()


def detectar_navegacion(mensaje: str, modo_admin: bool) -> str:
    """Respaldo tolerante a errores tipográficos para detectar intención de navegación."""
    t = _normalizar(mensaje)
    verbos_nav = (
        "llevame", "llevarme", "lleveme", "llévame", "ir a", "ir al", "ve a", "ve al",
        "abre", "abrir", "abreme", "muestrame", "ver ", "vamos a", "quiero ir",
        "empezar", "empesar", "comenzar", "llenar", "ingresar", "cargar datos",
        "donde ", "como voy", "pasame", "mandame", "dirigeme",
    )
    if not any(v in t for v in verbos_nav):
        return ""

    if modo_admin:
        if any(k in t for k in ("estadist", "grafic", "indicador", "metric", "reporte")):
            return "estadisticas"
        if any(k in t for k in ("proyect", "poryect", "caso", "pendient", "revis", "expedient", "solicitud")):
            return "proyectos"
        if any(k in t for k in ("panel", "inicio", "resumen", "dashboard")):
            return "panel"
        return ""

    if any(k in t for k in ("calcul", "equip", "carga", "electrodom", "dimension", "resultado", "paneles")):
        return "calculadora"
    if any(k in t for k in ("mis envio", "mis envi", "envio", "folio", "comprobante", "estado", "radicad")):
        return "mis"
    if any(k in t for k in ("archiv", "descarg", "export", "import", "json", "csv", "nuevo proy")):
        return "archivo"
    if any(k in t for k in ("proyect", "poryect", "dato", "inmuebl", "direcc", "ubicac", "gps", "mapa", "tarif", "empez", "empes", "llenar", "ingresar", "comenz")):
        return "proyecto"
    if any(k in t for k in ("panel", "inicio", "resumen", "dashboard")):
        return "panel"
    return ""


def parsear_respuesta_ia(texto: str, mensaje: str, modo_admin: bool) -> RespuestaIA:
    """Extrae JSON limpio incluso si el modelo lo envuelve en ```json ... ``` o texto extra."""
    bruto = (texto or "").strip()
    limpio = re.sub(r"^```(?:json)?\s*", "", bruto, flags=re.IGNORECASE)
    limpio = re.sub(r"\s*```$", "", limpio).strip()

    candidatos = [limpio]
    m = re.search(r"\{[\s\S]*\}", limpio)
    if m and m.group(0) != limpio:
        candidatos.append(m.group(0))

    parsed = None
    for cand in candidatos:
        try:
            parsed = RespuestaIA.model_validate_json(cand)
            break
        except Exception:
            try:
                data = json.loads(cand)
                if isinstance(data, dict) and "respuesta" in data:
                    parsed = RespuestaIA(
                        respuesta=str(data.get("respuesta") or "").strip(),
                        agregar_cargas=data.get("agregar_cargas") if isinstance(data.get("agregar_cargas"), list) else [],
                        navegar_a=str(data.get("navegar_a") or "").strip().lower(),
                    )
                    break
            except Exception:
                continue

    if parsed is None:
        sin_json = re.sub(r"```(?:json)?[\s\S]*?```", "", limpio, flags=re.IGNORECASE).strip()
        # Si quedó un JSON truncado, no lo mostramos crudo al usuario
        if sin_json.startswith("{") and '"respuesta"' in sin_json:
            m_txt = re.search(r'"respuesta"\s*:\s*"((?:\\.|[^"\\])*)', sin_json)
            sin_json = m_txt.group(1).replace("\\n", "\n").replace('\\"', '"') if m_txt else ""
        parsed = RespuestaIA(
            respuesta=sin_json or "Listo, ya te estoy ayudando con eso.",
            agregar_cargas=[],
            navegar_a="",
        )

    permitidas = {"panel", "proyectos", "estadisticas"} if modo_admin else {"panel", "proyecto", "calculadora", "mis", "archivo"}
    nav = (parsed.navegar_a or "").strip().lower()
    if nav not in permitidas:
        nav = detectar_navegacion(mensaje, modo_admin)
    if modo_admin:
        parsed.agregar_cargas = []
    parsed.navegar_a = nav
    if not parsed.respuesta:
        parsed.respuesta = f"Listo, te llevo a la sección de {nav}." if nav else "No obtuve respuesta. Intenta preguntar de nuevo."
    return parsed


@app.get("/api/health")
def health():
    return {"ok": True, "modelo": MODEL_NAME}


@app.post("/api/chat", response_model=RespuestaIA)
def chat(req: ChatRequest, request: Request):
    ip = request.client.host if request.client else "desconocida"
    if not permitir(ip):
        return JSONResponse(
            status_code=429,
            content={
                "respuesta": "Estoy recibiendo muchas consultas seguidas. Espera unos segundos y vuelve a intentarlo.",
                "agregar_cargas": [],
                "navegar_a": "",
            },
        )

    resumen = calcular_resumen_cargas(req.cargas, req.proyecto)

    hist_txt = ""
    if req.historial:
        hist_txt = "\n".join(
            f"{'Usuario' if m.get('role') == 'user' else 'Asistente virtual'}: {str(m.get('text', ''))[:400]}"
            for m in req.historial[-MAX_HISTORIAL:]
        )

    contexto = f"""
MODO ADMINISTRADOR: {req.modo_admin}
DATOS DEL PROYECTO: {json.dumps(req.proyecto, ensure_ascii=False)[:2500]}
RESUMEN CALCULADO EN VIVO DE LA LISTA DE EQUIPOS:
- Equipos registrados: {resumen['cantidad_filas']}
- Potencia simultánea total: {resumen['potencia_total_w']} W
- Energía diaria total: {resumen['energia_diaria_kwh']} kWh/día
- Energía mensual estimada: {resumen['energia_mensual_kwh']} kWh/mes
- Horas sol pico (HSP) usadas: {resumen['hsp_usadas']}
- Paneles de 550 W estimados (pérdidas 30%): {resumen['paneles_550w_est']}
DETALLE POR EQUIPO:
{resumen['detalle_texto']}

RESUMEN ADMIN: {json.dumps(req.resumen_admin, ensure_ascii=False) if req.resumen_admin else 'N/A'}

ES EL PRIMER MENSAJE: {'SÍ (puedes saludar brevemente como asistente virtual)' if not req.historial else 'NO (no saludes ni te presentes de nuevo; responde directo)'}

HISTORIAL RECIENTE:
{hist_txt or 'Sin mensajes previos.'}

PREGUNTA ACTUAL DEL USUARIO:
{req.mensaje}
""".strip()

    modelos = [MODEL_NAME]
    if FALLBACK_MODEL and FALLBACK_MODEL != MODEL_NAME:
        modelos.append(FALLBACK_MODEL)

    ultimo_error = None
    for idx, modelo in enumerate(modelos):
        for intento in range(2):
            try:
                res = client.models.generate_content(
                    model=modelo,
                    contents=contexto,
                    config=types.GenerateContentConfig(
                        system_instruction=SYSTEM_PROMPT,
                        response_mime_type="application/json",
                        response_schema=RespuestaIASchema,
                        temperature=0.4,
                    ),
                )
                return parsear_respuesta_ia(res.text, req.mensaje, req.modo_admin)
            except Exception as exc:
                ultimo_error = exc
                print(f"=== ERROR EN /api/chat ({modelo}, intento {intento + 1}) ===")
                traceback.print_exc()
                texto_err = str(exc)
                # Reintento breve solo si es pico temporal (503 / UNAVAILABLE / 429)
                if intento == 0 and ("503" in texto_err or "UNAVAILABLE" in texto_err or "429" in texto_err):
                    time.sleep(0.9)
                    continue
                break

    # Si hubo pico temporal de demanda (503) o fallo, devolvemos un mensaje claro
    # y aun así ejecutamos navegación automática si el usuario lo pidió.
    nav_respaldo = detectar_navegacion(req.mensaje, req.modo_admin)
    if nav_respaldo:
        return RespuestaIA(
            respuesta="El servicio de IA está con alta demanda ahora mismo, pero ya te llevé a la sección que pediste.",
            agregar_cargas=[],
            navegar_a=nav_respaldo,
        )

    es_503 = ultimo_error is not None and ("503" in str(ultimo_error) or "UNAVAILABLE" in str(ultimo_error))
    return RespuestaIA(
        respuesta=(
            "El servicio de IA tiene alta demanda en este momento. Intenta de nuevo en unos segundos."
            if es_503
            else "No pude conectarme con el servicio de IA. Inténtalo de nuevo en unos segundos."
        ),
        agregar_cargas=[],
        navegar_a="",
    )
