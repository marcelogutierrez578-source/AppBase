let obras = JSON.parse(localStorage.getItem('museo_datos')) || [];
let appConfig = JSON.parse(localStorage.getItem('museo_config')) || { nombre: "Espacio Cultural Digital", pass: "1234" };
let infoMuseo = JSON.parse(localStorage.getItem('museo_info_institucional')) || {
    direccion: "", telefono: "", whatsapp: "", maps: "", correo: "", web: "", redes: "", 
    mapaUrl: "", mapaAlt: "", horario: "", historia: ""
};
let obraActualIndex = 0;
let obrasFiltradas = [];
let sintetizador = window.speechSynthesis;
let html5QrCode;

// --- INICIALIZACIÓN ---
document.getElementById('titulo-principal').innerText = appConfig.nombre;

function navegar(id) {
    pararVoz();
    document.querySelectorAll('.pantalla').forEach(p => p.style.display = 'none');
    document.getElementById(`pantalla-${id}`).style.display = 'block';
    if (id === 'categorias') generarCategorias();
    if (id === 'rutas') generarRutas();
    if (id === 'ayuda') generarAyuda();
    if (id === 'info') mostrarInfoMuseo(); 
    if (id === 'admin') { 
        document.getElementById('conf-nombre-app').value = appConfig.nombre;
        document.getElementById('ins-dir').value = infoMuseo.direccion || "";
        document.getElementById('ins-tel').value = infoMuseo.telefono || "";
        document.getElementById('ins-wa').value = infoMuseo.whatsapp || "";
        document.getElementById('ins-horario').value = infoMuseo.horario || "";
        document.getElementById('ins-maps').value = infoMuseo.maps || "";
        document.getElementById('ins-mail').value = infoMuseo.correo || "";
        document.getElementById('ins-mapa-url').value = infoMuseo.mapaUrl || "";
        document.getElementById('ins-mapa-alt').value = infoMuseo.mapaAlt || "";
        actualizarSelectCategorias(); 
        renderizarListaGestion(); 
    }
    window.scrollTo(0,0);
}

// --- SISTEMA DE SEGURIDAD ---
function trucoAdmin() {
    if (!window.clics) window.clics = 0;
    window.clics++;
    if (window.clics === 3) {
        document.getElementById('modal-login').style.display = 'flex';
        document.getElementById('pass-input').focus();
        window.clics = 0;
    }
    setTimeout(() => window.clics = 0, 2000);
}

function verificarPass() {
    const input = document.getElementById('pass-input').value;
    if (input === appConfig.pass) {
        cerrarLogin();
        navegar('admin');
    } else {
        alert("Clave incorrecta");
        document.getElementById('pass-input').value = "";
    }
}

function cerrarLogin() {
    document.getElementById('modal-login').style.display = 'none';
    document.getElementById('pass-input').value = "";
}

function cambiarPass() {
    const nueva = document.getElementById('nueva-pass').value;
    if (nueva.length < 4) return alert("Mínimo 4 caracteres");
    appConfig.pass = nueva;
    localStorage.setItem('museo_config', JSON.stringify(appConfig));
    alert("Contraseña actualizada");
}

function actualizarNombreApp() {
    const nuevoNombre = document.getElementById('conf-nombre-app').value;
    appConfig.nombre = nuevoNombre;
    document.getElementById('titulo-principal').innerText = nuevoNombre;
    localStorage.setItem('museo_config', JSON.stringify(appConfig));
    alert("Nombre actualizado");
}

// --- ESCANEO QR ---
function abrirEscaner() {
    navegar('escaner');
    document.getElementById('reader').innerHTML = ""; 
    html5QrCode = new Html5Qrcode("reader");
    
    const config = { fps: 10, qrbox: { width: 250, height: 250 } };
    
    html5QrCode.start(
        { facingMode: "environment" }, 
        config,
        (text) => {
            html5QrCode.stop().then(() => {
                const limpiar = (t) => t.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                const busqueda = limpiar(text);
                const encontrada = obras.find(o => limpiar(o.titulo) === busqueda);
                if (encontrada) {
                    obrasFiltradas = [encontrada];
                    obraActualIndex = 0;
                    mostrarObra(0);
                    navegar('visor');
                } else { 
                    alert("No se encontró: " + text); 
                    navegar('inicio');
                }
            });
        }
    ).catch(err => {
        alert("Error de cámara: Asegúrate de usar HTTPS y dar permisos.");
        navegar('inicio');
    });
}

function cerrarEscaner() { 
    if(html5QrCode) {
        html5QrCode.stop().then(()=>navegar('inicio')).catch(()=>navegar('inicio'));
    } else {
        navegar('inicio');
    }
}

// --- VISOR Y LUPA HÍBRIDA ---
function mostrarObra(idx) {
    const o = obrasFiltradas[idx];
    obraActualIndex = idx;
    const contMedia = document.getElementById('contenedor-media-lupa');
    const contInfo = document.getElementById('contenido-obra-detallado');
    document.getElementById('indicador-pasos').innerText = `${idx + 1} / ${obrasFiltradas.length}`;

    if (o.tipo === 'video') {
        contMedia.innerHTML = `<video controls style="width:100%"><source src="assets/${o.url}"></video>`;
    } else if (o.tipo === 'audio') {
        contMedia.innerHTML = `<div class="audio-ui">🎧 <audio controls><source src="assets/${o.url}"></audio></div>`;
    } else {
        // Eventos táctiles y de mouse añadidos
        contMedia.innerHTML = `<img src="assets/${o.url}" class="img-zoom" 
            onmousemove="iniciarLupa(event)" 
            ontouchmove="iniciarLupa(event)" 
            alt="${o.alt}">`;
    }

    let fichaHtml = `<h2>${o.titulo}</h2>`;
    if (o.autor) fichaHtml += `<p class="subtitulo">${o.autor} ${o.anio ? `(${o.anio})` : ''}</p>`;
    
    let li = "";
    if (o.material) li += `<li>${o.material}</li>`;
    if (o.dimensiones) li += `<li>${o.dimensiones}</li>`;
    if (o.ubicacion) li += `<li>📍 ${o.ubicacion}</li>`;

    contInfo.innerHTML = `
        <div class="ficha-encabezado">${fichaHtml} <ul class="lista-detalles">${li}</ul></div>
        <hr>
        <div class="box-desc"><h3>📜 Información</h3><p>${o.detalle}</p></div>
        <div class="box-claro"><h3>📢 Resumen Inclusivo</h3><p>${o.claro}</p></div>
    `;
    
    document.getElementById('btn-anterior').disabled = (idx === 0);
    document.getElementById('btn-siguiente').disabled = (idx === obrasFiltradas.length - 1);
}

function iniciarLupa(e) {
    const img = e.target;
    const rect = img.getBoundingClientRect();
    
    // Soporte para touch y mouse
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    img.style.transformOrigin = `${x}% ${y}%`;
}

// --- GESTIÓN DE CATÁLOGO ---
function guardarNuevaObra(e) {
    e.preventDefault();
    const catFinal = (document.getElementById('sel-cat').value === "NUEVA") ? document.getElementById('ins-cat-nueva').value : document.getElementById('sel-cat').value;
    const nueva = {
        categoria: catFinal, titulo: document.getElementById('ins-titulo').value,
        autor: document.getElementById('ins-autor').value, anio: document.getElementById('ins-anio').value,
        material: document.getElementById('ins-material').value, dimensiones: document.getElementById('ins-dimensiones').value,
        ubicacion: document.getElementById('ins-ubicacion').value, tipo: document.getElementById('ins-tipo').value,
        url: document.getElementById('ins-url').value, detalle: document.getElementById('ins-detalle').value,
        claro: document.getElementById('ins-claro').value, alt: document.getElementById('ins-alt').value,
        ruta: document.getElementById('ins-ruta').value
    };
    obras.push(nueva);
    localStorage.setItem('museo_datos', JSON.stringify(obras));
    alert("Guardado"); e.target.reset(); navegar('admin');
}

function eliminarObra(i) { if(confirm("¿Borrar?")) { obras.splice(i, 1); localStorage.setItem('museo_datos', JSON.stringify(obras)); renderizarListaGestion(); } }

function renderizarListaGestion() {
    document.getElementById('lista-gestion-obras').innerHTML = obras.map((o, i) => `
        <div class="item-gestion"><span>${o.titulo}</span><button onclick="eliminarObra(${i})" class="btn-eliminar">Eliminar</button></div>
    `).join('') || "No hay datos";
}

function actualizarSelectCategorias() {
    const cats = [...new Set(obras.map(o => o.categoria))];
    document.getElementById('sel-cat').innerHTML = `<option value="">-- Secciones --</option><option value="NUEVA">+ Crear Nueva</option>` + cats.map(c => `<option value="${c}">${c}</option>`).join('');
}

function toggleNuevaCat() { document.getElementById('ins-cat-nueva').style.display = (document.getElementById('sel-cat').value === "NUEVA") ? "block" : "none"; }

function generarCategorias() {
    const cats = [...new Set(obras.map(o => o.categoria))];
    document.getElementById('grid-categorias').innerHTML = cats.map(c => `<div class="card-categoria" onclick="abrirSeccion('${c}')"><h3>${c}</h3></div>`).join('');
}

function abrirSeccion(c) { obrasFiltradas = obras.filter(o => o.categoria === c); obraActualIndex = 0; mostrarObra(0); navegar('visor'); }

function generarRutas() {
    const rts = [...new Set(obras.map(o => o.ruta).filter(r => r))];
    document.getElementById('lista-rutas').innerHTML = rts.map(r => `<div class="card-ruta" onclick="iniciarRuta('${r}')"><h3>📍 ${r}</h3></div>`).join('');
}

function iniciarRuta(r) { obrasFiltradas = obras.filter(o => o.ruta === r); obraActualIndex = 0; mostrarObra(0); navegar('visor'); }

function leerTexto() {
    sintetizador.cancel();
    const o = obrasFiltradas[obraActualIndex];
    const msj = new SpeechSynthesisUtterance(`${o.titulo}. ${o.claro}`);
    msj.lang = 'es-ES'; sintetizador.speak(msj);
}

function pararVoz() { sintetizador.cancel(); }
function cambiarObra(d) { obraActualIndex += d; mostrarObra(obraActualIndex); }

function exportarJSON() {
    const b = new Blob([JSON.stringify(obras)], {type:'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download="datos_guia.json"; a.click();
}

function importarJSON(input) {
    const r = new FileReader();
    r.onload = () => { obras = JSON.parse(r.result); localStorage.setItem('museo_datos', JSON.stringify(obras)); location.reload(); };
    r.readAsText(input.files[0]);
}

function generarAyuda() {
    const contenedorAyuda = document.getElementById('ayuda-lista');
    const contenidos = [
        { t: "📷 ¿Cómo escanear?", d: "Pulsa el botón de cámara y apunta al código QR de la obra para ver su información." },
        { t: "🔊 Accesibilidad de Voz", d: "En el visor de cada obra, pulsa 'Voz' para escuchar la descripción inclusiva." },
        { t: "🔍 Uso de la Lupa", d: "Mantén presionada la imagen o pasa el ratón para ampliar detalles." },
        { t: "🌓 Cambiar Colores", d: "Usa el botón de engranaje para ajustar el contraste y tamaño de letra." }
    ];
    contenedorAyuda.innerHTML = contenidos.map(item => `
        <div class="card-ayuda">
            <h3>${item.t}</h3>
            <p>${item.d}</p>
        </div>
    `).join('');
}

function abrirAjustes() { document.getElementById('modal-ajustes').style.display = 'flex'; }
function cerrarAjustes() { document.getElementById('modal-ajustes').style.display = 'none'; }

function cambiarTema(nombreTema) {
    document.body.classList.remove('tema-claro', 'tema-oscuro', 'tema-contraste', 'tema-sepia');
    document.body.classList.add(nombreTema);
    localStorage.setItem('tema_preferido', nombreTema);
}

function cambiarTamano(claseTamano) {
    document.body.classList.remove('texto-normal', 'texto-grande');
    document.body.classList.add(claseTamano);
    localStorage.setItem('tamano_preferido', claseTamano);
}

function mostrarInfoMuseo() {
    const cont = document.getElementById('contenido-info-museo');
    const enlaceWA = `https://wa.me/${infoMuseo.whatsapp}`;
    const qrWA = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(enlaceWA)}`;
    const enlaceMaps = infoMuseo.maps || "http://maps.google.com";
    const qrMaps = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(enlaceMaps)}`;

    cont.innerHTML = `
        <div class="card-info">
            <section style="text-align: center; margin-bottom: 20px;">
                <h3>🏛️ Información General</h3>
                <p><strong>Dirección:</strong> ${infoMuseo.direccion}</p>
                <p><strong>Horario:</strong> ${infoMuseo.horario || "Consultar en recepción"}</p>
            </section>
            <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin-bottom: 30px;">
                <div class="qr-box-info">
                    <img src="${qrWA}" alt="QR WhatsApp">
                    <p>💬 <strong>WhatsApp</strong></p>
                </div>
                <div class="qr-box-info">
                    <img src="${qrMaps}" alt="QR Ubicación">
                    <p>📍 <strong>Cómo llegar</strong></p>
                </div>
            </div>
            <section>
                <h3 style="text-align: center;">🗺️ Plano</h3>
                <div class="contenedor-lupa" style="height: 300px;">
                    <img src="assets/${infoMuseo.mapaUrl}" class="img-zoom" onmousemove="iniciarLupa(event)" ontouchmove="iniciarLupa(event)" alt="${infoMuseo.mapaAlt}">
                </div>
            </section>
        </div>
    `;
}

function guardarInfoInstitucional(e) {
    e.preventDefault();
    infoMuseo = {
        direccion: document.getElementById('ins-dir').value,
        horario: document.getElementById('ins-horario').value,
        telefono: document.getElementById('ins-tel').value,
        whatsapp: document.getElementById('ins-wa').value,
        maps: document.getElementById('ins-maps').value,
        correo: document.getElementById('ins-mail').value,
        mapaUrl: document.getElementById('ins-mapa-url').value,
        mapaAlt: document.getElementById('ins-mapa-alt').value
    };
    localStorage.setItem('museo_info_institucional', JSON.stringify(infoMuseo));
    alert("Información actualizada");
}

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then(reg => console.log('SW ok'))
            .catch(err => console.log('SW error', err));
    });
}

function resetDeFabrica() {
    if (confirm("⚠️ ¿Borrar todo?") && confirm("🛑 ¿Estás totalmente seguro?")) {
        localStorage.clear();
        if ('caches' in window) {
            caches.keys().then(names => { for (let name of names) caches.delete(name); });
        }
        alert("Reiniciando...");
        location.reload();
    }
}