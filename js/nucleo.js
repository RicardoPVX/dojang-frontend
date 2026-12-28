'use strict';
/* ── Reglas de la escuela ── */
let CUOTA = 500;                 // la que el maestro escribe en su panel llega con los datos
const INICIO = 2026 * 12 + 10;   // Las mensualidades corren desde noviembre de 2026
const MESES_EXAMEN = 2;
const EN_PANEL = location.pathname.startsWith('/maestro');
const EN_PRUEBAS = ['localhost', '127.0.0.1'].includes(location.hostname);
const API_URL = EN_PRUEBAS ? 'http://localhost:3001' : 'https://dojang-backend-niwf.onrender.com';
// A dónde llegan los padres con las invitaciones y los enlaces, aunque el panel se abra desde una vista previa
const SITIO = EN_PRUEBAS ? location.origin : 'https://dojang-tm69.vercel.app';

// Solo en pruebas locales se puede simular otra fecha: ?hoy=2028-02-16
const HOY = (() => {
  const q = EN_PRUEBAS && new URLSearchParams(location.search).get('hoy');
  const d = q ? fechaDe(q) : new Date();
  d.setHours(0, 0, 0, 0);
  return d;
})();
const HOY_I = HOY.getFullYear() * 12 + HOY.getMonth();

const MES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const MES3 = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const DIA = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const DIA3 = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const KC = { examen:'#c58a12', torneo:'#2b6cb0', fogueo:'#c53030', otro:'#6b46c1', cobro:'#1b7340' };
const TIPO = { examen:'Examen', torneo:'Torneo', fogueo:'Fogueo', otro:'Otro' };

// Los 13 grados en su orden real; el id es el de la tabla cintas
const BELTS = [
  {id:1,n:'Blanco',g:'',c:'#f2f2ee',t:'#3a3f4a'},{id:2,n:'Amarillo',g:'10 Kup',c:'#f4d548',t:'#4c3c00'},{id:3,n:'Naranja',g:'9 Kup',c:'#ee8a2a',t:'#3f1f00'},
  {id:9,n:'Naranja Avanzado',g:'8 Kup',c:'#ee8a2a',t:'#3f1f00',f:'#2f9e54'},{id:4,n:'Verde',g:'7 Kup',c:'#2f9e54',t:'#fff'},{id:10,n:'Verde Avanzado',g:'6 Kup',c:'#2f9e54',t:'#fff',f:'#2563c4'},
  {id:5,n:'Azul',g:'5 Kup',c:'#2563c4',t:'#fff'},{id:11,n:'Azul Avanzado',g:'4 Kup',c:'#2563c4',t:'#fff',f:'#7a4a26'},{id:6,n:'Marrón',g:'3 Kup',c:'#7a4a26',t:'#fff'},
  {id:12,n:'Marrón Avanzado',g:'2 Kup',c:'#7a4a26',t:'#fff',f:'#c8281e'},{id:7,n:'Rojo',g:'1 Kup',c:'#c8281e',t:'#fff'},{id:13,n:'Rojo Avanzado',g:'Ieby Poom / Ieby Dan',c:'#c8281e',t:'#fff',f:'#111'},{id:8,n:'Negro',g:'',c:'#16181d',t:'#fff'}];
const beltI = (id) => Math.max(0, BELTS.findIndex(b => b.id === +id));
const gradoTxt = (b) => b.n + (b.g ? ' · ' + b.g : '');

/* ── Utilidades ── */
const $$ = (n) => '$' + (+n || 0).toLocaleString('es-MX', { maximumFractionDigits: 2 });
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
function fechaDe(v) { const [y, m, d] = String(v).split('T')[0].split('-').map(Number); return new Date(y, m - 1, d); }
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const fCorta = (d) => d.getDate() + ' ' + MES3[d.getMonth()];
const fLarga = (d) => d.getDate() + ' ' + MES3[d.getMonth()] + ' ' + d.getFullYear();
const mismoDia = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const nom1 = (s) => s.n.split(' ')[0];
// Un teléfono sirve si trae 10 dígitos; acepta "+52 961 123 4567"
const tel10 = (t) => { const d = String(t ?? '').replace(/\D/g, ''); return d.length >= 10 ? d.slice(-10) : ''; };
const telTxt = (t) => { const d = tel10(t); return d ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : String(t ?? ''); };
const whats = (t, texto) => `https://wa.me/52${tel10(t)}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
const horaTxt = (h) => { const [a, b] = String(h || '').split(':').map(Number); return isNaN(a) ? '' : `${a % 12 || 12}:${String(b || 0).padStart(2, '0')} ${a < 12 ? 'am' : 'pm'}`; };
const mismaPersona = (a, b) => { const o = (t) => norm(t).trim().split(/\s+/).sort().join(' '); return o(a) === o(b); };
const lista = (xs) => { const u = xs[xs.length - 1]; return xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + (/^h?i(?!e)/.test(norm(u)) ? ' e ' : ' y ') + u; };   // Renata e Iker
const haceTxt = (f) => { const m = Math.max(0, Math.round((Date.now() - f) / 6e4)); return m < 1 ? 'hace un momento' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : m < 2880 ? 'hace un día' : `hace ${Math.floor(m / 1440)} días`; };
const textoAtraso = (d) => d === 0 ? 'vence hoy' : d === 1 ? 'venció ayer' : 'hace ' + d + ' días';
// Con fijo se queda en el teléfono; sin él, se olvida al cerrar la pestaña
const leer = (k, fijo) => { try { return JSON.parse((fijo ? localStorage : sessionStorage).getItem(k)); } catch (_) { return null; } };
const guardar = (k, v, fijo) => { try { const c = fijo ? localStorage : sessionStorage; v === null ? c.removeItem(k) : c.setItem(k, JSON.stringify(v)); } catch (_) {} };
const espera = (ms) => new Promise(r => setTimeout(r, ms));

const ICON = {
  hoy:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>',cobros:'<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18"/>',
  cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',familias:'<circle cx="9" cy="8.5" r="3.3"/><path d="M3.2 19.5a5.8 5.8 0 0111.6 0M16 5.6a3.2 3.2 0 010 5.9M17.5 14.3a5.6 5.6 0 013.3 5.2"/>',
  mas:'<path d="M12 5v14M5 12h14"/>',puntos:'<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7"/>',x:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',lupa:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>',persona:'<circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 20a7.2 7.2 0 0114.4 0"/>',
  evento:'<path d="M5 20V5l7 3 7-3v15"/>',msg:'<path d="M4.5 6.5h15v10h-9l-4 3.5v-3.5h-2z"/>',atras:'<path d="M14.5 5.5L8 12l6.5 6.5"/>',sig:'<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
  caja:'<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',lista:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  altavoz:'<path d="M4 10v4h3.5L15 18.5v-13L7.5 10zM18.3 9.2a4 4 0 010 5.6"/>',calx:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M9.8 13.2l4.4 4.4M14.2 13.2l-4.4 4.4"/>',
  banco:'<path d="M4 9.5L12 5l8 4.5M5 20h14M6.5 10v7M10.2 10v7M13.8 10v7M17.5 10v7"/>',compartir:'<path d="M12 15V4M8 7.5L12 3.5l4 4M6 11.5H5v9h14v-9h-1"/>',campana:'<path d="M6.5 16.5V11a5.5 5.5 0 0111 0v5.5l1.5 1.5H5zM10 20.5h4"/>',
  recibo:'<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2zM9 8.5h6M9 12.5h6"/>',inicio:'<rect x="6.5" y="3" width="11" height="18" rx="2.5"/><path d="M12 8.5v6M9.5 12l2.5 2.5 2.5-2.5"/>',bajar:'<path d="M12 4v11M8 11.5l4 4 4-4M5 19.5h14"/>',impresora:'<path d="M7.5 8.5V4h9v4.5M7.5 17H5.3a1.8 1.8 0 01-1.8-1.8v-4.9a1.8 1.8 0 011.8-1.8h13.4a1.8 1.8 0 011.8 1.8v4.9a1.8 1.8 0 01-1.8 1.8h-2.2M7.5 13.8h9V20h-9z"/>',alerta:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16.3h.01"/>'
};
const ico = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const av = (s) => { const b = BELTS[s.cinta]; return `<span class="av" style="background:${b.c};color:${b.t}">${esc(s.n[0])}</span>`; };

/* ── Física: resortes interrumpibles (amortiguación + respuesta) ── */
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
function resorte(o) {
  if (reduce.matches) { o.fn(o.a); o.fin && o.fin(); return { alto() {}, get x() { return o.a; }, get v() { return 0; } }; }
  let x = o.de, v = o.v || 0, ult = performance.now(), raf, parado = false;
  const k = (2 * Math.PI / o.r) ** 2, c = 4 * Math.PI * (o.d ?? 1) / o.r, eps = o.eps || .25;
  const acabar = () => { if (parado) return; parado = true; cancelAnimationFrame(raf); clearTimeout(g); x = o.a; v = 0; o.fn(x); o.fin && o.fin(); };
  const g = setTimeout(acabar, 1600); // si el navegador pausa la pestaña, no se queda a medias
  function paso(t) {
    if (parado) return;
    const dt = Math.min((t - ult) / 1000, 1 / 30); ult = t;
    for (let i = 0; i < 4; i++) { const h = dt / 4, a = -k * (x - o.a) - c * v; v += a * h; x += v * h; }
    if (Math.abs(x - o.a) < eps && Math.abs(v) < eps * 12) return acabar();
    o.fn(x); raf = requestAnimationFrame(paso);
  }
  raf = requestAnimationFrame(paso);
  return { alto() { parado = true; cancelAnimationFrame(raf); clearTimeout(g); }, get x() { return x; }, get v() { return v; } };
}
const proyectar = (v, d = .998) => v / 1000 * d / (1 - d);
const elastico = (s, dim, k = .55) => s * dim * k / (dim + k * Math.abs(s));
function rastro() {
  const h = [];
  return {
    add(x) { const t = performance.now(); h.push([x, t]); while (h.length > 1 && t - h[0][1] > 100) h.shift(); },
    v() { if (h.length < 2) return 0; const a = h[0], b = h[h.length - 1], dt = (b[1] - a[1]) / 1000; return dt > 0 ? (b[0] - a[0]) / dt : 0; }
  };
}
const vibra = (ms = 10) => { if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(ms); };

/* ── Sesión y API ── */
// La de un padre se recuerda en su teléfono; la de la escuela se olvida al cerrar la pestaña.
// El panel ignora la recordada: el maestro puede tener abierto el portal de una familia en el mismo teléfono
let SESION = leer('dojang-sesion') || (EN_PANEL ? null : leer('dojang-sesion', true));
function guardarSesion() {
  guardar('dojang-sesion', SESION && !SESION.fija ? SESION : null);
  if (!EN_PANEL) guardar('dojang-sesion', SESION && SESION.fija ? SESION : null, true);
}
const esAdmin = () => SESION && SESION.rol === 'admin';
const esFamilia = () => SESION && SESION.rol === 'responsable';

async function api(ruta, op = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = op.token || (SESION && SESION.token);
  if (token) headers.Authorization = 'Bearer ' + token;
  let res;
  try {
    res = await fetch(API_URL + ruta, { method: op.method || 'GET', headers, body: op.body ? JSON.stringify(op.body) : undefined });
  } catch (_) {
    const e = new Error('No hay conexión con el servidor'); e.red = true; throw e;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(data.error || 'Error ' + res.status); e.status = res.status; e.data = data;
    if (res.status === 401 && SESION && ruta !== '/api/auth/login') sesionVencida();
    throw e;
  }
  return data;
}

/* ── Datos ── */
const D = { alumnos: [], pagos: [], eventos: [], examenes: [], dudas: [], clases: [], equipo: [], maestros: [], familias: [], avisos: [], tablon: [], faltas: [], recados: [], cobros: [], opciones: null, objetivo: null, copia: null };
const mapAlumno = (a) => ({
  id: a.num_control, n: a.nombre, resp: a.num_control_responsable, tutor: a.responsable_nombre || '', tel: a.responsable_tel || '',
  par: a.parentesco || '', cinta: beltI(a.id_cinta_actual), dia: a.dia_pago === 15 ? 15 : 1,
  nac: a.fecha_nacimiento ? String(a.fecha_nacimiento).split('T')[0] : '', ingreso: a.fecha_ingreso ? fechaDe(a.fecha_ingreso) : new Date(HOY),
  edad: a.fecha_nacimiento ? Math.floor((HOY - fechaDe(a.fecha_nacimiento)) / (365.25 * 864e5)) : null,
  email: a.email || '', dir: a.direccion || '', sangre: a.tipo_sangre || '', emer: a.contacto_emergencia || '', telEmer: a.tel_emergencia || '', med: a.notas_medicas || '',
  claseId: a.id_clase ? String(a.id_clase) : '', claseN: a.clase_nombre || '', claseDias: a.clase_dias || '', claseIni: (a.clase_hora_inicio || '').slice(0, 5), claseFin: (a.clase_hora_fin || '').slice(0, 5)
});
const mapPago = (p) => ({
  id: p.id_pago, resp: p.num_control_responsable, alumno: p.num_control_alumno || null, concepto: p.tipo_pago || 'Pago',
  total: parseFloat(p.monto_total) || 0, abonado: parseFloat(p.monto_abonado) || 0, fecha: p.fecha_pago ? fechaDe(p.fecha_pago) : new Date(HOY),
  estado: p.estado_pago || 'Pendiente', mes: parseInt(p.mes_correspondiente) || null, anio: p.anio_correspondiente || null, tutor: p.responsable_nombre || '', notas: p.notas || '', forma: p.metodo_pago || '',
  entregas: (p.entregas || []).map(e => ({ monto: +e.monto, d: new Date(e.fecha), de: e.recibio || '' }))
});
const mapEvento = (e) => ({ id: e.id_evento, t: e.titulo || '', k: KC[e.tipo] ? e.tipo : 'otro', d: e.fecha ? fechaDe(e.fecha) : new Date(HOY), l: e.lugar || '', desc: e.descripcion || '' });
const mapExamen = (x) => ({ id: x.id_examen, al: x.num_control_alumno || null, d: x.fecha ? fechaDe(x.fecha) : new Date(HOY), r: x.resultado || 'Pendiente', cinta: x.id_cinta_aspirada ? beltI(x.id_cinta_aspirada) : null, obs: x.observaciones || '', nombre: x.nombre_examen || '', sede: x.sede || '' });
const mapDuda = (d) => ({ id: d.id_duda, de: d.remitente || 'Familia', resp: d.num_control || null, t: d.mensaje || '', al: d.num_control_alumno || null, f: d.fecha ? new Date(d.fecha) : new Date(), leida: !!d.leido });
const mapAviso = (v) => ({ id: v.id_aviso, al: v.num_control_alumno, i: v.anio * 12 + v.mes - 1, f: new Date(v.creado_en), descartado: !!v.descartado_en, transf: v.forma === 'transferencia' });
const mapTablon = (v) => ({ id: v.id_aviso, t: v.texto || '', f: new Date(v.creado_en), desde: v.sin_clase_desde ? fechaDe(v.sin_clase_desde) : null, hasta: v.sin_clase_hasta ? fechaDe(v.sin_clase_hasta) : null, vence: fechaDe(v.vence) });
const mapFalta = (x) => ({ al: x.num_control_alumno, dia: x.fecha });
const mapRecado = (r) => ({ id: r.id_avance, al: r.num_control_alumno, t: r.observacion || '', d: r.fecha ? fechaDe(r.fecha) : new Date(HOY), de: r.instructor_nombre || '' });
const mapCobro = (c) => ({ id: c.id_cobro, ref: c.referencia, monto: parseFloat(c.monto) || 0, estado: c.estado, forma: c.forma || '', ficha: c.ficha_url || '', vence: c.ficha_vence ? new Date(c.ficha_vence) : null, f: new Date(c.creado_en), resp: c.num_control_responsable || '', de: c.responsable_nombre || '', revisar: c.revisar || '', pag: c.pagado_en ? new Date(c.pagado_en) : null, meses: (c.meses || []).map(m => ({ al: m.num_control_alumno, i: m.anio * 12 + m.mes - 1, pago: m.id_pago })) });
const mapClase = (c) => ({ id: String(c.id_clase), n: c.nombre || 'Clase', dias: c.dia_semana || '', ini: (c.hora_inicio || '').slice(0, 5), fin: (c.hora_fin || '').slice(0, 5), maestro: c.id_instructor ? String(c.id_instructor) : '', maestroN: c.instructor_nombre || '' });
const mapEquipo = (e) => ({ id: e.id_articulo, n: e.descripcion || '', talla: e.talla_modelo || '', precio: parseFloat(e.precio_unitario) || 0, stock: parseInt(e.stock) || 0, min: parseInt(e.stock_minimo) ?? 2 });
const mapMaestro = (i) => ({ id: String(i.id_instructor), n: i.nombre || '', cargo: i.cargo || '', grado: i.grado_cinta || '', email: i.email || '', tel: i.telefono || '', usuario: i.username || '' });
// cuenta: sin · quitada (se le retiró el acceso) · confirmar (espera al maestro) · activa
const mapFamilia = (f) => ({
  resp: f.num_control, n: f.nombre || '', tel: f.telefono || '',
  cuenta: f.registrado_en ? (f.confirmada ? 'activa' : 'confirmar') : f.requiere_revision ? 'quitada' : 'sin', revisar: !!f.requiere_revision,
  usuario: f.registrado_en ? f.username : '', desde: f.registrado_en ? new Date(f.registrado_en) : null, telReg: f.telefono_registro || '',
  pidio: f.recuperar_pedido_en ? new Date(f.recuperar_pedido_en) : null, enlace: f.enlace_vence && new Date(f.enlace_vence) > new Date() ? new Date(f.enlace_vence) : null
});

const SECUNDARIO = new Set(['avisos', 'tablon', 'faltas', 'recados', 'cobros', 'opciones']);
const MAPAS = { alumnos: mapAlumno, pagos: mapPago, eventos: mapEvento, examenes: mapExamen, dudas: mapDuda, clases: mapClase, equipo: mapEquipo, maestros: mapMaestro, familias: mapFamilia, avisos: mapAviso, tablon: mapTablon, faltas: mapFalta, recados: mapRecado, cobros: mapCobro };
async function pedirDatos() {
  const rol = SESION.rol, pide = { alumnos: '/api/alumnos', eventos: '/api/eventos', examenes: '/api/examenes', tablon: '/api/tablon', faltas: '/api/faltas', recados: '/api/avances', opciones: '/api/cobros/opciones' };
  if (rol !== 'instructor') { pide.pagos = '/api/pagos'; pide.dudas = '/api/dudas'; pide.avisos = '/api/avisos-pago'; pide.cobros = '/api/cobros'; }
  if (rol !== 'responsable') { pide.clases = '/api/clases'; pide.objetivo = '/api/ajustes'; }
  if (rol === 'admin') { pide.equipo = '/api/equipo'; pide.maestros = '/api/instructores'; pide.familias = '/api/familias'; }
  // Lo secundario no tumba la página: si el servidor todavía no lo tiene, solo esa parte no se muestra
  const claves = Object.keys(pide), res = await Promise.all(claves.map(k => api(pide[k]).catch(e => { if (SECUNDARIO.has(k) && (e.status === 404 || e.status >= 500)) return null; throw e; })));
  return Object.fromEntries(claves.map((k, i) => [k, res[i]]));
}
function ponDatos(r) {
  Object.keys(r).forEach(k => { D[k] = r[k] === null ? null : k === 'objetivo' ? r[k].objetivo_alumnos : k === 'opciones' ? r[k] : r[k].map(MAPAS[k]); });
  CUOTA = (D.opciones && D.opciones.mensualidad) || CUOTA;
  reindexa();
}
async function cargarDatos() { const r = await pedirDatos(); if (!SESION) return; ponDatos(r); D.copia = null; guardaCopia(r); }
function vaciarDatos() { Object.keys(D).forEach(k => { D[k] = ['objetivo', 'opciones', 'copia'].includes(k) ? null : []; }); reindexa(); }

/* La última información se queda en el teléfono del padre: el portal abre al instante mientras el servidor despierta.
   Lo médico y la dirección no se guardan ahí; al cerrar sesión se borra todo */
const DELICADO = ['direccion', 'tipo_sangre', 'contacto_emergencia', 'tel_emergencia', 'notas_medicas', 'email'];
function guardaCopia(r) {
  if (!esFamilia() || !SESION.fija) return;
  const alumnos = r.alumnos.map(a => Object.fromEntries(Object.entries(a).filter(([k]) => !DELICADO.includes(k))));
  guardar('dojang-copia', { de: SESION.username, f: Date.now(), r: { ...r, alumnos } }, true);
}
function leeCopia() {
  const c = SESION && SESION.fija ? leer('dojang-copia', true) : null;
  return c && c.de === SESION.username && Date.now() - c.f < 30 * 864e5 ? c : null;
}
// Después de que el padre cambia algo, la copia también: al volver a abrir no debe ver lo de antes
let tCopia;
function renuevaCopia() { clearTimeout(tCopia); if (esFamilia() && SESION.fija) tCopia = setTimeout(async () => { try { guardaCopia(await pedirDatos()); } catch (_) {} }, 1500); }

const al = (id) => D.alumnos.find(s => s.id === id);
const hijos = (resp) => D.alumnos.filter(s => s.resp === resp);
const eventoPor = (id) => D.eventos.find(x => String(x.id) === String(id));
const esMens = (p) => p.concepto === 'Mensualidad';
const planes = () => D.pagos.filter(p => !esMens(p));
const planesDe = (s) => planes().filter(p => p.alumno === s.id || (!p.alumno && p.resp === s.resp));

/* Una mensualidad cuenta para el mes que se pagó, no para la fecha en que se registró */
let indice = new Map();
const mesDePago = (p) => p.mes ? p.anio * 12 + p.mes - 1 : p.fecha.getFullYear() * 12 + p.fecha.getMonth();
function reindexa() {
  indice = new Map();
  D.pagos.filter(esMens).forEach(p => {
    const i = mesDePago(p);
    if (p.alumno) indice.set(p.alumno + ':' + i, p);
    else hijos(p.resp).forEach(s => indice.set(s.id + ':' + i, p));   // los antiguos sin alumno se identifican por su tutor
  });
}
const inicioDe = (s) => Math.max(INICIO, s.ingreso.getFullYear() * 12 + s.ingreso.getMonth());
function estado(s, i) {
  const p = indice.get(s.id + ':' + i);
  if (p) return { t: 'pagado', p, f: p.fecha };
  if (i < inicioDe(s)) return { t: 'na' };
  const due = new Date(Math.floor(i / 12), i % 12, s.dia);
  if (due > HOY) return { t: 'futuro', due };
  return { t: 'debe', due, dias: Math.round((HOY - due) / 864e5) };
}
function pendientes() {
  const r = [];
  D.alumnos.forEach(s => { for (let i = inicioDe(s); i <= HOY_I; i++) { const e = estado(s, i); if (e.t === 'debe') r.push({ s, i, dias: e.dias }); } });
  return r.sort((a, b) => b.dias - a.dias);
}
const pendientesDe = (s) => pendientes().filter(p => p.s.id === s.id);
// «Ya pagué»: el aviso solo cuenta mientras la mensualidad siga pendiente; al cobrarla deja de mostrarse
const avisoDe = (s, i) => (D.avisos || []).find(v => v.al === s.id && v.i === i);
const avisado = (s, i) => { const v = avisoDe(s, i); return !!v && !v.descartado; };
const mesTxt = (i) => MES[i % 12] + (Math.abs(i - HOY_I) < 7 ? '' : ' de ' + Math.floor(i / 12));   // cerca de hoy el año sobra
// Lo que ya se puede pagar: lo pendiente, lo de este mes y lo del que sigue
function porPagar(s) {
  const r = [];
  for (let i = inicioDe(s); i <= HOY_I + 1; i++) { const e = estado(s, i); if (e.t === 'debe' || e.t === 'futuro') r.push({ s, i, e }); }
  return r;
}
const fichaDe = (s, i) => (D.cobros || []).find(c => c.estado === 'pendiente' && c.meses.some(m => m.al === s.id && m.i === i));
// «diciembre de Renata y Emiliano» · «diciembre y enero de Renata»
function queMeses(xs) {
  const de = new Map(); xs.forEach(({ s, i }) => de.set(i, [...(de.get(i) || []), nom1(s)]));
  const g = [...de].sort((a, b) => a[0] - b[0]), iguales = new Set(g.map(([, n]) => n.join())).size === 1;
  return iguales ? `${lista(g.map(([i]) => mesTxt(i)))} de ${lista(g[0][1])}` : lista(g.map(([i, n]) => `${mesTxt(i)} de ${lista(n)}`));
}
const queCobro = (c) => queMeses(c.meses.map(m => ({ s: al(m.al), i: m.i })).filter(x => x.s));
const formaTxt = (p) => ({ Contado: 'En el dojang', 'En línea': 'En línea', Transferencia: 'Transferencia' }[p.forma] || p.forma || 'En el dojang');
const formas = () => { const o = D.opciones || {}; return { linea: !!o.en_linea, banco: o.transferencia || null, wa: tel10(o.whatsapp) }; };
const examenesDe = (s) => D.examenes.filter(x => x.al === s.id).sort((a, b) => b.d - a.d);
function proxExamen(s) {
  const x = examenesDe(s)[0], d = new Date(x ? x.d : s.ingreso);
  d.setMonth(d.getMonth() + MESES_EXAMEN);
  return d;
}
const listosExamen = () => D.alumnos.filter(s => s.cinta < BELTS.length - 1 && proxExamen(s) <= HOY);
const inicioMeses = () => Math.max(HOY_I - 4, INICIO);

const NUM_DIA = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
const diasDe = (txt) => String(txt || '').split(',').map(x => NUM_DIA[norm(x).trim()]).filter(x => x !== undefined);
const diasTxt = (txt) => { const d = diasDe(txt); return d.length ? d.map(x => DIA3[x]).join(', ') : ''; };
// Sus próximas clases, sin los días que la escuela canceló
function clases(s, n) {
  const dias = diasDe(s.claseDias), r = []; if (!dias.length) return r;
  const ahora = new Date(), [h, m] = (s.claseFin || '23:59').split(':').map(Number);
  const yaPaso = mismoDia(ahora, HOY) && (ahora.getHours() * 60 + ahora.getMinutes() > h * 60 + m);
  for (let k = yaPaso ? 1 : 0; k <= 31 && r.length < n; k++) {
    const d = new Date(HOY); d.setDate(d.getDate() + k);
    if (dias.includes(d.getDay()) && !sinClase(d)) r.push({ d, cuando: cuandoTxt(d) });
  }
  return r;
}
const cuandoTxt = (d) => { const k = Math.round((d - HOY) / 864e5); return k === 0 ? 'hoy' : k === 1 ? 'mañana' : `el ${DIA[d.getDay()]}${k > 6 ? ' ' + fCorta(d) : ''}`; };
// El aviso que cancela las clases de un día, si lo hay
const sinClase = (d) => (D.tablon || []).find(v => v.desde && d >= v.desde && d <= v.hasta);
function tituloSinClase(v) {
  const k = Math.round((v.desde - HOY) / 864e5), uno = mismoDia(v.desde, v.hasta);
  if (!uno) return v.desde <= HOY ? `No hay clase hasta el ${DIA[v.hasta.getDay()]} ${fCorta(v.hasta)}` : `No hay clase del ${fCorta(v.desde)} al ${fCorta(v.hasta)}`;
  return k === 0 ? 'Hoy no hay clase' : k === 1 ? 'Mañana no hay clase' : `No hay clase el ${DIA[v.desde.getDay()]} ${fCorta(v.desde)}`;
}
const noVa = (s, d) => (D.faltas || []).some(x => x.al === s.id && x.dia === iso(d));

/* ── Escrituras: la pantalla no espera al servidor, y si falla lo dice y permite reintentar ── */
let enVuelo = 0, tGuardando;
const indGuardando = document.getElementById('guardando');
async function escribir(fn) {
  enVuelo++;
  clearTimeout(tGuardando);
  tGuardando = setTimeout(() => indGuardando.classList.add('ver'), 1200);
  try { return await fn(); }
  finally {
    enVuelo--;
    if (!enVuelo) { clearTimeout(tGuardando); indGuardando.classList.remove('ver'); }
  }
}
addEventListener('beforeunload', (e) => { if (enVuelo) { e.preventDefault(); e.returnValue = ''; } });

/* ── Aviso con deshacer ── */
let deshacerFn = null, reintentoFn = null, otraFn = null, avisoT, avisoH;
const avisoEl = document.getElementById('aviso'), avisoTx = document.getElementById('aviso-t'), avisoBt = document.getElementById('aviso-b'), avisoOt = document.getElementById('aviso-o');
function mostrarAviso(t, boton, dura, otra) {
  avisoTx.textContent = t; otraFn = otra ? otra.fn : null;
  avisoBt.hidden = !boton; if (boton) avisoBt.textContent = boton;
  avisoOt.hidden = !otra; if (otra) avisoOt.textContent = otra.t;
  avisoEl.classList.toggle('doble', !!otra); avisoEl.classList.toggle('solo', !boton && !otra); avisoEl.style.padding = otra ? '' : boton ? '8px 8px 8px 16px' : '11px 16px';
  avisoEl.classList.add('ver');
  clearTimeout(avisoT); avisoH && avisoH.alto();
  avisoH = resorte({ de: parseFloat(avisoEl.dataset.p || 0), a: 1, r: .32, d: .9, eps: .002, fn: p => { avisoEl.dataset.p = p; avisoEl.style.opacity = Math.min(1, p); avisoEl.style.transform = `translateX(-50%) translateY(${(1 - p) * 14}px) scale(${.96 + .04 * p})`; } });
  avisoT = setTimeout(ocultarAviso, dura);
}
// otra: lo que sigue después de guardar, por ejemplo el recibo { t, fn }
function aviso(t, undo, otra) { avisoEl.classList.remove('error'); deshacerFn = undo || null; reintentoFn = null; mostrarAviso(t, undo ? 'Deshacer' : '', otra ? 12000 : undo ? 6500 : 3500, otra); }
function falla(t, reintentar) { avisoEl.classList.add('error'); deshacerFn = null; reintentoFn = reintentar || null; mostrarAviso(t, reintentar ? 'Reintentar' : '', 12000); }
function ocultarAviso() {
  clearTimeout(avisoT); avisoH && avisoH.alto(); avisoEl.classList.remove('ver');
  avisoH = resorte({ de: parseFloat(avisoEl.dataset.p || 0), a: 0, r: .22, eps: .002, fn: p => { avisoEl.dataset.p = p; avisoEl.style.opacity = Math.max(0, p); avisoEl.style.transform = `translateX(-50%) translateY(${(1 - p) * 10}px)`; } });
}
avisoBt.onclick = () => { if (reintentoFn) { const f = reintentoFn; reintentoFn = null; ocultarAviso(); f(); } else hacerDeshacer(); };
avisoOt.onclick = () => { const f = otraFn; otraFn = null; ocultarAviso(); f && f(); };
function hacerDeshacer() { if (!deshacerFn) return; const f = deshacerFn; deshacerFn = null; f(); repinta(); ocultarAviso(); }
