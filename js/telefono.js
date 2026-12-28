'use strict';
/* ── La página como aplicación: se instala, abre sin internet y recibe avisos. Igual para padres y maestros ── */
const INSTALADA = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ES_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ES_TEL = ES_IOS || /Android/.test(navigator.userAgent);
const PUEDE_AVISAR = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const TEL = { instalar: null, llave: null, sus: null };

// El portal y el panel se registran aparte: en un mismo teléfono cada uno recibe sus propios avisos
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js', { scope: EN_PANEL ? '/maestro/' : '/' }).catch(() => {});
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data === 'hay-novedades') { ultimaCarga = 0; ponerAlDia(); } });
}
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); TEL.instalar = e; pintaTelefono(); });
addEventListener('appinstalled', () => { TEL.instalar = null; pintaTelefono(); });

async function miraTelefono() {
  TEL.llave = TEL.sus = null;
  if (PUEDE_AVISAR) try {
    TEL.llave = (await api('/api/push')).llave;
    const reg = await navigator.serviceWorker.getRegistration();
    TEL.sus = reg && Notification.permission === 'granted' ? await reg.pushManager.getSubscription() : null;
    if (TEL.sus) api('/api/push', { method: 'POST', body: TEL.sus.toJSON() }).catch(() => {});   // este teléfono es ahora de quien entró
  } catch (_) {}
  pintaTelefono();
}
const puedeInstalar = () => !INSTALADA && (ES_TEL || !!TEL.instalar);
function pintaTelefono() {
  const c = document.getElementById('tel-c'); if (!c || !SESION) return;
  const que = EN_PANEL ? 'Cuando una familia paga, falta o te escribe.' : 'Si no hay clase, si hay un recado y cuando se recibe tu pago.';
  const fila = (ic, t, sub, act, boton, clase = 'btn-2') => `<div class="fila quieta"><span class="cmd-ico">${ico(ic, 17)}</span><div class="fila-c"><b>${t}</b><small class="completo">${sub}</small></div>${boton ? `<button class="btn ${clase}" data-act="${act}">${boton}</button>` : ''}</div>`;
  const filas = [];
  if (TEL.llave) filas.push(Notification.permission === 'denied' ? fila('campana', 'Avisos bloqueados', 'Permítelos en los ajustes de tu navegador.')
    : TEL.sus ? fila('campana', 'Avisos activados', que, 'tel-callar', 'Apagar', 'btn-3') : fila('campana', 'Avisos en tu teléfono', que, 'tel-avisar', 'Activar'));
  if (puedeInstalar()) filas.push(fila('inicio', 'Ponlo en tu pantalla de inicio', ES_IOS && !TEL.llave ? 'Se abre como una aplicación y puede mandarte avisos.' : 'Se abre como una aplicación.', 'tel-instalar', 'Agregar'));
  c.innerHTML = filas.length ? `<div class="sec" style="margin-top:22px"><div class="sec-t"><h2>En tu teléfono</h2></div><div class="card lista">${filas.join('')}</div></div>` : '';
}

ACC['tel-instalar'] = async () => {
  if (TEL.instalar) { const e = TEL.instalar; TEL.instalar = null; e.prompt(); await e.userChoice.catch(() => {}); return pintaTelefono(); }
  const pasos = ES_IOS
    ? [`Toca <b>Compartir</b> ${ico('compartir', 18)} en la barra del navegador.`, 'Baja y elige <b>Agregar a inicio</b>.', 'Toca <b>Agregar</b>. Al abrirlo te pedirá entrar una vez más.']
    : ['Toca los <b>tres puntos</b> del navegador.', 'Elige <b>Instalar aplicación</b> o <b>Agregar a la pantalla principal</b>.', 'Confirma y búscalo entre tus aplicaciones.'];
  abreHoja('Ponlo en tu pantalla de inicio', '', `<ol class="pasos">${pasos.map(p => `<li><span>${p}</span></li>`).join('')}</ol><button class="btn btn-3 btn-g" data-act="cerrar-ins">Entendido</button>`);
};
const deBase64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
ACC['tel-avisar'] = async (t) => {
  t.disabled = true; t.textContent = 'Activando…';
  try {
    if (await Notification.requestPermission() === 'granted') {
      const reg = await navigator.serviceWorker.ready, vieja = await reg.pushManager.getSubscription();
      if (vieja) await vieja.unsubscribe();
      const sus = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deBase64(TEL.llave) });
      await api('/api/push', { method: 'POST', body: sus.toJSON() });
      TEL.sus = sus; vibra(); aviso('Avisos activados');
    }
  } catch (e) { falla(e.red ? 'No hay conexión. Intenta de nuevo.' : 'Este navegador no dejó activar los avisos'); }
  pintaTelefono();
};
// Al apagarlos o cerrar sesión, ese teléfono deja de recibir avisos de la cuenta
function callaTelefono() {
  const s = TEL.sus; TEL.sus = null; if (!s) return;
  api('/api/push', { method: 'DELETE', body: { endpoint: s.endpoint }, token: SESION.token }).catch(() => {});
  s.unsubscribe().catch(() => {});
}
ACC['tel-callar'] = () => { callaTelefono(); pintaTelefono(); aviso('Avisos apagados en este teléfono'); };
