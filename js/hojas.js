'use strict';
/* ── Estado de la pantalla y acciones ── */
const S = { v: 'hoy', mesI: Math.max(HOY_I, INICIO), filtro: 'todos', buscar: '', calI: HOY_I, calDia: new Date(HOY), famHijo: 0, mov: null };
const ACC = {};     // data-act → función; cada módulo registra las suyas
const FORMS = {};   // data-form → función, para los formularios de la entrada
const main = document.getElementById('main');
let trasDeslizar = -1e4;   // cuándo terminó el último deslizamiento, para no tomarlo como un toque

/* ── Panel: al lado en computadora, hoja arrastrable en celular ── */
const ins = document.getElementById('ins'), velo = document.getElementById('velo');
const esHoja = () => innerWidth < 900;
let insId = null, insPos = null, insA = 0, insH = null, insAbierta = false, insPlan = null, insVolver = null;

function colocaIns(p) {
  insPos = p;
  if (esHoja()) {
    ins.style.transform = `translateY(${p}px)`;
    const H = ins.offsetHeight || 1;
    velo.style.opacity = Math.max(0, Math.min(1, 1 - p / H));
    velo.style.pointerEvents = p < H - 4 ? 'auto' : 'none';
  } else {
    ins.style.transform = `translateX(${p}px)`;
    // Si no cabe junto a la lista, flota encima y atenúa el fondo; si cabe, no estorba
    const encima = innerWidth < 1240 || document.body.classList.contains('familia'), W = ins.offsetWidth + 24;
    velo.style.opacity = encima ? Math.max(0, Math.min(1, 1 - p / W)) : 0;
    velo.style.pointerEvents = encima && p < W - 4 ? 'auto' : 'none';
  }
}
const paradas = () => { const H = ins.offsetHeight; return esHoja() ? (ins.classList.contains('auto') ? [0, H] : [0, Math.round(H * .42), H]) : [0, ins.offsetWidth + 24]; };
function mueveIns(a, v = 0, d = 1, fin) { insH && insH.alto(); insA = a; insH = resorte({ de: insPos ?? a, a, v, r: esHoja() ? .32 : .34, d, eps: .5, fn: colocaIns, fin }); }
function presentarIns(a) {
  insAbierta = true; document.body.classList.add('con-ins'); ins.style.visibility = 'visible';
  if (insPos === null) colocaIns(paradas().slice(-1)[0]);
  mueveIns(a, 0, esHoja() ? .82 : 1);
}
function abreIns(id, plan, arriba) {
  if (!insAbierta || insId !== id) ins.innerHTML = '';   // otra ficha empieza desde arriba, no donde se quedó la anterior
  ins.classList.remove('auto'); insVolver = null; insId = id; insPlan = plan || null; insAbierta = true;
  refrescaIns();
  const ps = paradas();
  presentarIns(esHoja() && !plan && !arriba ? ps[1] : 0);
}
function abreHoja(titulo, sub, cuerpo, op = {}) {
  insId = null; insPlan = null; insVolver = op.volver || null; ins.classList.toggle('auto', !op.completa);
  ins.innerHTML = `<div class="ins-agarre" data-agarre><i></i></div><div class="ins-cab" data-agarre><div style="min-width:0"><h2>${esc(titulo)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div><button class="cerrar" data-act="cerrar-ins" aria-label="Cerrar">${ico(insVolver ? 'atras' : 'x', 15)}</button></div><div class="ins-cuerpo">${cuerpo}</div>`;
  presentarIns(0);
  if (op.foco) { const n = ins.querySelector(op.foco); n && n.focus({ preventScroll: true }); }
}
function cerrarIns(ya) {
  if (!insAbierta && ya !== true) return;
  insAbierta = false; insId = null; insVolver = null; document.body.classList.remove('con-ins');
  if (ya === true) { insH && insH.alto(); ins.style.visibility = 'hidden'; insPos = null; velo.style.opacity = 0; velo.style.pointerEvents = 'none'; return; }
  mueveIns(paradas().slice(-1)[0], 0, 1, () => { if (!insAbierta) { ins.style.visibility = 'hidden'; insPos = null; } });
}
// "Volver" lleva a la ficha de un alumno (su id) o a la hoja anterior (una función)
function atrasIns() { const v = insVolver; if (typeof v === 'function') v(); else if (v) abreIns(v, null, true); else cerrarIns(); }
velo.addEventListener('click', () => cerrarIns());
ACC['cerrar-ins'] = atrasIns;
ACC['cerrar-del-todo'] = () => cerrarIns();

// Arrastrar la hoja: 1:1, resistencia arriba, y al soltar proyecta a la parada más cercana
ins.addEventListener('pointerdown', (e) => {
  if (!esHoja() || !e.target.closest('[data-agarre]') || e.target.closest('button')) return;
  insH && insH.alto();
  const y0 = e.clientY, p0 = insPos, ras = rastro();
  ins.setPointerCapture(e.pointerId); ras.add(e.clientY);
  const mv = (ev) => { ras.add(ev.clientY); let p = p0 + ev.clientY - y0; if (p < 0) p = elastico(p, ins.offsetHeight); colocaIns(p); };
  const up = () => {
    ins.removeEventListener('pointermove', mv); ins.removeEventListener('pointerup', up); ins.removeEventListener('pointercancel', up);
    const v = ras.v(), dest = insPos + proyectar(v, .99), ps = paradas(), a = ps.reduce((m, x) => Math.abs(x - dest) < Math.abs(m - dest) ? x : m, ps[0]);
    if (a === ps[ps.length - 1]) {
      insAbierta = false; insId = null; insVolver = null; document.body.classList.remove('con-ins');
      mueveIns(a, v, 1, () => { if (!insAbierta) { ins.style.visibility = 'hidden'; insPos = null; } });
    } else mueveIns(a, v, .82);
  };
  ins.addEventListener('pointermove', mv); ins.addEventListener('pointerup', up); ins.addEventListener('pointercancel', up);
});

// A media altura, lo último de la ficha queda fuera de la pantalla: en cuanto se desliza el contenido, la hoja sube completa
ins.addEventListener('scroll', (e) => { if (insAbierta && insA > 0 && esHoja() && e.target.scrollTop > 0) mueveIns(0, 0, .82); }, true);

/* ── Formularios ── */
const campo = (etq, html) => `<label class="campo"><span>${esc(etq)}</span>${html}</label>`;
const opcion = (v, t, sel) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`;
const SANGRES = ['O+','O-','A+','A-','B+','B-','AB+','AB-'];
// Contraseña que se puede mostrar: en el teléfono es fácil equivocarse y no notarlo
const campoPass = (etq, id, auto, nota) => `<div class="campo"><label for="${id}">${esc(etq)}</label><div class="pass"><input id="${id}" type="password" maxlength="72" autocomplete="${auto}" ${nota ? `aria-describedby="${id}-n"` : ''}><button type="button" data-act="ver-pass" aria-label="Mostrar contraseña" aria-pressed="false">Ver</button></div>${nota ? `<small id="${id}-n">${esc(nota)}</small>` : ''}</div>`;
const ponPass = (id, visible) => { const i = document.getElementById(id), b = i.nextElementSibling; i.type = visible ? 'text' : 'password'; b.textContent = visible ? 'Ocultar' : 'Ver'; b.setAttribute('aria-pressed', visible); b.setAttribute('aria-label', visible ? 'Ocultar contraseña' : 'Mostrar contraseña'); };
ACC['ver-pass'] = (t) => { const i = t.previousElementSibling; ponPass(i.id, i.type === 'password'); i.focus({ preventScroll: true }); };
const val = (id) => { const n = document.getElementById(id); return n ? n.value.trim() : ''; };
const FORM_ERR = '<p class="form-err" hidden role="alert"></p>';
function errorForm(msg) { const n = insAbierta && ins.querySelector('.form-err'); if (n) { n.textContent = msg; n.hidden = false; n.scrollIntoView({ block: 'nearest' }); } else falla(msg); }
// Lo que no se puede deshacer con un toque espera al servidor antes de cerrar
async function enviarForm(btn, fn, texto = 'Guardando…') {
  const n = ins.querySelector('.form-err'); if (n) n.hidden = true;
  const antes = btn.innerHTML; btn.disabled = true; btn.textContent = texto;
  try { await escribir(fn); return true; }
  catch (e) { errorForm(e.red ? 'No hay conexión. Intenta de nuevo.' : e.message); if (btn.isConnected) { btn.disabled = false; btn.innerHTML = antes; } return false; }
}

/* Solo lo irreversible pide confirmación; lo demás se deshace */
let confirmaFn = null, confirmaTexto = null;
function hojaConfirma({ titulo, texto, boton, escribe, fn, volver, suave }) {
  confirmaFn = fn; confirmaTexto = escribe || null;
  abreHoja(titulo, '', `<p class="nota-h">${esc(texto)}</p>${escribe ? campo(`Escribe “${escribe}” para confirmar`, '<input id="conf-t" autocomplete="off" data-conf>') : ''}${FORM_ERR}<button class="btn ${suave ? 'btn-1' : 'btn-peligro'} btn-g" data-act="confirmar" id="conf-b" ${escribe ? 'disabled' : ''}>${esc(boton)}</button>`, { volver });
}
ACC.confirmar = (t) => { if (confirmaFn) enviarForm(t, confirmaFn); };
ins.addEventListener('input', (e) => {
  if (e.target.matches('[data-conf]')) document.getElementById('conf-b').disabled = norm(e.target.value.trim()) !== norm(confirmaTexto);
});

/* ── Copiar y pegar ── */
ACC.copiar = async (t) => {
  const antes = t.dataset.antes || (t.dataset.antes = t.textContent);
  try { await navigator.clipboard.writeText(t.dataset.t); t.textContent = 'Copiado'; vibra(); }
  catch (_) { t.textContent = 'No se pudo copiar'; }
  setTimeout(() => { if (t.isConnected) t.textContent = antes; }, 2000);
};

/* ── Mi contraseña: igual para padres y maestros ── */
ACC['cambiar-pass'] = (t) => {
  const n = document.getElementById('c-pass').value; if (n.length < 8) return errorForm('Tu contraseña necesita al menos 8 caracteres.');
  enviarForm(t, async () => {
    const r = await api('/api/auth/cambiar-pass', { method: 'POST', body: { nuevaPassword: n } });
    SESION.token = r.token; guardarSesion();   // la contraseña nueva cierra las demás sesiones; esta sigue
    cerrarIns(); aviso('Contraseña cambiada');
  });
};
