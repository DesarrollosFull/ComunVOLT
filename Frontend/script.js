/* SFV Cliente · v49 · Firestore */
var CONFIG = { ESTADO_KEY: 'sfv_estado_v45' };

var guardadoTimer = null;
var pasoActual = 1;
var detalleActual = null;
var esAdmin = false;
var ultimoFolio = null;
var cacheMios = [];
var cacheProyectos = [];
var FB_ONLINE = false;
var enviando = false;

var ESTADOS_VE = [
    'Amazonas', 'Anzoátegui', 'Apure', 'Aragua', 'Barinas', 'Bolívar', 'Carabobo',
    'Cojedes', 'Delta Amacuro', 'Distrito Capital', 'Falcón', 'Guárico', 'Lara',
    'La Guaira', 'Mérida', 'Miranda', 'Monagas', 'Nueva Esparta', 'Portuguesa',
    'Sucre', 'Táchira', 'Trujillo', 'Yaracuy', 'Zulia'
];

var MUNICIPIOS_VE = {
    'Amazonas': ['Atures', 'Autana', 'Atabapo', 'Maroa', 'Río Negro'],
    'Anzoátegui': ['Bolívar', 'Sotillo', 'Guanta', 'Urbaneja', 'Anaco', 'Aragua', 'Simón Rodríguez'],
    'Apure': ['San Fernando', 'Achaguas', 'Biruaca', 'Muñoz', 'Páez'],
    'Aragua': ['Girardot', 'Santiago Mariño', 'José Félix Ribas', 'Sucre', 'Zamora', 'Mario Briceño Iragorry'],
    'Barinas': ['Barinas', 'Alberto Arvelo Torrealba', 'Cruz Paredes', 'Pedraza', 'Bolívar'],
    'Bolívar': ['Heres', 'Caroní', 'Piar', 'Cedeño', 'Roscio', 'Sucre'],
    'Carabobo': ['Valencia', 'Naguanagua', 'San Diego', 'Guacara', 'Puerto Cabello', 'Libertador'],
    'Cojedes': ['San Carlos', 'Tinaco', 'Tinaquillo', 'Ricaurte', 'Girardot'],
    'Delta Amacuro': ['Tucupita', 'Pedernales', 'Antonio Díaz'],
    'Distrito Capital': ['Libertador'],
    'Falcón': ['Miranda', 'Carirubana', 'Colina', 'Zamora', 'Acosta', 'Los Taques'],
    'Guárico': ['Juan Germán Roscio', 'Miranda', 'Zaraza', 'Ortiz', 'Monagas'],
    'Lara': ['Iribarren', 'Palavecino', 'Crespo', 'Jiménez', 'Torres', 'Urdaneta'],
    'La Guaira': ['Vargas'],
    'Mérida': ['Libertador', 'Campo Elías', 'Santos Marquina', 'Alberto Adriani', 'Tovar'],
    'Miranda': ['Sucre', 'Chacao', 'Baruta', 'El Hatillo', 'Guaicaipuro', 'Plaza', 'Zamora', 'Los Salias'],
    'Monagas': ['Maturín', 'Acosta', 'Caripe', 'Piar', 'Bolívar'],
    'Nueva Esparta': ['Mariño', 'Arismendi', 'Antolín del Campo', 'Maneiro', 'Gómez', 'Marcano'],
    'Portuguesa': ['Guanare', 'Araure', 'Páez', 'Ospino', 'Turén', 'Undaneta'],
    'Sucre': ['Sucre', 'Bermúdez', 'Montes', 'Ribero', 'Arismendi'],
    'Táchira': ['San Cristóbal', 'Cárdenas', 'Junín', 'Guásimos', 'Independencia', 'Torbes'],
    'Trujillo': ['Trujillo', 'Valera', 'Boconó', 'Pampán', 'Urdaneta'],
    'Yaracuy': ['San Felipe', 'Independencia', 'Cocorote', 'Nirgua', 'Bruzual'],
    'Zulia': ['Maracaibo', 'San Francisco', 'Cabimas', 'Lagunillas', 'Machiques de Perijá', 'Mara', 'Jesús Enrique Lossada']
};

function estadoInicial() {
    return {
        proyecto: {
            nombre: '', cliente: '', email: '', telefono: '', ubicacion: '',
            pais: 'VE', estadoV: '', municipio: '', sector: '', calle: '',
            lat: null, lng: null, geoFuente: '',
            tipo: '', modo: 'OFF-GRID', tarifa: 0.15, notas: '',
            horasSol: 6, fechaCreacion: null, fechaModificacion: null
        },
        cargas: []
    };
}

var estado = estadoInicial();

var ICONOS = {
    tv: '<rect x="3" y="4.5" width="18" height="12" rx="1.8"/><path d="M8 20h8M12 16.5V20"/>',
    bombillo: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 1 3.4 10.9V16H8.6v-2.1A6 6 0 0 1 12 3Z"/>',
    ventilador: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-3 1-5 3-5s3 2 1.5 3.6"/><path d="M14 12c3 0 5 1 5 3s-2 3-3.6 1.5"/><path d="M12 14c0 3-1 5-3 5s-3-2-1.5-3.6"/><path d="M10 12c-3 0-5-1-5-3s2-3 3.6-1.5"/>',
    nevera: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M6 9.5h12"/><path d="M9.5 5.5v2M9.5 12v2.5"/>',
    laptop: '<rect x="4" y="5" width="16" height="10" rx="1.6"/><path d="M2 18h20l-1.5-3H3.5Z"/>',
    celular: '<rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M11 18.5h2"/>',
    wifi: '<path d="M4 9.5a12 12 0 0 1 16 0"/><path d="M7 12.8a8 8 0 0 1 10 0"/><path d="M10 16a4 4 0 0 1 4 0"/><circle cx="12" cy="19" r="1"/>',
    aire: '<rect x="3" y="4" width="18" height="8" rx="2"/><path d="M7 8h10"/><path d="M7 15.5v2M12 15.5v3.5M17 15.5v2"/>',
    lavadora: '<rect x="4" y="2.5" width="16" height="19" rx="2"/><circle cx="12" cy="14" r="4.2"/><path d="M8 6.5h.01M11 6.5h.01"/>',
    microondas: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><rect x="5" y="9" width="10" height="6" rx="1"/><path d="M18 9.5v.01M18 13v.01"/>',
    bomba: '<circle cx="12" cy="13" r="4"/><path d="M12 3v4M12 9V6"/><path d="M4 21h16"/>',
    plancha: '<path d="M3 17h13a5 5 0 0 0 5-5V8H8a5 5 0 0 0-5 5Z"/><path d="M8 8V5.5A2.5 2.5 0 0 1 10.5 3H16"/><path d="M3 20h13"/>',
    otro: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>'
};

var CATALOGO = [
    { id: 'tv', nombre: 'Televisor', w: 100, ico: 'tv' },
    { id: 'bombillo', nombre: 'Bombillo LED', w: 9, ico: 'bombillo' },
    { id: 'ventilador', nombre: 'Ventilador', w: 60, ico: 'ventilador' },
    { id: 'nevera', nombre: 'Refrigerador', w: 150, ico: 'nevera' },
    { id: 'laptop', nombre: 'Laptop', w: 65, ico: 'laptop' },
    { id: 'celular', nombre: 'Smartphone', w: 10, ico: 'celular' },
    { id: 'wifi', nombre: 'Router WiFi', w: 12, ico: 'wifi' },
    { id: 'aire', nombre: 'Aire acondicionado', w: 1200, ico: 'aire' },
    { id: 'lavadora', nombre: 'Lavadora', w: 500, ico: 'lavadora' },
    { id: 'microondas', nombre: 'Microondas', w: 1200, ico: 'microondas' },
    { id: 'bomba', nombre: 'Bomba de agua', w: 750, ico: 'bomba' },
    { id: 'plancha', nombre: 'Plancha', w: 1000, ico: 'plancha' }
];

// ============ UTILIDADES ============
function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (ch) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
}

function icono(id) {
    var path = ICONOS[id] || ICONOS.otro;
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';
}

function mostrarToast(msg, err) {
    var t = document.createElement('div');
    t.className = 'toast' + (err ? ' error' : '');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 5000);
}

function logArchivo(msg, tipo) {
    var logEl = document.getElementById('log');
    if (!logEl) return;
    var d = document.createElement('div');
    d.className = 'log-line ' + (tipo || 'info');
    d.textContent = '[' + new Date().toLocaleTimeString() + '] ' + msg;
    logEl.appendChild(d);
    logEl.scrollTop = logEl.scrollHeight;
}

function marcarGuardado() {
    var c = document.getElementById('save-status');
    var t = document.getElementById('save-status-txt');
    if (!c || !t) return;
    c.classList.add('saved');
    t.textContent = 'Guardado ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    clearTimeout(marcarGuardado._t);
    marcarGuardado._t = setTimeout(function () {
        c.classList.remove('saved');
        t.textContent = 'Sin cambios';
    }, 4000);
}

function animarLetras(el, base) {
    if (!el) return;
    var txt = el.getAttribute('data-texto') || el.textContent || '';
    el.setAttribute('data-texto', txt);
    var palabras = txt.split(' ');
    var idx = 0;
    var out = palabras.map(function (pal) {
        var letras = '';
        for (var i = 0; i < pal.length; i++) {
            letras += '<span class="lt" style="animation-delay:' + ((base || 0) + idx * 20) + 'ms">' + escapeHtml(pal.charAt(i)) + '</span>';
            idx++;
        }
        idx++;
        return '<span class="pal">' + letras + '</span>';
    }).join(' ');
    el.innerHTML = out;
    el.classList.add('anim-letras');
}

function animarPortada() {
    animarLetras(document.querySelector('.portal-title'), 120);
    animarLetras(document.querySelector('.portal-sub'), 420);
    var lineas = document.querySelectorAll('.ps-line');
    for (var i = 0; i < lineas.length; i++) {
        (function (li, idx) {
            setTimeout(function () { li.style.opacity = '1'; li.style.transition = 'opacity .4s'; }, 1100 + idx * 180);
        })(lineas[i], i);
    }
}

function fechaDate(v) {
    if (!v) return new Date();
    if (typeof v.toDate === 'function') return v.toDate();
    return new Date(v);
}

function fmtFecha(v) {
    return fechaDate(v).toLocaleString('es-ES', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
}

function norm(s) {
    return String(s || '')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/\s+/g, ' ').trim();
}

function direccionDe(p) {
    if (!p) return '';
    var partes = [];
    if (p.calle) partes.push(p.calle);
    if (p.sector) partes.push('Sector ' + p.sector);
    if (p.municipio) partes.push('Mcpio. ' + p.municipio);
    if (p.estadoV) partes.push(p.estadoV);
    if (!partes.length) return p.ubicacion || '';
    var base = partes.join(', ');
    return (p.ubicacion && p.ubicacion !== base) ? base + ' · ' + p.ubicacion : base;
}

function etiquetaCoord(lat, lng) {
    return Number(lat).toFixed(6) + ', ' + Number(lng).toFixed(6);
}

// ============ ESTADOS / MUNICIPIOS ============
function pintarEstados() {
    var sel = document.getElementById('p-estado');
    if (!sel) return;
    sel.innerHTML = '<option value="">Selecciona un estado</option>' + ESTADOS_VE.map(function (e) {
        return '<option value="' + escapeHtml(e) + '">' + escapeHtml(e) + '</option>';
    }).join('');
}

function pintarMunicipios(est) {
    var dl = document.getElementById('lista-municipios');
    if (!dl) return;
    var lista = MUNICIPIOS_VE[est] || [];
    dl.innerHTML = lista.map(function (m) { return '<option value="' + escapeHtml(m) + '"></option>'; }).join('');
}

function cambiarEstadoSel() {
    estado.proyecto.estadoV = document.getElementById('p-estado').value;
    pintarMunicipios(estado.proyecto.estadoV);
    guardarProyecto();
}

// ============ PORTAL ============
function entrarCliente() {
    esAdmin = false;
    document.body.classList.remove('modo-admin');
    document.getElementById('portal').style.display = 'none';
    document.getElementById('app').style.display = 'flex';
    document.getElementById('user-nombre').textContent = 'Cliente';
    document.getElementById('user-rol').textContent = 'Acceso libre';
    document.getElementById('user-avatar').textContent = 'C';
    cargarAutosave();
    renderCatalogo();
    renderCargas();
    renderDashboard();
    sincronizarPaso1();
    irPaso(1);
    autoColapsar();
    logArchivo('Acceso libre iniciado', 'ok');
    if ('Notification' in window && Notification.permission === 'default') {
        try { Notification.requestPermission(); } catch (e) {}
    }
    if (FB_ONLINE) fbMisProyectos(aplicarMios);
    else renderMios();
}

function abrirLoginAdmin() {
    document.getElementById('adminlogin').classList.add('activo');
    setTimeout(function () { document.getElementById('a-user').focus(); }, 60);
}

function cerrarLoginAdmin() {
    document.getElementById('adminlogin').classList.remove('activo');
    document.getElementById('a-user').value = '';
    document.getElementById('a-pass').value = '';
}

function entrarAdmin() {
    var email = document.getElementById('a-user').value.trim();
    var pass = document.getElementById('a-pass').value;
    if (!email || !pass) { mostrarToast('Escribe correo y contraseña', true); return; }
    if (!FB_ONLINE) { mostrarToast('Firebase sin configurar', true); return; }

    var btn = document.getElementById('btn-login-admin');
    if (btn) btn.disabled = true;

    fbEntrarAdmin(email, pass).then(function () {
        esAdmin = true;
        cerrarLoginAdmin();
        document.body.classList.add('modo-admin');
        document.getElementById('portal').style.display = 'none';
        document.getElementById('app').style.display = 'flex';
        document.getElementById('user-nombre').textContent = 'Administrador';
        document.getElementById('user-rol').textContent = 'Panel técnico';
        document.getElementById('user-avatar').textContent = 'A';
        fbTodosProyectos(function (arr) {
            cacheProyectos = arr;
            renderAdmin();
            renderPanelAdmin();
            if (document.getElementById('estadisticas').classList.contains('activo')) renderEstadisticas();
        });
        tab('panel');
        logArchivo('Sesión administrativa iniciada', 'ok');
        setTimeout(function () {
            if (!esAdmin) return;
            if (TURY.abierto) return;
            turyPintar('inicio');
            abrirMascota(true);
        }, 1600);
    }).catch(function (e) {
        if (e && e.message === 'sin-permiso') mostrarToast('Ese correo no está registrado como administrador', true);
        else if (e && e.code === 'auth/invalid-credential') mostrarToast('Correo o contraseña incorrectos', true);
        else if (e && e.code === 'auth/wrong-password') mostrarToast('Contraseña incorrecta', true);
        else if (e && e.code === 'auth/user-not-found') mostrarToast('Ese correo no existe', true);
        else mostrarToast('No se pudo entrar: ' + (e && e.message ? e.message : 'error'), true);
    }).then(function () {
        if (btn) btn.disabled = false;
    });
}

function limpiarTodo() {
    try { localStorage.removeItem(CONFIG.ESTADO_KEY); } catch (e) {}
    estado = estadoInicial();
    cacheMios = [];
    cacheProyectos = [];
    ultimoFolio = null;
    enviando = false;
    if (typeof chatHistorialIA !== 'undefined') chatHistorialIA = [];
    detalleActual = null;
    if (fbUnsubMios) { try { fbUnsubMios(); } catch (e) {} fbUnsubMios = null; }
    if (fbUnsubAdmin) { try { fbUnsubAdmin(); } catch (e) {} fbUnsubAdmin = null; }
}

function volverPortal() {
    if (!confirm('¿Volver al inicio? Se borrarán los datos de este proyecto en este equipo. Descarga antes tu comprobante si lo necesitas.')) return;
    limpiarTodo();

    var recargar = function () { location.reload(); };
    var respaldo = setTimeout(recargar, 1200);

    try {
        if (typeof fbSalirAsync === 'function') {
            fbSalirAsync().then(function () { clearTimeout(respaldo); recargar(); })
                .catch(function () { clearTimeout(respaldo); recargar(); });
        } else {
            clearTimeout(respaldo);
            recargar();
        }
    } catch (e) {
        clearTimeout(respaldo);
        recargar();
    }
}

// ============ CONSULTA ============
function abrirConsulta() {
    document.getElementById('consulta').classList.add('activo');
    document.getElementById('c-nombre').value = '';
    document.getElementById('c-folio').value = '';
    document.getElementById('c-res').innerHTML = '';
    setTimeout(function () { document.getElementById('c-nombre').focus(); }, 60);
}

function cerrarConsulta() {
    document.getElementById('consulta').classList.remove('activo');
}

function consultarEstado() {
    var nombre = document.getElementById('c-nombre').value.trim();
    var codigo = document.getElementById('c-folio').value.trim();
    var res = document.getElementById('c-res');
    if (!nombre || !codigo) {
        res.innerHTML = '<div class="cbox warn">Escribe el nombre del proyecto y el código del folio.</div>';
        return;
    }
    var code = codigo.replace(/\D/g, '');
    if (code.length < 3) {
        res.innerHTML = '<div class="cbox warn">El código debe tener números, por ejemplo 0001.</div>';
        return;
    }
    if (!FB_ONLINE) { res.innerHTML = '<div class="cbox bad">Sin conexión al servidor.</div>'; return; }

    res.innerHTML = '<div class="cbox">Consultando…</div>';
    fbBuscarProyecto(nombre, code).then(function (p) {
        if (!p) {
            res.innerHTML = '<div class="cbox bad"><strong>' + escapeHtml(nombre) + ' · ' + escapeHtml(code) + '</strong>No encontramos esa combinación. Revisa el nombre y el código de tu comprobante.</div>';
            return;
        }
        var clase = p.estado === 'aprobado' ? 'ok' : (p.estado === 'rechazado' ? 'bad' : 'warn');
        var txt = p.estado === 'aprobado'
            ? 'Tu proyecto fue aprobado. El equipo técnico se pondrá en contacto.'
            : (p.estado === 'rechazado'
                ? 'Tu proyecto fue rechazado. Escríbenos por WhatsApp para ajustarlo.'
                : 'Tu proyecto está en revisión por el equipo técnico.');
        res.innerHTML = '<div class="cbox ' + clase + '"><strong>' + escapeHtml(p.id) + ' · ' + escapeHtml(p.estado) + '</strong>'
            + escapeHtml(p.nombre || '') + '<br>' + escapeHtml(txt) + '</div>';
    }).catch(function () {
        res.innerHTML = '<div class="cbox bad">No se pudo consultar. Revisa tu conexión.</div>';
    });
}

// ============ NAVEGACIÓN ============
var TITULOS = { panel: 'Panel', proyecto: 'Ingresar Datos del Usuario', calculadora: 'Calculadora', mis: 'Mis envíos', archivo: 'Archivo', proyectos: 'Proyectos', estadisticas: 'Estadísticas' };

function tab(id, btn) {
    document.querySelectorAll('.tab').forEach(function (t) { t.classList.remove('activo'); });
    var seccion = document.getElementById(id);
    if (seccion) seccion.classList.add('activo');

    document.querySelectorAll('.nav-item').forEach(function (b) { b.classList.remove('active'); });
    var destino = btn || document.querySelector('.nav-item[data-tab="' + id + '"]');
    if (destino) destino.classList.add('active');

    var titulo = document.getElementById('page-title');
    if (titulo) titulo.textContent = TITULOS[id] || 'Panel';

    cerrarSidebar();

    if (id === 'panel') { if (esAdmin) renderPanelAdmin(); else renderDashboard(); }
    if (id === 'archivo') actualizarResumenArchivo();
    if (id === 'proyectos') renderAdmin();
    if (id === 'estadisticas') renderEstadisticas();
    if (id === 'mis') renderMios();
    if (id === 'calculadora') { renderCatalogo(); renderCargas(); irPaso(pasoActual); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function siguienteDesdeProyecto() {
    guardarProyecto();
    if (!estado.proyecto.nombre) {
        mostrarToast('Falta el nombre del proyecto', true);
        var f = document.getElementById('p-nombre');
        if (f) { f.focus(); f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        return;
    }
    if (!estado.proyecto.cliente) {
        mostrarToast('Falta el nombre del cliente', true);
        var c = document.getElementById('p-cliente');
        if (c) { c.focus(); c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        return;
    }
    sincronizarPaso1(false);
    tab('calculadora');
    irPaso(1);
}

function alternarSidebar() {
    var s = document.getElementById('sidebar');
    if (!s) return;
    s.classList.toggle('mini');
    document.body.classList.toggle('plegado', s.classList.contains('mini'));
}

function autoColapsar() {
    if (window.innerWidth < 1100) return;
    var s = document.getElementById('sidebar');
    if (s) { s.classList.remove('mini'); document.body.classList.remove('plegado'); }
}

function abrirSidebar() {
    var s = document.getElementById('sidebar'); if (s) s.classList.add('open');
    var sc = document.getElementById('scrim'); if (sc) sc.classList.add('show');
}

function cerrarSidebar() {
    var s = document.getElementById('sidebar'); if (s) s.classList.remove('open');
    var sc = document.getElementById('scrim'); if (sc) sc.classList.remove('show');
}

// ============ BORRADOR LOCAL ============
function autoGuardar() {
    try {
        estado.proyecto.fechaModificacion = new Date().toISOString();
        localStorage.setItem(CONFIG.ESTADO_KEY, JSON.stringify(estado));
        marcarGuardado();
    } catch (e) {}
}

function programarGuardado() {
    clearTimeout(guardadoTimer);
    guardadoTimer = setTimeout(function () { autoGuardar(); renderDashboard(); }, 400);
}

function pintarCoordenadas() {
    var box = document.getElementById('coord-box');
    var txt = document.getElementById('coord-txt');
    var link = document.getElementById('coord-link');
    var hint = document.getElementById('gps-hint');
    if (!box || !txt || !link) return;

    var lat = estado.proyecto.lat;
    var lng = estado.proyecto.lng;

    if (lat == null || lng == null || isNaN(lat) || isNaN(lng)) {
        box.style.display = 'none';
        if (hint) {
            hint.className = 'gps-hint';
            hint.textContent = 'Si el GPS del equipo falla, usa «Ubicar en el mapa» y toca el punto exacto.';
        }
        return;
    }

    box.style.display = 'flex';
    txt.textContent = etiquetaCoord(lat, lng);
    link.href = 'https://www.google.com/maps?q=' + lat + ',' + lng;
    if (hint) {
        hint.className = 'gps-hint ok';
        hint.textContent = estado.proyecto.geoFuente === 'gps'
            ? 'Ubicación tomada del GPS del equipo.'
            : 'Ubicación fijada manualmente sobre el mapa.';
    }
}

function rellenarFormularioProyecto(p) {
    document.getElementById('p-nombre').value = p.nombre || '';
    document.getElementById('p-cliente').value = p.cliente || '';
    document.getElementById('p-email').value = p.email || '';
    document.getElementById('p-telefono').value = p.telefono || '';
    document.getElementById('p-ubicacion').value = p.ubicacion || '';
    document.getElementById('p-pais').value = p.pais || 'VE';
    document.getElementById('p-estado').value = p.estadoV || '';
    document.getElementById('p-municipio').value = p.municipio || '';
    document.getElementById('p-sector').value = p.sector || '';
    document.getElementById('p-calle').value = p.calle || '';
    pintarMunicipios(p.estadoV || '');
    document.getElementById('p-tipo').value = p.tipo || '';
    document.getElementById('p-modo').value = p.modo || 'OFF-GRID';
    document.getElementById('p-tarifa').value = p.tarifa || 0.15;
    document.getElementById('p-notas').value = p.notas || '';
    pintarCoordenadas();
}

function cargarAutosave() {
    var raw = null;
    try { raw = localStorage.getItem(CONFIG.ESTADO_KEY); } catch (e) {}
    if (!raw) { pintarCoordenadas(); return; }
    try {
        var data = JSON.parse(raw);
        if (data.proyecto) {
            for (var k in data.proyecto) { if (data.proyecto.hasOwnProperty(k)) estado.proyecto[k] = data.proyecto[k]; }
            rellenarFormularioProyecto(estado.proyecto);
        }
        if (Array.isArray(data.cargas)) estado.cargas = data.cargas;
    } catch (e) {}
    pintarCoordenadas();
}

function guardarProyecto() {
    estado.proyecto.nombre = document.getElementById('p-nombre').value.trim();
    estado.proyecto.cliente = document.getElementById('p-cliente').value.trim();
    estado.proyecto.email = document.getElementById('p-email').value.trim();
    estado.proyecto.telefono = document.getElementById('p-telefono').value.trim();
    estado.proyecto.ubicacion = document.getElementById('p-ubicacion').value.trim();
    estado.proyecto.pais = document.getElementById('p-pais').value;
    estado.proyecto.estadoV = document.getElementById('p-estado').value;
    estado.proyecto.municipio = document.getElementById('p-municipio').value.trim();
    estado.proyecto.sector = document.getElementById('p-sector').value.trim();
    estado.proyecto.calle = document.getElementById('p-calle').value.trim();
    estado.proyecto.tipo = document.getElementById('p-tipo').value;
    estado.proyecto.modo = document.getElementById('p-modo').value;
    estado.proyecto.tarifa = parseFloat(document.getElementById('p-tarifa').value) || 0.15;
    estado.proyecto.notas = document.getElementById('p-notas').value.trim();
    programarGuardado();
}

// ============ GEOCODIFICACIÓN ============
function aplicarDireccion(d) {
    var a = d && d.address;
    if (!a) return false;
    var aplicado = false;

    var est = a.state || a.region || '';
    var estLimpio = String(est).replace(/^estado\s+/i, '').replace(/\s+state$/i, '').trim();
    var match = null;
    for (var i = 0; i < ESTADOS_VE.length; i++) {
        if (norm(ESTADOS_VE[i]) === norm(estLimpio)) { match = ESTADOS_VE[i]; break; }
    }
    if (match) {
        estado.proyecto.estadoV = match;
        document.getElementById('p-estado').value = match;
        pintarMunicipios(match);
        aplicado = true;
    }

    var muni = a.city_district || a.municipality || a.county || a.city || a.town || a.village || '';
    if (muni) { estado.proyecto.municipio = muni; document.getElementById('p-municipio').value = muni; aplicado = true; }

    var sector = a.suburb || a.neighbourhood || a.quarter || a.hamlet || '';
    if (sector) { estado.proyecto.sector = sector; document.getElementById('p-sector').value = sector; aplicado = true; }

    var calle = a.road || a.pedestrian || a.footway || '';
    if (calle) { estado.proyecto.calle = calle; document.getElementById('p-calle').value = calle; aplicado = true; }

    if (aplicado) programarGuardado();
    return aplicado;
}

function geocodificar(lat, lng, cb) {
    var url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' + lat + '&lon=' + lng + '&accept-language=es&zoom=18';
    fetch(url).then(function (r) { return r.json(); }).then(function (d) {
        if (cb) cb(d);
    }).catch(function () { if (cb) cb(null); });
}

// ============ GPS ============
function usarUbicacionGPS() {
    var hint = document.getElementById('gps-hint');
    var btn = document.getElementById('btn-gps');

    if (!navigator.geolocation) {
        if (hint) { hint.className = 'gps-hint err'; hint.textContent = 'Este navegador no soporta GPS. Usa «Ubicar en el mapa».'; }
        return;
    }

    if (hint) { hint.className = 'gps-hint'; hint.textContent = 'Pidiendo permiso de ubicación…'; }
    if (btn) btn.disabled = true;

    navigator.geolocation.getCurrentPosition(function (pos) {
        var lat = Number(pos.coords.latitude.toFixed(6));
        var lng = Number(pos.coords.longitude.toFixed(6));
        estado.proyecto.lat = lat;
        estado.proyecto.lng = lng;
        estado.proyecto.geoFuente = 'gps';
        programarGuardado();
        pintarCoordenadas();
        if (hint) { hint.className = 'gps-hint'; hint.textContent = 'Coordenadas capturadas. Buscando la dirección…'; }
        if (btn) btn.disabled = false;

        geocodificar(lat, lng, function (d) {
            if (aplicarDireccion(d)) {
                if (hint) { hint.className = 'gps-hint ok'; hint.textContent = 'Ubicación y dirección tomadas del GPS.'; }
            } else if (hint) {
                hint.className = 'gps-hint ok';
                hint.textContent = 'Coordenadas capturadas. Completa estado y municipio a mano.';
            }
        });
    }, function (err) {
        if (btn) btn.disabled = false;
        var msg = 'No se pudo obtener la ubicación.';
        if (err && err.code === 1) {
            msg = 'Permiso denegado. En Windows actívalo en Configuración › Privacidad › Ubicación. También puedes usar el mapa.';
        } else if (err && err.code === 2) {
            msg = 'Ubicación no disponible. Activa la ubicación del sistema o usa el mapa.';
        } else if (err && err.code === 3) {
            msg = 'La ubicación tardó demasiado. Intenta de nuevo o usa el mapa.';
        }
        if (hint) { hint.className = 'gps-hint err'; hint.textContent = msg; }
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
}

function borrarCoordenadas() {
    estado.proyecto.lat = null;
    estado.proyecto.lng = null;
    estado.proyecto.geoFuente = '';
    pintarCoordenadas();
    autoGuardar();
}

// ============ MAPA ============
var mapaPick = null;
var marcadorPick = null;
var coordPick = null;

function abrirMapa() {
    if (typeof L === 'undefined') {
        mostrarToast('No se pudo cargar el mapa. Revisa tu conexión.', true);
        return;
    }
    document.getElementById('mapmodal').classList.add('activo');
    var prev = document.getElementById('coord-prev');
    if (prev) prev.style.display = 'none';
    var btn = document.getElementById('btn-usar-punto');
    if (btn) btn.disabled = true;
    coordPick = null;

    setTimeout(function () {
        if (!mapaPick) {
            mapaPick = L.map('mapa', { zoomControl: true, attributionControl: true })
                .setView([8.5, -66.0], 6);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19,
                attribution: '&copy; OpenStreetMap'
            }).addTo(mapaPick);
            mapaPick.on('click', function (ev) { ponerPunto(ev.latlng.lat, ev.latlng.lng); });
        }
        mapaPick.invalidateSize();

        if (estado.proyecto.lat != null && estado.proyecto.lng != null) {
            mapaPick.setView([estado.proyecto.lat, estado.proyecto.lng], 16);
            ponerPunto(estado.proyecto.lat, estado.proyecto.lng);
        }
    }, 140);
}

function cerrarMapa() {
    document.getElementById('mapmodal').classList.remove('activo');
}

function ponerPunto(lat, lng) {
    if (!mapaPick) return;
    coordPick = { lat: Number(lat), lng: Number(lng) };

    if (!marcadorPick) {
        marcadorPick = L.marker([lat, lng], { draggable: true }).addTo(mapaPick);
        marcadorPick.on('dragend', function () {
            var ll = marcadorPick.getLatLng();
            ponerPunto(ll.lat, ll.lng);
        });
    } else {
        marcadorPick.setLatLng([lat, lng]);
    }

    var prev = document.getElementById('coord-prev');
    var prevTxt = document.getElementById('coord-prev-txt');
    var prevDir = document.getElementById('coord-prev-dir');
    if (prev) prev.style.display = 'grid';
    if (prevTxt) prevTxt.textContent = etiquetaCoord(lat, lng);
    if (prevDir) prevDir.textContent = 'Buscando la dirección…';

    var btn = document.getElementById('btn-usar-punto');
    if (btn) btn.disabled = false;

    geocodificar(lat, lng, function (d) {
        if (!prevDir) return;
        var a = d && d.address;
        if (!a) { prevDir.textContent = 'Sin dirección aproximada. Puedes usarla igual.'; return; }
        var partes = [];
        var c = a.road || a.pedestrian || '';
        var s = a.suburb || a.neighbourhood || a.quarter || '';
        var m = a.city_district || a.municipality || a.county || a.city || a.town || '';
        var e = a.state || '';
        if (c) partes.push(c);
        if (s) partes.push('Sector ' + s);
        if (m) partes.push('Mcpio. ' + m);
        if (e) partes.push(e);
        prevDir.textContent = partes.length ? partes.join(', ') : 'Sin dirección aproximada.';
    });
}

function buscarLugar() {
    var q = document.getElementById('mapa-buscar').value.trim();
    var hint = document.getElementById('mapa-hint');
    if (!q || !mapaPick) return;
    if (hint) hint.textContent = 'Buscando…';

    var url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=es&countrycodes=ve&q=' +
        encodeURIComponent(q);

    fetch(url).then(function (r) { return r.json(); }).then(function (arr) {
        if (!arr || !arr.length) {
            if (hint) hint.textContent = 'Sin resultados. Prueba con otro nombre o toca el mapa.';
            return;
        }
        var lat = parseFloat(arr[0].lat);
        var lng = parseFloat(arr[0].lon);
        mapaPick.setView([lat, lng], 16);
        ponerPunto(lat, lng);
        if (hint) hint.textContent = 'Resultado encontrado. Ajusta el marcador si hace falta.';
    }).catch(function () {
        if (hint) hint.textContent = 'No se pudo buscar. Toca el mapa directamente.';
    });
}

function usarPuntoMapa() {
    if (!coordPick) return;
    estado.proyecto.lat = Number(coordPick.lat.toFixed(6));
    estado.proyecto.lng = Number(coordPick.lng.toFixed(6));
    estado.proyecto.geoFuente = 'mapa';
    programarGuardado();
    pintarCoordenadas();
    var hint = document.getElementById('gps-hint');

    geocodificar(estado.proyecto.lat, estado.proyecto.lng, function (d) {
        aplicarDireccion(d);
        if (hint) { hint.className = 'gps-hint ok'; hint.textContent = 'Ubicación fijada en el mapa. Revisa la dirección.'; }
    });

    cerrarMapa();
    mostrarToast('Ubicación fijada');
}

// ============ ASISTENTE (WIZARD) ============
function irPaso(n) {
    pasoActual = Math.min(3, Math.max(1, n));
    document.querySelectorAll('.wz-step').forEach(function (s) {
        s.classList.toggle('activo', Number(s.dataset.step) === pasoActual);
    });
    document.querySelectorAll('#stepper li').forEach(function (li) {
        var s = Number(li.dataset.step);
        li.classList.toggle('activo', s === pasoActual);
        li.classList.toggle('hecho', s < pasoActual);
    });

    var fill = document.getElementById('wz-bar-fill');
    if (fill) fill.style.width = (pasoActual / 3 * 100) + '%';

    var atras = document.getElementById('wz-atras');
    var sig = document.getElementById('wz-siguiente');
    if (atras) atras.disabled = pasoActual === 1;
    if (sig) {
        sig.textContent = pasoActual === 3 ? 'Enviar proyecto' : 'Siguiente';
        sig.disabled = pasoActual === 2 && estado.cargas.length === 0;
        sig.style.display = pasoActual === 3 ? 'none' : '';
    }

    if (pasoActual === 3) renderResultados();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function pasoSiguiente() {
    if (pasoActual === 1) sincronizarPaso1(true);
    if (pasoActual === 2 && estado.cargas.length === 0) { mostrarToast('Agrega al menos un equipo', true); return; }
    if (pasoActual === 3) { enviarProyecto(); return; }
    irPaso(pasoActual + 1);
}

function pasoAnterior() { if (pasoActual > 1) irPaso(pasoActual - 1); }

function sincronizarPaso1(desdeFormulario) {
    var n = document.getElementById('w-nombre');
    var u = document.getElementById('w-ubicacion');
    if (!n || !u) return;

    if (desdeFormulario) {
        if (n.value.trim()) estado.proyecto.nombre = n.value.trim();
        if (u.value.trim()) estado.proyecto.ubicacion = u.value.trim();
        document.getElementById('p-nombre').value = estado.proyecto.nombre;
        document.getElementById('p-ubicacion').value = estado.proyecto.ubicacion;
        autoGuardar();
        renderDashboard();
    } else {
        n.value = estado.proyecto.nombre || '';
        u.value = estado.proyecto.ubicacion || '';
    }

    document.querySelectorAll('#pick-vivienda .pick').forEach(function (b) {
        b.classList.toggle('sel', b.dataset.val === estado.proyecto.tipo);
    });
}

// ============ CATÁLOGO ============
function renderCatalogo() {
    var cont = document.getElementById('catalogo');
    if (!cont) return;
    cont.innerHTML = CATALOGO.map(function (c) {
        return '<button type="button" class="cat" onclick="agregarEquipo(\'' + c.id + '\')">'
            + '<span class="cat-ico">' + icono(c.ico) + '</span>'
            + '<strong>' + escapeHtml(c.nombre) + '</strong>'
            + '<em>' + c.w + ' W</em></button>';
    }).join('');
}

function agregarEquipo(id) {
    var item = null;
    for (var i = 0; i < CATALOGO.length; i++) { if (CATALOGO[i].id === id) item = CATALOGO[i]; }
    if (!item) return;
    var existente = null;
    for (var j = 0; j < estado.cargas.length; j++) {
        if (estado.cargas[j].cat === id && estado.cargas[j].horas <= 2) existente = estado.cargas[j];
    }
    if (existente) existente.cant += 1;
    else estado.cargas.push({ cat: id, nombre: item.nombre, cant: 1, pot: item.w, horas: id === 'nevera' ? 24 : (id === 'bombillo' ? 4 : 2), dias: 7 });
    renderCargas();
    autoGuardar();
    actualizarResumenArchivo();
}

function agregarEquipoPersonalizado() {
    var nomEl = document.getElementById('eq-custom-nombre');
    var potEl = document.getElementById('eq-custom-w');
    if (!nomEl || !potEl) return;
    var nombre = nomEl.value.trim();
    var pot = parseFloat(potEl.value);
    if (!nombre) {
        mostrarToast('Escribe el nombre del equipo', true);
        nomEl.focus();
        return;
    }
    if (!pot || pot <= 0) {
        mostrarToast('Indica la potencia en vatios (W)', true);
        potEl.focus();
        return;
    }
    estado.cargas.push({
        cat: 'otro',
        nombre: nombre,
        cant: 1,
        pot: Math.max(1, Math.round(pot)),
        horas: 2,
        dias: 7
    });
    nomEl.value = '';
    potEl.value = '';
    renderCargas();
    autoGuardar();
    actualizarResumenArchivo();
    mostrarToast('Equipo agregado: ' + nombre);
}

// ============ CÁLCULOS ============
function calcularPotenciaTotal() {
    return estado.cargas.reduce(function (a, c) { return a + (c.cant * c.pot); }, 0);
}
function calcularEnergiaDiaria() {
    return estado.cargas.reduce(function (a, c) { return a + (c.cant * c.pot * c.horas * c.dias / 7 / 1000); }, 0);
}

function actualizarTotales() {
    var potT = calcularPotenciaTotal();
    var eD = calcularEnergiaDiaria();
    var tp = document.getElementById('t-pot');
    var te = document.getElementById('t-energia');
    var tm = document.getElementById('t-mensual');
    if (tp) tp.textContent = potT + ' W';
    if (te) te.textContent = eD.toFixed(2) + ' kWh/día';
    if (tm) tm.textContent = (eD * 30).toFixed(2) + ' kWh/mes';
    var tag = document.getElementById('tag-sel');
    if (tag) tag.textContent = estado.cargas.length + ' seleccionados';
}

function renderDashboard() {
    var eD = calcularEnergiaDiaria();
    var potT = calcularPotenciaTotal();
    function set(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; }
    set('d-equipos', String(estado.cargas.length));
    set('d-pot', potT + ' W');
    set('d-energia', eD.toFixed(2) + ' kWh');
    set('d-mensual', (eD * 30).toFixed(2) + ' kWh');

    var nb = document.getElementById('nav-eq-count');
    if (nb) nb.textContent = String(estado.cargas.length);

    var sub = document.getElementById('d-sub');
    if (sub) {
        var dir = direccionDe(estado.proyecto);
        sub.textContent = estado.proyecto.nombre
            ? 'Proyecto: ' + estado.proyecto.nombre + (dir ? ' · ' + dir : '')
            : 'Arma el levantamiento en tres pasos y envíalo al equipo técnico.';
    }

    var chart = document.getElementById('d-chart');
    if (chart) {
        if (estado.cargas.length === 0) {
            chart.innerHTML = '<p class="empty">Sin equipos todavía. Agrégalos en la calculadora.</p>';
        } else {
            var filas = estado.cargas.map(function (c) {
                return { nombre: c.nombre, kwh: c.cant * c.pot * c.horas * c.dias / 7 / 1000 };
            }).sort(function (a, b) { return b.kwh - a.kwh; }).slice(0, 8);
            var max = Math.max.apply(null, filas.map(function (f) { return f.kwh; }).concat([0.001]));
            chart.innerHTML = filas.map(function (f) {
                return '<div class="bar-row"><div class="bar-top"><span>' + escapeHtml(f.nombre) + '</span><span>' + f.kwh.toFixed(2) + '</span></div>'
                    + '<div class="bar-track"><div class="bar-fill" style="width:' + Math.max(3, (f.kwh / max) * 100) + '%"></div></div></div>';
            }).join('');
        }
    }
    renderEstadoCliente();
}

// ============ LISTA DE EQUIPOS ============
function actualizarBotonSiguiente() {
    var sig = document.getElementById('wz-siguiente');
    if (!sig) return;
    if (pasoActual === 2) sig.disabled = estado.cargas.length === 0;
}

function renderCargas() {
    var cont = document.getElementById('sel-lista');
    if (!cont) return;
    if (estado.cargas.length === 0) {
        cont.innerHTML = '<p class="empty">Todavía no has agregado equipos. Toca uno del catálogo.</p>';
        actualizarTotales();
        actualizarBotonSiguiente();
        return;
    }
    cont.innerHTML = estado.cargas.map(function (c, i) {
        var kwh = c.cant * c.pot * c.horas * c.dias / 7 / 1000;
        return '<article class="sel-item">'
            + '<span class="sel-ico">' + icono(c.cat) + '</span>'
            + '<div class="sel-body">'
            + '<div class="sel-top"><strong>' + escapeHtml(c.nombre) + '</strong><span class="sel-kwh">' + kwh.toFixed(2) + ' kWh/día</span></div>'
            + '<div class="sel-row">'
            + '<label>Potencia (W)</label>'
            + '<input class="w-input" type="number" min="1" value="' + c.pot + '" onchange="setCarga(' + i + ', \'pot\', this.value)">'
            + '<label for="hr-' + i + '">Horas: ' + c.horas + ' h</label>'
            + '<input class="sel-slider" id="hr-' + i + '" type="range" min="1" max="24" step="1" value="' + c.horas + '" oninput="setCarga(' + i + ', \'horas\', this.value)">'
            + '<div class="qty">'
            + '<button type="button" onclick="setCarga(' + i + ', \'cant\', ' + (c.cant - 1) + ')">−</button>'
            + '<input type="number" min="1" value="' + c.cant + '" onchange="setCarga(' + i + ', \'cant\', this.value)">'
            + '<button type="button" onclick="setCarga(' + i + ', \'cant\', ' + (c.cant + 1) + ')">+</button>'
            + '</div></div></div>'
            + '<button type="button" class="sel-del" onclick="eliminarCarga(' + i + ')" aria-label="Quitar">✕</button>'
            + '</article>';
    }).join('');
    actualizarTotales();
    actualizarBotonSiguiente();
}

function setCarga(i, campo, valor) {
    if (i < 0 || i >= estado.cargas.length) return;
    var c = estado.cargas[i];
    if (campo === 'pot') c.pot = Math.max(1, parseFloat(valor) || 1);
    else if (campo === 'horas') c.horas = Math.min(24, Math.max(1, parseInt(valor, 10) || 1));
    else if (campo === 'cant') c.cant = Math.max(1, parseInt(valor, 10) || 1);
    renderCargas();
    autoGuardar();
    actualizarResumenArchivo();
}

function eliminarCarga(i) {
    if (i < 0 || i >= estado.cargas.length) return;
    estado.cargas.splice(i, 1);
    renderCargas();
    autoGuardar();
    actualizarResumenArchivo();
    actualizarBotonSiguiente();
}

function limpiarCargas() {
    if (estado.cargas.length === 0 || !confirm('¿Quitar todos los equipos?')) return;
    estado.cargas = [];
    renderCargas();
    autoGuardar();
    actualizarResumenArchivo();
    actualizarBotonSiguiente();
}

// ============ RESULTADOS ============
function dimensionar() {
    var eD = calcularEnergiaDiaria();
    var hs = estado.proyecto.horasSol || 6;
    var potKW = eD > 0 ? (eD / (hs * 0.7)) * 1.3 : 0;
    return {
        eD: eD, hs: hs, potKW: potKW,
        paneles: potKW > 0 ? Math.ceil((potKW * 1000) / 550) : 0,
        inversor: potKW > 0 ? Math.ceil(potKW * 1.2 * 10) / 10 : 0,
        bateria: eD > 0 ? Math.ceil(eD * 0.5 * 1.2 * 10) / 10 : 0,
        mppt: potKW > 0 ? Math.ceil((potKW * 1000) / 24) : 0
    };
}

function renderResultados() {
    var d = dimensionar();
    function set(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; }
    set('r-diario', d.eD.toFixed(2) + ' kWh');
    set('r-mensual', (d.eD * 30).toFixed(2) + ' kWh');
    set('r-anual', (d.eD * 365).toFixed(2) + ' kWh');
    set('r-pot', d.potKW.toFixed(2) + ' kW');
    set('r-sol', d.hs + ' h');
    set('r-paneles', d.paneles > 0 ? d.paneles + ' unidad(es) · 550 W' : '—');
    set('r-inversor', d.inversor > 0 ? d.inversor.toFixed(1) + ' kW · onda pura' : '—');
    set('r-bateria', d.bateria > 0 ? d.bateria.toFixed(1) + ' kWh · litio' : '—');
    set('r-mppt', d.mppt > 0 ? d.mppt + ' A · 24 V' : '—');
    var resumen = document.getElementById('r-resumen');
    if (resumen) {
        resumen.textContent = d.eD > 0
            ? 'Para un consumo de ' + d.eD.toFixed(2) + ' kWh/día con ' + d.hs + ' horas de sol, la configuración sugerida es la siguiente.'
            : 'Completa los pasos para ver la recomendación.';
    }
}

function textoResumen() {
    var d = dimensionar();
    return ['Dimensionamiento SFV · Fundelec', 'Proyecto: ' + (estado.proyecto.nombre || '-'),
        'Ubicación: ' + (direccionDe(estado.proyecto) || '-'),
        'Equipos: ' + estado.cargas.length, 'Consumo diario: ' + d.eD.toFixed(2) + ' kWh',
        'Potencia necesaria: ' + d.potKW.toFixed(2) + ' kW', 'Paneles 550 W: ' + d.paneles].join('\n');
}

async function compartir() {
    var t = textoResumen();
    if (navigator.share) {
        try { await navigator.share({ title: 'Dimensionamiento SFV', text: t }); return; } catch (e) {}
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(function () { mostrarToast('Resumen copiado'); })
            .catch(function () { copiarFallback(t); });
    } else copiarFallback(t);
}

// ============ ENVÍO ============
function enviarProyecto() {
    if (enviando) return;

    guardarProyecto();
    sincronizarPaso1(false);
    if (!estado.proyecto.nombre) { mostrarToast('Falta el nombre del proyecto', true); tab('proyecto'); return; }
    if (!estado.proyecto.cliente) { mostrarToast('Falta el nombre del cliente', true); tab('proyecto'); return; }
    if (estado.cargas.length === 0) { mostrarToast('Agrega al menos un equipo', true); irPaso(2); return; }
    if (!FB_ONLINE) { mostrarToast('Sin conexión al servidor', true); return; }

    enviando = true;
    var btn = document.getElementById('btn-enviar');
    if (btn) btn.disabled = true;
    var sig = document.getElementById('wz-siguiente');
    if (sig) sig.disabled = true;

    var d = dimensionar();
    var datos = {
        proyecto: JSON.parse(JSON.stringify(estado.proyecto)),
        cargas: JSON.parse(JSON.stringify(estado.cargas)),
        totales: {
            numEquipos: estado.cargas.length,
            potenciaTotalW: calcularPotenciaTotal(),
            energiaDiariaKWh: calcularEnergiaDiaria()
        },
        dimensionamiento: {
            horasSol: d.hs, potenciaNecesariaKW: d.potKW, paneles550W: d.paneles,
            inversorKW: d.inversor, bateriaKWh: d.bateria, mpptA: d.mppt
        }
    };

    fbAnonimo()
        .then(function () { return fbCrearProyecto(datos); })
        .then(function (folio) {
            ultimoFolio = folio;
            document.getElementById('eo-folio').textContent = folio;
            document.getElementById('envio-ok').style.display = 'block';
            logArchivo('Proyecto enviado · folio ' + folio, 'ok');
            mostrarToast('Proyecto radicado con folio ' + folio);
            fbMisProyectos(aplicarMios);
            var eo = document.getElementById('envio-ok');
            if (eo) eo.scrollIntoView({ behavior: 'smooth', block: 'center' });
        })
        .catch(function (e) {
            console.error(e);
            mostrarToast('No se pudo enviar. Revisa tu conexión.', true);
        })
        .then(function () {
            enviando = false;
            if (btn) btn.disabled = false;
            if (sig) sig.disabled = false;
            irPaso(pasoActual);
        });
}

function proyectoPorFolio(folio) {
    for (var i = 0; i < cacheMios.length; i++) { if (cacheMios[i].id === folio) return cacheMios[i]; }
    for (var j = 0; j < cacheProyectos.length; j++) { if (cacheProyectos[j].id === folio) return cacheProyectos[j]; }
    return null;
}

// ============ ESTADO VISIBLE ============
function aplicarMios(arr) {
    var previos = {};
    cacheMios.forEach(function (p) { previos[p.id] = p.estado; });
    cacheMios = arr;
    renderMios();
    renderEstadoCliente();
    arr.forEach(function (p) {
        if (previos[p.id] === 'pendiente' && p.estado !== 'pendiente') {
            mostrarToast(p.estado === 'aprobado'
                ? 'Tu proyecto ' + p.id + ' fue aprobado'
                : 'Tu proyecto ' + p.id + ' fue rechazado', p.estado === 'rechazado');
            avisarNavegador(p);
        }
    });
}

function avisarNavegador(p) {
    try {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        new Notification('Fundelec · ' + p.id, { body: 'Tu proyecto fue ' + p.estado });
    } catch (e) {}
}

function renderEstadoCliente() {
    var banner = document.getElementById('estado-banner');
    var nbM = document.getElementById('nav-mios');
    if (nbM) nbM.textContent = String(cacheMios.length);
    if (!banner) return;

    if (cacheMios.length === 0) { banner.style.display = 'none'; return; }

    var p = cacheMios[0];
    var ico = p.estado === 'aprobado' ? '✓' : (p.estado === 'rechazado' ? '!' : '·');
    var tit = p.estado === 'aprobado'
        ? 'Tu proyecto fue aprobado'
        : (p.estado === 'rechazado' ? 'Tu proyecto fue rechazado' : 'Tu proyecto está en revisión');
    var txt = p.estado === 'aprobado'
        ? 'El equipo técnico de Fundelec aprobó el caso ' + p.id + '. Descarga tu comprobante sellado.'
        : (p.estado === 'rechazado'
            ? 'El caso ' + p.id + ' no fue aprobado. Revisa las observaciones y vuelve a enviarlo.'
            : 'El caso ' + p.id + ' fue recibido y está en cola de revisión técnica.');

    banner.className = 'estado-banner ' + p.estado;
    banner.style.display = 'flex';
    banner.innerHTML = '<div class="eb-ico">' + ico + '</div>'
        + '<div><h4>' + escapeHtml(tit) + '</h4><p>' + escapeHtml(txt) + '</p>'
        + (p.comentarioAdmin ? '<div class="eb-nota"><b>Observación técnica:</b> ' + escapeHtml(p.comentarioAdmin) + '</div>' : '')
        + '</div>'
        + '<div class="eb-actions"><button type="button" class="btn btn-ghost btn-sm" onclick="descargarComprobante(\'' + escapeHtml(p.id) + '\')">Comprobante</button>'
        + '<button type="button" class="btn btn-ghost btn-sm" onclick="tab(\'mis\')">Ver envíos</button></div>';
}

function renderMios() {
    var cont = document.getElementById('mis-lista');
    if (!cont) return;
    var nb = document.getElementById('nav-mios');
    if (nb) nb.textContent = String(cacheMios.length);

    if (cacheMios.length === 0) {
        cont.innerHTML = '<div class="vacio">Todavía no has radicado proyectos. Envía uno desde la calculadora.</div>';
        return;
    }

    cont.innerHTML = cacheMios.map(function (p) {
        return '<article class="mcard ' + p.estado + '"><div class="pinfo">'
            + '<div class="pfolio">' + escapeHtml(p.id) + ' · <span class="ptag ' + p.estado + '">' + escapeHtml(p.estado) + '</span></div>'
            + '<div class="pnombre">' + escapeHtml((p.proyecto && p.proyecto.nombre) || '(sin nombre)') + '</div>'
            + '<div class="pmeta">' + escapeHtml(fmtFecha(p.fecha)) + ' · <b>' + ((p.totales && p.totales.numEquipos) || 0) + '</b> equipos · <b>' + (((p.totales && p.totales.energiaDiariaKWh) || 0).toFixed(2)) + '</b> kWh/día</div>'
            + (p.comentarioAdmin ? '<div class="pmeta"><b>Observación:</b> ' + escapeHtml(p.comentarioAdmin) + '</div>' : '')
            + '</div><div class="pacciones">'
            + '<button type="button" class="btn btn-primary btn-sm" onclick="descargarComprobante(\'' + escapeHtml(p.id) + '\')">Comprobante PDF</button>'
            + '<button type="button" class="btn btn-ghost btn-sm" onclick="verDetalle(\'' + escapeHtml(p.id) + '\')">Ver</button>'
            + '</div></article>';
    }).join('');
}

// ============ ADMIN ============
function renderAdmin() {
    var lista = cacheProyectos;
    document.getElementById('s-total').textContent = lista.length;
    document.getElementById('s-pend').textContent = lista.filter(function (p) { return p.estado === 'pendiente'; }).length;
    document.getElementById('s-apro').textContent = lista.filter(function (p) { return p.estado === 'aprobado'; }).length;
    document.getElementById('s-kwh').textContent = lista.reduce(function (a, p) { return a + ((p.totales && p.totales.energiaDiariaKWh) || 0); }, 0).toFixed(2);
    document.getElementById('nav-pend').textContent = lista.filter(function (p) { return p.estado === 'pendiente'; }).length;

    var cont = document.getElementById('a-lista');
    var q = document.getElementById('a-buscar').value.trim().toLowerCase();
    var f = document.getElementById('a-filtro').value;

    var filtrada = lista;
    if (f) filtrada = filtrada.filter(function (p) { return p.estado === f; });
    if (q) {
        filtrada = filtrada.filter(function (p) {
            var pr = p.proyecto || {};
            return (p.id || '').toLowerCase().indexOf(q) >= 0 ||
                (pr.nombre || '').toLowerCase().indexOf(q) >= 0 ||
                (pr.cliente || '').toLowerCase().indexOf(q) >= 0 ||
                (pr.ubicacion || '').toLowerCase().indexOf(q) >= 0 ||
                (pr.municipio || '').toLowerCase().indexOf(q) >= 0 ||
                (pr.estadoV || '').toLowerCase().indexOf(q) >= 0 ||
                (pr.sector || '').toLowerCase().indexOf(q) >= 0;
        });
    }

    if (filtrada.length === 0) {
        cont.innerHTML = '<div class="vacio">No hay proyectos que coincidan.</div>';
        return;
    }

    cont.innerHTML = filtrada.map(function (p) {
        return '<article class="pcard ' + p.estado + '"><div class="pinfo">'
            + '<div class="pfolio">' + escapeHtml(p.id) + ' · <span class="ptag ' + p.estado + '">' + escapeHtml(p.estado) + '</span></div>'
            + '<div class="pnombre">' + escapeHtml((p.proyecto && p.proyecto.nombre) || '(sin nombre)') + '</div>'
            + '<div class="pmeta">' + escapeHtml((p.proyecto && p.proyecto.cliente) || '-') + ' · ' + escapeHtml(direccionDe(p.proyecto) || 'sin ubicación') + '</div>'
            + '<div class="pmeta">' + escapeHtml(fmtFecha(p.fecha)) + ' · <b>' + ((p.totales && p.totales.numEquipos) || 0) + '</b> equipos · <b>' + (((p.totales && p.totales.energiaDiariaKWh) || 0).toFixed(2)) + '</b> kWh/día · <b>' + (((p.dimensionamiento && p.dimensionamiento.potenciaNecesariaKW) || 0).toFixed(2)) + '</b> kW</div>'
            + '</div><div class="pacciones">'
            + '<button type="button" class="btn btn-ghost btn-sm" onclick="verDetalle(\'' + escapeHtml(p.id) + '\')">Ver</button>'
            + '<button type="button" class="btn btn-primary btn-sm" onclick="pdfProyecto(\'' + escapeHtml(p.id) + '\')">PDF</button>'
            + '<button type="button" class="btn btn-ghost btn-sm" onclick="resolver(\'' + escapeHtml(p.id) + '\',\'aprobado\')">Aprobar</button>'
            + '<button type="button" class="btn btn-ghost btn-sm" onclick="resolver(\'' + escapeHtml(p.id) + '\',\'rechazado\')">Rechazar</button>'
            + '<button type="button" class="btn btn-danger btn-sm" onclick="borrarProyecto(\'' + escapeHtml(p.id) + '\')">✕</button>'
            + '</div></article>';
    }).join('');
}

function renderPanelAdmin() {
    var lista = cacheProyectos;
    function set(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; }
    set('ad-total', String(lista.length));
    set('ad-pend', String(lista.filter(function (p) { return p.estado === 'pendiente'; }).length));
    set('ad-apro', String(lista.filter(function (p) { return p.estado === 'aprobado'; }).length));
    set('ad-rech', String(lista.filter(function (p) { return p.estado === 'rechazado'; }).length));
    set('ad-kwh', lista.reduce(function (a, p) { return a + ((p.totales && p.totales.energiaDiariaKWh) || 0); }, 0).toFixed(2));
    document.getElementById('nav-pend').textContent = lista.filter(function (p) { return p.estado === 'pendiente'; }).length;

    var cont = document.getElementById('ad-recientes');
    if (!cont) return;
    if (lista.length === 0) {
        cont.innerHTML = '<p class="empty">Todavía no hay proyectos recibidos.</p>';
        return;
    }
    cont.innerHTML = lista.slice(0, 5).map(function (p) {
        return '<article class="pcard ' + p.estado + '"><div class="pinfo">'
            + '<div class="pfolio">' + escapeHtml(p.id) + ' · <span class="ptag ' + p.estado + '">' + escapeHtml(p.estado) + '</span></div>'
            + '<div class="pnombre">' + escapeHtml((p.proyecto && p.proyecto.nombre) || '(sin nombre)') + '</div>'
            + '<div class="pmeta">' + escapeHtml((p.proyecto && p.proyecto.cliente) || '-') + ' · ' + (((p.totales && p.totales.energiaDiariaKWh) || 0).toFixed(2)) + ' kWh/día</div>'
            + '</div><div class="pacciones">'
            + '<button type="button" class="btn btn-ghost btn-sm" onclick="verDetalle(\'' + escapeHtml(p.id) + '\')">Ver</button>'
            + '</div></article>';
    }).join('');
}

// ============ ESTADÍSTICAS ============
function barra(etiqueta, valor, max, clase, sufijo) {
    var pct = max > 0 ? Math.max(2, (valor / max) * 100) : 0;
    return '<div class="cbar"><div class="cbar-top"><span>' + escapeHtml(etiqueta) + '</span><b>' + valor + (sufijo || '') + '</b></div>'
        + '<div class="cbar-track"><div class="cbar-fill ' + (clase || '') + '" style="width:' + pct + '%"></div></div></div>';
}

function renderEstadisticas() {
    var lista = cacheProyectos;
    var total = lista.length;

    document.getElementById('e-total').textContent = total;
    var apro = lista.filter(function (p) { return p.estado === 'aprobado'; }).length;
    document.getElementById('e-tasa').textContent = total > 0 ? Math.round((apro / total) * 100) + ' %' : '0 %';
    var kwhTotal = lista.reduce(function (a, p) { return a + ((p.totales && p.totales.energiaDiariaKWh) || 0); }, 0);
    document.getElementById('e-prom').textContent = total > 0 ? (kwhTotal / total).toFixed(2) : '0.00';

    var ubis = {};
    lista.forEach(function (p) {
        var u = (p.proyecto && p.proyecto.estadoV) || 'Sin ubicación';
        ubis[u] = (ubis[u] || 0) + 1;
    });
    document.getElementById('e-ubi').textContent = Object.keys(ubis).length;

    var meses = [];
    var ahora = new Date();
    for (var i = 5; i >= 0; i--) {
        var d = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
        meses.push({ key: d.getFullYear() + '-' + d.getMonth(), label: d.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' }), n: 0 });
    }
    var dias = [];
    for (var j = 13; j >= 0; j--) {
        var dd = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - j);
        dias.push({ key: dd.toDateString(), label: dd.getDate() + '/' + (dd.getMonth() + 1), n: 0 });
    }

    lista.forEach(function (p) {
        var f = fechaDate(p.fecha);
        var mk = f.getFullYear() + '-' + f.getMonth();
        for (var a = 0; a < meses.length; a++) { if (meses[a].key === mk) meses[a].n++; }
        var dk = f.toDateString();
        for (var b = 0; b < dias.length; b++) { if (dias[b].key === dk) dias[b].n++; }
    });

    var maxMes = Math.max.apply(null, meses.map(function (m) { return m.n; }).concat([1]));
    document.getElementById('ch-mes').innerHTML = meses.map(function (m) {
        return barra(m.label, m.n, maxMes, m.n > 0 ? '' : 'mut');
    }).join('');

    var maxDia = Math.max.apply(null, dias.map(function (x) { return x.n; }).concat([1]));
    document.getElementById('ch-dia').innerHTML = dias.map(function (x) {
        return barra(x.label, x.n, maxDia, x.n > 0 ? 'ok' : 'mut');
    }).join('');

    var est = [
        { k: 'pendiente', l: 'Pendientes', c: 'warn' },
        { k: 'aprobado', l: 'Aprobados', c: 'ok' },
        { k: 'rechazado', l: 'Rechazados', c: 'bad' }
    ];
    document.getElementById('ch-estado').innerHTML = est.map(function (e) {
        var n = lista.filter(function (p) { return p.estado === e.k; }).length;
        var pct = total > 0 ? Math.round((n / total) * 100) : 0;
        return barra(e.l, pct, 100, e.c, ' %');
    }).join('');

    var porUbi = {};
    lista.forEach(function (p) {
        var u = (p.proyecto && p.proyecto.estadoV) || 'Sin ubicación';
        porUbi[u] = (porUbi[u] || 0) + ((p.totales && p.totales.energiaDiariaKWh) || 0);
    });
    var arrUbi = Object.keys(porUbi).map(function (u) { return { u: u, v: porUbi[u] }; })
        .sort(function (a, b) { return b.v - a.v; }).slice(0, 8);
    var maxUbi = Math.max.apply(null, arrUbi.map(function (x) { return x.v; }).concat([0.001]));
    document.getElementById('ch-ubi').innerHTML = arrUbi.length
        ? arrUbi.map(function (x) { return barra(x.u, x.v.toFixed(2), maxUbi, 'ok', ' kWh'); }).join('')
        : '<p class="empty">Sin datos.</p>';

    var eq = {};
    lista.forEach(function (p) {
        (p.cargas || []).forEach(function (c) {
            eq[c.nombre] = (eq[c.nombre] || 0) + (c.cant || 1);
        });
    });
    var arrEq = Object.keys(eq).map(function (k) { return { k: k, v: eq[k] }; })
        .sort(function (a, b) { return b.v - a.v; }).slice(0, 8);
    var maxEq = Math.max.apply(null, arrEq.map(function (x) { return x.v; }).concat([1]));
    document.getElementById('ch-equipos').innerHTML = arrEq.length
        ? arrEq.map(function (x) { return barra(x.k, x.v, maxEq, ''); }).join('')
        : '<p class="empty">Sin datos.</p>';
}

function resolver(id, nuevo) {
    var comentario = '';
    var campo = document.getElementById('am-comentario');
    if (campo && detalleActual && detalleActual.id === id) {
        comentario = campo.value.trim();
    } else {
        var previo = proyectoPorFolio(id);
        comentario = (previo && previo.comentarioAdmin) || '';
    }
    fbCambiarEstado(id, nuevo, comentario).then(function () {
        mostrarToast('Caso ' + id + ' marcado como ' + nuevo);
        cerrarDetalle();
    }).catch(function () { mostrarToast('No se pudo actualizar', true); });
}

function cambiarEstado(id, nuevo) {
    fbCambiarEstado(id, nuevo, '').then(function () {
        mostrarToast('Estado actualizado: ' + nuevo);
    }).catch(function () { mostrarToast('No se pudo actualizar', true); });
}

function borrarProyecto(id) {
    if (!confirm('¿Eliminar el proyecto ' + id + '?')) return;
    fbBorrarProyecto(id).then(function () {
        mostrarToast('Proyecto eliminado');
    }).catch(function () { mostrarToast('No se pudo eliminar', true); });
}

function verDetalle(id) {
    var p = proyectoPorFolio(id);
    if (!p) {
        fbTraerProyecto(id).then(function (d) {
            if (d) { detalleActual = d; pintarDetalle(d); }
        });
        return;
    }
    detalleActual = p;
    pintarDetalle(p);
}

function pintarDetalle(p) {
    var cargas = (p.cargas || []).map(function (c) {
        return '<tr><td>' + escapeHtml(c.nombre) + '</td><td>' + c.cant + '</td><td>' + c.pot + '</td><td>' + c.horas + '</td><td>' + (((c.cant * c.pot * c.horas * c.dias / 7) / 1000).toFixed(2)) + '</td></tr>';
    }).join('');

    var coord = '';
    if (p.proyecto && p.proyecto.lat != null && p.proyecto.lng != null) {
        coord = '<div><span>Coordenadas</span><b><a href="https://www.google.com/maps?q=' + p.proyecto.lat + ',' + p.proyecto.lng + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(etiquetaCoord(p.proyecto.lat, p.proyecto.lng)) + '</a></b></div>';
    }

    document.getElementById('am-titulo').textContent = p.id + ' · ' + ((p.proyecto && p.proyecto.nombre) || '');
    document.getElementById('am-body').innerHTML =
        '<div class="dsec"><h4>Cliente</h4><div class="dgrid">'
        + '<div><span>Nombre</span><b>' + escapeHtml((p.proyecto && p.proyecto.cliente) || '-') + '</b></div>'
        + '<div><span>Teléfono</span><b>' + escapeHtml((p.proyecto && p.proyecto.telefono) || '-') + '</b></div>'
        + '<div><span>Email</span><b>' + escapeHtml((p.proyecto && p.proyecto.email) || '-') + '</b></div>'
        + '<div><span>Estado</span><b>' + escapeHtml((p.proyecto && p.proyecto.estadoV) || '-') + '</b></div>'
        + '<div><span>Municipio</span><b>' + escapeHtml((p.proyecto && p.proyecto.municipio) || '-') + '</b></div>'
        + '<div><span>Sector</span><b>' + escapeHtml((p.proyecto && p.proyecto.sector) || '-') + '</b></div>'
        + '<div><span>Calle</span><b>' + escapeHtml((p.proyecto && p.proyecto.calle) || '-') + '</b></div>'
        + '<div><span>Referencia</span><b>' + escapeHtml((p.proyecto && p.proyecto.ubicacion) || '-') + '</b></div>'
        + coord
        + '<div><span>Tipo</span><b>' + escapeHtml((p.proyecto && p.proyecto.tipo) || '-') + '</b></div>'
        + '<div><span>Modo</span><b>' + escapeHtml((p.proyecto && p.proyecto.modo) || '-') + '</b></div>'
        + '</div></div>'
        + '<div class="dsec"><h4>Consumo</h4><div class="dgrid">'
        + '<div><span>Diario</span><b>' + (((p.totales && p.totales.energiaDiariaKWh) || 0).toFixed(2)) + ' kWh</b></div>'
        + '<div><span>Mensual</span><b>' + ((((p.totales && p.totales.energiaDiariaKWh) || 0) * 30).toFixed(2)) + ' kWh</b></div>'
        + '<div><span>Potencia</span><b>' + (((p.dimensionamiento && p.dimensionamiento.potenciaNecesariaKW) || 0).toFixed(2)) + ' kW</b></div>'
        + '<div><span>Horas de sol</span><b>' + ((p.dimensionamiento && p.dimensionamiento.horasSol) || '-') + ' h</b></div>'
        + '</div></div>'
        + '<div class="dsec"><h4>Equipos</h4><table class="dtable">'
        + '<thead><tr><th>Equipo</th><th>Cant</th><th>W</th><th>h/día</th><th>kWh/día</th></tr></thead>'
        + '<tbody>' + (cargas || '<tr><td colspan="5">Sin equipos</td></tr>') + '</tbody></table></div>'
        + ((p.proyecto && p.proyecto.notas) ? '<div class="dsec"><h4>Notas del cliente</h4><p class="muted">' + escapeHtml(p.proyecto.notas) + '</p></div>' : '')
        + (esAdmin ? '<div class="dsec"><h4>Observación técnica</h4>'
            + '<textarea id="am-comentario" rows="3" placeholder="Motivo de aprobación o rechazo (el cliente lo verá)">' + escapeHtml(p.comentarioAdmin || '') + '</textarea>'
            + '<div class="dacciones">'
            + '<button type="button" class="btn btn-primary btn-sm" onclick="resolver(\'' + escapeHtml(p.id) + '\',\'aprobado\')">Aprobar</button>'
            + '<button type="button" class="btn btn-ghost btn-sm" onclick="resolver(\'' + escapeHtml(p.id) + '\',\'rechazado\')">Rechazar</button>'
            + '</div></div>' : '');
    document.getElementById('amodal').classList.add('activo');
}

function cerrarDetalle() {
    document.getElementById('amodal').classList.remove('activo');
    detalleActual = null;
}

// ============ FICHA ============
function fichaHtml(p, esComprobante) {
    var filas = (p.cargas || []).map(function (c) {
        return '<tr><td>' + escapeHtml(c.nombre) + '</td><td>' + c.cant + '</td><td>' + c.pot + '</td><td>' + c.horas + '</td><td>' + (((c.cant * c.pot * c.horas * c.dias / 7) / 1000).toFixed(2)) + '</td></tr>';
    }).join('');

    var cabecera = esComprobante
        ? '<div class="fcomp"><strong>Comprobante de radicado</strong><span>Conserve este documento como prueba de envío ante Fundelec</span></div>'
        : '';

    var sello = p.estado
        ? '<div style="text-align:right;margin-bottom:10px"><span class="fstamp ' + escapeHtml(p.estado) + '">' + escapeHtml(p.estado) + '</span></div>'
        : '';

    var coord = (p.proyecto && p.proyecto.lat != null && p.proyecto.lng != null)
        ? '<div><span>Coordenadas GPS</span><b>' + escapeHtml(etiquetaCoord(p.proyecto.lat, p.proyecto.lng)) + '</b></div>'
        : '';

    return cabecera
        + '<div class="fhead"><div><h1>Levantamiento de cargas</h1><div class="fmeta">Fundelec · SFV Cliente · Folio ' + escapeHtml(p.id) + '</div></div>'
        + '<img src="assets/logo-fundelec.png" alt="Fundelec"></div>'
        + sello
        + '<div class="fgrid">'
        + '<div><span>Proyecto</span><b>' + escapeHtml((p.proyecto && p.proyecto.nombre) || '-') + '</b></div>'
        + '<div><span>Fecha</span><b>' + escapeHtml(fmtFecha(p.fecha)) + '</b></div>'
        + '<div><span>Cliente</span><b>' + escapeHtml((p.proyecto && p.proyecto.cliente) || '-') + '</b></div>'
        + '<div><span>Teléfono</span><b>' + escapeHtml((p.proyecto && p.proyecto.telefono) || '-') + '</b></div>'
        + '<div><span>Estado</span><b>' + escapeHtml((p.proyecto && p.proyecto.estadoV) || '-') + '</b></div>'
        + '<div><span>Municipio</span><b>' + escapeHtml((p.proyecto && p.proyecto.municipio) || '-') + '</b></div>'
        + '<div><span>Sector</span><b>' + escapeHtml((p.proyecto && p.proyecto.sector) || '-') + '</b></div>'
        + '<div><span>Calle / avenida</span><b>' + escapeHtml((p.proyecto && p.proyecto.calle) || '-') + '</b></div>'
        + '<div><span>Referencia</span><b>' + escapeHtml((p.proyecto && p.proyecto.ubicacion) || '-') + '</b></div>'
        + coord
        + '<div><span>Tipo de inmueble</span><b>' + escapeHtml((p.proyecto && p.proyecto.tipo) || '-') + '</b></div>'
        + '<div><span>Modo de sistema</span><b>' + escapeHtml((p.proyecto && p.proyecto.modo) || '-') + '</b></div>'
        + '<div><span>Estado del caso</span><b>' + escapeHtml(p.estado || 'borrador') + '</b></div>'
        + '</div>'
        + '<h3>Equipos registrados</h3>'
        + '<table><thead><tr><th>Equipo</th><th>Cant</th><th>Potencia (W)</th><th>Horas/día</th><th>kWh/día</th></tr></thead>'
        + '<tbody>' + (filas || '<tr><td colspan="5">Sin equipos</td></tr>') + '</tbody></table>'
        + '<h3>Resultados</h3>'
        + '<div class="fgrid">'
        + '<div><span>Consumo diario</span><b>' + (((p.totales && p.totales.energiaDiariaKWh) || 0).toFixed(2)) + ' kWh</b></div>'
        + '<div><span>Consumo mensual</span><b>' + ((((p.totales && p.totales.energiaDiariaKWh) || 0) * 30).toFixed(2)) + ' kWh</b></div>'
        + '<div><span>Potencia necesaria</span><b>' + (((p.dimensionamiento && p.dimensionamiento.potenciaNecesariaKW) || 0).toFixed(2)) + ' kW</b></div>'
        + '<div><span>Horas de sol</span><b>' + ((p.dimensionamiento && p.dimensionamiento.horasSol) || '-') + ' h</b></div>'
        + '<div><span>Paneles 550 W</span><b>' + ((p.dimensionamiento && p.dimensionamiento.paneles550W) || 0) + '</b></div>'
        + '<div><span>Batería</span><b>' + (((p.dimensionamiento && p.dimensionamiento.bateriaKWh) || 0).toFixed(1)) + ' kWh</b></div>'
        + '</div>'
        + ((p.proyecto && p.proyecto.notas) ? '<h3>Notas</h3><p style="font-size:.8rem">' + escapeHtml(p.proyecto.notas) + '</p>' : '')
        + (p.comentarioAdmin ? '<div class="fcoment"><b>Observación técnica:</b> ' + escapeHtml(p.comentarioAdmin) + '</div>' : '')
        + '<div class="ffirma"><div>Firma del cliente</div><div>Recibido · Fundelec</div></div>'
        + '<div class="fnota">Cálculo referencial generado por SFV Cliente. El dimensionamiento final debe validarlo un técnico en sitio.</div>';
}

function imprimirHtml(html) {
    document.getElementById('ficha').innerHTML = html;
    document.body.classList.add('imprimiendo');
    setTimeout(function () { window.print(); }, 150);
}

function imprimirDetalle() {
    if (!detalleActual) return;
    imprimirHtml(fichaHtml(detalleActual, false));
}

function pdfProyecto(id) {
    var p = proyectoPorFolio(id);
    if (p) { detalleActual = p; imprimirHtml(fichaHtml(p, false)); return; }
    fbTraerProyecto(id).then(function (d) { if (d) { detalleActual = d; imprimirHtml(fichaHtml(d, false)); } });
}

function descargarComprobante(folio) {
    var id = folio || ultimoFolio;
    if (!id) {
        if (cacheMios.length === 0) { mostrarToast('Todavía no tienes envíos', true); return; }
        id = cacheMios[0].id;
    }
    var p = proyectoPorFolio(id);
    if (p) { imprimirHtml(fichaHtml(p, true)); return; }
    fbTraerProyecto(id).then(function (d) {
        if (d) imprimirHtml(fichaHtml(d, true));
        else mostrarToast('No encontramos el folio ' + id, true);
    });
}

function imprimirResultados() {
    guardarProyecto();
    sincronizarPaso1(false);
    var d = dimensionar();
    var p = {
        id: ultimoFolio || 'BORRADOR',
        fecha: new Date(),
        estado: '',
        proyecto: JSON.parse(JSON.stringify(estado.proyecto)),
        cargas: JSON.parse(JSON.stringify(estado.cargas)),
        totales: { energiaDiariaKWh: d.eD },
        dimensionamiento: { horasSol: d.hs, potenciaNecesariaKW: d.potKW, paneles550W: d.paneles, bateriaKWh: d.bateria }
    };
    imprimirHtml(fichaHtml(p, false));
}

function exportarProyectos() {
    if (cacheProyectos.length === 0) { mostrarToast('No hay proyectos', true); return; }
    descargarBlobSimple(JSON.stringify(cacheProyectos, null, 2), 'proyectos_' + new Date().toISOString().slice(0, 10) + '.json');
}

// ============ ARCHIVO ============
function actualizarResumenArchivo() {
    var div = document.getElementById('resumen-archivo');
    if (!div) return;
    var eD = calcularEnergiaDiaria();
    div.innerHTML = '<h3>Resumen de lo que se descargará</h3><div class="resumen-grid">'
        + '<div><strong>Proyecto</strong>' + escapeHtml(estado.proyecto.nombre || '(sin nombre)') + '</div>'
        + '<div><strong>Cliente</strong>' + escapeHtml(estado.proyecto.cliente || '-') + '</div>'
        + '<div><strong>Ubicación</strong>' + escapeHtml(direccionDe(estado.proyecto) || '-') + '</div>'
        + '<div><strong>Equipos</strong>' + estado.cargas.length + '</div>'
        + '<div><strong>Energía diaria</strong>' + eD.toFixed(2) + ' kWh/día</div>'
        + '<div><strong>Energía mensual</strong>' + (eD * 30).toFixed(2) + ' kWh/mes</div></div>';
}

function descargarBlobSimple(contenido, nombreArchivo, mime) {
    try {
        var blob = new Blob([contenido], { type: mime || 'application/octet-stream' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = nombreArchivo;
        a.style.cssText = 'position:fixed;left:-9999px;top:0;';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 3000);
        return true;
    } catch (e) { return false; }
}

function descargar() {
    guardarProyecto();
    sincronizarPaso1(false);
    var fecha = new Date().toISOString();
    var archivo = {
        meta: { app: 'SFV Cliente', version: 'v49.0', fecha: fecha },
        proyecto: Object.assign({}, estado.proyecto, { fechaModificacion: fecha }),
        cargas: JSON.parse(JSON.stringify(estado.cargas)),
        totales: { numEquipos: estado.cargas.length, potenciaTotalW: calcularPotenciaTotal(), energiaDiariaKWh: calcularEnergiaDiaria() }
    };
    var base = (estado.proyecto.nombre || 'Proyecto').replace(/[^a-zA-Z0-9]/g, '_');
    var ok = descargarBlobSimple(JSON.stringify(archivo, null, 2), 'SFV_' + base + '_' + fecha.slice(0, 10) + '.json');
    mostrarToast(ok ? 'Archivo descargado' : 'No se pudo descargar', !ok);
}

function abrirImportar() { document.getElementById('file').click(); }

function importar(evt) {
    var f = evt.target.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function (e) {
        var data;
        try { data = JSON.parse(e.target.result); } catch (err) { mostrarToast('Archivo inválido', true); return; }
        if (!data.proyecto && !data.cargas) { mostrarToast('Sin datos', true); return; }
        if (!confirm('¿Restaurar? Se sobrescribirán los datos actuales.')) return;
        if (data.proyecto) {
            for (var k in data.proyecto) { if (data.proyecto.hasOwnProperty(k)) estado.proyecto[k] = data.proyecto[k]; }
            rellenarFormularioProyecto(estado.proyecto);
        }
        if (Array.isArray(data.cargas)) estado.cargas = JSON.parse(JSON.stringify(data.cargas));
        renderCargas();
        sincronizarPaso1();
        autoGuardar();
        actualizarResumenArchivo();
        mostrarToast('Importado');
        tab('calculadora');
    };
    r.readAsText(f);
    evt.target.value = '';
}

function descargarCSV() {
    if (estado.cargas.length === 0) { mostrarToast('Sin cargas', true); return; }
    var csv = 'Proyecto,' + (estado.proyecto.nombre || '') + '\nCliente,' + (estado.proyecto.cliente || '') + '\n';
    csv += 'Ubicacion,"' + direccionDe(estado.proyecto) + '"\n\n';
    csv += 'Nombre,Cantidad,Potencia(W),Horas/dia,Dias/semana,kWh/dia\n';
    var tE = 0;
    estado.cargas.forEach(function (c) {
        var e = c.cant * c.pot * c.horas * c.dias / 7 / 1000;
        tE += e;
        csv += '"' + (c.nombre || '').replace(/"/g, '""') + '",' + c.cant + ',' + c.pot + ',' + c.horas + ',' + c.dias + ',' + e.toFixed(2) + '\n';
    });
    csv += '\nTOTAL,,,,,' + tE.toFixed(2) + '\n';
    descargarBlobSimple(csv, 'Cargas_' + new Date().toISOString().slice(0, 10) + '.csv', 'text/csv;charset=utf-8');
    mostrarToast('CSV descargado');
}

function copiarFallback(texto) {
    var ta = document.createElement('textarea');
    ta.value = texto;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    mostrarToast(ok ? 'Copiado' : 'No se pudo copiar', !ok);
}

function nuevoProyecto() {
    if (!confirm('¿Nuevo proyecto? Se borran los datos actuales.')) return;
    try { localStorage.removeItem(CONFIG.ESTADO_KEY); } catch (e) {}
    estado = estadoInicial();
    ultimoFolio = null;
    rellenarFormularioProyecto(estado.proyecto);
    renderCargas();
    sincronizarPaso1();
    actualizarResumenArchivo();
    var eo = document.getElementById('envio-ok');
    if (eo) eo.style.display = 'none';
    mostrarToast('Proyecto nuevo');
    tab('calculadora');
    irPaso(1);
}

// ============ EVENTOS ============
document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var pickViv = e.target.closest('#pick-vivienda .pick');
    if (!pickViv) return;
    estado.proyecto.tipo = pickViv.dataset.val;
    document.querySelectorAll('#pick-vivienda .pick').forEach(function (b) { b.classList.remove('sel'); });
    pickViv.classList.add('sel');
    document.getElementById('p-tipo').value = estado.proyecto.tipo;
    autoGuardar();
});

document.addEventListener('input', function (e) {
    if (e.target.id === 'w-nombre') { estado.proyecto.nombre = e.target.value.trim(); programarGuardado(); }
    if (e.target.id === 'w-ubicacion') { estado.proyecto.ubicacion = e.target.value.trim(); programarGuardado(); }
});

document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    cerrarLoginAdmin();
    cerrarDetalle();
    cerrarConsulta();
    cerrarSidebar();
    cerrarMapa();
    cerrarMascotaPortal();
});

window.addEventListener('resize', function () { if (window.innerWidth > 820) cerrarSidebar(); });

window.addEventListener('afterprint', function () {
    document.body.classList.remove('imprimiendo');
    document.getElementById('ficha').innerHTML = '';
});

window.addEventListener('error', function (ev) {
    if (!ev.filename || ev.filename.indexOf(location.origin) !== 0) return;
    if (/window\.__firefox__/i.test(ev.message || '')) return;
    var b = document.getElementById('js-error');
    if (!b) {
        b = document.createElement('div');
        b.id = 'js-error';
        b.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:999999;background:#D64550;color:#fff;font:12px/1.4 monospace;padding:8px 12px';
        document.body.appendChild(b);
    }
    b.textContent = 'Error JS: ' + ev.message;
});

document.addEventListener('DOMContentLoaded', function () {
    pintarEstados();
    animarPortada();
    logArchivo('Sistema listo.', 'info');
    var eo = document.getElementById('envio-ok');
    if (eo) eo.style.display = 'none';

    var vistoPortal = null;
    try { vistoPortal = sessionStorage.getItem('tury-portal-visto'); } catch (e) {}
    if (!vistoPortal && window.innerWidth > 560) {
        setTimeout(function () { abrirMascotaPortal(); }, 1600);
    }

    FB_ONLINE = (typeof fbInit === 'function') ? fbInit() : false;
    if (!FB_ONLINE) {
        mostrarToast('Sin conexión con Firebase: modo local', true);
        return;
    }
    if (typeof fbAnonimo === 'function') {
        fbAnonimo().then(function () { logArchivo('Sesión anónima lista', 'ok'); })
            .catch(function (e) { console.error(e); logArchivo('No se pudo iniciar sesión anónima', 'err'); });
    }
});

/* ===== Asistente · bienvenida en el portal ===== */
function abrirMascotaPortal() {
    var m = document.getElementById('mascota-portal');
    if (!m) return;
    m.classList.add('abierta');
    var b = m.querySelector('.mascota-bot');
    if (b) b.setAttribute('aria-expanded', 'true');
}

function cerrarMascotaPortal() {
    var m = document.getElementById('mascota-portal');
    if (!m) return;
    m.classList.remove('abierta');
    var b = m.querySelector('.mascota-bot');
    if (b) b.setAttribute('aria-expanded', 'false');
    try { sessionStorage.setItem('tury-portal-visto', '1'); } catch (e) {}
}

function alternarMascotaPortal() {
    var m = document.getElementById('mascota-portal');
    if (!m) return;
    if (m.classList.contains('abierta')) cerrarMascotaPortal();
    else abrirMascotaPortal();
}

/* ===== Asistente · guion del cliente ===== */
var TURY = { abierto: false, tema: 'inicio', timer: null };

var TURY_TEMAS = {
    inicio: {
        titulo: 'Soy tu asistente',
        texto: 'Te explico qué es SFV y te acompaño paso a paso. ¿Por dónde empezamos?',
        chips: [
            { t: '¿Qué es SFV?', k: 'que_es' },
            { t: '¿Cómo funciona?', k: 'como' },
            { t: '¿Qué recibo?', k: 'recibo' },
            { t: '¿Y mis datos?', k: 'datos' }
        ]
    },
    que_es: {
        titulo: 'SFV = sistema fotovoltaico',
        texto: 'SFV Cliente es la herramienta de Fundelec para <b>medir el consumo real</b> de un inmueble y calcular el sistema solar que lo cubre: paneles, baterías, inversor y regulador. Sin cuentas a mano y con respaldo técnico.',
        chips: [
            { t: 'Ver los 3 pasos', k: 'como' },
            { t: '¿Cuánto cuesta usar?', k: 'costo' },
            { t: 'Ir a mi proyecto', ir: 'proyecto' }
        ]
    },
    como: {
        titulo: 'Tres pasos, cinco minutos',
        texto: '1) Describes el inmueble y su ubicación. 2) Tocas los equipos y ajustas potencia, horas y cantidad. 3) Recibes el dimensionamiento y lo envías. Nosotros revisamos en sitio antes de cualquier instalación.',
        chips: [
            { t: '¿Qué recibo?', k: 'recibo' },
            { t: '¿Qué necesito tener?', k: 'requisitos' },
            { t: 'Empezar el paso 1', ir: 'proyecto' }
        ]
    },
    recibo: {
        titulo: 'Folio, comprobante y respuesta',
        texto: 'Al enviar obtienes un <b>folio de control</b> y un comprobante PDF. Con esos dos datos consultas el estado cuando quieras y el equipo técnico deja su observación: aprobado, rechazado o en revisión.',
        chips: [
            { t: 'Consultar un estado', ir: 'mis' },
            { t: '¿Es gratis?', k: 'costo' },
            { t: 'Empezar', ir: 'calculadora' }
        ]
    },
    costo: {
        titulo: 'Usar la plataforma no cuesta',
        texto: 'El levantamiento y el cálculo son gratuitos y sin crear cuenta. El costo estimado que ves en el panel es solo la <b>referencia de tu factura eléctrica</b> con la tarifa que indiques, no un cobro de Fundelec.',
        chips: [
            { t: 'Ajustar mi tarifa', ir: 'proyecto' },
            { t: 'Volver', k: 'inicio' }
        ]
    },
    requisitos: {
        titulo: 'Solo necesitas dos cosas',
        texto: 'El nombre del proyecto y el nombre del cliente. La ubicación y el GPS ayudan a que el técnico llegue, pero puedes completarlos después. Si el GPS falla, usa «Ubicar en el mapa».',
        chips: [
            { t: 'Ir a los datos', ir: 'proyecto' },
            { t: 'Abrir el mapa', k: 'mapa' }
        ]
    },
    mapa: {
        titulo: 'Ubicar sin GPS',
        texto: 'En «Datos del proyecto» toca <b>Ubicar en el mapa</b>, busca el sector y arrastra el marcador al punto exacto. Se guardan las coordenadas y la dirección aproximada.',
        chips: [
            { t: 'Entendido, ir', ir: 'proyecto' },
            { t: 'Volver', k: 'inicio' }
        ]
    },
    datos: {
        titulo: 'Tus datos son tuyos',
        texto: 'El borrador vive en este navegador y solo se envía cuando pulsas <b>Enviar proyecto</b>. Llega cifrado al panel técnico de Fundelec y puedes borrarlo con «Nuevo proyecto» o «Volver al inicio».',
        chips: [
            { t: '¿Qué recibo al enviar?', k: 'recibo' },
            { t: 'Volver', k: 'inicio' }
        ]
    },
    paso2: {
        titulo: 'Paso 2: tus equipos',
        texto: 'Toca cada equipo que uses. Ajusta la potencia en vatios y las horas reales al día; el cálculo se actualiza solo. Si un equipo no está en la lista, usa la potencia de su etiqueta.',
        chips: [
            { t: 'Ver resultados', k: 'paso3' },
            { t: '¿Qué recibo?', k: 'recibo' }
        ]
    },
    paso3: {
        titulo: 'Paso 3: resultados',
        texto: 'Arriba ves consumo, paneles, inversor y batería sugeridos. Revísalos y pulsa <b>Enviar proyecto</b> para que un técnico lo valide. Puedes descargar el PDF antes de enviar.',
        chips: [
            { t: '¿Cómo envío?', k: 'recibo' },
            { t: 'Volver al inicio', k: 'inicio' }
        ]
    },
    enviado: {
        titulo: 'Proyecto radicado',
        texto: 'Quedó registrado con folio. Descarga el comprobante y guárdalo: con el nombre del proyecto y ese código consultas el estado cuando quieras.',
        chips: [
            { t: 'Ver mis envíos', ir: 'mis' },
            { t: 'Cargar otro proyecto', ir: 'calculadora' }
        ]
    }
};

/* ===== Asistente · guion del administrador ===== */
var TURY_TEMAS_ADMIN = {
    inicio: {
        titulo: 'Asistente técnico',
        texto: function () {
            var pend = cacheProyectos.filter(function (p) { return p.estado === 'pendiente'; }).length;
            var kwh = cacheProyectos.reduce(function (a, p) { return a + ((p.totales && p.totales.energiaDiariaKWh) || 0); }, 0);
            if (!cacheProyectos.length) {
                return 'Panel técnico · Fundelec. No se registran levantamientos en cola. Cuando ingrese una nueva solicitud, podrá auditarla desde Proyectos.';
            }
            return 'Panel técnico · Fundelec. Cartera actual: <b>' + cacheProyectos.length + '</b> expediente(s), <b>' + pend + '</b> pendiente(s) de dictamen y <b>' + kwh.toFixed(2) + ' kWh/día</b> de demanda acumulada.';
        },
        chips: [
            { t: 'Cola de revisión', k: 'casos' },
            { t: 'Indicadores', ir: 'estadisticas' },
            { t: 'Protocolo de revisión', k: 'revision' },
            { t: 'Criterios de prioridad', k: 'prioridades' }
        ],
        cta: 'Abrir proyectos',
        ctaIr: 'proyectos'
    },
    casos: {
        titulo: 'Solicitudes pendientes',
        texto: function () {
            var pend = cacheProyectos.filter(function (p) { return p.estado === 'pendiente'; }).length;
            if (!pend) return 'Sin expedientes pendientes. La totalidad de los levantamientos recibidos cuenta con dictamen técnico registrado.';
            return 'Se encuentran <b>' + pend + '</b> expediente(s) en espera de evaluación. Acceda a Proyectos para validar el perfil de carga, la demanda energética y las coordenadas antes de emitir dictamen.';
        },
        chips: [
            { t: 'Ir a proyectos', ir: 'proyectos' },
            { t: 'Criterios de prioridad', k: 'prioridades' },
            { t: 'Volver', k: 'inicio' }
        ],
        cta: 'Abrir proyectos',
        ctaIr: 'proyectos'
    },
    revision: {
        titulo: 'Protocolo de evaluación técnica',
        texto: 'Verifique la consistencia de potencias nominales, factores de uso y horas diarias frente al levantamiento en sitio; confirme la geolocalización y documente el dictamen técnico antes de aprobar o rechazar. La observación emitida quedará reflejada en el comprobante del solicitante.',
        chips: [
            { t: 'Ir a proyectos', ir: 'proyectos' },
            { t: 'Volver', k: 'inicio' }
        ],
        cta: 'Abrir proyectos',
        ctaIr: 'proyectos'
    },
    prioridades: {
        titulo: 'Criterios de priorización',
        texto: 'Se recomienda atender primero los expedientes pendientes con mayor demanda energética diaria (kWh/día), por su mayor impacto en dimensionamiento de generación, almacenamiento y protecciones. Los casos dictaminados requieren únicamente seguimiento.',
        chips: [
            { t: 'Ver indicadores', ir: 'estadisticas' },
            { t: 'Volver', k: 'inicio' }
        ],
        cta: 'Ver indicadores',
        ctaIr: 'estadisticas'
    },
    stats: {
        titulo: 'Indicadores de gestión',
        texto: function () {
            var total = cacheProyectos.length;
            var apro = cacheProyectos.filter(function (p) { return p.estado === 'aprobado'; }).length;
            var kwh = cacheProyectos.reduce(function (a, p) { return a + ((p.totales && p.totales.energiaDiariaKWh) || 0); }, 0);
            return 'Expedientes históricos: <b>' + total + '</b>. Tasa de aprobación: <b>' + (total ? Math.round(apro / total * 100) : 0) + ' %</b>. Demanda acumulada: <b>' + kwh.toFixed(2) + ' kWh/día</b>. Los indicadores se actualizan en tiempo real.';
        },
        chips: [
            { t: 'Abrir estadísticas', ir: 'estadisticas' },
            { t: 'Volver', k: 'inicio' }
        ],
        cta: 'Abrir estadísticas',
        ctaIr: 'estadisticas'
    },
    folios: {
        titulo: 'Trazabilidad y folios',
        texto: 'Cada expediente posee un identificador único con formato SFV-AÑO-NNNN. Desde el detalle es posible generar el informe técnico o el comprobante de solicitud; el estado y el dictamen quedan almacenados en el historial del caso.',
        chips: [
            { t: 'Ir a proyectos', ir: 'proyectos' },
            { t: 'Volver', k: 'inicio' }
        ],
        cta: 'Abrir proyectos',
        ctaIr: 'proyectos'
    }
};

function temasTury() { return esAdmin ? TURY_TEMAS_ADMIN : TURY_TEMAS; }

function turyPintar(clave) {
    var set = temasTury();
    var t = set[clave] || set.inicio;
    if (!t) return;
    if (!set[clave]) clave = 'inicio';
    TURY.tema = clave;
    var mEl = document.getElementById('mascota');
    if (mEl) mEl.classList.remove('chateando');
    var tit = document.getElementById('mg-title');
    var txt = document.getElementById('mascota-txt');
    var chips = document.getElementById('mg-chips');
    var volver = document.getElementById('mg-volver');
    var cta = document.getElementById('mascota-cta');
    var tag = document.querySelector('#mascota .mg-tag');
    if (tag) tag.textContent = esAdmin ? 'Asistente técnico' : 'Asistente Fundelec';
    if (tit) tit.textContent = t.titulo;
    if (txt) txt.innerHTML = typeof t.texto === 'function' ? t.texto() : t.texto;
    if (chips) chips.innerHTML = t.chips.map(function (c, i) {
        return '<button type="button" class="mg-chip' + (c.ir ? ' mg-chip-go' : '') + '" data-i="' + i + '">' + escapeHtml(c.t) + '</button>';
    }).join('');
    if (volver) volver.style.visibility = clave === 'inicio' ? 'hidden' : 'visible';
    if (cta) {
        cta.textContent = t.cta || (clave === 'paso2' ? 'Ir a resultados'
            : (clave === 'paso3' ? 'Enviar' : (esAdmin ? 'Ver proyectos' : 'Empezar')));
    }
}

function abrirMascota(silencioso) {
    var m = document.getElementById('mascota');
    var b = document.getElementById('mascota-bot');
    if (!m) return;
    if (!silencioso) turyPintar(TURY.tema);
    m.classList.add('abierta');
    if (b) b.setAttribute('aria-expanded', 'true');
    TURY.abierto = true;
    clearTimeout(TURY.timer);
    var chatBox = document.getElementById('mg-chat');
    if (!chatBox || chatBox.children.length === 0) {
        TURY.timer = setTimeout(cerrarMascota, 16000);
    }
}

function cerrarMascota() {
    var m = document.getElementById('mascota');
    var b = document.getElementById('mascota-bot');
    if (!m) return;
    m.classList.remove('abierta');
    if (b) b.setAttribute('aria-expanded', 'false');
    TURY.abierto = false;
    clearTimeout(TURY.timer);
    try { sessionStorage.setItem('tury-visto', '1'); } catch (e) {}
}

function alternarMascota() {
    if (TURY.abierto) cerrarMascota(); else abrirMascota();
}

function turyAbrir(clave) {
    turyPintar(clave || 'inicio');
    abrirMascota(true);
}

function turyCta() {
    var t = temasTury()[TURY.tema] || {};
    if (t.ctaIr) { cerrarMascota(); tab(t.ctaIr); return; }
    if (TURY.tema === 'paso2') { cerrarMascota(); irPaso(3); return; }
    if (TURY.tema === 'paso3') { cerrarMascota(); enviarProyecto(); return; }
    cerrarMascota();
    tab(esAdmin ? 'proyectos' : 'proyecto');
}

document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.mg-chip') : null;
    if (!b) return;
    var tema = temasTury()[TURY.tema];
    var c = tema && tema.chips[Number(b.dataset.i)];
    if (!c) return;
    if (c.ir) { cerrarMascota(); tab(c.ir); return; }
    turyPintar(c.k);
});

function saludoTury() {
    var h = new Date().getHours();
    if (h < 12) return 'Buenos días';
    if (h < 19) return 'Buenas tardes';
    return 'Buenas noches';
}

/* Bienvenida del panel */
function mostrarBienvenida() {
    var b = document.getElementById('bienvenida');
    if (!b) return;
    var tit = document.getElementById('bw-titulo');
    var txt = document.getElementById('bw-texto');
    if (tit) tit.textContent = saludoTury() + ' · Bienvenidos a SFV de Fundelec';
    if (txt) {
        txt.textContent = estado.proyecto.nombre
            ? 'Retomamos «' + estado.proyecto.nombre + '». Revisa tus equipos y envía el levantamiento cuando esté completo.'
            : 'Aquí medimos el consumo real de tu inmueble y calculamos el sistema solar que lo cubre: paneles, baterías e inversor. Son tres pasos y todo queda con folio ante el equipo técnico.';
    }
    b.style.display = 'flex';
}

function cerrarBienvenida() {
    var b = document.getElementById('bienvenida');
    if (b) b.style.display = 'none';
    try { localStorage.setItem('sfv_bienvenida_v45', '1'); } catch (e) {}
}

/* Avisos contextuales */
function turySugerir(clave) {
    if (!temasTury()[clave]) { turyPintar('inicio'); }
    else turyPintar(clave);
    abrirMascota(true);
}

var _irPaso = irPaso;
irPaso = function (n) {
    _irPaso(n);
    if (esAdmin) return;
    if (pasoActual === 2 && estado.cargas.length === 0) turySugerir('paso2');
    if (pasoActual === 3) turySugerir('paso3');
};
window.irPaso = irPaso;

var _enviarProyecto = enviarProyecto;
enviarProyecto = function () {
    var previo = ultimoFolio;
    var t0 = Date.now();
    _enviarProyecto();
    var iv = setInterval(function () {
        if (ultimoFolio && ultimoFolio !== previo) { clearInterval(iv); turySugerir('enviado'); }
        else if (Date.now() - t0 > 20000) clearInterval(iv);
    }, 400);
};
window.enviarProyecto = enviarProyecto;

var _entrarCliente = entrarCliente;
entrarCliente = function () {
    cerrarMascotaPortal();
    _entrarCliente();
    var visto = null;
    try { visto = localStorage.getItem('sfv_bienvenida_v45'); } catch (e) {}
    if (!visto) mostrarBienvenida();
    setTimeout(function () {
        if (TURY.abierto) return;
        turyPintar('inicio');
        abrirMascota(true);
    }, 2200);
};
window.entrarCliente = entrarCliente;

// exposición global
window.tab = tab;
window.siguienteDesdeProyecto = siguienteDesdeProyecto;
window.alternarSidebar = alternarSidebar;
window.abrirSidebar = abrirSidebar;
window.cerrarSidebar = cerrarSidebar;
window.guardarProyecto = guardarProyecto;
window.cambiarEstadoSel = cambiarEstadoSel;
window.pasoSiguiente = pasoSiguiente;
window.pasoAnterior = pasoAnterior;
window.usarUbicacionGPS = usarUbicacionGPS;
window.borrarCoordenadas = borrarCoordenadas;
window.abrirMapa = abrirMapa;
window.cerrarMapa = cerrarMapa;
window.buscarLugar = buscarLugar;
window.usarPuntoMapa = usarPuntoMapa;
window.agregarEquipo = agregarEquipo;
window.agregarEquipoPersonalizado = agregarEquipoPersonalizado;
window.setCarga = setCarga;
window.eliminarCarga = eliminarCarga;
window.limpiarCargas = limpiarCargas;
window.nuevoProyecto = nuevoProyecto;
window.compartir = compartir;
window.descargar = descargar;
window.abrirImportar = abrirImportar;
window.importar = importar;
window.descargarCSV = descargarCSV;
window.renderAdmin = renderAdmin;
window.cambiarEstado = cambiarEstado;
window.resolver = resolver;
window.borrarProyecto = borrarProyecto;
window.verDetalle = verDetalle;
window.cerrarDetalle = cerrarDetalle;
window.imprimirDetalle = imprimirDetalle;
window.pdfProyecto = pdfProyecto;
window.descargarComprobante = descargarComprobante;
window.imprimirResultados = imprimirResultados;
window.exportarProyectos = exportarProyectos;
window.abrirConsulta = abrirConsulta;
window.cerrarConsulta = cerrarConsulta;
window.consultarEstado = consultarEstado;
window.renderMios = renderMios;
window.renderEstadisticas = renderEstadisticas;
window.abrirLoginAdmin = abrirLoginAdmin;
window.cerrarLoginAdmin = cerrarLoginAdmin;
window.entrarAdmin = entrarAdmin;
window.volverPortal = volverPortal;
window.turyAbrir = turyAbrir;
window.turyPintar = turyPintar;
window.turyCta = turyCta;
window.alternarMascota = alternarMascota;
window.cerrarMascota = cerrarMascota;
window.mostrarBienvenida = mostrarBienvenida;
window.cerrarBienvenida = cerrarBienvenida;
window.abrirMascotaPortal = abrirMascotaPortal;
window.cerrarMascotaPortal = cerrarMascotaPortal;
window.alternarMascotaPortal = alternarMascotaPortal;

/* ============ INTEGRACIÓN ASISTENTE VIRTUAL IA (PYTHON FASTAPI) ============ */
var AI_API_URL = 'https://comunvolt.onrender.com/api/chat';
var chatHistorialIA = [];

function agregarMsgChat(texto, tipo) {
    var box = document.getElementById('mg-chat');
    if (!box) return null;
    var d = document.createElement('div');
    d.className = 'mg-msg ' + (tipo || 'bot');
    var seguro = escapeHtml(texto).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    d.innerHTML = seguro;
    box.appendChild(d);
    box.scrollTop = box.scrollHeight;
    return d;
}

function agregarTypingChat() {
    var box = document.getElementById('mg-chat');
    if (!box) return null;
    var d = document.createElement('div');
    d.className = 'mg-msg bot mg-typing';
    d.setAttribute('aria-label', 'Escribiendo');
    d.innerHTML = '<span></span><span></span><span></span>';
    box.appendChild(d);
    box.scrollTop = box.scrollHeight;
    return d;
}

function escribirTextoGradual(texto, tipo) {
    var sinAnim = false;
    try { sinAnim = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (sinAnim || !texto || texto.length < 4) return agregarMsgChat(texto, tipo);

    var box = document.getElementById('mg-chat');
    if (!box) return null;
    var d = document.createElement('div');
    d.className = 'mg-msg ' + (tipo || 'bot');
    box.appendChild(d);

    var total = texto.length;
    var paso = Math.max(2, Math.ceil(total / 55));
    var idx = 0;

    function tick() {
        idx = Math.min(total, idx + paso);
        var parcial = texto.slice(0, idx);
        var seguro = escapeHtml(parcial).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        d.innerHTML = seguro;
        box.scrollTop = box.scrollHeight;
        if (idx < total) setTimeout(tick, 18);
    }
    tick();
    return d;
}

function resumenAdminParaIA() {
    if (!esAdmin || !Array.isArray(cacheProyectos)) return null;
    var pend = cacheProyectos.filter(function (p) { return p.estado === 'pendiente'; }).length;
    var apro = cacheProyectos.filter(function (p) { return p.estado === 'aprobado'; }).length;
    var rech = cacheProyectos.filter(function (p) { return p.estado === 'rechazado'; }).length;
    var kwh = cacheProyectos.reduce(function (a, p) { return a + ((p.totales && p.totales.energiaDiariaKWh) || 0); }, 0);
    return {
        total: cacheProyectos.length,
        pendientes: pend,
        aprobados: apro,
        rechazados: rech,
        kwhDiaTotal: Number(kwh.toFixed(2))
    };
}

async function enviarChatIA() {
    var input = document.getElementById('mg-input');
    var btn = document.getElementById('mg-send');
    if (!input || !btn) return;
    var mensaje = input.value.trim();
    if (!mensaje) return;

    clearTimeout(TURY.timer);
    var mChat = document.getElementById('mascota');
    if (mChat) {
        mChat.classList.add('chateando');
        mChat.classList.add('pensando');
    }
    agregarMsgChat(mensaje, 'user');
    input.value = '';
    btn.disabled = true;
    var pensando = agregarTypingChat();

    try {
        var r = await fetch(AI_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                mensaje: mensaje,
                modo_admin: !!esAdmin,
                proyecto: estado.proyecto || {},
                cargas: estado.cargas || [],
                resumen_admin: resumenAdminParaIA(),
                historial: chatHistorialIA.slice(-8)
            })
        });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        var data = await r.json();
        if (pensando) pensando.remove();

        var textoResp = data.respuesta || 'Listo.';
        escribirTextoGradual(textoResp, 'bot');
        chatHistorialIA.push({ role: 'user', text: mensaje });
        chatHistorialIA.push({ role: 'assistant', text: textoResp });
        if (chatHistorialIA.length > 16) chatHistorialIA = chatHistorialIA.slice(-16);

        if (data.navegar_a && typeof tab === 'function') {
         var destino = String(data.navegar_a).trim().toLowerCase();
         var permitidas = esAdmin
             ? ['panel', 'proyectos', 'estadisticas']
             : ['panel', 'proyecto', 'calculadora', 'mis', 'archivo'];
         if (permitidas.indexOf(destino) !== -1) {
             tab(destino);
             var nombresSeccion = {
                 panel: 'Panel',
                 proyecto: 'Ingresar Datos del Usuario',
                 calculadora: 'Calculadora',
                 mis: 'Mis envíos',
                 archivo: 'Archivo',
                 proyectos: 'Proyectos',
                 estadisticas: 'Estadísticas'
             };
             agregarMsgChat('↪ Te llevé a ' + (nombresSeccion[destino] || destino), 'sys');
         }
     }

        if (!esAdmin && Array.isArray(data.agregar_cargas) && data.agregar_cargas.length > 0) {
            data.agregar_cargas.forEach(function (eq) {
                estado.cargas.push({
                    cat: eq.cat || 'otro',
                    nombre: eq.nombre || 'Equipo',
                    cant: Math.max(1, Number(eq.cant) || 1),
                    pot: Math.max(1, Number(eq.pot) || 100),
                    horas: Math.min(24, Math.max(1, Number(eq.horas) || 2)),
                    dias: Math.min(7, Math.max(1, Number(eq.dias) || 7))
                });
            });
            renderCargas();
            autoGuardar();
            actualizarResumenArchivo();
            renderDashboard();
            agregarMsgChat('✓ Agregué ' + data.agregar_cargas.length + ' equipo(s) a tu calculadora', 'sys');
            mostrarToast('El asistente virtual agregó ' + data.agregar_cargas.length + ' equipo(s)');
        }
    } catch (e) {
        if (pensando) pensando.remove();
        agregarMsgChat('El asistente se está iniciando o no hay conexión en este momento. Intenta de nuevo en unos segundos.', 'bot');
    } finally {
        btn.disabled = false;
        if (mChat) mChat.classList.remove('pensando');
        clearTimeout(TURY.timer);
    }
}
window.enviarChatIA = enviarChatIA;
