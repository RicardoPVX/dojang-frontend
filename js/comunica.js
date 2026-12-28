'use strict';
/* ── Lo que la escuela y las familias se dicen: faltas, avisos, recados y cómo se paga ── */

/* ── Quién no va a venir, de hoy a una semana. Lo avisa su familia desde el portal ── */
const faltasDe = (s) => (D.faltas || []).filter(x => x.al === s.id).map(x => fechaDe(x.dia)).filter(d => d >= HOY && d - HOY < 8 * 864e5).sort((a, b) => a - b);
const faltasTxt = (ds) => cap(lista(ds.map(cuandoTxt)));
function seccionFaltas() {
  const xs = D.alumnos.map(s => ({ s, ds: faltasDe(s) })).filter(x => x.ds.length).sort((a, b) => a.ds[0] - b.ds[0]);
  return xs.length ? `<div class="sec"><div class="sec-t"><h2>No van a venir</h2><span>Avisó su familia</span></div><div class="card lista">${xs.map(({ s, ds }) => `<div class="fila" tabindex="0" data-key="n-${esc(s.id)}" data-act="abrir" data-id="${esc(s.id)}">${av(s)}<div class="fila-c"><b>${esc(s.n)}</b><small class="completo ${mismoDia(ds[0], HOY) ? 'mal' : ''}">${faltasTxt(ds)}</small></div></div>`).join('')}</div></div>` : '';
}

/* ── Lo que se pagó en línea: se registra solo, aquí se ve quién fue y lo que hay que revisar ── */
const porRevisar = () => (D.cobros || []).filter(c => c.revisar);
function seccionLinea() {
  const rev = porRevisar(), rec = (D.cobros || []).filter(c => c.estado === 'pagado' && !c.revisar && c.pag && Date.now() - c.pag < 7 * 864e5).slice(0, 5);
  return (rev.length ? `<div class="sec"><div class="sec-t"><h2>${rev.length > 1 ? 'Revisa estos pagos en línea' : 'Revisa este pago en línea'}</h2></div><div class="card lista">${rev.map(c => `<div class="fila quieta fila-aviso"><span class="cmd-ico" style="color:var(--bad)">${ico('alerta', 18)}</span><div class="fila-c"><b>${esc(c.de)}</b><small class="completo">${esc(c.revisar)}</small></div><div class="fila-b"><button class="btn btn-3" data-act="cobro-visto" data-c="${c.id}">Ya lo atendí</button></div></div>`).join('')}</div></div>` : '')
    + (rec.length ? `<div class="sec"><div class="sec-t"><h2>Pagaron en línea</h2><span>Ya quedó registrado</span></div><div class="card lista">${rec.map(c => `<div class="fila quieta"><span class="cmd-ico" style="color:var(--ok)">${ico('check', 18)}</span><div class="fila-c"><b>${esc(c.de)}</b><small>${esc(cap(queCobro(c)))} · ${haceTxt(c.pag)}</small></div><span class="fila-m num">${$$(c.monto)}</span></div>`).join('')}</div></div>` : '');
}
ACC['cobro-visto'] = (t) => {
  const c = D.cobros.find(x => String(x.id) === t.dataset.c), que = c.revisar, manda = (visto) => api(`/api/cobros/${c.id}/visto`, { method: 'PUT', body: { visto } });
  c.revisar = ''; repinta();
  const g = escribir(() => manda(true)).then(() => true).catch(() => { c.revisar = que; repinta(); falla('No se pudo guardar'); return false; });
  aviso('Listo, ya no aparecerá', () => { c.revisar = que; g.then(ok => { if (ok) escribir(() => manda(false)).catch(() => { c.revisar = ''; repinta(); falla('No se pudo deshacer'); }); }); });
};

/* ── Avisos para todas las familias y recados para una ── */
function seccionTablon() {
  const adm = esAdmin(), vs = [...(D.tablon || [])].sort((a, b) => (!!b.desde - !!a.desde) || (a.desde && a.desde - b.desde) || b.f - a.f);
  const accion = (act, ic, t, sub) => `<button class="fila" data-act="${act}"><span class="cmd-ico">${ico(ic, 18)}</span><div class="fila-c"><b>${t}</b><small class="completo">${sub}</small></div>${ico('sig', 16)}</button>`;
  const cuerpo = vs.map(v => `<div class="fila quieta"><span class="cmd-ico">${ico(v.desde ? 'calx' : 'altavoz', 18)}</span><div class="fila-c">${v.desde ? `<b class="completo">${tituloSinClase(v)}</b><small class="completo">${esc(v.t)}</small>` : `<b class="completo">${esc(v.t)}</b><small>Se ve hasta el ${fCorta(v.vence)}</small>`}</div>${adm ? `<button class="btn btn-3" data-act="tablon-quitar" data-v="${v.id}">Quitar</button>` : ''}</div>`).join('')
    + (adm && D.tablon ? accion('tablon-nuevo', 'altavoz', 'Avisar a todas las familias', 'Que no hay clase o un recordatorio') : '')
    + (D.recados && D.alumnos.length ? accion('recado-elegir', 'msg', 'Mandar un recado', 'Cómo va un alumno. Lo ve solo su familia') : '');
  return cuerpo ? `<div class="sec"><div class="sec-t"><h2>Avisos y recados</h2></div><div class="card lista">${cuerpo}</div></div>` : '';
}

const DURA = [['0', 'Solo hoy'], ['2', '3 días'], ['6', 'Una semana'], ['29', 'Un mes']];
const enDias = (n) => { const d = new Date(HOY); d.setDate(d.getDate() + n); return d; };
let AV = null;   // lo que se lleva escrito, para no perderlo al cambiar de tipo
function hojaAviso() {
  const tipo = (sin, t) => `<button data-act="av-tipo" data-sin="${sin ? 1 : ''}" aria-pressed="${AV.sin === sin}">${t}</button>`;
  abreHoja('Avisar a las familias', 'Todas lo ven al abrir su portal', `<div class="segm segm-g" role="group" aria-label="Tipo de aviso"><i style="transform:translateX(${AV.sin ? 100 : 0}%)"></i>${tipo(false, 'Un aviso')}${tipo(true, 'No hay clase')}</div>
  ${AV.sin ? `<div class="dos">${campo('Primer día', `<input id="av-d" type="date" min="${iso(HOY)}" value="${AV.desde}">`)}${campo('Último día', `<input id="av-h" type="date" min="${iso(HOY)}" value="${AV.hasta}">`)}</div>${campo('Mensaje', `<textarea id="av-s" maxlength="300">${esc(AV.nota)}</textarea>`)}<p class="pista">Esos días también dejan de salir como próxima clase.</p>`
    : `${campo('Tu aviso', `<textarea id="av-t" maxlength="300" placeholder="Traigan su dobok completo el miércoles">${esc(AV.t)}</textarea>`)}${campo('Se quita solo después de', `<select id="av-n">${DURA.map(([v, t]) => opcion(v, t, AV.dura)).join('')}</select>`)}`}
  ${FORM_ERR}<button class="btn btn-1 btn-g" data-act="av-publicar">Publicar</button>`, { foco: AV.sin ? null : '#av-t' });
}
const abreAviso = (sin, dia) => { const d = iso(dia || HOY); AV = { sin, t: '', nota: 'Nos vemos en la siguiente clase.', desde: d, hasta: d, dura: '6' }; hojaAviso(); };
const leeAviso = () => Object.assign(AV, AV.sin ? { desde: val('av-d'), hasta: val('av-h'), nota: val('av-s') } : { t: val('av-t'), dura: val('av-n') });
ACC['tablon-nuevo'] = () => abreAviso(false);
ACC['sin-clase'] = (t) => abreAviso(true, fechaDe(t.dataset.f));
ACC['av-tipo'] = (t) => { leeAviso(); AV.sin = !!t.dataset.sin; hojaAviso(); };
// Si mueve el primer día más allá del último, el último lo sigue
ins.addEventListener('change', (e) => { if (e.target.id === 'av-d') { const h = document.getElementById('av-h'); if (h.value < e.target.value) h.value = e.target.value; } });
ACC['av-publicar'] = (t) => {
  leeAviso(); const texto = AV.sin ? AV.nota : AV.t;
  if (AV.sin && !(AV.desde && AV.hasta)) return errorForm('Indica qué días no hay clase.');
  if (!texto) return errorForm('Escribe el aviso.');
  enviarForm(t, async () => {
    const v = mapTablon(await api('/api/tablon', { method: 'POST', body: AV.sin ? { texto, sin_clase_desde: AV.desde, sin_clase_hasta: AV.hasta } : { texto, vence: iso(enDias(+AV.dura)) } }));
    D.tablon.unshift(v); pintar(); vibra();
    const msg = !v.desde ? v.t : `No hay clase ${mismoDia(v.desde, v.hasta) ? `el ${DIA[v.desde.getDay()]} ${fCorta(v.desde)}` : `del ${fCorta(v.desde)} al ${fCorta(v.hasta)}`}. ${v.t}`;
    abreHoja('Publicado', 'Las familias ya lo ven en su portal', `<div class="mensaje">${esc(msg)}</div><a class="btn btn-1 btn-g" href="${esc('https://wa.me/?text=' + encodeURIComponent(msg + '\n\nMMW MDK La Industrial'))}" target="_blank" rel="noopener">Mandarlo también por WhatsApp</a><p class="pista">Eliges el grupo o la persona. Así se enteran quienes todavía no usan el portal.</p><button class="btn btn-3 btn-g" data-act="cerrar-del-todo">Listo</button>`);
    aviso('Aviso publicado', () => { D.tablon = D.tablon.filter(x => x !== v); cerrarIns(); escribir(() => api('/api/tablon/' + v.id, { method: 'DELETE' })).catch(() => { D.tablon.unshift(v); repinta(); falla('No se pudo quitar el aviso'); }); });
  }, 'Publicando…');
};
ACC['tablon-quitar'] = (t) => {
  const v = D.tablon.find(x => String(x.id) === t.dataset.v);
  hojaConfirma({ titulo: '¿Quitar este aviso?', texto: v.desde ? 'Las familias volverán a ver esos días como clase normal.' : 'Las familias dejarán de verlo.', boton: 'Quitar aviso', suave: true, fn: async () => {
    try { await api('/api/tablon/' + v.id, { method: 'DELETE' }); } catch (e) { if (e.status !== 404) throw e; }
    D.tablon = D.tablon.filter(x => x !== v); cerrarIns(); pintar(); aviso('Aviso quitado');
  } });
};

/* ── Recados: una frase del maestro sobre un alumno. Lo que más sirve es decir qué puede practicar ── */
const FRASES = ['Hoy se esforzó mucho en ', 'Va mejorando en ', 'Falta reforzar ', 'Para practicar en casa: '];
const recadosDeAl = (s) => (D.recados || []).filter(r => r.al === s.id).sort((a, b) => b.d - a.d || b.id - a.id);
ACC['recado-elegir'] = () => {
  const xs = D.alumnos.map(s => ({ s, u: recadosDeAl(s)[0] })).sort((a, b) => (a.u ? +a.u.d : 0) - (b.u ? +b.u.d : 0) || a.s.n.localeCompare(b.s.n, 'es'));
  abreHoja('¿Sobre quién?', 'Primero van a quienes llevas más tiempo sin escribir', xs.map(({ s, u }) => `<button class="hist con-av" data-act="recado" data-id="${esc(s.id)}">${av(s)}<span>${esc(s.n)}<small>${u ? 'Último recado: ' + (mismoDia(u.d, HOY) ? 'hoy' : fCorta(u.d)) : 'Sin recados todavía'}</small></span>${ico('sig', 16)}</button>`).join(''), { completa: xs.length > 7 });
};
function hojaRecado(s, volver) {
  abreHoja('Recado sobre ' + nom1(s), `Lo ve ${s.tutor.split(' ')[0]} en su portal`, `${campo('Tu recado', '<textarea id="rc-t" maxlength="300" data-recado placeholder="Una frase basta"></textarea>')}<div class="chips frases">${FRASES.map(x => `<button data-act="recado-frase" data-t="${esc(x)}">${esc(x.trim().replace(/:$/, ''))}…</button>`).join('')}</div>${FORM_ERR}<button class="btn btn-1 btn-g" data-act="recado-enviar" data-id="${esc(s.id)}" id="rc-b" disabled>Enviar</button>`, { volver, foco: '#rc-t' });
}
ACC.recado = (t) => { const s = al(t.dataset.id); hojaRecado(s, t.dataset.ficha ? s.id : ACC['recado-elegir']); };
ACC['recado-frase'] = (t) => { const n = document.getElementById('rc-t'), v = n.value.trim(); n.value = (v ? v.replace(/[.\s]*$/, '. ') : '') + t.dataset.t; n.focus({ preventScroll: true }); document.getElementById('rc-b').disabled = false; };
ins.addEventListener('input', (e) => { if (e.target.matches('[data-recado]')) document.getElementById('rc-b').disabled = !e.target.value.trim(); });
ACC['recado-enviar'] = (t) => {
  const s = al(t.dataset.id), texto = val('rc-t'); if (!texto) return;
  enviarForm(t, async () => {
    const r = mapRecado(await api('/api/avances', { method: 'POST', body: { num_control_alumno: s.id, observacion: texto } }));
    r.de = r.de || SESION.nombre || ''; D.recados.unshift(r); vibra(); pintar(); atrasIns();
    aviso(`${s.tutor.split(' ')[0]} ya puede verlo`, () => { D.recados = D.recados.filter(x => x !== r); escribir(() => api('/api/avances/' + r.id, { method: 'DELETE' })).catch(() => { D.recados.unshift(r); repinta(); falla('No se pudo retirar el recado'); }); });
  }, 'Enviando…');
};
ACC['recado-quitar'] = (t) => {
  const r = D.recados.find(x => String(x.id) === t.dataset.r), v = r.al;
  hojaConfirma({ titulo: '¿Quitar este recado?', texto: 'Su familia dejará de verlo.', boton: 'Quitar recado', suave: true, volver: v, fn: async () => {
    try { await api('/api/avances/' + r.id, { method: 'DELETE' }); } catch (e) { if (e.status !== 404) throw e; }
    D.recados = D.recados.filter(x => x !== r); pintar(); abreIns(v, null, true); aviso('Recado quitado');
  } });
};
function bloqueRecados(s) {
  if (!D.recados) return '';
  const rs = recadosDeAl(s);
  return `<div class="bloque"><h3>Recados a su familia<button data-act="recado" data-id="${esc(s.id)}" data-ficha="1">Escribir</button></h3>${rs.slice(0, 3).map(r => `<div class="hist"><div>${esc(r.t)}<small>${esc(r.de)} · ${fCorta(r.d)}</small></div><button class="txt" data-act="recado-quitar" data-r="${r.id}">Quitar</button></div>`).join('') || '<p class="nota-h">Una frase tuya sobre cómo va le sirve mucho a su familia.</p>'}</div>`;
}

/* ── Formas de pago: en el dojang siempre se puede; lo demás aparece en el portal solo si se activa aquí ── */
const resumenFormas = () => { const f = formas(); return cap(lista(['en el dojang', f.banco && 'transferencia', f.linea && 'en línea'].filter(Boolean))); };
ACC.formas = () => hojaFormas();
function hojaFormas() {
  const o = D.opciones, b = o.transferencia || {}, etq = (si) => `<span class="etq ${si ? 'e-ok' : 'e-neu'}">${si ? 'Activada' : 'Apagada'}</span>`;
  const dato = (id, t, v, extra = '') => campo(t, `<input id="${id}" autocomplete="off" value="${esc(v || '')}" ${extra}>`);
  abreHoja('Formas de pago', 'Lo que los papás ven al tocar «Pagar»', `<p class="nota-h">En el dojang siempre pueden pagar. Lo demás es opcional: les aparece solo si lo activas aquí.</p>
  <div class="bloque"><h3>Transferencia${etq(o.transferencia)}</h3><p class="nota-h">Sin comisión. Usa la CLABE de tu banco o la de tu cuenta de Mercado Pago. Para apagarla, borra los datos.</p>
   ${dato('clabe', 'CLABE, 18 números', b.clabe && b.clabe.replace(/(.{4})(?=.)/g, '$1 '), 'inputmode="numeric" maxlength="24"')}${dato('celular', 'Celular con DiMo, si lo tienes', b.celular && telTxt(b.celular), 'inputmode="tel" maxlength="20"')}
   <div class="dos">${dato('titular', 'A nombre de', b.titular, 'maxlength="100"')}${dato('banco', 'Banco', b.banco, 'maxlength="60"')}</div></div>
  <div class="bloque"><h3>WhatsApp de la escuela</h3>${dato('whatsapp', 'Para dudas y comprobantes', o.whatsapp && telTxt(o.whatsapp), 'inputmode="tel" maxlength="20"')}</div>
  <div class="bloque"><h3>Mensualidad</h3>${dato('mensualidad', 'Cuánto se paga al mes', o.mensualidad, 'inputmode="numeric" maxlength="6"')}</div>
  ${FORM_ERR}<button class="btn btn-1 btn-g" data-act="formas-guardar">Guardar</button>
  <div class="bloque" style="margin-top:26px"><h3>En línea, con tarjeta o en OXXO${etq(o.en_linea)}</h3><p class="nota-h">${o.en_linea ? 'Los cobros se registran solos.' : 'Se paga en la página de Mercado Pago y el cobro se registra solo.'} Mercado Pago descuenta cerca del 5% de cada pago. Ese costo es de la escuela: no se le puede cobrar más a quien paga con tarjeta.</p><button class="btn btn-3 btn-g" data-act="formas-linea">${o.en_linea ? 'Cómo apagarlo' : 'Cómo activarlo'}</button></div>`, { completa: true });
}
ACC['formas-guardar'] = (t) => enviarForm(t, async () => {
  const cuerpo = Object.fromEntries(['clabe', 'celular', 'titular', 'banco', 'whatsapp', 'mensualidad'].map(k => [k, val(k)]));
  try { D.opciones = await api('/api/cobros/opciones', { method: 'PUT', body: cuerpo }); }
  catch (e) { const n = e.data && document.getElementById(e.data.codigo); if (n) n.focus(); throw e; }
  CUOTA = D.opciones.mensualidad; cerrarIns(); pintar(); aviso('Formas de pago guardadas');
});
ACC['formas-linea'] = () => {
  const paso = (x) => `<li><span>${x}</span></li>`;
  abreHoja(D.opciones.en_linea ? 'Apagar el pago en línea' : 'Activar el pago en línea', '', D.opciones.en_linea
    ? `<ol class="pasos">${paso('Entra a <b>Render</b> y abre tu servidor.')}${paso('En <b>Environment</b>, borra <b>MP_ACCESS_TOKEN</b> y guarda.')}${paso('En unos minutos la opción deja de aparecer. Lo ya pagado no cambia.')}</ol>`
    : `<ol class="pasos">${paso('Entra con tu cuenta a <a href="https://www.mercadopago.com.mx/developers/panel/app" target="_blank" rel="noopener">Tus integraciones</a>, de Mercado Pago, y crea una aplicación.')}${paso('Activa sus <b>credenciales de producción</b>. Te pedirá la dirección de tu página.')}${paso('Copia el <b>Access Token</b>. Es una llave secreta: no se la mandes a nadie.')}${paso('En <b>Render</b>, abre tu servidor, entra a <b>Environment</b> y agrega <b>MP_ACCESS_TOKEN</b> con esa llave.')}</ol><p class="pista">Antes de activarlo, pregunta a tu contador por los impuestos que Mercado Pago puede retener si tu cuenta no tiene RFC.</p>`, { volver: hojaFormas });
};
