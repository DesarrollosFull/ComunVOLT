import os
import json
import math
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
Eres Tury, el asistente inteligente del portal SFV Cliente · Fundelec (Fundación para el Desarrollo del Servicio Eléctrico, Caracas, Venezuela).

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

REGLA PARA `navegar_a`:
- Si el usuario pide ir, abrir o llevarlo a una sección (ej: "llévame a la calculadora", "abre mis datos", "quiero ver mis envíos", "ve al panel"), pon en `navegar_a` el ID exacto:
  - Cliente: panel, proyecto, calculadora, mis, archivo
  - Admin: panel, proyectos, estadisticas
- Si no pide cambiar de pantalla, deja `navegar_a` como "".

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
            f"{'Usuario' if m.get('role') == 'user' else 'Tury'}: {str(m.get('text', ''))[:400]}"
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

HISTORIAL RECIENTE:
{hist_txt or 'Sin mensajes previos.'}

PREGUNTA ACTUAL DEL USUARIO:
{req.mensaje}
""".strip()

    try:
        res = client.models.generate_content(
            model=MODEL_NAME,
            contents=contexto,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                response_mime_type="application/json",
                response_schema=RespuestaIA,
                temperature=0.5,
            ),
        )
        return RespuestaIA.model_validate_json(res.text)
    except Exception:
        print("=== ERROR EN /api/chat ===")
        traceback.print_exc()

    try:
        res_simple = client.models.generate_content(
            model=MODEL_NAME,
            contents=contexto,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                temperature=0.6,
            ),
        )
        return RespuestaIA(
            respuesta=(res_simple.text or "").strip() or "No obtuve respuesta. Intenta preguntar de nuevo.",
            agregar_cargas=[],
            navegar_a="",
        )
    except Exception:
        print("=== ERROR SECUNDARIO ===")
        traceback.print_exc()
        return RespuestaIA(
            respuesta="No pude conectarme con el servicio de IA. Inténtalo de nuevo en unos segundos.",
            agregar_cargas=[],
            navegar_a="",
        )
