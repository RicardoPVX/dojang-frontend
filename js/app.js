'use strict';
/* ── Sesión: lo común del portal de padres y del panel del maestro. Cada página define PAGINA ── */
const LOGOS = '<div class="entrar-logos"><img src="/assets/logo-moonmoowon.png" alt="Moon Moo Won"><img src="/assets/logo-mdk.png" alt="Moo Duk Kwan"></div>';

function pintar(conservar = true) {
  document.body.classList.toggle('sin-sesion', !SESION);
  if (SESION) PAGINA.pintar(conservar);
}
function repinta() { pintar(); PAGINA.refrescar && PAGINA.refrescar(); }

/* ── Entrar ── */
main.addEventListener('submit', (e) => { e.preventDefault(); const f = FORMS[e.target.dataset.form]; if (f) f(e.target); });

function errorEntrada(form, msg, campoId) {
  const n = form.querySelector('.err'); n.textContent = msg; n.hidden = false;
  const i = campoId && document.getElementById(campoId); if (i) { i.setAttribute('aria-invalid', 'true'); i.focus(); }
}
// Bloquea el botón, avisa si el servidor gratuito estaba dormido y muestra el error junto a su campo
async function enviarEntrada(form, texto, fn, campos = {}) {
  const btn = form.querySelector('[type=submit]'), antes = btn.textContent;
  form.querySelector('.err').hidden = true;
  form.querySelectorAll('[aria-invalid]').forEach(n => n.removeAttribute('aria-invalid'));
  btn.disabled = true; btn.textContent = texto;
  const lento = setTimeout(() => { btn.textContent = 'Despertando el servidor…'; }, 4000);
  try { await fn(); }
  catch (x) { if (form.isConnected) errorEntrada(form, x.red ? 'No hay conexión con el servidor. Intenta de nuevo.' : x.message, campos[x.data && x.data.codigo]); }
  finally { clearTimeout(lento); if (btn.isConnected) { btn.disabled = false; btn.textContent = antes; } }
}
const pedirSesion = (usuario, password) => api('/api/auth/login', { method: 'POST', body: { username: usuario === '0001' ? 'admin' : usuario, password } });   // 0001: el ID con el que entra la administración

// fija: se queda abierta en ese teléfono. Solo para padres; la de la escuela se cierra con la pestaña
function entrarCon(d, fija) {
  SESION = { token: d.token, rol: d.rol, username: d.username, nombre: d.nombre, fija: !!fija && d.rol === 'responsable' };
  guardarSesion();
  Object.assign(S, { v: 'hoy', famHijo: 0, mov: null, buscar: '', filtro: 'todos' });
  return arrancar();
}
function vCarga(msg) {
  main.innerHTML = `<div class="carga"><img src="/assets/logo-moonmoowon.png" alt=""><span id="carga-t">${esc(msg)}</span></div>`;
}
async function arrancar() {
  // Los padres y la escuela tienen páginas distintas: quien entra por la otra llega a la suya con su sesión
  if (!PAGINA.mia(SESION.rol)) { location.replace(PAGINA.otra + location.search); return; }
  // Con lo guardado en el teléfono el portal abre al instante, y se actualiza en cuanto contesta el servidor
  const copia = leeCopia();
  if (copia) { ponDatos(copia.r); D.copia = { f: copia.f }; pintar(false); }
  else { document.body.classList.add('sin-sesion'); vCarga('Preparando tu información…'); }
  // El servidor gratuito se duerme: si tarda, se explica en vez de parecer roto
  const lento = setTimeout(() => { const n = document.getElementById('carga-t'); if (n) n.textContent = 'Despertando el servidor. Puede tardar hasta un minuto…'; }, 4000);
  try {
    await cargarDatos();
    clearTimeout(lento);
    ultimaCarga = Date.now();
    pintar(!!copia);
    PAGINA.alArrancar && PAGINA.alArrancar();
    miraTelefono();
  } catch (e) {
    clearTimeout(lento);
    if (!SESION) return;   // la sesión venció y ya se mostró la entrada
    if (copia) { D.copia = { f: copia.f, fallo: true }; pintar(); return; }
    main.innerHTML = `<div class="carga"><img src="/assets/logo-moonmoowon.png" alt="" style="animation:none"><span>${esc(e.red ? 'No hay conexión con el servidor.' : e.message)}</span><button class="btn btn-1" data-act="reintentar">Reintentar</button></div>`;
  }
}
ACC.reintentar = () => arrancar();
function cerrarSesion(msg) {
  SESION = null; guardarSesion(); clearTimeout(tCopia); if (!EN_PANEL) guardar('dojang-copia', null, true);
  vaciarDatos(); cerrarIns(true); ocultarAviso();
  deshacerFn = null; reintentoFn = null;
  PAGINA.alSalir && PAGINA.alSalir();
  pintar(false); PAGINA.entrada(msg); scrollTo(0, 0);
}
function sesionVencida() { cerrarSesion('Tu sesión terminó. Vuelve a entrar.'); }
ACC.salir = () => { callaTelefono(); cerrarSesion(); };

/* ── Tema ── */
function aplicaTema(t) { document.documentElement.dataset.theme = t; document.querySelector('meta[name=theme-color]').content = t === 'dark' ? '#0c0f15' : '#f4f4f1'; }
ACC.tema = () => {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; aplicaTema(t);
  try { localStorage.setItem('dojang-tema', t); } catch (_) {}
};
(() => { let t = null; try { t = localStorage.getItem('dojang-tema'); } catch (_) {} aplicaTema(t || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')); })();

/* ── Clics y teclado ── */
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  if (performance.now() - trasDeslizar < 220) return;   // el dedo venía deslizando, no tocando
  const f = ACC[t.dataset.act]; if (f) f(t, e);
});
document.addEventListener('keydown', (e) => {
  if (!SESION) return;
  const enCampo = /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName), mod = e.ctrlKey || e.metaKey;
  if (PAGINA.tecla && PAGINA.tecla(e, enCampo, mod)) return;
  if (mod && e.key.toLowerCase() === 'z' && !enCampo) { e.preventDefault(); hacerDeshacer(); return; }
  if (e.key === 'Escape') { if (insAbierta) atrasIns(); else if (enCampo) document.activeElement.blur(); }
});

/* ── Mantener los datos al día entre dispositivos ── */
let ultimaCarga = 0;
async function ponerAlDia() {
  if (document.hidden || !SESION || enVuelo || Date.now() - ultimaCarga < 120000) return;
  if (insAbierta || (PAGINA.ocupada && PAGINA.ocupada()) || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  // Instalada en el teléfono puede quedarse abierta de un día para otro: «hoy» ya no sería hoy
  if (!mismoDia(new Date(), HOY) && !/[?&]hoy=/.test(location.search)) return location.reload();
  ultimaCarga = Date.now();
  try { await cargarDatos(); if (!insAbierta) pintar(); } catch (_) {}
}
document.addEventListener('visibilitychange', ponerAlDia);
addEventListener('resize', () => {
  if (!SESION) return;
  PAGINA.alRedimensionar && PAGINA.alRedimensionar();
  if (insAbierta) { insH && insH.alto(); colocaIns(0); }
});

if (SESION && !PAGINA.pendiente) arrancar(); else { SESION = null; pintar(false); PAGINA.entrada(); }
