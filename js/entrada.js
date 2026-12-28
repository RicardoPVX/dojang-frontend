'use strict';
/* ── La puerta de los padres: entrar, crear su cuenta o recuperar la contraseña ── */
const PAGINA = {
  otra: '/maestro/', mia: (rol) => rol === 'responsable', pintar: pintarFamilia, entrada: vEntrada,
  alRedimensionar() { if (document.getElementById('pasa')) montaPases(D.alumnos.length); },
  alArrancar() { if (P.bienvenida) { aviso(P.bienvenida); P.bienvenida = ''; } revisaCompras(); },
  alSalir() { Object.assign(P, { modo: 'entrar', usuario: '', alumno: '', telefono: '', pase: null, info: null, token: '' }); }
};
// Lo que la persona va escribiendo; se conserva si regresa un paso
const P = { modo: 'entrar', msg: '', usuario: '', alumno: '', telefono: '', pase: null, info: null, token: '', bienvenida: '' };
// Los enlaces que manda el maestro: #crear invita, #clave=… deja elegir otra contraseña. El # no llega a ningún servidor
(() => {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h === 'crear') P.modo = 'crear';
  if (h.startsWith('clave=')) { P.modo = 'clave'; P.token = h.slice(6); PAGINA.pendiente = true; }
  if (h) history.replaceState(null, '', location.pathname + location.search);
})();
// Con el portal ya abierto, pegar un enlace solo cambia el #: hay que recargar para atenderlo
addEventListener('hashchange', () => { if (/^#(crear$|clave=)/.test(location.hash)) location.reload(); });
if (!SESION) fetch(API_URL + '/health').catch(() => {});   // el servidor va despertando mientras la persona escribe

const conRaton = matchMedia('(hover: hover)').matches;   // en el teléfono no se abre el teclado sin pedirlo
const campoE = (id, etq, attrs, nota) => `<div class="campo"><label for="${id}">${esc(etq)}</label><input id="${id}" ${attrs} ${nota ? `aria-describedby="${id}-n"` : ''}>${nota ? `<small id="${id}-n">${esc(nota)}</small>` : ''}</div>`;
const ERR = '<p class="err" role="alert" hidden></p>';
// En su teléfono no tiene que escribir la contraseña cada vez; en una computadora prestada, mejor no
const casillaFija = () => `<label class="casilla"><input type="checkbox" id="p-fija" ${ES_TEL ? 'checked' : ''}><span>Mantener mi sesión abierta en ${ES_TEL ? 'este teléfono' : 'esta computadora'}</span></label>`;
const quiereFija = () => { const n = document.getElementById('p-fija'); return !!n && n.checked; };
const volver = (m) => `<button type="button" class="volver" data-act="puerta" data-m="${m}">${ico('atras', 17)}Volver</button>`;

const PUERTAS = {
  entrar: () => `<form data-form="entrar" novalidate>
    ${campoE('p-u', 'Usuario o teléfono', `autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="50" value="${esc(P.usuario)}"`)}
    ${campoPass('Contraseña', 'p-c', 'current-password')}${casillaFija()}${ERR}
    <button type="submit" class="btn btn-1 btn-g">Entrar</button>
    <button type="button" class="enlace" data-act="puerta" data-m="recuperar">Olvidé mi contraseña</button></form>`,

  crear: () => `<form data-form="buscar" novalidate>
    ${campoE('p-a', 'Nombre completo de tu hijo o hija', `autocomplete="off" autocapitalize="words" spellcheck="false" maxlength="100" value="${esc(P.alumno)}"`, 'Con apellidos, como lo diste en el dojang. Si tienes varios, basta con uno.')}
    ${campoE('p-t', 'Tu teléfono', `type="tel" inputmode="tel" autocomplete="tel-national" maxlength="20" value="${esc(P.telefono)}"`, 'El que dejaste en el dojang. Así sabemos que eres tú.')}
    <div class="duda" id="p-duda" hidden><b>Ese no es el teléfono que tiene el dojang</b><p>Corrígelo e intenta de nuevo. Si ya no lo recuerdas, sigue y el maestro confirmará tu cuenta.</p><button type="button" class="btn btn-3" data-act="p-seguir">Seguir sin él</button></div>
    ${ERR}<button type="submit" class="btn btn-1 btn-g">Continuar</button></form>`,

  familia: () => `${volver('crear')}<h2 tabindex="-1">Tu familia ya tiene cuenta</h2>
    <p>${P.info.username ? `Su usuario es <b>${esc(P.info.username)}</b>.` : 'Si no la creaste tú, avisa en el dojang.'}</p>
    <button type="button" class="btn btn-1 btn-g" data-act="puerta" data-m="entrar">Entrar</button>
    <button type="button" class="enlace" data-act="puerta" data-m="recuperar">Olvidé mi contraseña</button>`,

  elegir: () => `${volver('crear')}${P.info
    ? `<h2 tabindex="-1">Hola, ${esc(P.info.tutor.split(' ')[0])}</h2><p>${P.info.hijos.length > 1 ? 'Encontramos a tus hijos' : 'Lo encontramos'}. Ahora elige cómo vas a entrar.</p>
      <ul class="mis-hijos">${P.info.hijos.map(h => { const s = { n: h.nombre, cinta: beltI(h.id_cinta_actual) }; return `<li>${av(s)}<div><b>${esc(s.n)}</b><small>${gradoTxt(BELTS[s.cinta])}</small></div></li>`; }).join('')}</ul>`
    : '<h2 tabindex="-1">Elige cómo vas a entrar</h2><p>El maestro confirmará tu cuenta antes de que puedas usarla.</p>'}
    <form data-form="registro" novalidate>
    ${campoE('p-nu', 'Elige tu usuario', `autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="40" value="${esc(P.usuario)}"`, 'Algo fácil de recordar, como tu nombre o tu correo.')}
    ${campoPass('Elige tu contraseña', 'p-nc', 'new-password', 'Mínimo 8 caracteres.')}${casillaFija()}${ERR}
    <button type="submit" class="btn btn-1 btn-g">Crear mi cuenta</button></form>`,

  espera: () => `<h2 tabindex="-1">Falta que el maestro te confirme</h2>
    <p>Guardamos tu usuario <b>${esc(P.usuario)}</b>. En cuanto lo confirme podrás entrar con él y con la contraseña que elegiste.</p>
    <button type="button" class="btn btn-1 btn-g" data-act="puerta" data-m="entrar">Entendido</button>`,

  recuperar: () => `${volver('entrar')}<h2 tabindex="-1">¿Olvidaste tu contraseña?</h2>
    <p>Pídele al maestro un enlace para elegir otra. Te llegará por WhatsApp.</p>
    <form data-form="recuperar" novalidate>
    ${campoE('p-q', 'Tu usuario o el nombre completo de tu hijo', `autocomplete="username" spellcheck="false" maxlength="100" value="${esc(P.usuario || P.alumno)}"`)}${ERR}
    <button type="submit" class="btn btn-1 btn-g">Pedir enlace</button></form>`,

  enviado: () => `<h2 tabindex="-1">Le avisamos al maestro</h2>
    <p>Si la cuenta existe, te mandará el enlace al teléfono que tienes en el dojang. Sirve por 24 horas.</p>
    <button type="button" class="btn btn-1 btn-g" data-act="puerta" data-m="entrar">Volver a entrar</button>`,

  clave: () => P.info
    ? `<h2 tabindex="-1">Hola, ${esc(P.info.nombre.split(' ')[0])}</h2><p>Elige otra contraseña para tu usuario <b>${esc(P.info.username)}</b>.</p>
      <form data-form="clave" novalidate><input type="text" autocomplete="username" value="${esc(P.info.username)}" hidden>
      ${campoPass('Contraseña nueva', 'p-n2', 'new-password', 'Mínimo 8 caracteres.')}${casillaFija()}${ERR}
      <button type="submit" class="btn btn-1 btn-g">Guardar y entrar</button></form>`
    : '<p class="revisando" role="status">Revisando tu enlace…</p>',

  vencido: () => `<h2 tabindex="-1">Este enlace ya no sirve</h2><p>Venció o ya se usó. Pide otro y te llegará por WhatsApp.</p>
    <button type="button" class="btn btn-1 btn-g" data-act="puerta" data-m="recuperar">Pedir otro enlace</button>
    <button type="button" class="enlace" data-act="puerta" data-m="entrar">Volver a entrar</button>`
};
const PASO = { entrar: 0, crear: 1, familia: 2, elegir: 2, espera: 3, recuperar: 1, enviado: 2, clave: 1, vencido: 2 };

function vEntrada(msg) {
  document.title = 'Portal para padres — MMW MDK La Industrial';
  P.msg = msg || '';
  main.innerHTML = `<div class="portada"><header class="portada-marca">${LOGOS}<h1>Portal para padres</h1><p>Los pagos, los exámenes y lo que sigue de tus hijos en el dojang.</p></header>
  <section class="puerta" id="puerta"><div class="cinta-13" aria-hidden="true">${BELTS.map((b, i) => `<i style="background:${b.f ? `linear-gradient(90deg,${b.c} 60%,${b.f} 60%)` : b.c};animation-delay:${i * 28}ms"></i>`).join('')}</div>
  <div class="puerta-in"><div class="segm" id="puerta-s" role="group" aria-label="Entrar o crear cuenta"><i></i><button type="button" data-act="puerta" data-m="entrar">Entrar</button><button type="button" data-act="puerta" data-m="crear">Crear mi cuenta</button></div><div id="puerta-c"></div></div></section>
  <footer class="portada-pie">MMW MDK La Industrial<a href="/maestro/">Panel del maestro</a></footer></div>`;
  history.replaceState({ puerta: P.modo }, '');
  pintaPuerta(0);
  if (P.modo === 'clave') revisaEnlace();
}
// Cada paso entra por donde va: avanzar empuja a la izquierda, volver regresa por el mismo lado
let puertaH = null, puertaX = null;
function pintaPuerta(dir) {
  const caja = document.getElementById('puerta'), c = document.getElementById('puerta-c'), s = document.getElementById('puerta-s'), h0 = caja.offsetHeight;
  puertaH && puertaH.alto(); puertaX && puertaX.alto(); caja.style.height = '';
  s.hidden = !(P.modo === 'entrar' || P.modo === 'crear');
  s.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === P.modo));
  s.querySelector('i').style.transform = `translateX(${P.modo === 'crear' ? 100 : 0}%)`;
  c.innerHTML = PUERTAS[P.modo]();
  if (P.msg) { const n = c.querySelector('.err'); if (n) { n.textContent = P.msg; n.hidden = false; } P.msg = ''; }
  if (dir || conRaton) { const n = (conRaton && c.querySelector('input:not([hidden])')) || c.querySelector('h2'); n && n.focus({ preventScroll: true }); }
  if (!dir || reduce.matches) { c.style.cssText = ''; return; }
  const h1 = caja.offsetHeight;
  puertaH = resorte({ de: h0, a: h1, r: .34, fn: v => { caja.style.height = v + 'px'; }, fin: () => { caja.style.height = ''; } });
  puertaX = resorte({ de: dir * 28, a: 0, r: .34, eps: .1, fn: v => { c.style.transform = `translateX(${v}px)`; c.style.opacity = 1 - Math.abs(v) / 34; }, fin: () => { c.style.cssText = ''; } });
}
function irPuerta(modo, op = {}) {
  // Al volver con el botón del teléfono puede faltar lo que ese paso necesita
  if ((modo === 'familia' && !P.info) || (modo === 'elegir' && !P.pase)) modo = 'crear';
  if (modo === 'clave' && !P.token) modo = 'entrar';
  const dir = Math.sign(PASO[modo] - PASO[P.modo]);
  P.modo = modo; P.msg = op.msg || '';
  if (!op.historia) history.pushState({ puerta: modo }, '');
  pintaPuerta(dir);
}
addEventListener('popstate', (e) => { if (!SESION && document.getElementById('puerta')) irPuerta((e.state && e.state.puerta) || 'entrar', { historia: true }); });
ACC.puerta = (t) => { recuerdaPuerta(); if (t.dataset.m !== P.modo) irPuerta(t.dataset.m); };
// Lo escrito no se pierde al cambiar de pestaña
function recuerdaPuerta() {
  const de = { 'p-u': 'usuario', 'p-nu': 'usuario', 'p-a': 'alumno', 'p-t': 'telefono' };
  Object.keys(de).forEach(id => { if (document.getElementById(id)) P[de[id]] = val(id); });
}

/* ── Entrar ── */
FORMS.entrar = (form) => {
  const pass = document.getElementById('p-c').value; P.usuario = val('p-u');
  if (!P.usuario) return errorEntrada(form, 'Escribe tu usuario o tu teléfono.', 'p-u');
  if (!pass) return errorEntrada(form, 'Escribe tu contraseña.', 'p-c');
  const fija = quiereFija();
  enviarEntrada(form, 'Entrando…', async () => {
    try { await entrarCon(await pedirSesion(P.usuario, pass), fija); }
    catch (x) {
      // Las contraseñas que repartía la escuela ya no abren: se le lleva a crear la suya
      if (x.data && x.data.codigo === 'crear_cuenta') { P.usuario = ''; return irPuerta('crear', { msg: x.message }); }
      throw x;
    }
  });
};

/* ── Crear cuenta ── */
FORMS.buscar = (form) => {
  recuerdaPuerta(); document.getElementById('p-duda').hidden = true;
  if (P.alumno.split(/\s+/).length < 2) return errorEntrada(form, 'Escribe su nombre completo, con apellidos.', 'p-a');
  if (!tel10(P.telefono)) return errorEntrada(form, 'Escribe tu teléfono a 10 dígitos.', 'p-t');
  enviarEntrada(form, 'Buscando…', async () => {
    const r = await api('/api/auth/registro/buscar', { method: 'POST', body: { alumno: P.alumno, telefono: P.telefono } });
    P.usuario = r.username || ''; P.pase = r.pase || null; P.info = null;
    if (r.estado === 'con_cuenta') { P.info = r; return irPuerta('familia'); }
    if (r.estado === 'verificado') { P.info = r; return irPuerta('elegir'); }
    if (r.motivo === 'revision') return irPuerta('elegir');
    document.getElementById('p-duda').hidden = false;
    const i = document.getElementById('p-t'); i.setAttribute('aria-invalid', 'true'); i.focus(); i.select();
  }, { nombre: 'p-a', telefono: 'p-t' });
};
ACC['p-seguir'] = () => { P.info = null; irPuerta('elegir'); };
FORMS.registro = (form) => {
  const pass = document.getElementById('p-nc').value; P.usuario = val('p-nu');
  if (P.usuario.length < 3) return errorEntrada(form, 'Tu usuario necesita al menos 3 letras o números.', 'p-nu');
  if (pass.length < 8) return errorEntrada(form, 'Tu contraseña necesita al menos 8 caracteres.', 'p-nc');
  const fija = quiereFija();
  enviarEntrada(form, 'Creando tu cuenta…', async () => {
    try {
      const d = await api('/api/auth/registro', { method: 'POST', body: { pase: P.pase, username: P.usuario, password: pass } });
      P.pase = null; P.usuario = d.username;
      if (d.pendiente) return irPuerta('espera');
      P.bienvenida = `Cuenta creada. Tu usuario es ${d.username}`;
      await entrarCon(d, fija);
    } catch (x) {
      const c = x.data && x.data.codigo;
      if (c === 'vencido') { P.pase = null; return irPuerta('crear', { msg: x.message }); }
      if (c === 'con_cuenta') { P.info = { username: null }; return irPuerta('familia'); }
      throw x;
    }
  }, { usuario: 'p-nu', password: 'p-nc' });
};

/* ── Recuperar contraseña ── */
FORMS.recuperar = (form) => {
  const quien = val('p-q'); if (!quien) return errorEntrada(form, 'Escribe tu usuario o el nombre de tu hijo.', 'p-q');
  enviarEntrada(form, 'Avisando…', async () => { await api('/api/auth/recuperar', { method: 'POST', body: { quien } }); irPuerta('enviado'); });
};
async function revisaEnlace() {
  try { P.info = await api('/api/auth/enlace', { method: 'POST', body: { token: P.token } }); pintaPuerta(1); }
  catch (x) {
    if (x.status === 410) return irPuerta('vencido');
    document.getElementById('puerta-c').innerHTML = `<h2 tabindex="-1">No pudimos revisar tu enlace</h2><p>${esc(x.red ? 'No hay conexión con el servidor.' : x.message)}</p><button type="button" class="btn btn-1 btn-g" data-act="p-revisar">Reintentar</button>`;
  }
}
ACC['p-revisar'] = () => { pintaPuerta(0); revisaEnlace(); };
FORMS.clave = (form) => {
  const pass = document.getElementById('p-n2').value;
  if (pass.length < 8) return errorEntrada(form, 'Tu contraseña necesita al menos 8 caracteres.', 'p-n2');
  const fija = quiereFija();
  enviarEntrada(form, 'Guardando…', async () => {
    try {
      const d = await api('/api/auth/restablecer', { method: 'POST', body: { token: P.token, password: pass } });
      P.token = ''; PAGINA.pendiente = false; P.usuario = d.username;
      if (d.pendiente) return irPuerta('espera');
      P.bienvenida = 'Contraseña cambiada';
      await entrarCon(d, fija);
    } catch (x) { if (x.status === 410) return irPuerta('vencido'); throw x; }
  }, { password: 'p-n2' });
};
