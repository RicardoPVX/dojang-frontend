'use strict';
/* ── Padres: el vínculo con sus hijos, sus cuentas y el objetivo de alumnos ── */
const familia = (resp) => D.familias.find(f => f.resp === resp);
const nomPadre = (f) => f.n.split(' ')[0];
const deQuien = (resp, menos) => lista(hijos(resp).filter(s => s.id !== menos).map(nom1));
const relacion = (f) => { const ps = new Set(hijos(f.resp).map(s => s.par)); return `${ps.size === 1 && [...ps][0] ? [...ps][0] : 'Familia'} de ${deQuien(f.resp)}`; };
const conCuenta = (f) => !!f && (f.cuenta === 'activa' || f.cuenta === 'confirmar');
const ETQ_CUENTA = { sin: ['Sin cuenta', 'e-neu'], quitada: ['Sin acceso', 'e-neu'], confirmar: ['Por confirmar', 'e-av'], activa: ['Con cuenta', 'e-ok'] };
const etqCuenta = (f) => { if (!f) return ''; const [t, c] = !conCuenta(f) && !tel10(f.tel) ? ['Falta teléfono', 'e-av'] : ETQ_CUENTA[f.cuenta]; return `<span class="etq ${c}">${t}</span>`; };
const rutaFam = (f, extra = '') => '/api/familias/' + encodeURIComponent(f.resp) + extra;

// Lo que regresa el servidor se refleja también en las fichas de sus hijos
function actualizaFamilia(f, r) {
  Object.assign(f, mapFamilia(r));
  hijos(f.resp).forEach(s => { s.tutor = f.n; s.tel = f.tel; });
  pintar();
}

/* ── Lo que espera al maestro: cuentas por confirmar y contraseñas olvidadas ── */
const porAtender = () => D.familias.filter(f => f.cuenta === 'confirmar' || f.pidio);
function seccionCuentas() {
  const fs = porAtender(); if (!fs.length) return '';
  return `<div class="sec"><div class="sec-t"><h2>Cuentas de padres</h2></div><div class="card lista">${fs.map(f => {
    const conf = f.cuenta === 'confirmar';
    return `<div class="fila" tabindex="0" data-key="pa-${esc(f.resp)}" data-act="padre" data-r="${esc(f.resp)}"><span class="cmd-ico">${ico('persona', 18)}</span><div class="fila-c"><b>${esc(f.n)}</b><small style="white-space:normal">${conf ? `Quiere entrar · ${esc(relacion(f))}` : f.enlace ? 'Enlace creado, falta que lo use' : `Olvidó su contraseña · ${haceTxt(f.pidio)}`}</small></div><button class="btn btn-2" data-act="${conf ? 'padre' : 'enlace'}" data-r="${esc(f.resp)}">${conf ? 'Revisar' : f.enlace ? 'Otro enlace' : 'Enviar enlace'}</button></div>`;
  }).join('')}</div></div>`;
}

/* ── La ficha del padre ── */
const invitacion = (f) => `Hola ${nomPadre(f)}. Ya está listo el portal para padres de MMW MDK La Industrial. Ahí verás los pagos, los exámenes y los eventos de ${deQuien(f.resp)}.\n\nCrea tu cuenta aquí:\n${SITIO}/#crear\n\nTe pedirá el nombre completo de ${nom1(hijos(f.resp)[0])} y este teléfono.`;
const botonesInvitar = (f) => `${tel10(f.tel)
  ? `<a class="btn btn-1 btn-g" href="${esc(whats(f.tel, invitacion(f)))}" target="_blank" rel="noopener">Invitar por WhatsApp</a>`
  : `<p class="pista mal">Le falta un teléfono a 10 dígitos. Sin él, tendrás que confirmar su cuenta a mano.</p><button class="btn btn-1 btn-g" data-act="padre-editar" data-r="${esc(f.resp)}">Agregar su teléfono</button>`}
  <button class="btn btn-3 btn-g" style="margin-top:8px" data-act="copiar" data-t="${esc(invitacion(f))}">Copiar invitación</button>`;

const CUENTA_DE = {
  sin: (f) => `<p class="nota-h">Todavía no la crea. Lo hace en el portal, con el nombre completo de ${hijos(f.resp).length > 1 ? 'cualquiera de sus hijos' : esc(nom1(hijos(f.resp)[0]))} y su teléfono.</p>${botonesInvitar(f)}`,
  quitada: (f) => `<p class="nota-h">Le quitaste el acceso. Si vuelve a crear una cuenta, tendrás que confirmarla tú.</p>${botonesInvitar(f)}`,
  confirmar: (f) => {
    const otro = tel10(f.telReg) !== tel10(f.tel);
    return `<p class="nota-h">Eligió el usuario <b>${esc(f.usuario)}</b> ${haceTxt(f.desde)}${otro ? ', pero escribió un teléfono distinto al que tienes' : ''}.${f.revisar ? ' Antes le habías quitado el acceso.' : ''} Confírmala solo si sabes que es su papá, su mamá o su tutor.</p>
    <div class="dato"><span>Escribió</span><b>${esc(telTxt(f.telReg))} · <a href="${esc(whats(f.telReg))}" target="_blank" rel="noopener">WhatsApp</a></b></div><div class="dato"><span>Tú tienes</span><b>${esc(telTxt(f.tel) || 'Ninguno')}</b></div>
    ${otro ? `<label class="casilla"><input type="checkbox" id="cf-tel" ${tel10(f.tel) ? '' : 'checked'}><span>Guardar el teléfono que escribió</span></label>` : ''}${FORM_ERR}
    <button class="btn btn-1 btn-g" data-act="confirmar-cuenta" data-r="${esc(f.resp)}">Confirmar cuenta</button><button class="btn btn-peligro btn-g" style="margin-top:8px" data-act="quitar-acceso" data-r="${esc(f.resp)}">No la reconozco</button>`;
  },
  activa: (f) => `<div class="dato"><span>Usuario</span><b>${esc(f.usuario)}</b></div><div class="dato"><span>Desde</span><b>${fLarga(f.desde)}</b></div>
    ${f.pidio ? `<div class="dato"><span>Olvidó su contraseña</span><b>${haceTxt(f.pidio)} · <button class="txt" data-act="quitar-aviso" data-r="${esc(f.resp)}">Descartar</button></b></div>` : ''}${FORM_ERR}
    <button class="btn ${f.pidio ? 'btn-1' : 'btn-2'} btn-g" style="margin-top:10px" data-act="enlace" data-r="${esc(f.resp)}">Enlace para elegir otra contraseña</button><button class="btn btn-peligro btn-g" style="margin-top:8px" data-act="quitar-acceso" data-r="${esc(f.resp)}">Quitar acceso</button>`
};
function abrePadre(resp) {
  const f = familia(resp), ks = hijos(resp); if (!f || !ks.length) return cerrarIns();
  const repetida = D.familias.find(x => x.resp !== resp && mismaPersona(x.n, f.n)), suHijo = repetida && hijos(repetida.resp)[0];
  abreHoja(f.n, relacion(f), `<div class="bloque" style="margin-top:4px"><h3>Su cuenta${etqCuenta(f)}</h3>${CUENTA_DE[f.cuenta](f)}</div>
  <div class="bloque"><h3>${ks.length > 1 ? 'Sus hijos en la escuela' : 'Su hijo o hija'}<button data-act="vincular" data-r="${esc(resp)}">Vincular otro</button></h3>${ks.map(s => `<button class="hist con-av" data-act="abrir" data-id="${esc(s.id)}">${av(s)}<span>${esc(s.n)}<small>${gradoTxt(BELTS[s.cinta])}</small></span>${ico('sig', 16)}</button>`).join('')}
  ${suHijo ? `<div class="duda"><b>Hay otra ficha con este nombre</b><p>Es de ${esc(deQuien(repetida.resp))}. Si es la misma persona, júntalas para que tenga una sola cuenta.</p><button class="btn btn-3" data-act="vincular-a" data-id="${esc(suHijo.id)}" data-r="${esc(resp)}">Vincular a ${esc(nom1(suHijo))} aquí</button></div>` : ''}</div>
  <div class="bloque"><h3>Sus datos<button data-act="padre-editar" data-r="${esc(resp)}">Editar</button></h3><div class="dato"><span>Teléfono</span><b>${tel10(f.tel) ? `<a href="tel:${tel10(f.tel)}">${telTxt(f.tel)}</a> · <a href="${whats(f.tel)}" target="_blank" rel="noopener">WhatsApp</a>` : `<span class="mal">${f.tel ? esc(f.tel) + ', incompleto' : 'Falta'}</span>`}</b></div></div>`, { completa: true });
}
ACC.padre = (t) => abrePadre(t.dataset.r);

ACC['padre-editar'] = (t) => {
  const f = familia(t.dataset.r);
  abreHoja('Datos de ' + nomPadre(f), relacion(f), `${campo('Nombre completo', `<input id="pf-n" maxlength="100" autocomplete="off" value="${esc(f.n)}">`)}${campo('Teléfono de WhatsApp', `<input id="pf-t" maxlength="20" inputmode="tel" autocomplete="off" value="${esc(telTxt(f.tel))}">`)}<p class="pista">Con este teléfono confirma quién es al crear su cuenta, y ahí le llega el enlace si olvida su contraseña.</p>${FORM_ERR}<button class="btn btn-1 btn-g" data-act="padre-guardar" data-r="${esc(f.resp)}">Guardar</button>`, { volver: () => abrePadre(f.resp), foco: tel10(f.tel) ? null : '#pf-t' });
};
ACC['padre-guardar'] = (t) => {
  const f = familia(t.dataset.r), nombre = val('pf-n'), tel = val('pf-t');
  if (!nombre) return errorForm('Escribe el nombre.');
  if (tel && !tel10(tel) && tel !== f.tel) return errorForm('Revisa el teléfono: deben ser 10 dígitos.');
  enviarForm(t, async () => { actualizaFamilia(f, await api(rutaFam(f), { method: 'PUT', body: { nombre, telefono: tel10(tel) || tel } })); abrePadre(f.resp); aviso('Datos guardados'); });
};
ACC['confirmar-cuenta'] = (t) => {
  const f = familia(t.dataset.r), casilla = document.getElementById('cf-tel');
  enviarForm(t, async () => { actualizaFamilia(f, await api(rutaFam(f, '/confirmar'), { method: 'POST', body: { guardar_telefono: !!(casilla && casilla.checked) } })); abrePadre(f.resp); aviso(`${nomPadre(f)} ya puede entrar`); });
};
ACC['quitar-acceso'] = (t) => {
  const f = familia(t.dataset.r), conf = f.cuenta === 'confirmar';
  hojaConfirma({ titulo: conf ? '¿Rechazar esta cuenta?' : `¿Quitarle el acceso a ${nomPadre(f)}?`, texto: `${conf ? '' : 'Su sesión se cierra en este momento. '}Sus hijos y sus pagos no cambian. Si vuelve a crear una cuenta, tendrás que confirmarla tú.`, boton: conf ? 'Rechazar' : 'Quitar acceso', volver: () => abrePadre(f.resp), fn: async () => {
    actualizaFamilia(f, await api(rutaFam(f, '/cuenta'), { method: 'DELETE' })); abrePadre(f.resp); aviso(conf ? 'Cuenta rechazada' : 'Acceso retirado');
  } });
};

/* ── Recuperar contraseña: el enlace sale por el WhatsApp del maestro, al teléfono que ya tiene del padre ── */
ACC.enlace = (t) => {
  const f = familia(t.dataset.r);
  enviarForm(t, async () => {
    const r = await api(rutaFam(f, '/enlace'), { method: 'POST' }); actualizaFamilia(f, r.familia);
    const msg = `Hola ${nomPadre(f)}. Con este enlace eliges tu contraseña nueva del portal de MMW MDK:\n\n${SITIO}/#clave=${r.token}\n\nTu usuario es ${f.usuario}. El enlace sirve una sola vez y vence en 24 horas.`;
    abreHoja('Enlace para ' + nomPadre(f), 'Sirve una vez y vence en 24 horas', `<div class="mensaje">${esc(msg)}</div>
    ${tel10(f.tel) ? `<a class="btn btn-1 btn-g" href="${esc(whats(f.tel, msg))}" target="_blank" rel="noopener">Enviar por WhatsApp</a>` : '<p class="pista mal">No tiene un teléfono a 10 dígitos. Cópialo y dáselo en persona.</p>'}
    <button class="btn btn-3 btn-g" style="margin-top:8px" data-act="copiar" data-t="${esc(msg)}">Copiar mensaje</button><p class="pista">Mándalo solo a ${tel10(f.tel) ? 'su teléfono' : 'esa persona'}: quien lo abra puede cambiar la contraseña.</p>`, { volver: () => abrePadre(f.resp) });
  });
};
ACC['quitar-aviso'] = (t) => {
  const f = familia(t.dataset.r);
  enviarForm(t, async () => { actualizaFamilia(f, await api(rutaFam(f, '/recuperar'), { method: 'DELETE' })); abrePadre(f.resp); });
};

/* ── Vincular: un alumno tiene un padre; un padre, todos los hijos que haga falta ── */
// Mover al único hijo de alguien cierra la cuenta de esa persona, salvo que sea la misma en dos fichas
function consecuencia(s, destino) {
  const a = familia(s.resp); if (!conCuenta(a) || hijos(s.resp).length > 1) return '';
  if (destino && mismaPersona(a.n, destino.n) && !conCuenta(familia(destino.resp))) return `Su cuenta ${a.usuario} se conserva.`;
  return `${a.n} se queda sin hijos aquí y su cuenta ${a.usuario} se cerrará.`;
}
function listaVincular(resp, q) {
  const xs = D.alumnos.filter(s => s.resp !== resp && (!q || norm(s.n).includes(norm(q)) || norm(s.tutor).includes(norm(q)))).sort((a, b) => a.n.localeCompare(b.n, 'es'));
  return xs.map(s => `<button class="hist con-av" data-act="vincular-a" data-id="${esc(s.id)}" data-r="${esc(resp)}">${av(s)}<span>${esc(s.n)}<small>Hoy con ${esc(s.tutor)}</small></span></button>`).join('') || '<p class="nota-h">No hay más alumnos.</p>';
}
function hojaVincular(resp) {
  const f = familia(resp);
  abreHoja('Vincular con ' + nomPadre(f), 'Elige a su hijo o hija', `<label class="buscar">${ico('lupa', 18)}<input data-vincular="${esc(resp)}" placeholder="Buscar alumno" autocomplete="off" aria-label="Buscar alumno"></label><div id="vi-l">${listaVincular(resp, '')}</div><button class="btn btn-3 btn-g" data-act="alumno-nuevo" data-r="${esc(resp)}">Registrar un alumno nuevo</button>`, { volver: () => abrePadre(resp), completa: true });
}
ACC.vincular = (t) => hojaVincular(t.dataset.r);
ACC['vincular-a'] = (t) => {
  const s = al(t.dataset.id), f = familia(t.dataset.r);
  const misma = mismaPersona(s.tutor, f.n);
  hojaConfirma({ titulo: `¿Vincular a ${nom1(s)} con ${f.n}?`, texto: `${misma ? 'Quedará en la misma cuenta' : `Ahora está con ${s.tutor}`}. Sus pagos se van con ${nom1(s)}. ${consecuencia(s, f)}`, boton: 'Vincular', suave: true, volver: () => misma ? abrePadre(f.resp) : hojaVincular(f.resp), fn: async () => {
    await api(`/api/alumnos/${encodeURIComponent(s.id)}/tutor`, { method: 'PUT', body: { num_control_responsable: f.resp } });
    await cargarDatos(); pintar(); abrePadre(f.resp); aviso(`${nom1(s)} ahora está con ${nomPadre(f)}`);
  } });
};

/* En la ficha del alumno se escribe el nombre del padre. Si ya está en la escuela se elige, y comparten cuenta */
let V = null;   // { s: alumno que se edita, modo: 'actual' | 'nuevo' | 'existe', resp }
const padres = () => [...new Map(D.alumnos.map(s => [s.resp, { resp: s.resp, n: s.tutor, tel: s.tel }])).values()];
function campoPadre(s, resp) {
  V = { s, modo: resp ? 'existe' : s ? 'actual' : 'nuevo', resp: resp || (s ? s.resp : '') };
  return `<div id="v-p">${htmlPadre()}</div>`;
}
function htmlPadre() {
  const { s, modo } = V, otros = s ? deQuien(s.resp, s.id) : '';
  const cab = (boton) => `<h3>Papá, mamá o tutor${boton || ''}</h3>`;
  if (modo === 'existe') {
    const p = padres().find(x => x.resp === V.resp), de = deQuien(p.resp, s && s.id), fin = s ? consecuencia(s, p) : '';
    return `${cab()}<div class="vinculo"><span class="cmd-ico">${ico('persona', 18)}</span><div><b>${esc(p.n)}</b><small>${de ? 'También de ' + esc(de) : 'Ya está en la escuela'}</small></div><button type="button" class="txt" data-act="v-cambiar">Cambiar</button></div><p class="pista">Los verá en una sola cuenta.</p>${fin ? `<p class="pista mal">${esc(fin)}</p>` : ''}`;
  }
  if (modo === 'actual') return `${cab('<button type="button" data-act="v-otro">Vincular con otra persona</button>')}
    ${campo('Nombre completo', `<input id="v-n" maxlength="100" autocomplete="off" value="${esc(s.tutor)}">`)}${campo('Teléfono de WhatsApp', `<input id="v-t" maxlength="20" inputmode="tel" autocomplete="off" value="${esc(telTxt(s.tel))}">`)}
    <p class="pista ${tel10(s.tel) ? '' : 'mal'}">${tel10(s.tel) ? '' : 'Falta su teléfono a 10 dígitos: con él confirma quién es al crear su cuenta. '}${otros ? `Lo que corrijas aquí también cambia en ${esc(otros)}.` : ''}</p>`;
  return `${cab(s ? '<button type="button" data-act="v-dejar">Dejar como estaba</button>' : '')}
    ${campo('Nombre completo', '<input id="v-n" data-v-nombre maxlength="100" autocomplete="off" aria-controls="v-s">')}<div id="v-s"></div>
    ${campo('Teléfono de WhatsApp', '<input id="v-t" maxlength="20" inputmode="tel" autocomplete="off">')}
    <p class="pista" id="v-h">Con ese teléfono y el nombre de su hijo creará su propia cuenta.</p>${s && consecuencia(s) ? `<p class="pista mal">${esc(consecuencia(s))}</p>` : ''}`;
}
function sugierePadres(q) {
  const ws = norm(q).trim().split(/\s+/).filter(Boolean), caja = document.getElementById('v-s'), pista = document.getElementById('v-h');
  const xs = norm(q).trim().length < 2 ? [] : padres().filter(p => !(V.s && p.resp === V.s.resp) && ws.every(w => norm(p.n).split(/\s+/).some(x => x.startsWith(w)))).slice(0, 4);
  caja.innerHTML = xs.length ? `<div class="sugs"><small>Ya están en la escuela</small>${xs.map(p => `<button type="button" data-act="v-elegir" data-r="${esc(p.resp)}"><b>${esc(p.n)}</b><small>De ${esc(deQuien(p.resp))}</small></button>`).join('')}</div>` : '';
  const igual = xs.find(p => mismaPersona(p.n, q));
  pista.className = igual ? 'pista mal' : 'pista';
  pista.textContent = igual ? 'Ya hay alguien con ese nombre. Si es la misma persona, elígela en la lista para que tenga una sola cuenta.' : 'Con ese teléfono y el nombre de su hijo creará su propia cuenta.';
}
const pintaPadre = (cambios) => { Object.assign(V, cambios); document.getElementById('v-p').innerHTML = htmlPadre(); };
ACC['v-elegir'] = (t) => pintaPadre({ modo: 'existe', resp: t.dataset.r });
ACC['v-cambiar'] = () => { pintaPadre({ modo: 'nuevo', resp: '' }); document.getElementById('v-n').focus({ preventScroll: true }); };
ACC['v-otro'] = ACC['v-cambiar'];
ACC['v-dejar'] = () => pintaPadre({ modo: 'actual', resp: V.s.resp });
ins.addEventListener('input', (e) => {
  if (e.target.matches('[data-v-nombre]')) sugierePadres(e.target.value);
  if (e.target.matches('[data-vincular]')) document.getElementById('vi-l').innerHTML = listaVincular(e.target.dataset.vincular, e.target.value.trim());
});
// Lo que quedó escrito: { actual } corrige al mismo padre, { resp } vincula con uno que ya está, y si no, es alguien nuevo
function leePadre() {
  if (V.modo === 'existe') return { resp: V.resp };
  const nombre = val('v-n'), tel = val('v-t'), igual = V.modo === 'actual' && tel === telTxt(V.s.tel);
  if (!nombre) return { error: 'Escribe el nombre del papá, la mamá o el tutor.' };
  if (tel && !tel10(tel) && !igual) return { error: 'Revisa el teléfono: deben ser 10 dígitos.' };
  return { actual: V.modo === 'actual', nombre, tel: tel10(tel) || tel };
}
// Después del alta, lo que sigue es que el padre cree su cuenta
function hojaAlta(s) {
  const f = familia(s.resp), otros = deQuien(s.resp, s.id);
  if (!f) { abreIns(s.id, null, true); aviso('Alumno registrado'); return; }   // los maestros auxiliares no manejan cuentas
  abreHoja(`${nom1(s)} ya está en la escuela`, 'Con ' + f.n, `${conCuenta(f) ? `<p class="nota-h">${esc(nomPadre(f))} ya tiene cuenta y verá a ${esc(nom1(s))}${otros ? ` junto con ${esc(otros)}` : ''}${f.cuenta === 'confirmar' ? ' en cuanto la confirmes' : ''}.</p>` : `<p class="nota-h">Ahora ${esc(nomPadre(f))} puede crear su cuenta${otros ? ` y verá a ${esc(deQuien(f.resp))}` : ''}.</p>${botonesInvitar(f)}`}<button class="btn btn-3 btn-g" style="margin-top:8px" data-act="abrir" data-id="${esc(s.id)}">Ver la ficha de ${esc(nom1(s))}</button>`);
}

/* ── Cuántos alumnos hay y cuántos quieres tener ── */
// Cada bloque blanco es un alumno; los apagados son los que faltan
function tarjetaMeta() {
  const n = D.alumnos.length, o = D.objetivo, falta = o ? Math.max(0, o - n) : 0, total = Math.max(n, o || 0), adm = esAdmin();
  const col = total <= 25 ? Math.max(total, 1) : Math.ceil(total / Math.ceil(total / 25));
  const cuadros = total <= 150 ? `<div class="meta-g" style="--col:${col}" aria-hidden="true">${'<i></i>'.repeat(n)}${'<i class="falta"></i>'.repeat(falta)}</div>` : `<div class="barra-p"><i style="transform:scaleX(${o ? Math.min(1, n / o) : 1})"></i></div>`;
  return `<section class="card meta" aria-label="Alumnos"><div class="meta-c"><div class="meta-n"><b class="num">${n}</b><span>${falta ? `de ${o} alumnos` : n === 1 ? 'alumno' : 'alumnos'}</span></div>${adm ? `<button class="btn btn-2" data-act="objetivo">${!o ? 'Fijar objetivo' : falta ? 'Cambiar objetivo' : 'Fijar uno nuevo'}</button>` : ''}</div>${cuadros}
  <p class="${o && !falta ? 'logrado' : ''}">${!o ? 'Todavía no hay un objetivo de alumnos.' : falta ? `Falta${falta === 1 ? '' : 'n'} ${falta} para el objetivo.` : `Objetivo de ${o} cumplido.`}</p></section>`;
}
const textoMeta = (v) => { const n = D.alumnos.length; return !v ? 'Escribe cuántos alumnos quieres tener.' : v > n ? `Te faltaría${v - n === 1 ? '' : 'n'} ${v - n}.` : 'Ya llegaste a ese número.'; };
const leeMeta = () => parseInt(val('o-n').replace(/\D/g, '')) || 0;
ACC.objetivo = () => {
  const n = D.alumnos.length, v = D.objetivo && D.objetivo > n ? D.objetivo : Math.ceil((n + 1) / 5) * 5, chips = [5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 75, 100, 150, 200].filter(x => x > n).slice(0, 5);
  abreHoja('Objetivo de alumnos', `Hoy tienes ${n}`, `<div class="meta-ed"><button data-act="meta-paso" data-d="-1" aria-label="Uno menos">−</button><input id="o-n" data-meta inputmode="numeric" maxlength="4" autocomplete="off" value="${v}" aria-label="Objetivo de alumnos" aria-describedby="o-f"><button data-act="meta-paso" data-d="1" aria-label="Uno más">+</button></div><p class="meta-f" id="o-f" aria-live="polite">${textoMeta(v)}</p>
  <div class="chips">${chips.map(x => `<button data-act="meta-chip" data-v="${x}" aria-pressed="${x === v}">${x}</button>`).join('')}</div>${FORM_ERR}<button class="btn btn-1 btn-g" data-act="meta-guardar">Guardar objetivo</button>${D.objetivo ? '<button class="btn btn-3 btn-g" style="margin-top:8px" data-act="meta-quitar">Quitar objetivo</button>' : ''}`);
};
function escribeMeta(v) {
  document.getElementById('o-n').value = v || '';
  document.getElementById('o-f').textContent = textoMeta(v);
  ins.querySelectorAll('[data-act=meta-chip]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === v));
}
ACC['meta-paso'] = (t) => escribeMeta(Math.min(9999, Math.max(1, leeMeta() + +t.dataset.d)));
ACC['meta-chip'] = (t) => escribeMeta(+t.dataset.v);
ins.addEventListener('input', (e) => { if (e.target.matches('[data-meta]')) escribeMeta(leeMeta()); });
function ponObjetivo(v) {
  const antes = D.objetivo; D.objetivo = v; cerrarIns(); pintar();
  const mandar = (x) => escribir(() => api('/api/ajustes/objetivo', { method: 'PUT', body: { objetivo: x } }));
  const g = mandar(v).then(() => true).catch(() => { D.objetivo = antes; repinta(); falla('No se guardó el objetivo', () => ponObjetivo(v)); return false; });
  aviso(v ? `Objetivo: ${v} alumnos` : 'Objetivo quitado', () => { D.objetivo = antes; g.then(ok => { if (ok) mandar(antes).catch(() => { D.objetivo = v; repinta(); falla('No se pudo deshacer'); }); }); });
}
ACC['meta-guardar'] = () => { const v = leeMeta(); if (v < 1) return errorForm('Escribe un número de alumnos.'); ponObjetivo(v); };
ACC['meta-quitar'] = () => ponObjetivo(null);
