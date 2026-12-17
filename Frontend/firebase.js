/* firebase.js · capa de datos Fundelec */

var FIREBASE_CONFIG = {
    apiKey: "AIzaSyB7ciVIl32E5NBRxwnUg_5FbXlAORablXU",
    authDomain: "sfv-fundelec.firebaseapp.com",
    projectId: "sfv-fundelec",
    storageBucket: "sfv-fundelec.firebasestorage.app",
    messagingSenderId: "12438296841",
    appId: "1:12438296841:web:b125fac906b300819e71c8"
};

var FB_LISTO = false;
var fbDb = null;
var fbAuth = null;
var fbUid = null;
var fbUnsubMios = null;
var fbUnsubAdmin = null;

function fbConfigurado() {
    return FIREBASE_CONFIG.projectId && FIREBASE_CONFIG.projectId.indexOf('PEGA') === -1 && typeof firebase !== 'undefined';
}

function fbInit() {
    if (!fbConfigurado()) return false;
    if (FB_LISTO) return true;
    firebase.initializeApp(FIREBASE_CONFIG);
    fbDb = firebase.firestore();
    fbAuth = firebase.auth();
    fbAuth.onAuthStateChanged(function (u) { fbUid = u ? u.uid : null; });
    FB_LISTO = true;
    return true;
}

function fbAnonimo() {
    if (!fbInit()) return Promise.reject(new Error('sin-config'));
    if (fbAuth.currentUser) { fbUid = fbAuth.currentUser.uid; return Promise.resolve(fbUid); }
    return fbAuth.signInAnonymously().then(function (c) { fbUid = c.user.uid; return fbUid; });
}

function fbEntrarAdmin(email, pass) {
    if (!fbInit()) return Promise.reject(new Error('sin-config'));
    return fbAuth.signInWithEmailAndPassword(email, pass).then(function (c) {
        fbUid = c.user.uid;
        return fbEsAdmin(c.user.uid).then(function (ok) {
            if (!ok) { fbAuth.signOut(); throw new Error('sin-permiso'); }
            return c.user.uid;
        });
    });
}

function fbEsAdmin(uid) {
    return fbDb.collection('admins').doc(uid).get().then(function (d) { return d.exists; });
}

function fbSalir() {
    if (fbUnsubMios) { fbUnsubMios(); fbUnsubMios = null; }
    if (fbUnsubAdmin) { fbUnsubAdmin(); fbUnsubAdmin = null; }
    if (fbAuth) { try { fbAuth.signOut(); } catch (e) {} }
}

/* Cierre de sesión que espera la respuesta del servidor.
   Se usa antes de recargar para que no quede rastro del usuario anterior. */
function fbSalirAsync() {
    if (fbUnsubMios) { try { fbUnsubMios(); } catch (e) {} fbUnsubMios = null; }
    if (fbUnsubAdmin) { try { fbUnsubAdmin(); } catch (e) {} fbUnsubAdmin = null; }
    fbUid = null;
    if (fbAuth) {
        return fbAuth.signOut().catch(function () {}).then(function () {
            try { fbAuth.setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch (e) {}
        });
    }
    return Promise.resolve();
}

function fbFolio() {
    var ref = fbDb.collection('contador').doc('folios');
    return fbDb.runTransaction(function (tx) {
        return tx.get(ref).then(function (snap) {
            var n = (snap.exists && snap.data().n) || 0;
            n += 1;
            tx.set(ref, { n: n }, { merge: true });
            return 'SFV-' + new Date().getFullYear() + '-' + String(n).padStart(4, '0');
        });
    });
}

function fbCrearProyecto(datos) {
    return fbFolio().then(function (folio) {
        var doc = {
            id: folio,
            uid: fbUid,
            fecha: firebase.firestore.FieldValue.serverTimestamp(),
            estado: 'pendiente',
            proyecto: datos.proyecto,
            cargas: datos.cargas,
            totales: datos.totales,
            dimensionamiento: datos.dimensionamiento,
            comentarioAdmin: ''
        };
        var lote = fbDb.batch();
        lote.set(fbDb.collection('proyectos').doc(folio), doc);
        lote.set(fbDb.collection('consultaPublica').doc(folio), {
            id: folio,
            uid: fbUid,
            nombre: datos.proyecto.nombre || '',
            fecha: firebase.firestore.FieldValue.serverTimestamp(),
            estado: 'pendiente'
        });
        return lote.commit().then(function () { return folio; });
    });
}

function fbMisProyectos(cb) {
    if (fbUnsubMios) { fbUnsubMios(); fbUnsubMios = null; }
    var arranque = fbUid ? Promise.resolve() : fbAnonimo();
    arranque.then(function () {
        if (!fbUid) return;
        fbUnsubMios = fbDb.collection('proyectos').where('uid', '==', fbUid)
            .onSnapshot(function (snap) {
                var arr = [];
                snap.forEach(function (d) { arr.push(d.data()); });
                arr.sort(function (a, b) { return msDe(b.fecha) - msDe(a.fecha); });
                cb(arr);
            }, function (err) {
                console.error(err);
                fbUnsubMios = null;
                setTimeout(function () { fbMisProyectos(cb); }, 1500);
            });
    }).catch(function (e) { console.error(e); });
}

function fbTodosProyectos(cb) {
    if (fbUnsubAdmin) fbUnsubAdmin();
    fbUnsubAdmin = fbDb.collection('proyectos').orderBy('fecha', 'desc')
        .onSnapshot(function (snap) {
            var arr = [];
            snap.forEach(function (d) { arr.push(d.data()); });
            cb(arr);
        }, function (err) { console.error(err); cb([]); });
}

function fbCambiarEstado(folio, estado, comentario) {
    var lote = fbDb.batch();
    lote.update(fbDb.collection('proyectos').doc(folio), {
        estado: estado,
        comentarioAdmin: comentario || '',
        fechaEstado: firebase.firestore.FieldValue.serverTimestamp()
    });
    lote.set(fbDb.collection('consultaPublica').doc(folio), { estado: estado }, { merge: true });
    return lote.commit();
}

function fbBorrarProyecto(folio) {
    var lote = fbDb.batch();
    lote.delete(fbDb.collection('proyectos').doc(folio));
    lote.delete(fbDb.collection('consultaPublica').doc(folio));
    return lote.commit();
}

function fbConsultarFolio(folio) {
    return fbDb.collection('consultaPublica').doc(folio).get()
        .then(function (d) { return d.exists ? d.data() : null; });
}

function fbBuscarProyecto(nombre, codigo) {
    function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
    function numFolio(id) { var m = String(id).match(/(\d+)$/); return m ? parseInt(m[1], 10) : -1; }
    var n = norm(nombre);
    var num = parseInt(String(codigo).replace(/\D/g, ''), 10);
    if (!n || !num) return Promise.resolve(null);

    return fbDb.collection('consultaPublica').orderBy('fecha', 'desc').limit(500).get().then(function (snap) {
        var hit = null;
        snap.forEach(function (d) {
            if (hit) return;
            var x = d.data();
            var nx = norm(x.nombre || '');
            if (numFolio(d.id) !== num) return;
            if (nx === n || nx.indexOf(n) >= 0) hit = x;
        });
        return hit;
    });
}

function fbTraerProyecto(folio) {
    return fbDb.collection('proyectos').doc(folio).get()
        .then(function (d) { return d.exists ? d.data() : null; });
}

function msDe(v) {
    if (!v) return 0;
    if (typeof v.toDate === 'function') return v.toDate().getTime();
    return new Date(v).getTime() || 0;
}  