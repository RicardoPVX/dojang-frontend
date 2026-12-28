'use strict';
/* ── Pagar como cada familia prefiera: en el dojang, por transferencia o en línea. Y el recibo de lo ya pagado ── */
const claveDe = (x) => x.s.id + '|' + x.i;
const mesesPorPagar = () => D.alumnos.flatMap(porPagar).sort((a, b) => a.i - b.i);
let PG = new Set();   // lo que lleva marcado, para no perderlo al ir y volver entre pasos
const elegidas = () => mesesPorPagar().filter(x => PG.has(claveDe(x)));

ACC['f-pagar'] = () => {
  const libres = mesesPorPagar().filter(x => !fichaDe(x.s, x.i) && !avisado(x.s, x.i)), deben = libres.filter(x => x.e.t === 'debe');
  PG = new Set((deben.length ? deben : libres.filter(x => x.i === libres[0].i)).map(claveDe));
  hojaPagar();
};
function hojaPagar() {
  const xs = mesesPorPagar(), f = formas(), varios = D.alumnos.length > 1;
  if (!xs.length) return abreHoja('Todo está pagado', '', '<p class="nota-h">No tienes nada que pagar por ahora.</p><button class="btn btn-2 btn-g" data-act="f-pagos">Ver mis recibos</button>');
  const nota = (x) => fichaDe(x.s, x.i) ? 'Ya tienes una ficha para pagarla' : avisado(x.s, x.i) ? 'Ya avisaste que la pagaste'
    : x.e.t === 'futuro' ? `Vence el ${fCorta(x.e.due)}` : x.e.dias ? `Venció el ${fCorta(x.e.due)}` : 'Vence hoy';
  const via = (act, ic, t, sub) => `<button class="via" data-act="${act}"><span class="cmd-ico">${ico(ic, 18)}</span><span><b>${t}</b><small>${sub}</small></span>${ico('sig', 16)}</button>`;
  // En el dojang siempre se puede; lo demás es opcional y solo aparece si la escuela lo tiene
  const vias = via('pg-dojang', 'familias', 'En el dojang', 'En persona, con el maestro') + (f.banco ? via('pg-banco', 'banco', 'Por transferencia', 'Desde la app de tu banco') : '') + (f.linea ? via('pg-linea', 'cobros', 'En línea', 'Con tarjeta o en OXXO, por Mercado Pago') : '');
  abreHoja('Pagar', '', `<div class="bloque" style="margin-top:0"><h3>¿Qué vas a pagar?</h3>${xs.map(x => `<label class="paga"><input type="checkbox" data-paga="${esc(claveDe(x))}" ${PG.has(claveDe(x)) ? 'checked' : ''}><span><b>${cap(mesTxt(x.i))}${varios ? ' · ' + esc(nom1(x.s)) : ''}</b><small>${nota(x)}</small></span><b class="num">${$$(CUOTA)}</b></label>`).join('')}
  <div class="paga-t"><span>Total</span><b class="num" id="pg-t" aria-live="polite"></b></div></div>
  <div class="bloque"><h3>¿Cómo prefieres pagar?</h3>${vias}</div>${FORM_ERR}${f.linea ? '<p class="pista">Usa la forma que más te acomode. Pagar en línea es opcional. Si pagas en OXXO, la tienda puede cobrarte una comisión aparte.</p>' : f.banco ? '<p class="pista">Usa la forma que más te acomode.</p>' : ''}`);
  pintaTotal();
}
function pintaTotal() {
  const n = elegidas().length; document.getElementById('pg-t').textContent = $$(n * CUOTA);
  ins.querySelectorAll('.via').forEach(b => { b.disabled = !n; });
}
ins.addEventListener('change', (e) => {
  if (!e.target.matches('[data-paga]')) return;
  PG[e.target.checked ? 'add' : 'delete'](e.target.dataset.paga); pintaTotal();
});

/* ── En el dojang: como siempre ── */
ACC['pg-dojang'] = () => {
  const xs = elegidas(), c = xs.length && clases(xs[0].s, 1)[0]; if (!xs.length) return;
  abreHoja('Paga en el dojang', cap(queMeses(xs)), `<div class="dato"><span>Lleva</span><b class="num">${$$(xs.length * CUOTA)}</b></div>${c ? `<div class="dato"><span>Próxima clase</span><b>${cap(c.cuando)}, ${horaTxt(xs[0].s.claseIni)}</b></div>` : ''}<p class="nota-h" style="margin-top:10px">El maestro lo registra y aquí aparecerá pagado, con su recibo.</p><button class="btn btn-1 btn-g" data-act="cerrar-del-todo">Entendido</button>`, { volver: hojaPagar });
};

/* ── Transferencia: los datos se copian con un toque y al terminar se avisa ── */
ACC['pg-banco'] = () => {
  const xs = elegidas(), b = formas().banco; if (!xs.length || !b) return;
  const concepto = norm([...new Set(xs.map(x => nom1(x.s)))].concat([...new Set(xs.map(x => MES3[x.i % 12]))]).join(' ')).toUpperCase().slice(0, 40);
  const copia = (t, ver, dato) => `<div class="copia"><div><small>${t}</small><b class="num">${esc(ver)}</b></div><button class="btn btn-2" data-act="copiar" data-t="${esc(dato)}" aria-label="Copiar ${esc(t)}">Copiar</button></div>`;
  abreHoja('Transfiere ' + $$(xs.length * CUOTA), cap(queMeses(xs)), `<div class="copias">${b.clabe ? copia('CLABE', b.clabe.replace(/(.{4})(?=.)/g, '$1 '), b.clabe) : ''}${b.celular ? copia(b.clabe ? 'O a este celular, con DiMo' : 'Celular, con DiMo', telTxt(b.celular), b.celular) : ''}${copia('Concepto', concepto, concepto)}</div>
  ${b.titular ? `<div class="dato"><span>A nombre de</span><b>${esc(b.titular)}</b></div>` : ''}${b.banco ? `<div class="dato"><span>Banco</span><b>${esc(b.banco)}</b></div>` : ''}
  ${FORM_ERR}<button class="btn btn-1 btn-g" data-act="pg-ya">Ya transferí</button><p class="pista">Tócalo cuando termines. La escuela lo revisa y aquí aparecerá pagado.</p>`, { volver: hojaPagar });
};
ACC['pg-ya'] = (t) => {
  const xs = elegidas(), wa = formas().wa;
  enviarForm(t, async () => {
    const nuevos = [];
    for (const { s, i } of xs) {
      try { nuevos.push(mapAviso(await api('/api/avisos-pago', { method: 'POST', body: { num_control_alumno: s.id, mes: i % 12 + 1, anio: Math.floor(i / 12), forma: 'transferencia' } }))); }
      catch (e) { if (e.status !== 409) throw e; }   // la escuela ya lo registró
    }
    if (nuevos.length < xs.length) await cargarDatos();
    const ids = new Set(nuevos.map(v => v.id)), quita = () => { D.avisos = D.avisos.filter(v => !ids.has(v.id)); }, pon = () => { quita(); D.avisos.push(...nuevos); };
    pon(); pintar(); vibra(); renuevaCopia();
    if (!nuevos.length) { cerrarIns(); return aviso('La escuela ya registró ese pago'); }
    abreHoja('Listo, la escuela ya lo sabe', '', `<p class="nota-h">Cuando lo revise, aquí aparecerá pagado.</p>${wa ? `<a class="btn btn-1 btn-g" href="${esc(whats(wa, `Hola, ya transferí ${$$(xs.length * CUOTA)} por ${queMeses(xs)}. Te mando el comprobante.`))}" target="_blank" rel="noopener">Mandar el comprobante</a><p class="pista">Se abre el WhatsApp de la escuela. Ahí adjunta la captura.</p>` : ''}<button class="btn btn-3 btn-g" data-act="cerrar-ins">Cerrar</button>`);
    aviso('Aviso enviado', () => {
      quita(); cerrarIns(); renuevaCopia();
      escribir(() => Promise.all(nuevos.map(v => api('/api/avisos-pago/' + v.id, { method: 'DELETE' })))).catch(() => { pon(); repinta(); falla('No se pudo retirar el aviso'); });
    });
  }, 'Avisando…');
};

/* ── En línea, con tarjeta o en OXXO: se paga en la página de Mercado Pago, que regresa a /?cobro=… ── */
ACC['pg-linea'] = async (t) => {
  const xs = elegidas(); let url;
  await enviarForm(t, async () => {
    try { url = (await api('/api/cobros', { method: 'POST', body: { meses: xs.map(({ s, i }) => ({ num_control_alumno: s.id, mes: i % 12 + 1, anio: Math.floor(i / 12) })) } })).url; }
    catch (e) {
      if (e.status !== 409) throw e;
      await cargarDatos(); pintar(); hojaPagar(); falla(e.message);   // la registraron mientras tanto
    }
  }, 'Abriendo Mercado Pago…');
  if (url) location.assign(url);
};
let VUELTA = null;
(() => {
  const q = new URLSearchParams(location.search), ref = q.get('cobro'); if (!ref) return;
  VUELTA = { ref, id: q.get('payment_id') || q.get('collection_id') || '' };
  history.replaceState(null, '', location.pathname + (EN_PRUEBAS && q.get('hoy') ? '?hoy=' + q.get('hoy') : ''));
})();
// Si regresa con la flecha del navegador, la hoja se quedó en «Abriendo…»
addEventListener('pageshow', (e) => { if (e.persisted && SESION && esFamilia()) { cerrarIns(true); revisaCompras(); } });

// Mercado Pago también avisa por su lado, pero ese aviso se puede perder: al abrir el portal se le pregunta
const revisar = (body) => api('/api/cobros/revisar', { method: 'POST', body });
async function revisaCompras() {
  const v = VUELTA; VUELTA = null;
  if (!v) {
    if (!(D.cobros || []).some(c => c.estado === 'iniciado' || c.estado === 'pendiente')) return;
    try { if ((await revisar({})).cambios) { await cargarDatos(); pintar(); } } catch (_) {}
    return;
  }
  abreHoja('Revisando tu pago…', '', '<p class="nota-h" role="status">Le estamos preguntando a Mercado Pago. Tarda unos segundos.</p>');
  let c;
  try {
    for (let n = 0; n < 3; n++) {
      if (n) await espera(2500);
      c = (await revisar({ referencia: v.ref, id_pago: v.id })).cobros.map(mapCobro).find(x => x.ref === v.ref);
      if (!c || c.estado !== 'iniciado' || !/^\d+$/.test(v.id)) break;
    }
    await cargarDatos(); pintar();
  } catch (e) {
    if (SESION) { VUELTA = v; abreHoja('No pudimos revisar tu pago', '', `<p class="nota-h">${esc(e.red ? 'No hay conexión con el servidor.' : e.message)} Si ya pagaste, aquí aparecerá.</p><button class="btn btn-1 btn-g" data-act="pg-revisar">Revisar otra vez</button>`); }
    return;
  }
  hojaCompra(c);
}
ACC['pg-revisar'] = revisaCompras;
const botonFicha = (c, clase = 'btn-1 btn-g') => c.ficha ? `<a class="btn ${clase}" href="${esc(c.ficha)}" target="_blank" rel="noopener">Ver mi ficha</a>` : '';
function hojaCompra(c) {
  const que = c ? queCobro(c) : '', otra = (clase, t, arriba = 16) => `<button class="btn ${clase} btn-g" style="margin-top:${arriba}px" data-act="f-pagar">${t}</button>`;
  if (!c || c.estado === 'iniciado' || c.estado === 'vencido') return abreHoja('No se completó el pago', '', `<p class="nota-h">Si cerraste la página antes de terminar, puedes intentarlo otra vez. Si ya pagaste, aquí aparecerá en unos minutos.</p>${otra('btn-1', 'Intentar otra vez')}`);
  if (c.estado === 'pagado') {
    vibra(20);
    return abreHoja('Recibimos tu pago', '', `<div class="hecho">${ico('check', 30)}</div><p class="nota-h centro"><b class="num">${$$(c.monto)}</b><br>${esc(cap(que))}</p><button class="btn btn-1 btn-g" data-act="${c.meses.length === 1 && c.meses[0].pago ? 'recibo' : 'f-pagos'}" data-p="${c.meses[0] ? c.meses[0].pago : ''}">${c.meses.length === 1 ? 'Ver recibo' : 'Ver mis recibos'}</button><button class="btn btn-3 btn-g" style="margin-top:8px" data-act="cerrar-ins">Listo</button>`);
  }
  if (c.estado === 'pendiente') return abreHoja(c.ficha ? 'Falta que pagues tu ficha' : 'Tu pago está en revisión', cap(que), `<p class="nota-h">${c.ficha ? `Son ${$$(c.monto)}${c.vence ? `. Vence el ${fCorta(c.vence)}` : ''}. En cuanto Mercado Pago lo confirme, aquí aparecerá pagado.` : 'Mercado Pago lo está revisando. Aquí aparecerá pagado en cuanto lo apruebe.'}</p>${botonFicha(c)}${c.ficha ? otra('btn-3', 'Pagar de otra forma', 8) : ''}`);
  abreHoja('El pago no pasó', cap(que), `<p class="nota-h">No lo aceptaron. Puedes probar con otra tarjeta o pagar de otra forma.</p>${otra('btn-1', 'Intentar otra vez')}`);
}
