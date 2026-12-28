'use strict';
/* ── Recibos: en pantalla, en imagen para WhatsApp, en PDF para imprimir y en ticket de papel chiquito ── */
const ESCUELA = { n: 'MMW MDK La Industrial', sub: 'Escuela de Taekwondo', logo: '/assets/logo-moonmoowon.png' };

// El monto con letra, como en cualquier recibo
const UNIDAD = ' un dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiún veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(' ');
const DECENA = '   treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(' ');
const CENTENA = ' ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos'.split(' ');
function enLetra(n) {
  const c = Math.round(n * 100), e = Math.floor(c / 100), mil = Math.floor(e / 1000);
  if (mil > 999) return '';
  const tres = (x) => x === 100 ? 'cien' : [CENTENA[Math.floor(x / 100)], x % 100 < 30 ? UNIDAD[x % 100] : DECENA[Math.floor(x % 100 / 10)] + (x % 10 ? ' y ' + UNIDAD[x % 10] : '')].filter(Boolean).join(' ');
  return `${cap([mil && (mil === 1 ? 'mil' : tres(mil) + ' mil'), tres(e % 1000)].filter(Boolean).join(' ') || 'cero')} ${e === 1 ? 'peso' : 'pesos'} ${String(c % 100).padStart(2, '0')}/100 M.N.`;
}
const fTexto = (d) => `${d.getDate()} de ${MES[d.getMonth()]} de ${d.getFullYear()}`;
const pesos2 = (n) => '$' + (+n || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// El dinero recibido que sigue en pie: al deshacer un abono se quita el último de ese monto
function entregasDe(p) {
  const r = [];
  (p.entregas || []).forEach(x => { if (x.monto > 0) r.push(x); else { const k = r.map(y => y.monto).lastIndexOf(-x.monto); if (k >= 0) r.splice(k, 1); } });
  return r;
}
// Una mensualidad es un solo recibo; lo que va a plazos tiene uno por abono (n), y si no se dice cuál, es el último
function datosRecibo(p, n) {
  const s = al(p.alumno), mens = esMens(p), i = mesDePago(p), es = entregasDe(p), k = mens || n === undefined ? es.length - 1 : n, e = es[k], op = /Mercado Pago (\d+)/.exec(p.notas);
  const monto = mens ? p.total : e ? e.monto : p.abonado, lleva = mens ? p.total : es.slice(k + 1).reduce((a, x) => a - x.monto, p.abonado), aPlazos = !mens && monto < p.total;
  return {
    folio: mens || !e ? String(p.id) : `${p.id}-${k + 1}`, monto, letra: enLetra(monto),
    que: mens ? `Mensualidad de ${MES[i % 12]} de ${Math.floor(i / 12)}` : aPlazos ? `Abono a ${p.concepto}` : p.concepto,
    filas: [['Pagó', p.tutor || (s ? s.tutor : '')], ['Alumno', s ? s.n : ''], ['Fecha de pago', fTexto(mens || !e ? p.fecha : e.d)], ['Forma de pago', mens ? formaTxt(p) : 'En el dojang'], ['Operación', op ? 'Mercado Pago ' + op[1] : ''], ['Recibió', e ? e.de : '']].filter(x => x[1]),
    saldo: aPlazos ? [['Costo total', pesos2(p.total)], ['Lleva pagado', pesos2(lleva)], ['Resta', pesos2(p.total - lleva)]] : []
  };
}

// Un renglón por abono, con su recibo
const filasEntregas = (p) => entregasDe(p).map((e, n) => `<button class="hist" data-act="recibo" data-p="${esc(p.id)}" data-n="${n}"><div>Abono ${n + 1}<small>${fLarga(e.d)}</small></div><span class="num con-ico">${$$(e.monto)}${ico('sig', 15)}</span></button>`).join('');

/* ── La hoja, igual para padres y maestro ── */
let RECIBO = null;
function hojaRecibo(p, n, volver) {
  const r = datosRecibo(p, n);
  abreHoja('Recibo', 'No. ' + r.folio, `<div class="recibo"><small>${ESCUELA.n}</small><b class="num">${$$(r.monto)}</b><p>${esc(r.que)}</p>${[...r.filas, ...r.saldo].map(([a, b]) => `<div class="dato"><span>${a}</span><b>${esc(b)}</b></div>`).join('')}</div>${FORM_ERR}
  ${EN_PANEL ? `<button class="btn btn-1 btn-g" data-act="recibo-ticket">${ico('impresora', 18)}Imprimir ticket</button>` : ''}
  <button class="btn ${EN_PANEL ? 'btn-3' : 'btn-1'} btn-g" ${EN_PANEL ? 'style="margin-top:8px"' : ''} data-act="recibo-pdf">${ico('bajar', 17)}Descargar PDF</button>
  <button class="btn btn-3 btn-g" style="margin-top:8px" data-act="recibo-imagen">${ico('compartir', 17)}Compartir imagen</button>
  <p class="pista">${EN_PANEL ? 'El ticket es para impresora térmica de 58 mm.' : 'El PDF es para imprimirlo.'} Es un recibo de la escuela, no una factura.</p>`, { volver });
  // Se preparan antes de que los pida: el teléfono solo deja compartir justo después del toque
  RECIBO = { nombre: `recibo-${r.folio}-${norm(r.que).replace(/[^a-z0-9]+/g, '-')}`, pdf: pdfRecibos([r]), imagen: imagenRecibo(r), ticket: EN_PANEL ? pdfTicket(r) : null };
  [RECIBO.pdf, RECIBO.imagen, RECIBO.ticket].forEach(x => x && x.catch(() => {}));
}
ACC.recibo = (t) => {
  const p = D.pagos.find(x => String(x.id) === t.dataset.p), n = t.dataset.n;
  if (p && p.listo) return reciboNuevo(p, p.listo);
  if (p) hojaRecibo(p, n === undefined ? n : +n, EN_PANEL ? p.alumno : ACC['f-pagos']);
};
// Recién cobrado: el número de recibo lo da el servidor, así que se espera a que quede guardado
function reciboNuevo(p, guardado) {
  abreHoja('Recibo', '', '<p class="nota-h" id="recibo-espera" role="status">Guardando el cobro…</p>');
  guardado.then((ok) => {
    if (!document.getElementById('recibo-espera')) return;
    const q = ok !== false && p.id && D.pagos.find(x => x.id === p.id);
    if (q) hojaRecibo(q); else cerrarIns();
  });
}

function bajar(blob, nombre) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
// Abre el menú de compartir del teléfono: ahí están Imprimir, Guardar y la aplicación de la impresora. Regresa false si no se puede
async function compartir(blob, nombre) {
  const f = new File([blob], nombre, { type: blob.type });
  if (!navigator.canShare || !navigator.canShare({ files: [f] })) return false;
  try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') return false; }
  return true;
}
// En el iPhone una página instalada no descarga bien, pero su menú de compartir guarda e imprime
async function darPDF(promesa, nombre) {
  try {
    const b = await promesa;
    if (ES_IOS && await compartir(b, nombre + '.pdf')) return;
    bajar(b, nombre + '.pdf'); aviso('PDF descargado');
  } catch (_) { errorForm('No se pudo hacer el PDF. Intenta de nuevo.'); }
}
ACC['recibo-pdf'] = () => darPDF(RECIBO.pdf, RECIBO.nombre);
ACC['recibos-pdf'] = () => { const s = hijoActual(); darPDF(pdfRecibos(recibosDe(s)), 'recibos-' + norm(nom1(s))); };
ACC['recibo-imagen'] = async () => {
  try { const b = await RECIBO.imagen; if (!await compartir(b, RECIBO.nombre + '.png')) { bajar(b, RECIBO.nombre + '.png'); aviso('Imagen guardada'); } }
  catch (_) { errorForm('No se pudo hacer la imagen. Puedes tomarle captura.'); }
};
// Todos los de un hijo, del más nuevo al más viejo
const recibosDe = (s) => D.pagos.filter(p => p.alumno === s.id || (!p.alumno && p.resp === s.resp)).flatMap(p => esMens(p) ? [{ f: p.fecha, r: datosRecibo(p) }] : entregasDe(p).map((e, n) => ({ f: e.d, r: datosRecibo(p, n) }))).sort((a, b) => b.f - a.f).map(x => x.r);
// Con teléfono sale por la aplicación de la impresora; con computadora, por la ventana de imprimir
ACC['recibo-ticket'] = async () => {
  try {
    const b = await RECIBO.ticket; if (ES_TEL && await compartir(b, 'ticket-' + RECIBO.nombre + '.pdf')) return;
    const u = URL.createObjectURL(b), f = document.createElement('iframe'), viejo = document.getElementById('imprime');
    if (viejo) viejo.remove();
    f.id = 'imprime'; f.title = 'Ticket'; f.src = u;
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) { open(u, '_blank'); } };
    document.body.append(f);
  } catch (_) { errorForm('No se pudo preparar el ticket. Intenta de nuevo.'); }
};

/* ── Un PDF escrito a mano: texto, líneas y el logotipo. No hay que descargar ninguna librería y pesa pocos KB ── */
// Lo que mide cada letra de Helvetica, que todo lector de PDF ya trae: del espacio a la ~, en milésimas
const MIDE = {
  n: [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584],
  b: [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584]
};
// Signos que no están en esa lista: su código, y lo que miden en normal y en negrita
const SIGNO = { '…': [133, 1000, 1000], '–': [150, 556, 556], '—': [151, 1000, 1000], '‘': [145, 222, 278], '’': [146, 222, 278], '“': [147, 333, 500], '”': [148, 333, 500], '¿': [191, 611, 611], '¡': [161, 333, 333], '·': [183, 278, 278], 'í': [237, 278, 278], 'ï': [239, 278, 278] };
const letrasPDF = (t) => [...String(t).normalize('NFC')].map(c => SIGNO[c] || (c >= ' ' && c <= '~') || (c >= '\u00a0' && c <= '\u00ff') ? c : c.normalize('NFD')[0]).filter(c => SIGNO[c] || (c >= ' ' && c <= '\u00ff'));
const mideTxt = (t, talla, b) => letrasPDF(t).reduce((m, c) => m + (SIGNO[c] ? SIGNO[c][b ? 2 : 1] : MIDE[b ? 'b' : 'n'][c.normalize('NFD').charCodeAt(0) - 32] || 556), 0) * talla / 1000;
const hexPDF = (t) => letrasPDF(t).map(c => (SIGNO[c] ? SIGNO[c][0] : c.charCodeAt(0)).toString(16).padStart(2, '0')).join('');
function renglones(t, ancho, talla, b) {
  const r = [''], cabe = (x) => mideTxt(x, talla, b) <= ancho;
  String(t).trim().split(/\s+/).forEach(w => {
    const u = r[r.length - 1]; if (cabe(u ? u + ' ' + w : w)) { r[r.length - 1] = u ? u + ' ' + w : w; return; }
    if (u) r.push('');
    while (!cabe(w)) { let k = w.length - 1; while (k > 1 && !cabe(w.slice(0, k))) k--; r[r.length - 1] = w.slice(0, k); r.push(''); w = w.slice(k); }   // una palabra larguísima se parte
    r[r.length - 1] = w;
  });
  return r;
}
// Una página. Las medidas van en puntos (72 por pulgada) y se cuentan desde arriba
function lienzo(w, h) {
  const ops = [], f = (n) => +n.toFixed(2), color = (c) => [1, 3, 5].map(k => f(parseInt(c.slice(k, k + 2), 16) / 255)).join(' ');
  return {
    w, h, ops,
    texto(t, x, y, { talla = 10, b = false, tinta = '#101828', al = 'i' } = {}) {
      const X = al === 'd' ? x - mideTxt(t, talla, b) : al === 'c' ? x - mideTxt(t, talla, b) / 2 : x;
      ops.push(`${color(tinta)} rg BT /${b ? 'B' : 'N'} ${talla} Tf ${f(X)} ${f(h - y)} Td <${hexPDF(t)}> Tj ET`);
    },
    linea(x1, x2, y, { tinta = '#d3d7de', puntos = false } = {}) { ops.push(`${color(tinta)} RG .7 w [${puntos ? '2 2' : ''}] 0 d ${f(x1)} ${f(h - y)} m ${f(x2)} ${f(h - y)} l S`); },
    logo(x, y, e) { ops.push(`q ${f(e)} 0 0 ${f(e)} ${f(x)} ${f(h - y - e)} cm /L Do Q`); }
  };
}
function escribePDF(paginas, logo, titulo) {
  const partes = [], pos = []; let n = 0;
  const pon = (x) => { const b = typeof x === 'string' ? Uint8Array.from(x, c => c.charCodeAt(0)) : x; partes.push(b); n += b.length; };
  const objeto = (k, dic, flujo) => { pos[k] = n; pon(`${k} 0 obj\n<<${dic}${flujo ? `/Length ${flujo.length}` : ''}>>`); if (flujo) { pon('\nstream\n'); pon(flujo); pon('\nendstream'); } pon('\nendobj\n'); };
  pon('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  objeto(1, '/Type/Catalog/Pages 2 0 R/Lang(es-MX)/ViewerPreferences<</DisplayDocTitle true>>');
  objeto(2, `/Type/Pages/Count ${paginas.length}/Kids[${paginas.map((_, i) => `${7 + i * 2} 0 R`).join(' ')}]`);
  objeto(3, '/Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding');
  objeto(4, '/Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding');
  objeto(5, `/Title<${hexPDF(titulo)}>/Author<${hexPDF(ESCUELA.n)}>`);
  if (logo) objeto(6, `/Type/XObject/Subtype/Image/Width ${logo.lado}/Height ${logo.lado}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode`, logo.datos); else objeto(6, '');
  paginas.forEach((p, i) => {
    objeto(7 + i * 2, `/Type/Page/Parent 2 0 R/MediaBox[0 0 ${p.w} ${p.h}]/Resources<</Font<</N 3 0 R/B 4 0 R>>${logo ? '/XObject<</L 6 0 R>>' : ''}>>/Contents ${8 + i * 2} 0 R`);
    objeto(8 + i * 2, '', p.ops.join('\n'));
  });
  const x = n; pon(`xref\n0 ${pos.length}\n0000000000 65535 f \n${pos.slice(1).map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${pos.length}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(partes, { type: 'application/pdf' });
}
const cargaLogo = () => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = ESCUELA.logo; });
// Sobre blanco. El papel térmico solo tiene negro: para el ticket se pasa a grises y se le sube el contraste
const listos = {};
const logoPDF = (gris) => listos[gris] || (listos[gris] = preparaLogo(gris).then(l => { if (!l) delete listos[gris]; return l; }));
async function preparaLogo(gris) {
  const i = await cargaLogo(); if (!i) return null;
  const lado = 320, c = document.createElement('canvas'), x = c.getContext('2d'), k = lado / Math.max(i.width, i.height); c.width = c.height = lado;
  x.fillStyle = '#fff'; x.fillRect(0, 0, lado, lado); x.drawImage(i, (lado - i.width * k) / 2, (lado - i.height * k) / 2, i.width * k, i.height * k);
  if (gris) { const d = x.getImageData(0, 0, lado, lado), v = d.data; for (let j = 0; j < v.length; j += 4) v[j] = v[j + 1] = v[j + 2] = Math.max(0, Math.min(255, (v[j] * .3 + v[j + 1] * .59 + v[j + 2] * .11 - 128) * 1.7 + 140)); x.putImageData(d, 0, 0); }
  const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .92));
  return { lado, datos: new Uint8Array(await b.arrayBuffer()) };
}
const contacto = () => { const wa = formas().wa; return wa ? 'WhatsApp ' + telTxt(wa) : ''; };

// Media carta, un recibo por página
async function pdfRecibos(rs) {
  const logo = await logoPDF(false), W = 396, H = 612, M = 38, gris = '#4e5869';
  const paginas = rs.map(r => {
    const p = lienzo(W, H), fila = ([a, b], y, fuerte) => {
      const ls = renglones(b, 200, 11, true);
      p.linea(M, W - M, y); p.texto(a, M, y + 19, { talla: 10.5, tinta: gris, b: fuerte }); ls.forEach((l, k) => p.texto(l, W - M, y + 19 + k * 14, { talla: 11, b: true, al: 'd' }));
      return y + 28 + (ls.length - 1) * 14;
    };
    if (logo) p.logo(M, 36, 52);
    p.texto(ESCUELA.n, M + 64, 56, { talla: 13, b: true }); p.texto(ESCUELA.sub, M + 64, 71, { talla: 9.5, tinta: gris }); if (contacto()) p.texto(contacto(), M + 64, 84, { talla: 9.5, tinta: gris });
    p.texto('Recibo de pago', M, 128, { talla: 17, b: true }); p.texto('No. ' + r.folio, W - M, 128, { talla: 12, b: true, al: 'd' });
    p.texto(pesos2(r.monto), M, 178, { talla: 34, b: true }); p.texto(r.letra, M, 196, { talla: 9.5, tinta: gris });
    let y = 214; [['Concepto', r.que], ...r.filas].forEach(x => { y = fila(x, y); });
    r.saldo.forEach(x => { y = fila(x, y, x[0] === 'Resta'); });
    p.linea(M, W - M, y);
    if (EN_PANEL) { p.linea(W / 2 - 84, W / 2 + 84, H - 84, { tinta: '#101828' }); p.texto('Firma o sello de la escuela', W / 2, H - 70, { talla: 9.5, tinta: gris, al: 'c' }); }
    p.texto('Es un recibo de la escuela, no una factura.', W / 2, H - 34, { talla: 8.5, tinta: gris, al: 'c' });
    return p;
  });
  return escribePDF(paginas, logo, rs.length > 1 ? 'Recibos de ' + ESCUELA.n : `Recibo ${rs[0].folio} de ${ESCUELA.n}`);
}
// Papel de 58 mm: la impresora marca 48 mm, y el largo es el que haga falta
async function pdfTicket(r) {
  const logo = await logoPDF(true), W = 136, C = W / 2, M = 3, N = '#000000';
  const dibuja = (alto) => {
    const p = lienzo(W, alto); let y = 6;
    const parrafo = (t, talla, b, sep = 1.25, al = 'c') => renglones(t, W - 2 * M, talla, b).forEach(l => { y += talla * sep; p.texto(l, al === 'c' ? C : M, y, { talla, b, al, tinta: N }); });
    const corte = () => { y += 8; p.linea(M, W - M, y, { tinta: N, puntos: true }); y += 2; };
    if (logo) { p.logo(C - 23, y, 46); y += 49; }
    parrafo(ESCUELA.n, 10.5, true); parrafo(ESCUELA.sub, 8, false); if (contacto()) parrafo(contacto(), 8, false);
    corte(); parrafo('RECIBO DE PAGO', 9.5, true, 1.4); parrafo('No. ' + r.folio, 9, false);
    y += 3; parrafo(pesos2(r.monto), 22, true, 1.1); y += 2; parrafo(r.letra, 7.5, false); corte();
    [['Concepto', r.que], ...r.filas].forEach(([a, b]) => { y += 3; parrafo(a, 7.5, false, 1.2, 'i'); parrafo(b, 9.5, true, 1.2, 'i'); });
    if (r.saldo.length) { corte(); r.saldo.forEach(([a, b]) => { y += 12; p.texto(a, M, y, { talla: 8.5, tinta: N, b: a === 'Resta' }); p.texto(b, W - M, y, { talla: 9, b: true, al: 'd', tinta: N }); }); }
    corte(); parrafo('¡Gracias por su pago!', 9, true, 1.4); parrafo('Es un recibo de la escuela, no una factura.', 7.5, false);
    return { p, y };
  };
  const { y } = dibuja(2000);
  return escribePDF([dibuja(Math.ceil(y + 22)).p], logo, `Ticket ${r.folio} de ${ESCUELA.n}`);
}

/* ── La imagen, para mandarla por WhatsApp ── */
async function imagenRecibo(r) {
  const logo = await cargaLogo(), filas = [...r.filas, ...r.saldo, ['Recibo', 'No. ' + r.folio]];
  const W = 1080, H = 760 + filas.length * 96, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H;
  const letra = (peso, talla, tinta) => { x.font = `${peso} ${talla}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`; x.fillStyle = tinta; };
  const cabe = (t, ancho) => { if (x.measureText(t).width <= ancho) return t; while (t && x.measureText(t + '…').width > ancho) t = t.slice(0, -1); return t + '…'; };
  x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#fff'; x.beginPath(); x.roundRect ? x.roundRect(60, 60, W - 120, H - 120, 40) : x.rect(60, 60, W - 120, H - 120); x.fill();
  if (logo) { const e = 130 / Math.max(logo.width, logo.height); x.drawImage(logo, (W - logo.width * e) / 2, 110, logo.width * e, logo.height * e); }
  x.textAlign = 'center';
  letra(600, 36, '#4e5869'); x.fillText(ESCUELA.n, W / 2, 300);
  letra(700, 128, '#101828'); x.fillText($$(r.monto), W / 2, 460);
  letra(400, 42, '#4e5869'); x.fillText(cabe(r.que, W - 260), W / 2, 535);
  filas.forEach(([a, b], n) => {
    const y = 672 + n * 96;
    x.fillStyle = 'rgba(16,24,40,.12)'; x.fillRect(130, y - 60, W - 260, 2);
    x.textAlign = 'left'; letra(400, 37, '#4e5869'); x.fillText(a, 130, y);
    x.textAlign = 'right'; letra(600, 37, '#101828'); x.fillText(cabe(b, 520), W - 130, y);
  });
  x.textAlign = 'center'; letra(400, 30, '#697284'); x.fillText('Es un recibo de la escuela, no una factura.', W / 2, H - 100);
  return new Promise((ok, mal) => c.toBlob(b => b ? ok(b) : mal(new Error('sin imagen')), 'image/png'));
}
