'use strict';

/* ─── Default data ───────────────────────────────── */
const DEFAULT_DATA = {
  empresas: ['AiFink Lab SL', 'Inmensia', 'Capital4Trade', 'SL Propia', 'Personal', 'Holding'],
  personas: ['Jonatan', 'Ernesto', 'Equipo', 'Externo'],
  estrategias: [
    { id: 'e1', nombre: 'Estrat. 1', empresa: 'AiFink Lab SL', responsable: 'Jonatan', estado: 'Descartado', fecha: '2026-06-10', detalle: '' },
    { id: 'e2', nombre: 'Estrat. 2', empresa: 'Inmensia',      responsable: 'Ernesto', estado: 'Descartado', fecha: '2026-06-10', detalle: '' },
    { id: 'e3', nombre: 'Estrat. 3', empresa: '',              responsable: '',        estado: '',           fecha: '',           detalle: '' },
  ],
  proyectos: [
    { id: 'p1', estrategia: 'e1', nombre: 'Proyecto 1',          empresa: 'AiFink Lab SL', responsable: 'Jonatan', fechaInicio: '2026-01-30', fechaFin: '2026-02-13', descripcion: 'Adquisición de participaciones en gestorías de fincas', estado: 'Planificación', prioridad: 'Alta' },
    { id: 'p2', estrategia: 'e1', nombre: 'Proyecto 2',          empresa: 'AiFink Lab SL', responsable: 'Ernesto', fechaInicio: '2026-01-30', fechaFin: '2026-09-10', descripcion: 'Financiación logística para exportadores', estado: 'En Pausa', prioridad: 'Media' },
    { id: 'p3', estrategia: 'e1', nombre: 'Proyecto 3',          empresa: 'AiFink Lab SL', responsable: 'Jonatan', fechaInicio: '2026-01-30', fechaFin: '2026-09-11', descripcion: 'Optimización fiscal vía SL unipersonal + dividendos', estado: 'En Pausa', prioridad: 'Alta' },
    { id: 'p4', estrategia: 'e2', nombre: 'Proyecto 4 Inmensia', empresa: 'Inmensia',      responsable: 'Jonatan', fechaInicio: '2026-03-15', fechaFin: '2026-07-25', descripcion: 'Canal de educación financiera en español', estado: 'En Curso', prioridad: 'Media' },
  ],
  tareas: [
    { id: 't1', proyecto: 'p3', nombre: 'Tarea 1', asignada: 'Externo', fechaInicio: '2026-06-10', fechaFin: '2027-01-01', estado: 'Cerrado',       prioridad: 'Alta',  comentarios: 'Hacer seguimiento' },
    { id: 't2', proyecto: 'p1', nombre: 'Tarea 2', asignada: 'Equipo',  fechaInicio: '2026-05-13', fechaFin: '2026-05-13', estado: 'En Curso',      prioridad: 'Alta',  comentarios: 'Volcar datos' },
    { id: 't3', proyecto: 'p3', nombre: 'Tarea 3', asignada: 'Ernesto', fechaInicio: '2026-01-30', fechaFin: '2026-09-21', estado: 'En Curso',      prioridad: 'Media', comentarios: 'Esperar respuesta' },
    { id: 't4', proyecto: 'p4', nombre: 'Tarea 7', asignada: 'Externo', fechaInicio: '2026-02-23', fechaFin: '2026-08-15', estado: 'Planificación', prioridad: 'Media', comentarios: '' },
  ],
};

/* ─── State ──────────────────────────────────────── */
let data = JSON.parse(JSON.stringify(DEFAULT_DATA));
let expanded = {};
let currentTab = 'dashboard';
let modalMeta = {};
// Entradas de seguimiento (llamadas, notas...) del contacto que se está
// editando en el modal de CRM en este momento. Se rellena al abrir el modal
// y se guarda junto al resto de campos al pulsar "Guardar".
let crmSeguimientoTemp = [];
// Entradas de seguimiento añadidas EN ESTA SESIÓN del modal (no las que ya
// existían al abrirlo). Sirve para el registro de actividad de las
// Estadísticas de venta y contactos: cada entrada nueva cuenta como un
// "contacto de seguimiento" independiente del alta del contacto en sí.
let crmSeguimientoNuevosTemp = [];
let crmEtapaOriginal = '';
let chartProyectos = null;
let chartTareas    = null;
let chartEmpresas  = null;

/* ─── Firebase ───────────────────────────────────── */
const FIREBASE_CONFIG = {
  // Proyecto Firebase real en uso (moore-market-e1476). Esta apiKey no es
  // secreta por diseño (Firebase la expone siempre en el cliente); la
  // seguridad real depende exclusivamente de las Reglas de Seguridad de la
  // Realtime Database, configuradas en console.firebase.google.com — NO en
  // este archivo. Revísalas antes de considerar la app "protegida".
  apiKey:            "AIzaSyCdcl1rxrFsKHtXis92fGAcNh_Tcbqwqic",
  authDomain:        "moore-market-e1476.firebaseapp.com",
  databaseURL:       "https://moore-market-e1476-default-rtdb.europe-west1.firebasedatabase.app",
  projectId:         "moore-market-e1476",
  storageBucket:     "moore-market-e1476.firebasestorage.app",
  messagingSenderId: "809848515211",
  appId:             "1:809848515211:web:2d702f4ca8aff55523028e",
};

let fbDB = null;
let fbRef = null;
let fbConnected = false;
let dataFirebaseLoaded = false; // true solo cuando Firebase tiene datos reales
let reSubscribeHolding = null; // permite reintentar la suscripción tras el login

// initFirebase definida en el addon Firebase Compat (más abajo)
// Esta función es un placeholder que será sobreescrita
function initFirebase() {
  console.log('initFirebase placeholder - el addon lo sobreescribirá');
}

const STORAGE_KEY = 'holding-tracker-v2';

/* ─── Persistence ────────────────────────────────── */
function loadData() {
  // Firebase cargará los datos vía onValue; localStorage como fallback
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw && !fbConnected) {
      data = JSON.parse(raw);
    } else if (!fbConnected) {
      // Seed data preloaded
      const seed = {"empresas":["Moretamar Inversiones","Grupo Moore 2019","Grupo Moore Market","Yumgu International Group","Serfisan","Serfisit","Aifink Lab","Moore Capital Partners","Inmensia Gestion","VGL Investments"],"personas":["Equipo","Mariano","Victor","Jonatan","Albert","Adrian","Mar","Arthur","Juan Carlos","Mario"],"estrategias":[{"id":"_62y8jjt","nombre":"DESARROLLO DE NEGOCIO (Moore Capital Partners)","empresa":"Moore Capital Partners","responsable":"Mariano","estado":"En Curso","fecha":"2026-06-18","detalle":""},{"id":"_etf3199","nombre":"DESARROLLO DE NEGOCIO (Grupo Moore Market)","empresa":"Grupo Moore Market","responsable":"Mariano","estado":"En Curso","fecha":"2026-06-18","detalle":""},{"id":"_ly30g5m","nombre":"DESARROLLO DE NEGOCIO (Yumgu Internacional Group)","empresa":"Yumgu International Group","responsable":"Mariano","estado":"En Curso","fecha":"2026-06-18","detalle":""},{"id":"_x8ykogy","nombre":"DESARROLLO DE NEGOCIO (Serfisan)","empresa":"Serfisan","responsable":"Mariano","estado":"En Curso","fecha":"2026-06-18","detalle":""},{"id":"_ihdymq0","nombre":"DESARROLLO DE NEGOCIO (Serfisit)","empresa":"Serfisit","responsable":"Mariano","estado":"En Curso","fecha":"2026-06-18","detalle":""},{"id":"_2g5md3i","nombre":"DESARROLLO DE NEGOCIO (Aifink)","empresa":"Aifink Lab","responsable":"Mariano","estado":"En Curso","fecha":"2026-06-18","detalle":""},{"id":"_v1rks3c","nombre":"DESARROLLO DE NEGOCIO (Inmensia Gestión)","empresa":"Inmensia Gestion","responsable":"Mariano","estado":"En Curso","fecha":"2026-06-18","detalle":""},{"id":"_bi8czkn","nombre":"DESARROLLO DE NEGOCIO (VGL Investments)","empresa":"VGL Investments","responsable":"Mariano","estado":"En Curso","fecha":"2026-06-18","detalle":""}],"proyectos":[{"id":"_t29uscs","nombre":"MIRAZUR","estrategia":"_62y8jjt","empresa":"Moore Capital Partners","responsable":"Mariano","estado":"En Curso","prioridad":"Alta","fechaInicio":"2026-06-18","fechaFin":"2026-12-31","descripcion":""},{"id":"_075n6vi","nombre":"Rock Museum","estrategia":"_62y8jjt","empresa":"Moore Capital Partners","responsable":"Mariano","estado":"En Curso","prioridad":"Baja","fechaInicio":"2026-06-18","fechaFin":"2026-12-31","descripcion":""},{"id":"_3bfqt1s","nombre":"Activo Santa Maria","estrategia":"_62y8jjt","empresa":"Moore Capital Partners","responsable":"Mariano","estado":"En Curso","prioridad":"Media","fechaInicio":"2026-06-18","fechaFin":"2026-12-31","descripcion":""},{"id":"_kmqnk1i","nombre":"Pisos Venta Juanjo","estrategia":"_62y8jjt","empresa":"Moore Capital Partners","responsable":"Mariano","estado":"En Curso","prioridad":"Media","fechaInicio":"2026-06-18","fechaFin":"2026-12-31","descripcion":""},{"id":"_atlb3ad","nombre":"Adequita (Josep Adsera)","estrategia":"_62y8jjt","empresa":"Moore Capital Partners","responsable":"Mariano","estado":"En Curso","prioridad":"Alta","fechaInicio":"2026-06-18","fechaFin":"2026-12-31","descripcion":""}],"driveLinks":{"Inmensia Gestion":"https://drive.google.com/drive/folders/14OP9w6qSek27sBthbX8rm9CIqC61evbn","Grupo Moore Market":"https://drive.google.com/drive/folders/1cFCO9tejfbxhU7pxrKVhGW75fuc4PveN"},"tareas":[{"id":"_3r1ubzg","nombre":"Proyecto Eficiencia","proyecto":"_atlb3ad","asignada":"Jonatan","estado":"Cerrado","prioridad":"Alta","fechaInicio":"2026-06-18","fechaFin":"2026-12-31","comentarios":"Eficiencia constante. Configurar Claude conjunto grupo Moore Market"},{"id":"_h6nvx4q","nombre":"LBO 40M ADEQUITA","proyecto":"_atlb3ad","asignada":"Mariano","estado":"En Curso","prioridad":"Alta","fechaInicio":"2026-06-18","fechaFin":"2026-12-31","comentarios":""}],
        // Colecciones que faltaban en este arranque "en frío" (sin Firebase
        // y sin localStorage previo): sin esto, data.contactos, data.eventos,
        // etc. quedaban `undefined`, y el código que los usa sin comprobar
        // (p. ej. data.contactos.findIndex(...) al guardar un contacto CRM)
        // lanzaba un error en vez de simplemente no tener nada que mostrar.
        "usuarios": {}, "contactos": [], "prescriptores": [], "eventos": [], "crmActividad": [], "leads": [],
        "crmOkrObjetivos": {}, "okrs": [], "myaPipeline": [], "myaInversores": [],
        "myaSubadvisors": [], "manuales": [], "procesos": [], "trazabilidad": []
      };
      data = seed;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch(e) { console.warn('No se pudo guardar en localStorage:', e); }
    }
  } catch(e) { console.warn('Error inicializando datos:', e); }
}

/* saveData definida en el addon de Firebase Compat */

/* ─── Utils ──────────────────────────────────────── */
function uid() { return '_' + Math.random().toString(36).slice(2,9); }

function esc(s) {
  return String(s||'')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* ─── Identidad visual por empresa ──────────────────
   Cada empresa del grupo aporta su color de marca a
   las etiquetas donde aparece, para que el panel se
   sienta como un mosaico del holding y no un tono único. */
const EMPRESA_BRAND = {
  'aifink':        { c: '#9D2FD6', d: '#5B21B6' },  // AiFink — violeta/magenta vivo de su propia app
  'inmensia':      { c: '#E4576F', d: '#A83450' },  // Inmensia — coral
  'capital4trade': { c: '#1A3A8C', d: '#0A1D4E' },  // Capital4Trade — navy
  'c4t':           { c: '#1A3A8C', d: '#0A1D4E' },
  'sl propia':     { c: '#B07A2E', d: '#7D5518' },  // SL propia — ámbar
  'personal':      { c: '#0096C7', d: '#075E80' },  // Personal / Otra Mirada — cian
  'otra mirada':   { c: '#0096C7', d: '#075E80' },
  'holding':       { c: '#4C45A5', d: '#3A3480' },  // Holding — morado base de la app
  'moore':         { c: '#2295D8', d: '#1A6FA6' },  // Moore Market — azul de su logo (la "M")
};
const EMPRESA_FALLBACK = [
  { c: '#6E9B4E', d: '#4C6E34' }, { c: '#C1598B', d: '#8A3D63' },
  { c: '#3E8E8B', d: '#2A6360' }, { c: '#B65C3C', d: '#834028' },
  { c: '#6F7FCE', d: '#4A57A0' }, { c: '#A08A2E', d: '#75641F' },
];
function empresaBrand(nombre) {
  if (!nombre) return null;
  const key = nombre.toLowerCase();
  for (const k in EMPRESA_BRAND) { if (key.includes(k)) return EMPRESA_BRAND[k]; }
  let h = 0;
  for (let i = 0; i < nombre.length; i++) h = (h * 31 + nombre.charCodeAt(i)) >>> 0;
  return EMPRESA_FALLBACK[h % EMPRESA_FALLBACK.length];
}
function empBadge(nombre) {
  if (!nombre) return '';
  const b = empresaBrand(nombre);
  const style = b ? ` style="background:${b.c}20;color:${b.d};border-color:${b.c}55;"` : '';
  return `<span class="bdg bdg-empresa"${style}>${esc(nombre)}</span>`;
}

function fmtDate(d) {
  if (!d) return '';
  try {
    return new Date(d+'T00:00:00').toLocaleDateString('es-ES',{day:'2-digit',month:'2-digit',year:'2-digit'});
  } catch(e) { return d; }
}

function isVencido(fechaFin, estado) {
  if (!fechaFin || estado==='Cerrado' || estado==='Descartado') return false;
  return new Date(fechaFin+'T00:00:00') < new Date();
}

function statusClass(s) {
  return { 'En Curso':'s-en-curso','En Pausa':'s-en-pausa','Planificación':'s-planificacion','Cerrado':'s-cerrado','Descartado':'s-descartado' }[s] || '';
}

function calcAvance(proyId) {
  const ts = data.tareas.filter(t=>t.proyecto===proyId);
  if (!ts.length) return 0;
  return Math.round(ts.filter(t=>t.estado==='Cerrado').length / ts.length * 100);
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2500);
}

/* ─── Empresa filter sync ────────────────────────── */
// Devuelve los usuarios como lista de nombres para usar en desplegables de responsable
function getUsuariosNombres() {
  const usuarios = data.usuarios || {};
  return Object.values(usuarios)
    .filter(u => u && u.email)
    .map(u => u.nombre && u.nombre.trim() ? u.nombre.trim() : u.email)
    .filter((v, i, a) => a.indexOf(v) === i) // sin duplicados
    .sort();
}

// Helper para optList con usuarios
function optListUsuarios(selected) {
  return getUsuariosNombres()
    .map(n => `<option value="${esc(n)}" ${selected===n?'selected':''}>${esc(n)}</option>`)
    .join('');
}

// Variantes solo con usuarios que tienen acceso al módulo CRM (admin o
// accesoCRM), para los desplegables de "Responsable" del propio CRM —
// dar de alta un contacto o filtrar la tabla/pipeline no tiene sentido con
// gente que ni siquiera puede entrar al CRM.
function getUsuariosNombresCRM() {
  const usuarios = data.usuarios || {};
  return Object.values(usuarios)
    .filter(u => u && u.email && (u.rol === 'admin' || u.accesoCRM))
    .map(u => u.nombre && u.nombre.trim() ? u.nombre.trim() : u.email)
    .filter((v, i, a) => a.indexOf(v) === i) // sin duplicados
    .sort();
}
function optListUsuariosCRM(selected) {
  return getUsuariosNombresCRM()
    .map(n => `<option value="${esc(n)}" ${selected===n?'selected':''}>${esc(n)}</option>`)
    .join('');
}

/* ─── Dashboard: KPI cards ───────────────────────── */
function renderKPI() {
  // Usar funciones filtradas por empresa del usuario
  const ps = getProyectosVisibles();
  const ts = getTareasVisibles();
  const emp = (document.getElementById('filter-empresa-dash')||{}).value||'';

  const filtPs = emp ? ps.filter(p=>p.empresa===emp) : ps;
  const filtTs = emp ? ts.filter(t=>{
    const p = ps.find(p=>p.id===t.proyecto);
    return p && p.empresa===emp;
  }) : ts;

  const activos   = filtPs.filter(p=>p.estado==='En Curso').length;
  const vencidos  = filtPs.filter(p=>isVencido(p.fechaFin,p.estado)).length;
  const tEnCurso  = filtTs.filter(t=>t.estado==='En Curso').length;
  const tVencidas = filtTs.filter(t=>isVencido(t.fechaFin,t.estado)).length;
  const estratAll = getEstrategiasVisibles().filter(e=>e.nombre&&e.estado!=='Descartado');
  const estratAct = emp ? estratAll.filter(e=>e.empresa===emp).length : estratAll.length;
  const avanceTotal = filtPs.length ? Math.round(filtPs.reduce((acc,p)=>acc+calcAvance(p.id),0)/filtPs.length) : 0;

  document.getElementById('kpi-grid').innerHTML = `
    <div class="kpi-card kpi-purple kpi-clickable" data-kpi-goto="estrategias" title="Ver estrategias">
      <div class="kpi-icon" style="background:var(--purple-l);color:var(--purple);"><i class="ti ti-target" aria-hidden="true"></i></div>
      <div class="kpi-label">Estrategias activas</div>
      <div class="kpi-val">${estratAct}</div>
      <div class="kpi-sub">${getEstrategiasVisibles().filter(e=>e.nombre).length} totales</div>
    </div>
    <div class="kpi-card kpi-green kpi-clickable" data-kpi-goto="proyectos" data-kpi-filter="En Curso" title="Ver proyectos en curso">
      <div class="kpi-icon" style="background:var(--green-l);color:var(--green);"><i class="ti ti-rocket" aria-hidden="true"></i></div>
      <div class="kpi-label">Proyectos activos</div>
      <div class="kpi-val">${activos}</div>
      <div class="kpi-sub">${vencidos>0?`<span class="kpi-warn">⚠ ${vencidos} vencidos</span>`:`de ${filtPs.length} total`}</div>
    </div>
    <div class="kpi-card kpi-orange kpi-clickable" data-kpi-goto="tareas" data-kpi-filter="En Curso" title="Ver tareas en curso">
      <div class="kpi-icon" style="background:var(--orange-l);color:var(--orange);"><i class="ti ti-checklist" aria-hidden="true"></i></div>
      <div class="kpi-label">Tareas en curso</div>
      <div class="kpi-val">${tEnCurso}</div>
      <div class="kpi-sub">${tVencidas>0?`<span class="kpi-warn">⚠ ${tVencidas} vencidas</span>`:`de ${filtTs.length} total`}</div>
    </div>
`;

  document.querySelectorAll('.kpi-clickable').forEach(card => {
    card.addEventListener('click', () => {
      const goto   = card.dataset.kpiGoto;
      const filter = card.dataset.kpiFilter || '';
      if (goto === 'estrategias') {
        switchTab('estrategia');
      } else {
        switchTab('tree');
        setTimeout(() => {
          const selEst = document.getElementById('filter-estado');
          if (selEst && filter) { selEst.value = filter; }
          renderTree();
        }, 50);
      }
    });
  });
}

/* ─── Dashboard: summary tables ─────────────────── */
function renderDashTables() {
  const emp  = (document.getElementById('filter-empresa-dash')||{}).value||'';
  const resp = (document.getElementById('filter-resp-dash')||{}).value||'';
  // Partir de los datos ya filtrados por empresas del usuario
  const allPs = getProyectosVisibles();
  const allTs = getTareasVisibles();
  const allEs = getEstrategiasVisibles().filter(e=>e.nombre);
  let ps  = emp ? allPs.filter(p=>p.empresa===emp) : allPs;
  let ts  = emp ? allTs.filter(t=>{ const p=allPs.find(p=>p.id===t.proyecto); return p&&p.empresa===emp; }) : allTs;
  let es  = emp ? allEs.filter(e=>e.empresa===emp) : allEs;
  if (resp) {
    ps = ps.filter(p => p.responsable === resp);
    ts = ts.filter(t => t.asignada === resp);
    es = es.filter(e => e.responsable === resp);
  }

  /* Estrategia */
  const eCurso  = es.filter(e=>e.estado&&e.estado!=='Descartado').length;
  const eDesc   = es.filter(e=>e.estado==='Descartado').length;
  const eVacias = es.filter(e=>!e.estado).length;
  document.getElementById('dash-estrategia-table').innerHTML = `
    <div class="sum-list">
      <div class="sum-row sum-clickable" data-goto="estrategia" data-estado="En Curso"><span class="sum-row-label"><span class="sum-dot c-teal"></span>Activas</span><span class="sum-row-num c-teal">${eCurso}</span></div>
      <div class="sum-row sum-clickable" data-goto="estrategia" data-estado=""><span class="sum-row-label"><span class="sum-dot c-blue"></span>Aprobadas</span><span class="sum-row-num c-blue">0</span></div>
      <div class="sum-row sum-clickable" data-goto="estrategia" data-estado=""><span class="sum-row-label"><span class="sum-dot c-amber"></span>En revisión</span><span class="sum-row-num c-amber">${eVacias}</span></div>
      <div class="sum-row sum-clickable" data-goto="estrategia" data-estado=""><span class="sum-row-label"><span class="sum-dot c-gray"></span>Por revisar</span><span class="sum-row-num c-gray">0</span></div>
      <div class="sum-row sum-clickable" data-goto="estrategia" data-estado="Descartado"><span class="sum-row-label"><span class="sum-dot c-red"></span>Descartadas</span><span class="sum-row-num c-red">${eDesc}</span></div>
      <div class="sum-total">${es.length} estrategias${emp?' en '+emp:' en total'} · ${eDesc} descartadas</div>
    </div>`;

  /* Proyectos */
  const pCurso = ps.filter(p=>p.estado==='En Curso').length;
  const pPausa = ps.filter(p=>p.estado==='En Pausa').length;
  const pPlan  = ps.filter(p=>p.estado==='Planificación').length;
  const pCerr  = ps.filter(p=>p.estado==='Cerrado').length;
  const pVenc  = ps.filter(p=>isVencido(p.fechaFin,p.estado)).length;
  document.getElementById('dash-proyectos-table').innerHTML = `
    <div class="sum-list">
      <div class="sum-row sum-clickable" data-goto="proyectos" data-estado="En Curso"><span class="sum-row-label"><span class="sum-dot c-teal"></span>En Curso</span><span class="sum-row-num c-teal">${pCurso}</span></div>
      <div class="sum-row sum-clickable" data-goto="proyectos" data-estado="En Pausa"><span class="sum-row-label"><span class="sum-dot c-amber"></span>En Pausa</span><span class="sum-row-num c-amber">${pPausa}</span></div>
      <div class="sum-row sum-clickable" data-goto="proyectos" data-estado="Planificación"><span class="sum-row-label"><span class="sum-dot c-blue"></span>Planificación</span><span class="sum-row-num c-blue">${pPlan}</span></div>
      <div class="sum-row sum-clickable" data-goto="proyectos" data-estado="Cerrado"><span class="sum-row-label"><span class="sum-dot c-green"></span>Cerrado</span><span class="sum-row-num c-green">${pCerr}</span></div>
      <div class="sum-row sum-clickable" data-goto="proyectos" data-estado="__vencido__"><span class="sum-row-label"><span class="sum-dot c-red"></span>⚠ Vencidos</span><span class="sum-row-num c-red">${pVenc}</span></div>
      <div class="sum-total">${ps.length} proyectos en total</div>
    </div>`;

  /* Tareas */
  const tCurso = ts.filter(t=>t.estado==='En Curso').length;
  const tPausa = ts.filter(t=>t.estado==='En Pausa').length;
  const tPlan  = ts.filter(t=>t.estado==='Planificación').length;
  const tCerr  = ts.filter(t=>t.estado==='Cerrado').length;
  const tVenc  = ts.filter(t=>isVencido(t.fechaFin,t.estado)).length;
  document.getElementById('dash-tareas-table').innerHTML = `
    <div class="sum-list">
      <div class="sum-row sum-clickable" data-goto="tareas" data-estado="En Curso"><span class="sum-row-label"><span class="sum-dot c-teal"></span>En Curso</span><span class="sum-row-num c-teal">${tCurso}</span></div>
      <div class="sum-row sum-clickable" data-goto="tareas" data-estado="En Pausa"><span class="sum-row-label"><span class="sum-dot c-amber"></span>En Pausa</span><span class="sum-row-num c-amber">${tPausa}</span></div>
      <div class="sum-row sum-clickable" data-goto="tareas" data-estado="Planificación"><span class="sum-row-label"><span class="sum-dot c-blue"></span>Planificación</span><span class="sum-row-num c-blue">${tPlan}</span></div>
      <div class="sum-row sum-clickable" data-goto="tareas" data-estado="Cerrado"><span class="sum-row-label"><span class="sum-dot c-green"></span>Cerrado</span><span class="sum-row-num c-green">${tCerr}</span></div>
      <div class="sum-row sum-clickable" data-goto="tareas" data-estado="__vencido__"><span class="sum-row-label"><span class="sum-dot c-red"></span>⚠ Vencidas</span><span class="sum-row-num c-red">${tVenc}</span></div>
      <div class="sum-total">${ts.length} tareas en total</div>
    </div>`;

  /* Wire table cell clicks — navigate with filter pre-applied */
  document.querySelectorAll('.sum-clickable').forEach(cell => {
    cell.addEventListener('click', () => {
      const tab    = cell.dataset.goto;
      const estado = cell.dataset.estado || '';
      // Set the right filter selector for each tab
      if (tab === 'estrategia') {
        const sel = document.getElementById('filt-e-estado');
        if (sel) sel.value = estado;
      } else if (tab === 'proyectos') {
        const selE = document.getElementById('filt-p-estado');
        if (selE) selE.value = (estado === '__vencido__') ? '' : estado;
      } else if (tab === 'tareas') {
        const selE = document.getElementById('filt-t-estado');
        if (selE) selE.value = (estado === '__vencido__') ? '' : estado;
      }
      switchTab(tab);
    });
  });
}

/* ─── Dashboard: charts ──────────────────────────── */
const CHART_COLORS = {
  'En Curso':      '#A07EC8',   /* violeta suave — morado AiFink */
  'En Pausa':      '#D47AB0',   /* rosa/fucsia tenue */
  'Planificación': '#6BAED4',   /* azul suave */
  'Cerrado':       '#5BB8C0',   /* cyan/teal suave */
  'Descartado':    '#B0AABF',   /* gris lavanda */
};

function destroyChart(ref) { if (ref) { try { ref.destroy(); } catch(e){ console.warn('Error destruyendo gráfica:', e); } } return null; }

function buildDonut(canvasId, counts) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;
  const labels = Object.keys(counts).filter(k=>counts[k]>0);
  const values = labels.map(k=>counts[k]);
  const colors = labels.map(k=>CHART_COLORS[k]||'#aaa');
  const total  = values.reduce((a,b)=>a+b,0);

  return new Chart(canvas, {
    type: 'doughnut',
    data: { labels, datasets: [{ data: values, backgroundColor: colors, borderWidth: 2, borderColor: '#fff', hoverOffset: 6 }] },
    options: {
      cutout: '68%',
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.raw} (${total ? Math.round(ctx.raw/total*100) : 0}%)`
          }
        }
      }
    }
  });
}

function buildLegend(containerId, counts) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const labels = Object.keys(counts).filter(k=>counts[k]>0);
  const total  = labels.reduce((a,k)=>a+counts[k],0);
  el.innerHTML = labels.map(k=>`
    <span class="legend-item">
      <span class="legend-dot" style="background:${CHART_COLORS[k]||'#aaa'}"></span>
      ${esc(k)}: <strong>${counts[k]}</strong> (${total?Math.round(counts[k]/total*100):0}%)
    </span>`).join('');
}

function buildBarChart(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;
  const empresas = data.empresas;
  const estados = ['En Curso', 'En Pausa', 'Planificación'];
  const stateColors = { 'En Curso': '#A07EC8', 'En Pausa': '#D47AB0', 'Planificación': '#6BAED4' };

  const datasets = estados.map(est => ({
    label: est,
    data: empresas.map(emp => data.proyectos.filter(p=>p.empresa===emp&&p.estado===est).length),
    backgroundColor: stateColors[est],
    borderRadius: 4,
    borderSkipped: false,
  }));

  const maxVal = Math.max(...empresas.map(emp => data.proyectos.filter(p=>p.empresa===emp&&estados.includes(p.estado)).length), 1);

  return new Chart(canvas, {
    type: 'bar',
    data: { labels: empresas, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: true, position: 'bottom', labels: { font:{size:11}, color:'#5C5B60', boxWidth:12, padding:12 } },
        tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw}` } }
      },
      scales: {
        y: { beginAtZero: true, stacked: true, max: maxVal+1, ticks: { stepSize: 1, color: '#9B9A9E', font:{size:11} }, grid: { color: '#E2E0DA' } },
        x: { stacked: true, ticks: { color: '#5C5B60', font:{size:11} }, grid: { display: false } }
      }
    }
  });
}

function renderCharts() {
  const emp = (document.getElementById('filter-empresa-dash')||{}).value||'';
  const ps = emp ? data.proyectos.filter(p=>p.empresa===emp) : data.proyectos;
  const ts = data.tareas.filter(t=>{
    if (!emp) return true;
    const p = data.proyectos.find(p=>p.id===t.proyecto);
    return p && p.empresa===emp;
  });

  const pCounts = { 'En Curso':0,'En Pausa':0,'Planificación':0,'Cerrado':0 };
  ps.forEach(p=>{ if (pCounts[p.estado]!==undefined) pCounts[p.estado]++; });

  const tCounts = { 'En Curso':0,'En Pausa':0,'Planificación':0,'Cerrado':0 };
  ts.forEach(t=>{ if (tCounts[t.estado]!==undefined) tCounts[t.estado]++; });

  chartProyectos = destroyChart(chartProyectos);
  chartTareas    = destroyChart(chartTareas);
  chartEmpresas  = destroyChart(chartEmpresas);

  chartProyectos = buildDonut('chart-proyectos', pCounts);
  buildLegend('legend-proyectos', pCounts);

  chartTareas    = buildDonut('chart-tareas', tCounts);
  buildLegend('legend-tareas', tCounts);

  chartEmpresas  = buildBarChart('chart-empresas');
}

/* ─── Tree ───────────────────────────────────────── */
function getFilters() {
  return {
    emp: (document.getElementById('filter-empresa')||{}).value||'',
    est: (document.getElementById('filter-estado')||{}).value||'',
  };
}

function renderProyectoTreeBlock(p, est) {
  const tareas  = data.tareas.filter(t=>t.proyecto===p.id);
  const filtT   = tareas.filter(t=>!est||t.estado===est);
  const pKey    = 'p_'+p.id;
  const pOpen   = expanded[pKey]!==false;
  const avance  = calcAvance(p.id);
  const venc    = isVencido(p.fechaFin,p.estado);

  let html = `<div class="tree-row project">
    <div class="row-header" data-toggle="${pKey}">
      <span class="row-toggle ${pOpen?'open':'closed'}"><i class="ti ti-chevron-down" aria-hidden="true"></i></span>
      <i class="ti ti-clipboard-list row-icon" style="color:var(--teal)" aria-hidden="true"></i>
      <span class="row-name">${esc(p.nombre)}</span>
      <span class="row-meta">
        ${empBadge(p.empresa)}
        ${p.responsable?`<span class="bdg bdg-resp">${esc(p.responsable)}</span>`:''}
        ${p.prioridad?`<span class="bdg bdg-prio">${esc(p.prioridad)}</span>`:''}
        ${p.estado?`<span class="bdg ${statusClass(p.estado)}">${esc(p.estado)}</span>`:''}
        ${venc?`<span class="bdg s-vencido">⚠ Vencido</span>`:''}
        ${p.fechaFin?`<span class="bdg bdg-date">${fmtDate(p.fechaFin)}</span>`:''}
        <div class="row-actions">
          <button class="row-act-btn" data-add-task="${p.id}" title="Nueva tarea"><i class="ti ti-plus" aria-hidden="true"></i></button>
          <button class="row-act-btn" data-edit-p="${p.id}" title="Editar"><i class="ti ti-edit" aria-hidden="true"></i></button>
          <button class="row-act-btn del" data-del-p="${p.id}" title="Eliminar"><i class="ti ti-trash" aria-hidden="true"></i></button>
        </div>
      </span>
    </div>
    ${avance>0?`<div class="progress-bar"><div class="progress-fill" style="width:${avance}%"></div></div>`:''}`;

  if (pOpen) {
    html += `<div class="tree-children">`;
    if (!filtT.length) html += `<div class="empty-sub">Sin tareas${tareas.length?` que coincidan con el filtro`:` — usa + para añadir`}.</div>`;
    filtT.forEach(t => {
      const tv = isVencido(t.fechaFin,t.estado);
      html += `<div class="tree-row task">
        <div class="row-header">
          <span class="row-toggle" style="visibility:hidden"><i class="ti ti-chevron-down"></i></span>
          <i class="ti ti-checkbox row-icon" style="color:#E09030" aria-hidden="true"></i>
          <span class="row-name">${esc(t.nombre)}</span>
          <span class="row-meta">
            ${t.asignada?`<span class="bdg bdg-resp">${esc(t.asignada)}</span>`:''}
            ${t.prioridad?`<span class="bdg bdg-prio">${esc(t.prioridad)}</span>`:''}
            ${t.estado?`<span class="bdg ${statusClass(t.estado)}">${esc(t.estado)}</span>`:''}
            ${tv?`<span class="bdg s-vencido">⚠ Vencida</span>`:''}
            ${t.fechaFin?`<span class="bdg bdg-date">${fmtDate(t.fechaFin)}</span>`:''}
            <div class="row-actions">
              <button class="row-act-btn" data-edit-t="${t.id}" title="Editar"><i class="ti ti-edit" aria-hidden="true"></i></button>
              <button class="row-act-btn del" data-del-t="${t.id}" title="Eliminar"><i class="ti ti-trash" aria-hidden="true"></i></button>
            </div>
          </span>
        </div>
      </div>`;
    });
    html += `</div>`;
  }
  html += `</div>`;
  return html;
}

function renderTree() {
  const root = document.getElementById('tree-root');
  if (!root) return;
  const { emp, est } = getFilters();
  let html = '';

  getEstrategiasVisibles().forEach(e => {
    if (!e.nombre) return;
    const proys = getProyectosVisibles().filter(p => p.estrategia && String(p.estrategia).trim() === String(e.id).trim());
    const filtP = proys.filter(p=>(!emp||p.empresa===emp)&&(!est||p.estado===est));
    const eMatch = (!emp||e.empresa===emp)&&(!est||e.estado===est);
    if (!eMatch && !filtP.length) return;

    const eKey  = 'e_'+e.id;
    const eOpen = expanded[eKey]!==false;

    html += `<div class="tree-row strategy">
      <div class="row-header" data-toggle="${eKey}">
        <span class="row-toggle ${eOpen?'open':'closed'}"><i class="ti ti-chevron-down" aria-hidden="true"></i></span>
        <i class="ti ti-target row-icon" style="color:var(--purple)" aria-hidden="true"></i>
        <span class="row-name">${esc(e.nombre)}</span>
        <span class="row-meta">
          ${empBadge(e.empresa)}
          ${e.responsable?`<span class="bdg bdg-resp">${esc(e.responsable)}</span>`:''}
          ${e.estado?`<span class="bdg ${statusClass(e.estado)}">${esc(e.estado)}</span>`:''}
          <div class="row-actions">
            ${currentRole==='admin'?`<button class="row-act-btn" data-edit-e="${e.id}" title="Editar"><i class="ti ti-edit" aria-hidden="true"></i></button>
            <button class="row-act-btn del" data-del-e="${e.id}" title="Eliminar"><i class="ti ti-trash" aria-hidden="true"></i></button>`:''}
          </div>
        </span>
      </div>`;

    if (eOpen) {
      html += `<div class="tree-children">`;
      if (!filtP.length) html += `<div class="empty-sub">Sin proyectos vinculados a esta estrategia.</div>`;
      filtP.forEach(p => { html += renderProyectoTreeBlock(p, est); });
      html += `</div>`;
    }
    html += `</div>`;
  });

  // ── Proyectos sin estrategia ────────────────────────────────────
  const estrategiaIds = new Set(getEstrategiasVisibles().map(e => String(e.id).trim()));
  const proyectosSinEstrategia = getProyectosVisibles().filter(p => !p.estrategia || !estrategiaIds.has(String(p.estrategia).trim()));
  const filtPSE = proyectosSinEstrategia.filter(p=>(!emp||p.empresa===emp)&&(!est||p.estado===est));
  // Diagnóstico: si un proyecto TIENE estrategia asignada pero no coincide con
  // ninguna existente, es una referencia rota (no es lo mismo que "nunca tuvo
  // estrategia"). Se avisa por consola con los ids implicados para poder
  // localizar y corregir el dato a mano desde el formulario de edición.
  const huerfanos = filtPSE.filter(p => p.estrategia);
  if (huerfanos.length) {
    console.warn(
      `Dashboard Estratégico: ${huerfanos.length} proyecto(s) con una "estrategia" asignada que no coincide con ninguna estrategia existente (referencia rota, no es que no tengan estrategia):`,
      huerfanos.map(p => ({ proyecto: p.nombre, id_estrategia_guardado: p.estrategia }))
    );
  }
  if (filtPSE.length) {
    const seKey = 'sin_estrategia';
    const seOpen = expanded[seKey]!==false;
    html += `<div class="tree-row strategy">
      <div class="row-header" data-toggle="${seKey}">
        <span class="row-toggle ${seOpen?'open':'closed'}"><i class="ti ti-chevron-down" aria-hidden="true"></i></span>
        <i class="ti ti-folder-question row-icon" style="color:var(--muted)" aria-hidden="true"></i>
        <span class="row-name" style="font-style:italic;color:var(--muted);">Proyectos sin estrategia</span>
      </div>`;
    if (seOpen) {
      html += `<div class="tree-children">`;
      filtPSE.forEach(p => {
        if (p.estrategia) html += `<div class="empty-sub" style="color:#A85C48;"><i class="ti ti-alert-triangle" style="font-size:11px;"></i> "${esc(p.nombre)}" tiene una estrategia asignada (id: ${esc(p.estrategia)}) que ya no existe — vuelve a editarlo para reasignarla.</div>`;
        html += renderProyectoTreeBlock(p, est);
      });
      html += `</div>`;
    }
    html += `</div>`;
  }

  // ── Tareas sin proyecto ──────────────────────────────────────────
  // "Sin proyecto" = de verdad no tienen proyecto asignado, o su proyecto ya no existe
  // (se compara contra TODOS los proyectos, no solo los visibles para este usuario —
  // si no, una tarea con proyecto válido pero de una empresa que el usuario no ve
  // aparecía aquí por error). Para no-admin, además solo se muestran las que llevan
  // la propia empresa del usuario marcada en la tarea (si no tiene ninguna empresa
  // asignada, no debe ver ninguna).
  const todosLosProyectoIds = new Set((data.proyectos||[]).map(p=>p.id));
  let tareasSinProyecto = (data.tareas||[]).filter(t => !t.proyecto || !todosLosProyectoIds.has(t.proyecto));
  if (currentRole !== 'admin') {
    const empresasUsuario = getUserEmpresas();
    tareasSinProyecto = tareasSinProyecto.filter(t => t.empresa && empresasUsuario.includes(t.empresa));
  }
  const filtTSP = tareasSinProyecto.filter(t=>!est||t.estado===est);
  // Diagnóstico (solo admin): para poder ver en la consola exactamente qué
  // tareas se están considerando "sin proyecto" y cuántas se quedan fuera
  // por el filtro de Estado activo arriba del árbol — así, si algo no
  // cuadra, se puede confirmar aquí en vez de a ciegas.
  if (currentRole === 'admin') {
    console.log(`Estructura: ${(data.tareas||[]).length} tareas en total · ${tareasSinProyecto.length} sin proyecto (o con proyecto ya borrado) · ${filtTSP.length} visibles tras el filtro de Estado (est=${est||'ninguno'})`,
      tareasSinProyecto.map(t => ({ nombre: t.nombre, id: t.id, proyecto: t.proyecto || '(vacío)', estado: t.estado || '(vacío)', empresa: t.empresa || '(vacía)' }))
    );
  }
  if (filtTSP.length) {
    const tsKey = 'sin_proyecto';
    const tsOpen = expanded[tsKey]!==false;
    html += `<div class="tree-row strategy">
      <div class="row-header" data-toggle="${tsKey}">
        <span class="row-toggle ${tsOpen?'open':'closed'}"><i class="ti ti-chevron-down" aria-hidden="true"></i></span>
        <i class="ti ti-folder-question row-icon" style="color:var(--muted)" aria-hidden="true"></i>
        <span class="row-name" style="font-style:italic;color:var(--muted);">Tareas sin proyecto</span>
      </div>`;
    if (tsOpen) {
      html += `<div class="tree-children">`;
      filtTSP.forEach(t => {
        const tv = isVencido(t.fechaFin,t.estado);
        html += `<div class="tree-row task">
          <div class="row-header">
            <span class="row-toggle" style="visibility:hidden"><i class="ti ti-chevron-down"></i></span>
            <i class="ti ti-checkbox row-icon" style="color:#E09030" aria-hidden="true"></i>
            <span class="row-name">${esc(t.nombre)}</span>
            <span class="row-meta">
              ${t.asignada?`<span class="bdg bdg-resp">${esc(t.asignada)}</span>`:''}
              ${t.prioridad?`<span class="bdg bdg-prio">${esc(t.prioridad)}</span>`:''}
              ${t.estado?`<span class="bdg ${statusClass(t.estado)}">${esc(t.estado)}</span>`:''}
              ${tv?`<span class="bdg s-vencido">⚠ Vencida</span>`:''}
              ${t.fechaFin?`<span class="bdg bdg-date">${fmtDate(t.fechaFin)}</span>`:''}
              <div class="row-actions">
                <button class="row-act-btn" data-edit-t="${t.id}" title="Editar"><i class="ti ti-edit" aria-hidden="true"></i></button>
                <button class="row-act-btn del" data-del-t="${t.id}" title="Eliminar"><i class="ti ti-trash" aria-hidden="true"></i></button>
              </div>
            </span>
          </div>
        </div>`;
      });
      html += `</div>`;
    }
    html += `</div>`;
  }

  if (!html) html = `<div class="empty-state">No hay datos. Usa los botones del panel izquierdo para crear estrategias, proyectos y tareas.</div>`;
  root.innerHTML = html;

  root.querySelectorAll('[data-toggle]').forEach(el => {
    el.addEventListener('click', ev => {
      if (ev.target.closest('[data-edit-e],[data-del-e],[data-edit-p],[data-del-p],[data-add-task],[data-edit-t],[data-del-t]')) return;
      const k = el.dataset.toggle;
      expanded[k] = expanded[k]===false ? true : false;
      renderTree();
    });
  });
  root.querySelectorAll('[data-edit-e]').forEach(b=>b.addEventListener('click',ev=>{ev.stopPropagation();openModal('estrategia',b.dataset.editE);}));
  root.querySelectorAll('[data-del-e]').forEach(b=>b.addEventListener('click',ev=>{ev.stopPropagation();confirmDelete('estrategia',b.dataset.delE);}));
  root.querySelectorAll('[data-edit-p]').forEach(b=>b.addEventListener('click',ev=>{ev.stopPropagation();openModal('proyecto',b.dataset.editP);}));
  root.querySelectorAll('[data-del-p]').forEach(b=>b.addEventListener('click',ev=>{ev.stopPropagation();confirmDelete('proyecto',b.dataset.delP);}));
  root.querySelectorAll('[data-add-task]').forEach(b=>b.addEventListener('click',ev=>{ev.stopPropagation();openModal('tarea',null,b.dataset.addTask);}));
  root.querySelectorAll('[data-edit-t]').forEach(b=>b.addEventListener('click',ev=>{ev.stopPropagation();openModal('tarea',b.dataset.editT);}));
  root.querySelectorAll('[data-del-t]').forEach(b=>b.addEventListener('click',ev=>{ev.stopPropagation();confirmDelete('tarea',b.dataset.delT);}));
}

/* ─── Proyectos tab ──────────────────────────────── */
function renderProyectosTab() {
  const el = document.getElementById('proyectos-list');
  if (!el) return;
  syncEmpresaFilters();
  const fEmp  = (document.getElementById('filt-p-empresa')||{}).value||'';
  const fResp = (document.getElementById('filt-p-responsable')||{}).value||'';
  const fEst  = (document.getElementById('filt-p-estado')||{}).value||'';
  const fPrio = (document.getElementById('filt-p-prioridad')||{}).value||'';
  let ps = getProyectosVisibles();
  if (fEmp)  ps = ps.filter(p=>p.empresa===fEmp);
  if (fResp) ps = ps.filter(p=>p.responsable===fResp);
  if (fEst)  ps = ps.filter(p=>p.estado===fEst);
  if (fPrio) ps = ps.filter(p=>p.prioridad===fPrio);
  if (!ps.length) { el.innerHTML='<div class="empty-state">No hay proyectos que coincidan.</div>'; return; }
  el.innerHTML = ps.map(p => {
    const est = data.estrategias.find(e=>e.id===p.estrategia);
    const avance = calcAvance(p.id);
    const venc = isVencido(p.fechaFin, p.estado);
    const tareas = data.tareas.filter(t => t.proyecto === p.id);
    return `
    <div class="estrat-card estrat-drillable" data-drill-p="${p.id}" style="border-left-color:var(--teal);">
      <div class="row-header" style="cursor:pointer" title="Ver tareas de este proyecto">
        <span class="row-toggle"><i class="ti ti-chevron-right" style="font-size:13px;color:var(--text-3)"></i></span>
        <i class="ti ti-clipboard-list row-icon" style="color:var(--teal)" aria-hidden="true"></i>
        <span class="row-name">${esc(p.nombre)}</span>
        <span class="row-meta">
          ${empBadge(p.empresa)}
          ${p.responsable?`<span class="bdg bdg-resp">${esc(p.responsable)}</span>`:''}
          ${p.prioridad?`<span class="bdg bdg-prio">${esc(p.prioridad)}</span>`:''}
          ${p.estado?`<span class="bdg ${statusClass(p.estado)}">${esc(p.estado)}</span>`:''}
          ${venc?`<span class="bdg s-vencido">⚠ Vencido</span>`:''}
          ${p.fechaFin?`<span class="bdg bdg-date">${fmtDate(p.fechaFin)}</span>`:''}
          ${est?`<span class="bdg bdg-empresa" title="Estrategia"><i class="ti ti-target" style="font-size:10px;margin-right:3px"></i>${esc(est.nombre)}</span>`:''}
          <span class="bdg bdg-empresa" style="opacity:0.7">${tareas.length} tarea${tareas.length!==1?'s':''}</span>
          <div class="row-actions" style="opacity:1">
            <button class="row-act-btn" data-edit-p="${p.id}"><i class="ti ti-edit" aria-hidden="true"></i></button>
            <button class="row-act-btn del" data-del-p="${p.id}"><i class="ti ti-trash" aria-hidden="true"></i></button>
          </div>
        </span>
      </div>
      ${avance>0?`<div class="progress-bar"><div class="progress-fill" style="width:${avance}%"></div></div>`:''}
      ${p.descripcion?`<div style="padding:0 14px 10px;font-size:12px;color:var(--text-3)">${esc(p.descripcion)}</div>`:''}
      <div class="drill-panel" id="drill-pt-${p.id}" style="display:none"></div>
    </div>`;
  }).join('');
  
  // Wire drill-down: click row → toggle tareas panel
  el.querySelectorAll('.estrat-drillable').forEach(card => {
    const pId = card.dataset.drillP;
    const header = card.querySelector('.row-header');
    const panel = card.querySelector('.drill-panel');
    const chevron = card.querySelector('.ti-chevron-right');
    header.addEventListener('click', ev => {
      if (ev.target.closest('.row-act-btn')) return;
      const open = panel.style.display !== 'none' && panel.style.display !== '';
      if (open) {
        panel.style.display = 'none';
        chevron.style.transform = '';
      } else {
        panel.style.display = 'block';
        chevron.style.transform = 'rotate(90deg)';
        renderProyectoTareas(pId, panel);
      }
    });
  });
  
  el.querySelectorAll('[data-edit-p]').forEach(b=>b.addEventListener('click',ev=>{ev.stopPropagation();openModal('proyecto',b.dataset.editP);}));
  el.querySelectorAll('[data-del-p]').forEach(b=>b.addEventListener('click',ev=>{ev.stopPropagation();confirmDelete('proyecto',b.dataset.delP);}));
}

/* ─── Tareas tab ─────────────────────────────────── */
function renderTareasTab() {
  const el = document.getElementById('tareas-list');
  if (!el) return;
  syncEmpresaFilters();
  const fEmp  = (document.getElementById('filt-t-empresa')||{}).value||'';
  const fResp = (document.getElementById('filt-t-responsable')||{}).value||'';
  const fEst  = (document.getElementById('filt-t-estado')||{}).value||'';
  const fPrio = (document.getElementById('filt-t-prioridad')||{}).value||'';
  let ts = getTareasVisibles();
  if (fEmp)  ts = ts.filter(t=>{
    const p = data.proyectos.find(p=>p.id===t.proyecto);
    return p && p.empresa===fEmp;
  });
  if (fResp) ts = ts.filter(t=>t.asignada===fResp);
  if (fEst)  ts = ts.filter(t=>t.estado===fEst);
  if (fPrio) ts = ts.filter(t=>t.prioridad===fPrio);
  if (!ts.length) { el.innerHTML='<div class="empty-state">No hay tareas que coincidan.</div>'; return; }
  el.innerHTML = ts.map(t => {
    const proy = data.proyectos.find(p=>p.id===t.proyecto);
    const tv = isVencido(t.fechaFin, t.estado);
    return `
    <div class="estrat-card" style="border-left-color:#E09030">
      <div class="row-header" style="cursor:default">
        <span class="row-toggle" style="visibility:hidden"></span>
        <i class="ti ti-checkbox row-icon" style="color:#E09030" aria-hidden="true"></i>
        <span class="row-name">${esc(t.nombre)}</span>
        <span class="row-meta">
          ${t.asignada?`<span class="bdg bdg-resp">${esc(t.asignada)}</span>`:''}
          ${t.prioridad?`<span class="bdg bdg-prio">${esc(t.prioridad)}</span>`:''}
          ${t.estado?`<span class="bdg ${statusClass(t.estado)}">${esc(t.estado)}</span>`:''}
          ${tv?`<span class="bdg s-vencido">⚠ Vencida</span>`:''}
          ${t.fechaFin?`<span class="bdg bdg-date">${fmtDate(t.fechaFin)}</span>`:''}
          ${t.empresa?`<span class="bdg bdg-empresa" title="Empresa"><i class="ti ti-building" style="font-size:10px;margin-right:3px"></i>${esc(t.empresa)}</span>`:''}
          ${t.fechaProximaAccion?`<span class="bdg bdg-date" title="Próxima acción"><i class="ti ti-calendar-event" style="font-size:10px;margin-right:3px"></i>${fmtDate(t.fechaProximaAccion)}</span>`:''}
          ${proy?`<span class="bdg bdg-empresa" title="Proyecto"><i class="ti ti-clipboard-list" style="font-size:10px;margin-right:3px"></i>${esc(proy.nombre)}</span>`:''}
          <div class="row-actions" style="opacity:1">
            <button class="row-act-btn" data-edit-t="${t.id}"><i class="ti ti-edit" aria-hidden="true"></i></button>
            <button class="row-act-btn del" data-del-t="${t.id}"><i class="ti ti-trash" aria-hidden="true"></i></button>
          </div>
        </span>
      </div>
      ${t.comentarios?`<div style="padding:0 14px 10px;font-size:12px;color:var(--text-3)">${esc(t.comentarios)}</div>`:''}
    </div>`;
  }).join('');
  el.querySelectorAll('[data-edit-t]').forEach(b=>b.addEventListener('click',()=>openModal('tarea',b.dataset.editT)));
  el.querySelectorAll('[data-del-t]').forEach(b=>b.addEventListener('click',()=>confirmDelete('tarea',b.dataset.delT)));
}


/* ─── Estrategia drill-down: proyectos & tareas ── */
function renderEstrategiaProyectos(eId, container) {
  const proyectos = data.proyectos.filter(p => p.estrategia === eId);
  if (!proyectos.length) {
    container.innerHTML = '<div class="empty-state" style="padding:12px 16px;font-size:12px">No hay proyectos en esta estrategia.</div>';
    return;
  }
  container.innerHTML = `<div style="padding:8px 12px 12px;border-top:1px solid var(--border)">
    ${proyectos.map(p => {
      const avance = calcAvance(p.id);
      const venc = isVencido(p.fechaFin, p.estado);
      const tareas = data.tareas.filter(t => t.proyecto === p.id);
      return `
      <div class="drill-proy-card" style="background:var(--surface-2);border-radius:var(--r);margin-bottom:6px;border:1px solid var(--border)">
        <div class="row-header drill-proy-header" data-drill-p="${p.id}" style="cursor:pointer;padding:10px 12px">
          <span class="row-toggle"><i class="ti ti-chevron-right dp-chev" style="font-size:12px;color:var(--text-3)"></i></span>
          <i class="ti ti-clipboard-list row-icon" style="color:var(--teal)" aria-hidden="true"></i>
          <span class="row-name">${esc(p.nombre)}</span>
          <span class="row-meta">
            ${empBadge(p.empresa)}
            ${p.responsable?`<span class="bdg bdg-resp">${esc(p.responsable)}</span>`:''}
            ${p.estado?`<span class="bdg ${statusClass(p.estado)}">${esc(p.estado)}</span>`:''}
            ${venc?`<span class="bdg s-vencido">⚠ Vencido</span>`:''}
            <span class="bdg bdg-empresa" style="opacity:0.7">${tareas.length} tarea${tareas.length!==1?'s':''}</span>
            <div class="row-actions" style="opacity:1">
              <button class="row-act-btn" data-edit-p="${p.id}" onclick="event.stopPropagation();openModal('proyecto','${p.id}')"><i class="ti ti-edit"></i></button>
              <button class="row-act-btn del" data-del-p="${p.id}" onclick="event.stopPropagation();confirmDelete('proyecto','${p.id}')"><i class="ti ti-trash"></i></button>
            </div>
          </span>
        </div>
        ${avance>0?`<div class="progress-bar" style="margin:0 12px"><div class="progress-fill" style="width:${avance}%"></div></div>`:''}
        <div class="drill-task-panel" id="drill-p-${p.id}" style="display:none"></div>
      </div>`;
    }).join('')}
  </div>`;
  
  // Wire proyecto drill-down
  container.querySelectorAll('.drill-proy-header').forEach(header => {
    const pId = header.dataset.drillP;
    const card = header.closest('.drill-proy-card');
    const panel = card.querySelector('.drill-task-panel');
    const chevron = header.querySelector('.dp-chev');
    header.addEventListener('click', ev => {
      if (ev.target.closest('.row-act-btn')) return;
      const open = panel.style.display !== 'none' && panel.style.display !== '';
      if (open) {
        panel.style.display = 'none';
        chevron.style.transform = '';
      } else {
        panel.style.display = 'block';
        chevron.style.transform = 'rotate(90deg)';
        renderProyectoTareas(pId, panel);
      }
    });
  });
}

function renderProyectoTareas(pId, container) {
  const tareas = data.tareas.filter(t => t.proyecto === pId);
  if (!tareas.length) {
    container.innerHTML = '<div class="empty-state" style="padding:10px 16px;font-size:12px">No hay tareas en este proyecto.</div>';
    return;
  }
  container.innerHTML = `<div style="padding:6px 12px 10px;border-top:1px solid var(--border)">
    ${tareas.map(t => {
      const tv = isVencido(t.fechaFin, t.estado);
      return `
      <div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:var(--surface);border-radius:var(--r);margin-bottom:4px;border:1px solid var(--border)">
        <i class="ti ti-checkbox" style="color:#E09030;flex-shrink:0" aria-hidden="true"></i>
        <span style="flex:1;font-size:13px;font-weight:500">${esc(t.nombre)}</span>
        <span class="row-meta" style="gap:4px">
          ${t.asignada?`<span class="bdg bdg-resp">${esc(t.asignada)}</span>`:''}
          ${t.prioridad?`<span class="bdg bdg-prio">${esc(t.prioridad)}</span>`:''}
          ${t.estado?`<span class="bdg ${statusClass(t.estado)}">${esc(t.estado)}</span>`:''}
          ${tv?`<span class="bdg s-vencido">⚠</span>`:''}
          <div class="row-actions" style="opacity:1">
            <button class="row-act-btn" onclick="openModal('tarea','${t.id}')"><i class="ti ti-edit"></i></button>
            <button class="row-act-btn del" onclick="confirmDelete('tarea','${t.id}')"><i class="ti ti-trash"></i></button>
          </div>
        </span>
      </div>`;
    }).join('')}
  </div>`;
}

/* ─── Estrategia tab ─────────────────────────────── */
function renderEstrategiaTab() {
  const el = document.getElementById('estrategia-list');
  if (!el) return;
  syncEmpresaFilters(); // actualizar filtros con usuarios actuales
  const fEmp  = (document.getElementById('filt-e-empresa')||{}).value||'';
  const fResp = (document.getElementById('filt-e-responsable')||{}).value||'';
  const fEst  = (document.getElementById('filt-e-estado')||{}).value||'';
  let activas = getEstrategiasVisibles().filter(e=>e.nombre);
  if (fEmp)  activas = activas.filter(e=>e.empresa===fEmp);
  if (fResp) activas = activas.filter(e=>e.responsable===fResp);
  if (fEst)  activas = activas.filter(e=>e.estado===fEst);
  if (!activas.length) { el.innerHTML='<div class="empty-state">No hay estrategias que coincidan.</div>'; return; }
  el.innerHTML = activas.map(e=>{
    const proys = getProyectosVisibles().filter(p=>p.estrategia===e.id);
    return `
    <div class="estrat-card estrat-drillable" data-drill-e="${e.id}">
      <div class="row-header" style="cursor:pointer" title="Ver proyectos de esta estrategia">
        <span class="row-toggle"><i class="ti ti-chevron-right" style="font-size:13px;color:var(--text-3)"></i></span>
        <i class="ti ti-target row-icon" style="color:var(--purple)" aria-hidden="true"></i>
        <span class="row-name">${esc(e.nombre)}</span>
        <span class="row-meta">
          ${empBadge(e.empresa)}
          ${e.responsable?`<span class="bdg bdg-resp">${esc(e.responsable)}</span>`:''}
          ${e.estado?`<span class="bdg ${statusClass(e.estado)}">${esc(e.estado)}</span>`:''}
          ${e.fecha?`<span class="bdg bdg-date">${fmtDate(e.fecha)}</span>`:''}
          <span class="bdg bdg-empresa" style="opacity:0.7">${proys.length} proyecto${proys.length!==1?'s':''}</span>
          <div class="row-actions" style="opacity:1">
            ${currentRole==='admin'?`<button class="row-act-btn" data-edit-e="${e.id}"><i class="ti ti-edit" aria-hidden="true"></i></button>
            <button class="row-act-btn del" data-del-e="${e.id}"><i class="ti ti-trash" aria-hidden="true"></i></button>`:''}
          </div>
        </span>
      </div>
      <div class="drill-panel" id="drill-e-${e.id}" style="display:none"></div>
    </div>`;
  }).join('');
  
  // Wire drill-down: click row → toggle proyectos panel
  el.querySelectorAll('.estrat-drillable').forEach(card => {
    const eId = card.dataset.drillE;
    const header = card.querySelector('.row-header');
    const panel = card.querySelector('.drill-panel');
    const chevron = card.querySelector('.ti-chevron-right');
    header.addEventListener('click', ev => {
      if (ev.target.closest('.row-act-btn')) return;
      const open = panel.style.display !== 'none' && panel.style.display !== '';
      if (open) {
        panel.style.display = 'none';
        chevron.style.transform = '';
      } else {
        panel.style.display = 'block';
        chevron.style.transform = 'rotate(90deg)';
        renderEstrategiaProyectos(eId, panel);
      }
    });
  });
  
  el.querySelectorAll('[data-edit-e]').forEach(b=>b.addEventListener('click',ev=>{ev.stopPropagation();openModal('estrategia',b.dataset.editE);}));
  el.querySelectorAll('[data-del-e]').forEach(b=>b.addEventListener('click',ev=>{ev.stopPropagation();confirmDelete('estrategia',b.dataset.delE);}));
}

/* ─── Config tab ─────────────────────────────────── */
function renderConfig() {
  ['empresas','personas'].forEach(type => {
    const el = document.getElementById(type+'-chips');
    if (!el) return;
    el.innerHTML = data[type].map((v,i)=>
      `<span class="chip">${esc(v)}<button data-del="${type}:${i}" aria-label="Eliminar ${esc(v)}">×</button></span>`
    ).join('');
    el.querySelectorAll('[data-del]').forEach(b=>b.addEventListener('click',()=>{
      const [t,i] = b.dataset.del.split(':');
      data[t].splice(+i,1);
      saveData(); render();
    }));
  });
}

/* ─── Delete ─────────────────────────────────────── */
function confirmDelete(type, id) {
  if (type==='estrategia' && currentRole!=='admin') {
    alert('No tienes permisos para eliminar estrategias.');
    return;
  }
  const msg = {
    estrategia: '¿Eliminar esta estrategia? Se eliminarán también sus proyectos y tareas asociadas.',
    proyecto: '¿Eliminar este proyecto y todas sus tareas?',
    tarea: '¿Eliminar esta tarea?',
  }[type];
  if (!confirm(msg)) return;

  // Asegurar que los arrays existen antes de filtrar
  if (!Array.isArray(data.estrategias)) data.estrategias = Object.values(data.estrategias||{});
  if (!Array.isArray(data.proyectos))   data.proyectos   = Object.values(data.proyectos||{});
  if (!Array.isArray(data.tareas))      data.tareas      = Object.values(data.tareas||{});
  if (!Array.isArray(data.eventos))     data.eventos     = Object.values(data.eventos||{});

  let tareasEliminadasIds = [];

  if (type==='estrategia') {
    const pIds = data.proyectos.filter(p=>p.estrategia===id).map(p=>p.id);
    tareasEliminadasIds = data.tareas.filter(t=>pIds.includes(t.proyecto)).map(t=>t.id);
    data.tareas      = data.tareas.filter(t=>!pIds.includes(t.proyecto));
    data.proyectos   = data.proyectos.filter(p=>p.estrategia!==id);
    data.estrategias = data.estrategias.filter(e=>e.id!==id);
  } else if (type==='proyecto') {
    tareasEliminadasIds = data.tareas.filter(t=>t.proyecto===id).map(t=>t.id);
    data.tareas    = data.tareas.filter(t=>t.proyecto!==id);
    data.proyectos = data.proyectos.filter(p=>p.id!==id);
  } else {
    tareasEliminadasIds = [id];
    data.tareas = data.tareas.filter(t=>t.id!==id);
  }

  // Eliminar los eventos de agenda vinculados a las tareas borradas
  if (tareasEliminadasIds.length) {
    data.eventos = data.eventos.filter(e => !tareasEliminadasIds.includes(e._tareaId));
  }

  saveData(['estrategias', 'proyectos', 'tareas', 'eventos']);
  logAction('ELIMINAR', type, id);
  showToast('Eliminado correctamente');
}

/* ─── Modal ──────────────────────────────────────── */
const ESTADOS_FULL  = ['En Curso','En Pausa','Planificación','Cerrado','Descartado'];
const ESTADOS_TAREA = ['En Curso','En Pausa','Planificación','Cerrado'];
const PRIORIDADES   = ['Alta','Media','Baja'];

function optList(list, cur, valKey) {
  return list.map(x=>{
    const val   = valKey ? x[valKey] : x;
    const label = valKey ? (x.nombre||x[valKey]) : x;
    return `<option value="${esc(val)}"${cur===val?' selected':''}>${esc(label)}</option>`;
  }).join('');
}

function openModal(type, id, parentId) {
  if (type==='estrategia' && currentRole!=='admin') {
    alert('No tienes permisos para crear o editar estrategias.');
    return;
  }
  modalMeta = { type, id, parentId };
  let item = null;
  if (id) {
    if (type==='estrategia') item = data.estrategias.find(e=>e.id===id);
    else if (type==='proyecto') item = data.proyectos.find(p=>p.id===id);
    else item = data.tareas.find(t=>t.id===id);
  }

  const titles = { estrategia:'estrategia', proyecto:'proyecto', tarea:'tarea' };
  document.getElementById('modal-title').textContent = (id?'Editar ':'Nueva ')+titles[type];

  let body = '';
  if (type==='estrategia') {
    body = `
      <div class="form-group"><label>Nombre *</label><input id="f-nombre" value="${esc(item?.nombre||'')}" placeholder="Ej. Estrategia de expansión" autofocus></div>
      <div class="form-row">
        <div class="form-group"><label>Empresa</label><select id="f-empresa"><option value="">—</option>${optList(getUserEmpresas(),item?.empresa||'')}</select></div>
        <div class="form-group"><label>Responsable</label><select id="f-responsable"><option value="">—</option>${optListUsuarios(item?.responsable||'')}</select></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Estado</label><select id="f-estado"><option value="">—</option>${optList(ESTADOS_FULL,item?.estado||'')}</select></div>
        <div class="form-group"><label>Fecha</label><input type="date" id="f-fecha" value="${esc(item?.fecha||'')}"></div>
      </div>
      <div class="form-group"><label>Detalle / contexto</label><textarea id="f-detalle" placeholder="Descripción, objetivos…">${esc(item?.detalle||'')}</textarea></div>`;
  } else if (type==='proyecto') {
    const defEmpP = item?.empresa || '';
    const estIniciales = defEmpP
      ? data.estrategias.filter(e=>e.nombre && e.empresa===defEmpP)
      : data.estrategias.filter(e=>e.nombre);
    body = `
      <div class="form-group"><label>Nombre *</label><input id="f-nombre" value="${esc(item?.nombre||'')}" placeholder="Nombre del proyecto" autofocus></div>
      <div class="form-row">
        <div class="form-group"><label>Empresa</label>
          <select id="f-empresa" onchange="_filtrarEstrategiasProyecto()">
            <option value="">—</option>
            ${optList(getUserEmpresas(), defEmpP)}
          </select>
        </div>
        <div class="form-group"><label>Estrategia vinculada</label>
          <select id="f-estrategia">
            <option value="">Sin estrategia</option>
            ${estIniciales.map(e=>`<option value="${e.id}" ${item?.estrategia && String(item.estrategia).trim()===String(e.id).trim()?'selected':''}>${esc(e.nombre)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Responsable</label><select id="f-responsable"><option value="">—</option>${optListUsuarios(item?.responsable||'')}</select></div>
        <div class="form-group"><label>Estado</label><select id="f-estado"><option value="">—</option>${optList(ESTADOS_FULL,item?.estado||'')}</select></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Prioridad</label><select id="f-prioridad"><option value="">—</option>${optList(PRIORIDADES,item?.prioridad||'')}</select></div>
        <div class="form-group"><label>Fecha inicio</label><input type="date" id="f-fecha-inicio" value="${esc(item?.fechaInicio||'')}"></div>
      </div>
      <div class="form-group"><label>Fecha fin est.</label><input type="date" id="f-fecha-fin" value="${esc(item?.fechaFin||'')}"></div>
      <div class="form-group"><label>Descripción / objetivo</label><textarea id="f-descripcion" placeholder="Objetivo del proyecto…">${esc(item?.descripcion||'')}</textarea></div>`;
  } else {
    const defP = parentId||item?.proyecto||(getProyectosVisibles()[0]||{}).id||'';
    const defEmp = item?.empresa || (getProyectosVisibles().find(p=>p.id===defP)||{}).empresa || '';
    const proyIniciales = defEmp
      ? getProyectosVisibles().filter(p=>p.empresa===defEmp)
      : getProyectosVisibles();
    body = `
      <div class="form-group"><label>Nombre *</label><input id="f-nombre" value="${esc(item?.nombre||'')}" placeholder="Nombre de la tarea" autofocus></div>
      <div class="form-row">
        <div class="form-group"><label>Empresa</label>
          <select id="f-t-empresa" onchange="_filtrarProyectosTarea()">
            <option value="">— Todas —</option>
            ${optList(getUserEmpresas(), defEmp)}
          </select>
        </div>
        <div class="form-group"><label>Proyecto</label>
          <select id="f-proyecto">
            <option value="">— Sin proyecto —</option>
            ${proyIniciales.map(p=>`<option value="${p.id}" ${defP===p.id?'selected':''}>${esc(p.nombre)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Asignada a</label><select id="f-asignada"><option value="">—</option>${optListUsuarios(item?.asignada||'')}</select></div>
        <div class="form-group"><label>Prioridad</label><select id="f-prioridad"><option value="">—</option>${optList(PRIORIDADES,item?.prioridad||'')}</select></div>
      </div>
      <div class="form-group"><label>Estado</label><select id="f-estado"><option value="">—</option>${optList(ESTADOS_TAREA,item?.estado||'')}</select></div>
      <div class="form-row">
        <div class="form-group"><label>Fecha inicio</label><input type="date" id="f-fecha-inicio" value="${esc(item?.fechaInicio||'')}"></div>
        <div class="form-group"><label>Fecha fin</label><input type="date" id="f-fecha-fin" value="${esc(item?.fechaFin||'')}"></div>
      </div>
      <div class="form-group">
        <label>Fecha próxima acción</label>
        <input type="date" id="f-t-fechaProximaAccion" class="input-proxima-accion" value="${esc(item?.fechaProximaAccion||'')}">
        <p style="font-size:11px;color:var(--muted);margin:4px 0 0;"><i class="ti ti-calendar-event" style="font-size:12px;"></i> Si la indicas, se crea automáticamente un evento en la Agenda para hacer seguimiento de esta tarea.</p>
      </div>
      <div class="form-group"><label>Comentarios / resultado</label><textarea id="f-comentarios" placeholder="Notas, resultados…">${esc(item?.comentarios||'')}</textarea></div>`;
  }

  document.getElementById('modal-body').innerHTML = body;
  document.getElementById('modal-bg').style.display = 'flex';
  // Limpiar el botón "Enviar oferta" (u otras acciones extra del header) que
  // pudiera haber quedado de un contacto CRM abierto justo antes — openModal
  // (Estrategia/Proyecto/Tarea) no pasaba antes por aquí, así que ese botón
  // se quedaba pegado en el header aunque ya no tuviera nada que ver con el
  // formulario que se está mostrando ahora.
  const hdrActions = document.getElementById('modal-header-actions');
  if (hdrActions) hdrActions.innerHTML = '';
  setTimeout(()=>{ const f=document.querySelector('#modal-body input'); if(f)f.focus(); },50);

  // Filtro empresa→estrategia en proyecto: gestionado por _filtrarEstrategiasProyecto() via onchange
  // Filtro empresa→proyecto en tarea: gestionado por _filtrarProyectosTarea() via onchange
}

function closeModal() {
  _modalCustomCallback = null;
  document.getElementById('modal-bg').style.display = 'none';
  document.getElementById('modal-body').innerHTML = '';
  document.querySelector('.modal')?.classList.remove('modal-wide');
  modalMeta = {};
}

function saveModal() {
  // Si hay callback custom (usuario, evento, OKR), ejecutarlo y salir
  if (_modalCustomCallback) { _modalCustomCallback(); return; }

  const { type, id, parentId } = modalMeta;
  const nombre = (document.getElementById('f-nombre')||{}).value?.trim()||'';
  if (!nombre) { alert('El nombre es obligatorio.'); return; }

  if (type==='estrategia') {
    const obj = { id:id||uid(), nombre,
      empresa: document.getElementById('f-empresa')?.value||'',
      responsable: document.getElementById('f-responsable')?.value||'',
      estado: document.getElementById('f-estado')?.value||'',
      fecha: document.getElementById('f-fecha')?.value||'',
      detalle: document.getElementById('f-detalle')?.value||'',
    };
    if (id) { const i=data.estrategias.findIndex(e=>e.id===id); data.estrategias[i]=obj; }
    else data.estrategias.push(obj);
  } else if (type==='proyecto') {
    const estId = document.getElementById('f-estrategia')?.value||'';
    const obj = { id:id||uid(), nombre, estrategia:estId,
      empresa: document.getElementById('f-empresa')?.value||'',
      responsable: document.getElementById('f-responsable')?.value||'',
      estado: document.getElementById('f-estado')?.value||'',
      prioridad: document.getElementById('f-prioridad')?.value||'',
      fechaInicio: document.getElementById('f-fecha-inicio')?.value||'',
      fechaFin: document.getElementById('f-fecha-fin')?.value||'',
      descripcion: document.getElementById('f-descripcion')?.value||'',
    };
    if (id) { const i=data.proyectos.findIndex(p=>p.id===id); data.proyectos[i]=obj; }
    else { data.proyectos.push(obj); if(estId) expanded['e_'+estId]=true; }
  } else {
    const pId = document.getElementById('f-proyecto')?.value||parentId||'';
    const obj = { id:id||uid(), nombre, proyecto:pId,
      empresa:  document.getElementById('f-t-empresa')?.value||'',
      asignada: document.getElementById('f-asignada')?.value||'',
      estado: document.getElementById('f-estado')?.value||'',
      prioridad: document.getElementById('f-prioridad')?.value||'',
      fechaInicio: document.getElementById('f-fecha-inicio')?.value||'',
      fechaFin: document.getElementById('f-fecha-fin')?.value||'',
      fechaProximaAccion: document.getElementById('f-t-fechaProximaAccion')?.value||'',
      comentarios: document.getElementById('f-comentarios')?.value||'',
    };
    if (id) { const i=data.tareas.findIndex(t=>t.id===id); data.tareas[i]=obj; }
    else { data.tareas.push(obj); if(pId) expanded['p_'+pId]=true; }

    // Crear/actualizar/eliminar evento de agenda vinculado a la fecha de próxima acción
    if (!Array.isArray(data.eventos)) data.eventos = [];
    const evId = 'ev_tarea_' + obj.id; // id determinista y estable por tarea
    if (obj.fechaProximaAccion) {
      obj._eventoAgendaId = evId;
      const proy = (data.proyectos||[]).find(p=>p.id===obj.proyecto);
      const eventoAgenda = {
        id: evId,
        titulo: '[Tarea] ' + obj.nombre + (proy ? ' — ' + proy.nombre : ''),
        fecha: obj.fechaProximaAccion,
        hora: '',
        empresa: obj.empresa || '',
        responsable: obj.asignada || '',
        estado: 'Pendiente',
        notas: 'Próxima acción de la tarea: ' + obj.nombre,
        _tareaId: obj.id
      };
      const evIdx = data.eventos.findIndex(e => e.id === evId);
      if (evIdx >= 0) data.eventos[evIdx] = eventoAgenda;
      else data.eventos.push(eventoAgenda);
    } else {
      delete obj._eventoAgendaId;
      const evIdx = data.eventos.findIndex(e => e.id === evId);
      if (evIdx >= 0) data.eventos.splice(evIdx, 1);
    }
  }

  if (type === 'estrategia') saveData(['estrategias']);
  else if (type === 'proyecto') saveData(['proyectos']);
  else saveData(['tareas', 'eventos']);
  closeModal();
  render();
  showToast('Guardado correctamente');
}

/* ─── Export / Import ────────────────────────────── */
function exportData() {
  const blob = new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `holding-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
}
function importData(file) {
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed.estrategias||!parsed.proyectos||!parsed.tareas) throw new Error('Formato inválido');
      data = parsed;
      saveData(); render();
      showToast('Datos importados');
    } catch(err) { alert('Error al importar: '+err.message); }
  };
  reader.readAsText(file);
}

/* ─── Full render ────────────────────────────────── */
function renderDashboard() {
  syncEmpresaFilters(); // asegura que el selector de responsable tenga usuarios
  renderKPI();
  renderDashTables();
  renderCharts();
}

function render() {
  applyRoleUI();
  syncEmpresaFilters();
  renderDashboard();
  renderTree();
  renderEstrategiaTab();
  renderProyectosTab();
  renderTareasTab();
  renderConfig();
  renderDriveLinks();
  renderUsuariosConfig();
  renderEstadoFichajeGlobal();
}

/* ─── Tab switching ──────────────────────────────── */
const CONFIG_SUBTABS = ['configuracion','config-drive','config-prescriptores'];
const DASHBOARD_ESTRATEGICO_SUBTABS = ['dashboard','tree','estrategia','proyectos','tareas'];

function switchTab(tab) {
  renderEstadoFichajeGlobal();
  document.querySelectorAll('.nav-item:not(.nav-item-parent)').forEach(n=>n.classList.toggle('active', n.dataset.tab===tab));
  document.querySelectorAll('.nav-subitem').forEach(n=>n.classList.toggle('active', n.dataset.tab===tab));
  document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active', p.id==='tab-'+tab));

  // Resalta el botón correspondiente en las barras de subnavegación de
  // "Dashboard Estratégico" y "Configuración" (iguales en todas sus páginas).
  document.querySelectorAll('.mya-subtab-btn[data-tab]').forEach(n=>n.classList.toggle('active', n.dataset.tab===tab));
  // El botón del sidebar "Configuración" se marca activo en cualquiera de
  // sus 3 subpáginas.
  const navConfigBtn = document.getElementById('nav-config-btn');
  if (navConfigBtn) navConfigBtn.classList.toggle('active', CONFIG_SUBTABS.includes(tab));
  // El botón del sidebar "Dashboard Estratégico" se marca activo en
  // cualquiera de sus 5 subpáginas.
  const navDashBtn = document.querySelector('.nav-item[data-tab="dashboard"]');
  if (navDashBtn) navDashBtn.classList.toggle('active', DASHBOARD_ESTRATEGICO_SUBTABS.includes(tab));

  currentTab = tab;
  if (tab==='dashboard')     renderDashboard();
  if (tab==='proyectos')     renderProyectosTab();
  if (tab==='tareas')        renderTareasTab();
  if (tab==='estrategia')    renderEstrategiaTab();
  if (tab==='agenda')        { initAgenda(); renderAgenda(); }
  if (tab==='configuracion') { renderConfig(); renderUsuariosConfig(); }
  if (tab==='config-drive')  { renderDriveLinks(); renderManualesProcesos(); }
  if (tab==='config-prescriptores') { renderPrescriptores(); }
  if (tab==='crm')           { renderCRM(); }
  if (tab==='documentacion') renderDocumentacion();
  if (tab==='tutoriales') renderTutoriales();
  if (tab==='mya') { renderMyAFiltrosDashboard(); renderMyAPipeline(); renderMyAConfig(); renderMyASubadvisor(); }
}

/* ─── Init ───────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  render();

  // Firebase
  initFirebase();

  /* Navigation */
  document.querySelectorAll('.nav-item:not(.nav-item-parent)').forEach(n=>n.addEventListener('click',()=>switchTab(n.dataset.tab)));

  /* Submenú de Configuración (Empresas/Usuarios · Drive/Manuales/Procesos) */
  document.querySelectorAll('.nav-subitem').forEach(n=>n.addEventListener('click',()=>switchTab(n.dataset.tab)));

  /* Quick-nav buttons (sidebar desktop) */
  document.querySelectorAll('.quicknav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      // El botón "Moore Market" no navega a una pestaña interna: abre el
      // dashboard de Looker Studio en una pestaña nueva.
      if (btn.dataset.tab === 'moore-market') {
        window.open('https://datastudio.google.com/u/0/reporting/7df516a2-ca01-4116-82a2-d3f3029af84c/page/1xZU?params=%7B%22df184%22:%22include%25EE%2580%25800%25EE%2580%2580IN%25EE%2580%2580JUAN%2520CARLOS%2520G%25C3%2593MEZ%22%7D', '_blank', 'noopener');
        return;
      }
      switchTab(btn.dataset.tab);
    });
  });

  /* Mobile nav buttons */
  document.querySelectorAll('.mob-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.tab === 'moore-market') {
        window.open('https://datastudio.google.com/u/0/reporting/7df516a2-ca01-4116-82a2-d3f3029af84c/page/1xZU?params=%7B%22df184%22:%22include%25EE%2580%25800%25EE%2580%2580IN%25EE%2580%2580JUAN%2520CARLOS%2520G%25C3%2593MEZ%22%7D', '_blank', 'noopener');
        return;
      }
      switchTab(btn.dataset.tab);
    });
  });

  /* Mobile top bar — botón Inicio y botón Fichaje */
  document.querySelectorAll('.mobile-topbar-inicio').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll('.mobile-topbar-fichaje').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.getElementById('mob-btn-estrategia')?.addEventListener('click',()=>{ switchTab('estrategia'); setTimeout(()=>openModal('estrategia',null),50); });
  document.getElementById('mob-btn-proyecto')?.addEventListener('click',()=>{ switchTab('proyectos'); setTimeout(()=>openModal('proyecto',null),50); });
  document.getElementById('mob-btn-tarea')?.addEventListener('click',()=>{ switchTab('tareas'); setTimeout(()=>openModal('tarea',null),50); });

  /* Create buttons in sidebar — open modal directly */
  document.getElementById('btn-new-estrategia')?.addEventListener('click',()=>{ switchTab('estrategia'); setTimeout(()=>openModal('estrategia',null),50); });
  document.getElementById('btn-new-proyecto')?.addEventListener('click',()=>{ switchTab('proyectos'); setTimeout(()=>openModal('proyecto',null),50); });
  document.getElementById('btn-new-tarea')?.addEventListener('click',()=>{ switchTab('tareas'); setTimeout(()=>openModal('tarea',null),50); });

  /* M&A */
  document.getElementById('btn-new-mya')?.addEventListener('click',()=>{ switchTab('mya'); setTimeout(()=>openModalMyAPipeline(null),50); });
  document.getElementById('btn-new-mya-pipeline')?.addEventListener('click',()=>openModalMyAPipeline(null));
  document.getElementById('btn-new-mya-inversor')?.addEventListener('click',()=>openModalMyAInversor(null));
  document.getElementById('btn-new-mya-subadvisor')?.addEventListener('click',()=>openModalMyASubadvisor(null));
  document.getElementById('mya-pipe-filter-tier')?.addEventListener('change', renderMyAPipeline);

  /* Estrategia tab button */
  document.getElementById('btn-add-strat')?.addEventListener('click',()=>openModal('estrategia',null));

  /* Proyectos tab button */
  document.getElementById('btn-add-proyecto-page')?.addEventListener('click',()=>openModal('proyecto',null));

  /* Tareas tab button */
  document.getElementById('btn-add-tarea-page')?.addEventListener('click',()=>openModal('tarea',null));

  /* Filters — dashboard */
  document.getElementById('filter-empresa-dash')?.addEventListener('change',()=>renderDashboard());
  document.getElementById('filter-resp-dash')?.addEventListener('change',()=>renderDashTables());
  document.getElementById('filter-empresa')?.addEventListener('change',()=>renderTree());
  document.getElementById('filter-estado')?.addEventListener('change',()=>renderTree());

  /* Filters — Estrategia tab */
  ['filt-e-empresa','filt-e-responsable','filt-e-estado'].forEach(id=>{
    document.getElementById(id)?.addEventListener('change',()=>renderEstrategiaTab());
  });
  /* Filters — Proyectos tab */
  ['filt-p-empresa','filt-p-responsable','filt-p-estado','filt-p-prioridad'].forEach(id=>{
    document.getElementById(id)?.addEventListener('change',()=>renderProyectosTab());
  });
  /* Filters — Tareas tab */
  ['filt-t-empresa','filt-t-responsable','filt-t-estado','filt-t-prioridad'].forEach(id=>{
    document.getElementById(id)?.addEventListener('change',()=>renderTareasTab());
  });

  /* Expand/collapse */
  document.getElementById('btn-expand-all')?.addEventListener('click',()=>{
    data.estrategias.forEach(e=>expanded['e_'+e.id]=true);
    data.proyectos.forEach(p=>expanded['p_'+p.id]=true);
    renderTree();
  });
  document.getElementById('btn-collapse-all')?.addEventListener('click',()=>{
    data.estrategias.forEach(e=>expanded['e_'+e.id]=false);
    data.proyectos.forEach(p=>expanded['p_'+p.id]=false);
    renderTree();
  });

  /* Modal */
  document.getElementById('modal-close').addEventListener('click',closeModal);
  document.getElementById('modal-cancel').addEventListener('click',closeModal);
  document.getElementById('modal-save').addEventListener('click',saveModal);
  // Modal NO se cierra al hacer click fuera — solo con Cancelar o Guardar
  document.addEventListener('keydown',e=>{
    // Escape desactivado — usar botón Cancelar para cerrar el modal
    if (e.key==='Enter'&&e.ctrlKey&&document.getElementById('modal-bg').style.display!=='none') saveModal();
  });

  /* Modal Enviar oferta (CRM) */
  document.getElementById('modal-oferta-close')?.addEventListener('click',cerrarModalOferta);
  document.getElementById('modal-oferta-cancel')?.addEventListener('click',cerrarModalOferta);

  /* Config inputs */
  ['empresa','persona'].forEach(type=>{
    document.getElementById('btn-add-'+type).addEventListener('click',()=>{
      const inp = document.getElementById('new-'+type);
      const v = inp.value.trim();
      const key = type+'s';
      if (v && !data[key].includes(v)) { data[key].push(v); saveData(); render(); inp.value=''; }
    });
    document.getElementById('new-'+type).addEventListener('keydown',e=>{ if(e.key==='Enter') document.getElementById('btn-add-'+type).click(); });
  });

  /* Export/Import/Reset — hidden from UI but kept for data safety */
  const btnExport = document.getElementById('btn-export');
  const btnImport = document.getElementById('btn-import');
  const btnReset  = document.getElementById('btn-reset');
  if (btnExport) btnExport.addEventListener('click',exportData);
  if (btnImport) btnImport.addEventListener('change',e=>{ if(e.target.files[0]) importData(e.target.files[0]); });
  if (btnReset)  btnReset.addEventListener('click',()=>{
    if (!confirm('¿Restaurar datos de demo? Se perderán los cambios actuales.')) return;
    data = JSON.parse(JSON.stringify(DEFAULT_DATA));
    expanded = {};
    saveData(); render();
    showToast('Datos de demo restaurados');
  });
});


/* ═══════════════════════════════════════════════════
   VARIABLES GLOBALES AUTH + ROLES
   ═══════════════════════════════════════════════════ */

let fbAuth = null;
let currentUser = null;
let currentRole = 'viewer';
let currentUserEmpresas = [];
let currentUserAccesoMyA = false; // permiso propio para el módulo M&A, independiente de las empresas asignadas
let currentUserAccesoCRM = false; // permiso propio para el módulo CRM, independiente de las empresas asignadas
let currentUserAccesoInmensia = false; // permiso propio para el módulo Inmensia, independiente de las empresas asignadas
let currentUserAccesoMooreMarket = false; // permiso propio para el módulo Moore Market (Dashboard General)
let currentUserNombre = ''; // nombre del usuario logueado, para filtrar "sus" tareas/contactos en Agenda

const PERMS = {
  admin:  { canEdit:true,  canDelete:true,  canConfig:true,  canStrategy:true,  canUsers:true  },
  editor: { canEdit:true,  canDelete:false, canConfig:false, canStrategy:false, canUsers:false },
  viewer: { canEdit:false, canDelete:false, canConfig:false, canStrategy:false, canUsers:false }
};
function can(perm) { return PERMS[currentRole]?.[perm] || false; }

function getUserEmpresas() {
  if (currentRole === 'admin') return data.empresas || [];
  if (!currentUserEmpresas?.length) return [];
  return (data.empresas || []).filter(e => currentUserEmpresas.includes(e));
}
function getEstrategiasVisibles() {
  if (currentRole === 'admin') return data.estrategias || [];
  return (data.estrategias || []).filter(e => getUserEmpresas().includes(e.empresa));
}
function getProyectosVisibles() {
  if (currentRole === 'admin') return data.proyectos || [];
  return (data.proyectos || []).filter(p => getUserEmpresas().includes(p.empresa));
}
function getTareasVisibles() {
  if (currentRole === 'admin') return data.tareas || [];
  // Igual que en el árbol de Estructura (sección "Tareas sin proyecto"): una
  // tarea sin proyecto, o cuyo proyecto ya no existe (huérfana), se decide
  // por su propio campo "empresa", no por el proyecto. Antes esta función
  // solo miraba el proyecto, así que esas tareas nunca aparecían en la
  // pestaña "Tareas" para usuarios no-admin, aunque sí se vieran en
  // Estructura — visibilidad inconsistente entre las dos pantallas.
  const idsProyectosVisibles = new Set(getProyectosVisibles().map(p=>p.id));
  const idsProyectosTodos = new Set((data.proyectos||[]).map(p=>p.id));
  const empresasUsuario = getUserEmpresas();
  return (data.tareas || []).filter(t => {
    if (t.proyecto && idsProyectosTodos.has(t.proyecto)) return idsProyectosVisibles.has(t.proyecto);
    return t.empresa && empresasUsuario.includes(t.empresa);
  });
}

/* ═══════════════════════════════════════════════════
   FIREBASE COMPAT INIT
   ═══════════════════════════════════════════════════ */

async function initFirebase() {
  try {
    if (FIREBASE_CONFIG.apiKey === 'TU_API_KEY') { console.warn('Firebase no configurado'); return; }
    firebase.initializeApp(FIREBASE_CONFIG);
    const db   = firebase.database();
    const auth = firebase.auth();
    fbAuth = auth;

    // FORZAR que la sesión NO persista entre recargas de página
    // SESSION = solo dura mientras el tab esté abierto
    await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);

    // Cerrar cualquier sesión activa al cargar la app
    // Esto garantiza que siempre se pida login al recargar
    await auth.signOut();

    fbConnected = true;
    const holdingRef = db.ref('holding-data');
    fbRef = holdingRef;

    // OJO: con la regla ".read": "auth != null", suscribirse aquí (antes del
    // login) recibe un error de permisos que no se reintenta solo. Por eso
    // esta suscripción se envuelve en una función que también se vuelve a
    // llamar justo después de un login correcto (ver reSubscribeHolding()).
    function subscribeHolding() {
    // Si ya había una suscripción activa (p. ej. de un login anterior en la
    // misma pestaña), la quitamos antes de crear una nueva. Sin este .off(),
    // cada login apilaba un listener más sobre el nodo, y cada cambio de
    // datos futuro disparaba render() una vez por cada login que hubiera
    // habido en la sesión — gasto de CPU y renders redundantes crecientes.
    holdingRef.off('value');
    holdingRef.on('value', snap => {
      const val = snap.val();
      if (val) {
        data = val;
        dataFirebaseLoaded = true; // Firebase tiene datos reales
        // Normalizar: Firebase puede devolver objetos en vez de arrays
        // cuando los arrays se almacenaron con índices numéricos
        const toArray = v => {
          if (!v) return [];
          if (Array.isArray(v)) return v.filter(Boolean);
          return Object.values(v).filter(Boolean);
        };
        data.estrategias = toArray(data.estrategias);
        data.proyectos   = toArray(data.proyectos);
        data.tareas      = toArray(data.tareas);
        data.eventos     = toArray(data.eventos);
        data.okrs        = toArray(data.okrs);
        data.visitas     = toArray(data.visitas);
        data.empresas    = toArray(data.empresas);
        data.contactos      = toArray(data.contactos);
        data.prescriptores  = toArray(data.prescriptores);
        data.crmActividad   = toArray(data.crmActividad);
        data.leads          = toArray(data.leads);
        if (!data.driveLinks) data.driveLinks = {
          "Inmensia Gestion": "https://drive.google.com/drive/folders/14OP9w6qSek27sBthbX8rm9CIqC61evbn",
          "Grupo Moore Market": "https://drive.google.com/drive/folders/1cFCO9tejfbxhU7pxrKVhGW75fuc4PveN"
        };
        if (!data.usuarios) data.usuarios = {};
        if (!data.prescriptores || !data.prescriptores.length) {
          data.prescriptores = [
  {
    "nombre": "Fernando Urrutia",
    "rol": "Autónomo",
    "zona": "Norte (Cantabria, País Vasco, Asturias y Galicia)",
    "telefono": "673185375",
    "email": "furrutia@grupovisalia.com",
    "propuestaEnviada": "SÍ",
    "obs": "Demo realizada junto con Alfredo Gargallo. Mario envía propuesta para MM."
  },
  {
    "nombre": "Sergio Moreu",
    "rol": "Autónomo",
    "zona": "Catalunya y Aragón",
    "telefono": "664416430",
    "email": "smoreu@grupovisalia.com",
    "propuestaEnviada": "SÍ",
    "obs": ""
  },
  {
    "nombre": "José Antonio Alzaga",
    "rol": "Empleado",
    "zona": "Castilla y León",
    "telefono": "692142557",
    "email": "jaalzaga@grupovisalia.com",
    "propuestaEnviada": "NO",
    "obs": "Pendiente de que Mario le presente la propuesta."
  },
  {
    "nombre": "Alfredo Gargallo",
    "rol": "Empleado",
    "zona": "Cargo intermedio",
    "telefono": "658950335",
    "email": "agargallo@grupovisalia.com",
    "propuestaEnviada": "NO",
    "obs": "Demo realizada de Aifink. Muy buena impresión."
  },
  {
    "nombre": "Ángel / Javier",
    "rol": "Autónomo",
    "zona": "Madrid",
    "telefono": "",
    "email": "atello@grupovisalia.com",
    "propuestaEnviada": "NO",
    "obs": "200 AAFF, media 40 CCPP. Posible proveedor Marketplace."
  },
  {
    "nombre": "Clemente Gálve",
    "rol": "Director Comercial Norte-Centro",
    "zona": "Todas",
    "telefono": "626315317",
    "email": "cgalve@grupovisalia.com",
    "propuestaEnviada": "",
    "obs": "Director comercial en contacto con Mariano."
  },
  {
    "nombre": "Iñaki (Equipo Urrutia)",
    "rol": "50% Visalia / 50% Urrutia",
    "zona": "Álava",
    "telefono": "686403478",
    "email": "igaldos@grupovisalia.com",
    "propuestaEnviada": "",
    "obs": ""
  },
  {
    "nombre": "Ángel (Equipo Urrutia)",
    "rol": "Autónomo",
    "zona": "Asturias y Huelva",
    "telefono": "605919923",
    "email": "avazquez@grupovisalia.com",
    "propuestaEnviada": "",
    "obs": ""
  },
  {
    "nombre": "Eufemia Vigo",
    "rol": "Delegada Comercial",
    "zona": "Madrid / Levante",
    "telefono": "669074954",
    "email": "evigo@grupovisalia.com",
    "propuestaEnviada": "",
    "obs": "AAFF con 1.000 CCPP en Levante. Demo muy satisfactoria."
  }
];
          fbRef.child('prescriptores').set(data.prescriptores);
        }

        // Migrar personas de data.personas a data.usuarios si no existen aún.
        // Esto asegura que los responsables históricos aparezcan en la tabla.
        // IMPORTANTE: esto se ejecuta cada vez que llegan datos nuevos de
        // Firebase (incluida la propia escritura al borrar un usuario), así
        // que sin el flag `_personasMigradas` esta migración volvía a crear
        // el usuario "fantasma" de esa persona justo después de eliminarlo
        // — "Eliminar usuario" nunca llegaba a hacer nada para estas personas
        // migradas desde data.personas. Ahora solo se ejecuta una vez.
        if (Array.isArray(data.personas) && data.personas.length && !data._personasMigradas) {
          const emailsExistentes = new Set(Object.values(data.usuarios).map(u => u.nombre || u.email));
          let huboMigracion = false;
          data.personas.forEach(nombre => {
            if (!emailsExistentes.has(nombre)) {
              const fakeKey = 'persona_' + nombre.toLowerCase().replace(/[^a-z0-9]/g,'_');
              if (!data.usuarios[fakeKey]) {
                data.usuarios[fakeKey] = {
                  nombre: nombre,
                  email: '',
                  cargo: '',
                  rol: 'viewer',
                  empresas: [],
                  _sinAuth: true // marca que no tiene cuenta Firebase Auth
                };
                huboMigracion = true;
              }
            }
          });
          data._personasMigradas = true;
          holdingRef.child('_personasMigradas').set(true);
          if (huboMigracion) {
            holdingRef.child('usuarios').set(data.usuarios);
          }
        }

        // Volcado retroactivo de actividad de CRM (una sola vez): los
        // contactos que ya existían antes de que existiera este registro de
        // actividad no tienen "nuevo contacto" ni "conversión" en
        // data.crmActividad — sin esto, Estadísticas arrancaría vacía. Se
        // les asigna julio de 2026 (repartido a lo largo del mes) como
        // fecha de alta; los seguimientos ya guardados SÍ usan su fecha real
        // (la que se escribió al añadirlos), no julio, porque ese dato ya
        // existía y es fiable.
        if (Array.isArray(data.contactos) && data.contactos.length && !data._actividadHistoricaMigrada) {
          if (!Array.isArray(data.crmActividad)) data.crmActividad = [];
          const yaRegistrado = (contactoId, tipo) => data.crmActividad.some(a => a.contactoId === contactoId && a.tipo === tipo);
          const fechaJulioReparto = (i) => '2026-07-' + String((i % 28) + 1).padStart(2, '0');

          data.contactos.forEach((c, i) => {
            if (!c.id) return;
            if (!yaRegistrado(c.id, 'nuevo_contacto')) {
              data.crmActividad.push({
                id: 'act_hist_' + c.id,
                tipo: 'nuevo_contacto',
                contactoId: c.id,
                empresa: c.empresa_cliente || '',
                comercial: c.responsable || '',
                origen: c.origenLead || '',
                fecha: fechaJulioReparto(i),
              });
            }
            if (Array.isArray(c.seguimiento)) {
              c.seguimiento.forEach((s, j) => {
                data.crmActividad.push({
                  id: 'act_hist_' + c.id + '_seg' + j,
                  tipo: 'seguimiento',
                  contactoId: c.id,
                  empresa: c.empresa_cliente || '',
                  comercial: c.responsable || '',
                  origen: c.origenLead || '',
                  fecha: s.fecha || fechaJulioReparto(i),
                });
              });
              // Columna "Último contacto" de la tabla de Detalle: si el
              // contacto ya tenía entradas de seguimiento pero se creó antes
              // de que existiera este campo, se calcula aquí una sola vez.
              if (!c.fechaUltimoContacto) {
                c.fechaUltimoContacto = c.seguimiento.reduce((max, s) => (s.fecha && s.fecha > max) ? s.fecha : max, '') || '';
              }
            }
            if (c.etapa === 'Cliente Captado' && !yaRegistrado(c.id, 'conversion')) {
              data.crmActividad.push({
                id: 'act_hist_' + c.id + '_conv',
                tipo: 'conversion',
                contactoId: c.id,
                empresa: c.empresa_cliente || '',
                comercial: c.responsable || '',
                origen: c.origenLead || '',
                fecha: c.fechaContrato || fechaJulioReparto(i),
              });
            } else if (c.etapa === 'Descartado' && !yaRegistrado(c.id, 'descarte')) {
              data.crmActividad.push({
                id: 'act_hist_' + c.id + '_desc',
                tipo: 'descarte',
                contactoId: c.id,
                empresa: c.empresa_cliente || '',
                comercial: c.responsable || '',
                origen: c.origenLead || '',
                fecha: fechaJulioReparto(i),
              });
            }
          });
          data._actividadHistoricaMigrada = true;
          holdingRef.child('_actividadHistoricaMigrada').set(true);
          holdingRef.child('crmActividad').set(data.crmActividad);
          holdingRef.child('contactos').set(data.contactos);
        }
      } else {
        loadData();
      }
      // Solo renderizar si hay sesión activa
      if (currentUser) setTimeout(() => render(), 50);
    });
    }
    reSubscribeHolding = subscribeHolding;
    subscribeHolding();

    // onAuthStateChanged solo actúa tras login manual (el signOut inicial lo pone a null)
    auth.onAuthStateChanged(async user => {
      if (user && currentUser) {
        // Usuario ya autenticado manualmente — cargar rol y mostrar app
        try {
          const snap = await db.ref('holding-data/usuarios/' + user.uid).once('value');
          const ud = snap.val();
          currentRole = ud?.rol || 'viewer';
          currentUserEmpresas = Array.isArray(ud?.empresas) ? ud.empresas : [];
          currentUserAccesoMyA = !!ud?.accesoMyA;
          currentUserAccesoCRM = !!ud?.accesoCRM;
          currentUserAccesoInmensia = !!ud?.accesoInmensia;
          currentUserAccesoMooreMarket = !!ud?.accesoMooreMarket;
          currentUserNombre = (ud?.nombre && ud.nombre.trim()) ? ud.nombre.trim() : (ud?.email || user.email || '');
        } catch(e) {
          currentRole = 'viewer';
        }
        hideLogin();
        applyRoleUI();
        setTimeout(() => render(), 300);
      } else if (!user) {
        // Sin sesión → mostrar login
        currentUser = null;
        currentRole = 'viewer';
        currentUserEmpresas = [];
        currentUserNombre = '';
        showLogin();
      }
    });

  } catch(e) { console.error('Firebase error:', e); loadData(); render(); }
}

function saveData(changedKeys) {
  // PROTECCIÓN DOBLE: solo guardar si Firebase ya confirmó tener datos
  // Esto evita sobreescribir Firebase con datos vacíos del localStorage
  if (fbConnected && fbRef && !dataFirebaseLoaded) {
    console.warn('saveData bloqueado: Firebase aún no ha cargado datos');
    return;
  }
  const tieneEstrategias = (data.estrategias||[]).length > 0;
  const tieneProyectos   = (data.proyectos||[]).length > 0;
  const tieneEmpresas    = (data.empresas||[]).length > 0;
  const tieneUsuarios    = Object.keys(data.usuarios||{}).length > 0;
  const hayDatos = tieneEstrategias || tieneProyectos || tieneEmpresas || tieneUsuarios;

  // Asegurar que los arrays son arrays antes de guardar
  if (!Array.isArray(data.estrategias)) data.estrategias = Object.values(data.estrategias||{}).filter(Boolean);
  if (!Array.isArray(data.proyectos))   data.proyectos   = Object.values(data.proyectos||{}).filter(Boolean);
  if (!Array.isArray(data.tareas))      data.tareas      = Object.values(data.tareas||{}).filter(Boolean);
  if (!Array.isArray(data.eventos))     data.eventos     = Object.values(data.eventos||{}).filter(Boolean);
  if (!Array.isArray(data.okrs))        data.okrs        = Object.values(data.okrs||{}).filter(Boolean);

  // Guardar en localStorage como fallback
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch(e) { console.warn('No se pudo guardar en localStorage:', e); }

  // Guardar en Firebase SOLO si hay datos reales cargados
  if (fbConnected && fbRef) {
    if (!hayDatos) {
      console.warn('saveData: datos vacíos, no se guarda en Firebase para evitar sobreescribir');
      return;
    }
    try {
      if (Array.isArray(changedKeys) && changedKeys.length) {
        // Escritura selectiva: solo los subárboles que realmente cambiaron.
        // IMPORTANTE: cuando son varias claves a la vez (p. ej. al crear una
        // tarea con fecha de próxima acción, que guarda 'tareas' Y 'eventos'
        // juntos), hay que escribirlas en UNA sola llamada con fbRef.update().
        // Antes se hacía con un .set() independiente por clave dentro de un
        // forEach: como son escrituras async sin esperar unas a otras, el
        // listener realtime de 'holding-data' podía dispararse justo entre
        // medias (al llegar la primera confirmación) y reemplazar el "data"
        // local por la versión del servidor, que todavía no tenía la segunda
        // clave — así es como el evento de agenda de una tarea recién creada
        // podía "perderse" a pesar de que el guardado avisaba de éxito.
        const updates = {};
        changedKeys.forEach(key => { updates[key] = data[key] ?? null; });
        fbRef.update(updates);
      } else {
        // Sin especificar changedKeys -> comportamiento antiguo (árbol completo).
        // Si ves este aviso en consola conviene localizar ese call site y
        // pasarle las claves que cambia, igual que en saveModal/confirmDelete.
        console.warn('saveData: escritura de árbol completo (sin changedKeys)');
        fbRef.set(data);
      }
    } catch(e) { console.error('Firebase save error:', e); }
    return;
  }
  render();
}

/* ═══════════════════════════════════════════════════
   LOGIN UI
   ═══════════════════════════════════════════════════ */

function showLogin() { document.getElementById('login-screen').style.display='flex'; document.querySelector('.layout').style.display='none'; }
function hideLogin() { document.getElementById('login-screen').style.display='none'; document.querySelector('.layout').style.display='flex'; }

function applyRoleUI() {
  const isAdmin  = currentRole==='admin';
  const isEditor = currentRole==='editor';
  // Oculta por CSS todos los botones de fila (editar/eliminar/+tarea) de Estructura,
  // Estrategias, Proyectos y Tareas para quien no tenga permiso de edición (Viewer).
  document.body.classList.toggle('role-no-edit', !can('canEdit'));
  // Ocultar Configuración (grupo completo: Empresas/Usuarios y Drive/Manuales/Procesos) para Editor y Viewer
  const navGroupConfigRole = document.getElementById('nav-config-btn');
  if (navGroupConfigRole) navGroupConfigRole.style.display = isAdmin ? '' : 'none';
  const navHistorial = document.getElementById('nav-historial');
  if (navHistorial) navHistorial.style.display = isAdmin ? '' : 'none';
  const btnEst = document.getElementById('btn-new-estrategia');
  if (btnEst) btnEst.style.display = isAdmin ? '' : 'none';
  const btnAddStrat = document.getElementById('btn-add-strat');
  if (btnAddStrat) btnAddStrat.style.display = isAdmin ? '' : 'none';
  const btnProy = document.getElementById('btn-new-proyecto');
  if (btnProy) btnProy.style.display = (isAdmin||isEditor) ? '' : 'none';
  const btnTarea = document.getElementById('btn-new-tarea');
  if (btnTarea) btnTarea.style.display = (isAdmin||isEditor) ? '' : 'none';
  const sidebarUser = document.getElementById('sidebar-user');
  if (sidebarUser) sidebarUser.style.display = 'flex';
  const un = document.getElementById('sidebar-user-name');
  if (un && currentUser) un.textContent = currentUser.email;
  const ur = document.getElementById('sidebar-user-role');
  if (ur) ur.textContent = {admin:'👑 Admin', editor:'✏️ Editor', viewer:'👁 Viewer'}[currentRole] || currentRole;

  // M&A: visible solo para admin o usuarios con el permiso explícito
  // "Acceso M&A" marcado en su ficha (Configuración → Usuarios).
  // No depende del nombre de ninguna empresa, para evitar que un
  // renombrado o borrado accidental de la empresa rompa el acceso.
  const tieneAccesoMyA = isAdmin || currentUserAccesoMyA;
  const quicknavMyA = document.getElementById('quicknav-mya');
  if (quicknavMyA) quicknavMyA.style.display = tieneAccesoMyA ? '' : 'none';
  const mobNavMyA = document.getElementById('mob-nav-mya');
  if (mobNavMyA) mobNavMyA.style.display = tieneAccesoMyA ? '' : 'none';

  // CRM (Aifink / Moore Market): mismo mecanismo que M&A — permiso propio
  // de la persona, marcado en su ficha (Configuración → Usuarios).
  const tieneAccesoCRM = isAdmin || currentUserAccesoCRM;
  const quicknavCRM = document.getElementById('quicknav-crm');
  if (quicknavCRM) quicknavCRM.style.display = tieneAccesoCRM ? '' : 'none';
  const mobNavCRM = document.getElementById('mob-nav-crm');
  if (mobNavCRM) mobNavCRM.style.display = tieneAccesoCRM ? '' : 'none';

  // Inmensia: mismo mecanismo — permiso propio de la persona, marcado en
  // su ficha (Configuración → Usuarios). Admin lo tiene siempre.
  const tieneAccesoInmensia = isAdmin || currentUserAccesoInmensia;
  const quicknavInmensia = document.getElementById('quicknav-inmensia');
  if (quicknavInmensia) quicknavInmensia.style.display = tieneAccesoInmensia ? '' : 'none';
  const mobNavInmensia = document.getElementById('mob-nav-inmensia');
  if (mobNavInmensia) mobNavInmensia.style.display = tieneAccesoInmensia ? '' : 'none';

  // Moore Market (Dashboard General): mismo mecanismo — permiso propio de
  // la persona, marcado en su ficha (Configuración → Usuarios). Admin lo
  // tiene siempre.
  const tieneAccesoMooreMarket = isAdmin || currentUserAccesoMooreMarket;
  const quicknavMooreMarket = document.getElementById('quicknav-moore-market');
  if (quicknavMooreMarket) quicknavMooreMarket.style.display = tieneAccesoMooreMarket ? '' : 'none';
  const mobNavMooreMarket = document.getElementById('mob-nav-moore-market');
  if (mobNavMooreMarket) mobNavMooreMarket.style.display = tieneAccesoMooreMarket ? '' : 'none';
}

function logAction(accion, entidad, detalle) {
  if (!currentUser || !fbRef) return;
  firebase.database().ref('holding-data/trazabilidad/'+Date.now()).set({
    usuario: currentUser.email, uid: currentUser.uid,
    accion, entidad, detalle: detalle||'', fecha: new Date().toISOString()
  });
}

// ════════════════════════════════════════════════════════════════════════
// REGISTRO HORARIO
// Principios de diseño (pensados según el borrador de Real Decreto de
// registro horario digital, aún no publicado a fecha de este código —
// revisar con asesoría legal cuando se apruebe el texto definitivo):
//  - Cada fichaje es un EVENTO con hora de servidor (Firebase ServerValue.
//    TIMESTAMP), nunca editable a mano.
//  - INMUTABILIDAD: nunca se edita ni se borra un evento existente. Toda
//    corrección crea un evento NUEVO vinculado, con motivo, autor y fecha.
//    Si un evento queda obsoleto, se marca "anulado" pero se conserva.
//  - Solo Admin puede anular/corregir, y siempre queda rastro en el propio
//    Registro Horario y en el Historial general de la app.
// ════════════════════════════════════════════════════════════════════════

const FICHAJE_TIPOS_LABEL = {
  entrada: 'Entrada', salida: 'Salida',
  pausa_inicio: 'Inicio de pausa', pausa_fin: 'Fin de pausa',
  desplazamiento_inicio: 'Inicio de desplazamiento', desplazamiento_fin: 'Fin de desplazamiento',
};
const FICHAJE_TIPOS_ICON = {
  entrada: 'ti-login-2', salida: 'ti-logout',
  pausa_inicio: 'ti-player-pause', pausa_fin: 'ti-player-play',
  desplazamiento_inicio: 'ti-car', desplazamiento_fin: 'ti-flag-2',
};
const INCIDENCIA_TIPOS_LABEL = {
  olvido_entrada: 'Olvidé fichar la entrada', olvido_salida: 'Olvidé fichar la salida',
  olvido_pausa: 'Olvidé fichar una pausa', hora_incorrecta: 'La hora registrada es incorrecta', otro: 'Otro motivo',
};

// Admin de Registro Horario: se gestiona con el rol general de la
// plataforma (Configuración → Usuarios), sin un registro de empleados
// independiente para este módulo.
function esFichajeAdmin() {
  return currentRole === 'admin';
}

function getEmpresaUsuario(uid) {
  return data.usuarios?.[uid]?.empresaPrincipal || '';
}
function getNombreUsuario(uid) {
  return data.usuarios?.[uid]?.nombre || data.usuarios?.[uid]?.email || uid;
}

// Timestamp a usar para ordenar/mostrar: el de servidor si ya sincronizó,
// si no (justo tras fichar, antes del roundtrip con Firebase) el del cliente.
function getTsFichaje(f) { return typeof f.ts === 'number' ? f.ts : (f.tsCliente || 0); }

function estadoFichajeUsuario(uid) {
  const eventos = (data.fichajes || [])
    .filter(f => f.uid === uid && !f.anulado)
    .sort((a, b) => getTsFichaje(a) - getTsFichaje(b));
  const ultimo = eventos[eventos.length - 1];
  if (!ultimo) return 'FUERA';
  const map = { entrada: 'DENTRO', salida: 'FUERA', pausa_inicio: 'EN_PAUSA', pausa_fin: 'DENTRO', desplazamiento_inicio: 'EN_DESPLAZAMIENTO', desplazamiento_fin: 'DENTRO' };
  return map[ultimo.tipo] || 'FUERA';
}

function ficharAccion(tipo, modalidad) {
  if (!currentUser) return;
  if (!data.fichajes) data.fichajes = [];
  const registro = {
    id: 'fch_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
    uid: currentUser.uid,
    nombre: currentUserNombre || currentUser.email,
    empresa: getEmpresaUsuario(currentUser.uid),
    tipo,
    modalidad: modalidad || null,
    ts: (typeof firebase !== 'undefined' && firebase.database && firebase.database.ServerValue) ? firebase.database.ServerValue.TIMESTAMP : Date.now(),
    tsCliente: Date.now(),
    anulado: false,
    origen: 'fichaje',
    notas: '',
  };
  data.fichajes.push(registro);
  saveData();
  logAction('FICHAR', 'Registro Horario', `${FICHAJE_TIPOS_LABEL[tipo]}${modalidad ? ' ('+modalidad+')' : ''} — ${registro.nombre}`);
  renderFichajePanel();
  renderFichajeHistorialPersonal();
  renderEstadoFichajeGlobal();
  showToast(FICHAJE_TIPOS_LABEL[tipo] + ' registrada ✓');
}

// Calcula el tiempo trabajado (ms) de una lista de eventos de UN día para UN
// usuario, ya ordenada cronológicamente. El desplazamiento cuenta como
// tiempo efectivo; la pausa no.
// Calcula el tiempo trabajado (ms) de una lista de eventos de UN día para UN
// usuario, ya ordenada cronológicamente (sin anulados). Soporta varios
// tramos entrada→salida el mismo día (turno partido) y resta únicamente las
// pausas que se cerraron correctamente. Si una pausa se queda abierta (se
// olvidó "Finalizar pausa"), NO se penaliza al empleado perdiendo el resto
// del tramo: simplemente no se resta esa pausa del cómputo. El desplazamiento
// no resta nada (cuenta como tiempo de trabajo efectivo).
// Analiza una lista de eventos de UN día (ya ordenados, sin anulados) y
// devuelve el desglose completo: horas trabajadas, tiempo total de pausa
// (solo la que se cerró correctamente), y cada sesión entrada→salida por
// separado (por si hay más de una el mismo día). Si el día se queda "en
// curso" (última entrada sin su salida), se informa aparte en "abierto" y
// NO se computa en horasMs (para eso está el estado en vivo del panel).
function analizarJornada(eventos) {
  let horasMs = 0;
  let pausaMs = 0;
  let inicioTramo = null;
  let pausaAbierta = null;
  let pausaAcumTramo = 0;
  const sesiones = [];

  eventos.forEach(ev => {
    const t = getTsFichaje(ev);
    if (ev.tipo === 'entrada') {
      if (inicioTramo === null) { inicioTramo = t; pausaAcumTramo = 0; pausaAbierta = null; }
    } else if (ev.tipo === 'salida') {
      if (inicioTramo !== null) {
        const brutoMs = Math.max(0, t - inicioTramo);
        const netoMs = Math.max(0, brutoMs - pausaAcumTramo);
        horasMs += netoMs;
        pausaMs += pausaAcumTramo;
        sesiones.push({ entrada: inicioTramo, salida: t, horasMs: netoMs, pausaMs: pausaAcumTramo });
        inicioTramo = null; pausaAbierta = null; pausaAcumTramo = 0;
      }
    } else if (ev.tipo === 'pausa_inicio') {
      if (inicioTramo !== null && pausaAbierta === null) pausaAbierta = t;
    } else if (ev.tipo === 'pausa_fin') {
      if (pausaAbierta !== null) { pausaAcumTramo += Math.max(0, t - pausaAbierta); pausaAbierta = null; }
    }
    // desplazamiento_inicio / desplazamiento_fin no se tratan aparte: el
    // tiempo transcurre dentro del tramo entrada→salida y por tanto ya
    // cuenta como trabajo, tal como exige la normativa.
  });

  const abierto = inicioTramo !== null ? { entrada: inicioTramo, enPausa: pausaAbierta !== null } : null;
  return { horasMs, pausaMs, sesiones, abierto };
}

function calcularHorasTrabajadas(eventos) {
  return analizarJornada(eventos).horasMs;
}
function fmtDuracion(ms) {
  if (!ms || ms < 0) return '0h 00m';
  const totalMin = Math.round(ms / 60000);
  return `${Math.floor(totalMin/60)}h ${String(totalMin%60).padStart(2,'0')}m`;
}
function fmtHora(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}
function fmtFechaCorta(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

// fechaLocalISO: igual que toISOString().slice(0,10) pero usando la fecha
// LOCAL del dispositivo, no la UTC. Usar toISOString() aquí desplazaba el
// día hacia atrás en España (UTC+1/+2) para horas de madrugada/noche, lo que
// hacía que los festivos y el cálculo de "hoy" no coincidieran con la fecha
// real — usar siempre esta función para fechas de fichaje/calendario.
function fechaLocalISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Agrupa una lista de eventos (de uno o varios empleados) por empleado+día,
// y calcula para cada día el desglose completo (analizarJornada): sesiones
// (por si hay más de una entrada/salida el mismo día), pausa real en
// tiempo, y desplazamientos. "primeraEntrada"/"ultimaSalida" siguen
// existiendo por compatibilidad, pero para mostrar el detalle correcto usa
// siempre "sesiones".
function agruparFichajesPorDia(eventos) {
  const grupos = {};
  eventos.forEach(f => {
    const ts = getTsFichaje(f);
    if (!ts) return;
    const fecha = fechaLocalISO(new Date(ts));
    const key = f.uid + '_' + fecha;
    if (!grupos[key]) grupos[key] = { uid: f.uid, nombre: f.nombre || getNombreUsuario(f.uid), empresa: f.empresa, fecha, eventos: [] };
    grupos[key].eventos.push(f);
  });
  return Object.values(grupos).map(g => {
    g.eventos.sort((a, b) => getTsFichaje(a) - getTsFichaje(b));
    const validos = g.eventos.filter(e => !e.anulado);
    const analisis = analizarJornada(validos);
    g.horasMs = analisis.horasMs;
    g.pausaMs = analisis.pausaMs;
    g.sesiones = analisis.sesiones;
    g.abierto = analisis.abierto;
    const entradas = validos.filter(e => e.tipo === 'entrada');
    const salidas = validos.filter(e => e.tipo === 'salida');
    g.primeraEntrada = entradas.length ? getTsFichaje(entradas[0]) : null;
    g.ultimaSalida = salidas.length ? getTsFichaje(salidas[salidas.length - 1]) : null;
    g.numPausas = validos.filter(e => e.tipo === 'pausa_inicio').length;
    g.numDesplazamientos = validos.filter(e => e.tipo === 'desplazamiento_inicio').length;
    return g;
  }).sort((a, b) => b.fecha.localeCompare(a.fecha) || (a.nombre || '').localeCompare(b.nombre || ''));
}
function sumaHorasMs(dias) { return dias.reduce((s, d) => s + (d.horasMs || 0), 0); }

let _fichajeRelojInterval = null;
function iniciarRelojFichaje() {
  if (_fichajeRelojInterval) clearInterval(_fichajeRelojInterval);
  _fichajeRelojInterval = setInterval(() => {
    const el = document.getElementById('fichaje-reloj');
    if (!el) return; // la pestaña ya no está visible
    const now = new Date();
    el.textContent = now.toLocaleTimeString('es-ES');
    const fEl = document.getElementById('fichaje-fecha');
    if (fEl) fEl.textContent = now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }, 1000);
}

const FICHAJE_ESTADO_UI = {
  FUERA:               { label: 'Fuera de jornada', bg: '#F3F4F6', color: '#374151' },
  DENTRO:               { label: 'Trabajando',       bg: '#D1FAE5', color: '#065F46' },
  EN_PAUSA:             { label: 'En pausa',          bg: '#FEF3C7', color: '#B45309' },
  EN_DESPLAZAMIENTO:    { label: 'En desplazamiento', bg: '#DBEAFE', color: '#1D4ED8' },
};

function renderFichajePanel() {
  const el = document.getElementById('fichaje-panel');
  if (!el || !currentUser) return;

  const requiereFichaje = data.usuarios?.[currentUser.uid]?.requiereFichaje !== false;
  if (!requiereFichaje) {
    el.innerHTML = `
      <div style="text-align:center;padding:20px 10px;">
        <i class="ti ti-fingerprint-off" style="font-size:32px;color:var(--muted);" aria-hidden="true"></i>
        <p style="font-weight:600;margin:10px 0 4px;">No tienes Registro Horario activado</p>
        <p style="font-size:13px;color:var(--muted);max-width:420px;margin:0 auto;">Tu perfil está marcado como que no requiere fichar (por ejemplo, por ser autónomo/a). Si crees que esto es un error, pídele a un Admin que lo revise en Configuración → Usuarios.</p>
      </div>`;
    return;
  }

  const estado = estadoFichajeUsuario(currentUser.uid);
  const ui = FICHAJE_ESTADO_UI[estado];

  let botones = '';
  if (estado === 'FUERA') {
    botones = `
      <button onclick="ficharAccion('entrada','presencial')" class="btn-primary-sm"><i class="ti ti-building" aria-hidden="true"></i> Entrada — Presencial</button>
      <button onclick="ficharAccion('entrada','teletrabajo')" class="btn-primary-sm" style="background:var(--surface);color:var(--purple);border:1px solid var(--purple-m);"><i class="ti ti-home" aria-hidden="true"></i> Entrada — Teletrabajo</button>`;
  } else if (estado === 'DENTRO') {
    botones = `
      <button onclick="ficharAccion('pausa_inicio')" class="btn-sm"><i class="ti ti-player-pause" aria-hidden="true"></i> Iniciar pausa</button>
      <button onclick="ficharAccion('desplazamiento_inicio')" class="btn-sm"><i class="ti ti-car" aria-hidden="true"></i> Iniciar desplazamiento</button>
      <button onclick="ficharAccion('salida')" class="btn-primary-sm" style="background:#9E2B2B;"><i class="ti ti-logout" aria-hidden="true"></i> Fichar salida</button>`;
  } else if (estado === 'EN_PAUSA') {
    botones = `
      <button onclick="ficharAccion('pausa_fin')" class="btn-primary-sm"><i class="ti ti-player-play" aria-hidden="true"></i> Finalizar pausa</button>
      <button onclick="ficharAccion('salida')" class="btn-sm" style="color:#9E2B2B;border:1px solid #9E2B2B;"><i class="ti ti-logout" aria-hidden="true"></i> Fichar salida</button>`;
  } else if (estado === 'EN_DESPLAZAMIENTO') {
    botones = `
      <button onclick="ficharAccion('desplazamiento_fin')" class="btn-primary-sm"><i class="ti ti-flag-2" aria-hidden="true"></i> Finalizar desplazamiento</button>
      <button onclick="ficharAccion('salida')" class="btn-sm" style="color:#9E2B2B;border:1px solid #9E2B2B;"><i class="ti ti-logout" aria-hidden="true"></i> Fichar salida</button>`;
  }

  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:18px;">
      <div>
        <div id="fichaje-reloj" style="font-size:34px;font-weight:800;color:var(--purple);font-variant-numeric:tabular-nums;">00:00:00</div>
        <div id="fichaje-fecha" style="font-size:13px;color:var(--muted);text-transform:capitalize;"></div>
        <div style="margin-top:10px;">
          <span style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;padding:5px 12px;border-radius:20px;background:${ui.bg};color:${ui.color};">
            <i class="ti ti-circle-filled" style="font-size:9px;" aria-hidden="true"></i> ${ui.label}
          </span>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;max-width:420px;justify-content:flex-end;">
        ${botones}
      </div>
    </div>
    <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border);text-align:right;">
      <button onclick="abrirModalIncidencia()" class="btn-sm" style="color:#B45309;border:1px solid #B45309;background:#FEF3C7;">
        <i class="ti ti-alert-triangle" aria-hidden="true"></i> Reportar incidencia (olvido de fichaje, error de hora...)
      </button>
    </div>`;
  iniciarRelojFichaje();
  // Disparar inmediatamente para no esperar 1s al primer tick
  const now = new Date();
  const relojEl = document.getElementById('fichaje-reloj');
  if (relojEl) relojEl.textContent = now.toLocaleTimeString('es-ES');
  const fEl = document.getElementById('fichaje-fecha');
  if (fEl) fEl.textContent = now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

// Formatea las columnas Entrada/Salida de un día a partir de sus sesiones
// reales (por si hubo más de una entrada/salida ese día) en vez de solo la
// primera entrada y la última salida, para que no se "escondan" sesiones
// cortas intermedias.
function fmtEntradasSalidasDia(d) {
  if (!d.sesiones || !d.sesiones.length) {
    if (d.abierto) return { entrada: fmtHora(d.abierto.entrada), salida: '<span style="color:#B45309;">en curso</span>' };
    return { entrada: '—', salida: '—' };
  }
  const entrada = d.sesiones.map(s => fmtHora(s.entrada)).join(', ');
  let salida = d.sesiones.map(s => fmtHora(s.salida)).join(', ');
  if (d.abierto) salida += (salida ? ', ' : '') + '<span style="color:#B45309;">en curso</span>';
  return { entrada, salida };
}

function renderFichajeHistorialPersonal() {
  const el = document.getElementById('fichaje-historial-personal');
  if (!el || !currentUser) return;
  const eventos = (data.fichajes || []).filter(f => f.uid === currentUser.uid);
  const dias = agruparFichajesPorDia(eventos).slice(0, 31);

  if (!dias.length) {
    el.innerHTML = '<p style="color:var(--muted);font-size:13px;">Todavía no tienes fichajes registrados.</p>';
    return;
  }

  const totalMs = sumaHorasMs(dias);

  el.innerHTML = `<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:12.5px;">
    <thead><tr style="border-bottom:1px solid var(--border);">
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Fecha</th>
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Entrada</th>
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Salida</th>
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Pausa</th>
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Desplaz.</th>
      <th style="text-align:right;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Horas trabajadas</th>
    </tr></thead>
    <tbody>
      ${dias.map(d => { const es = fmtEntradasSalidasDia(d); return `<tr style="border-bottom:1px solid var(--border);">
        <td style="padding:6px 8px;font-weight:600;">${fmtFechaCorta(new Date(d.fecha+'T00:00:00').getTime())}${d.sesiones.length>1?` <span style="font-size:10px;color:var(--muted);font-weight:400;">(${d.sesiones.length} sesiones)</span>`:''}</td>
        <td style="padding:6px 8px;">${es.entrada}</td>
        <td style="padding:6px 8px;">${es.salida}</td>
        <td style="padding:6px 8px;color:var(--muted);">${d.pausaMs ? fmtDuracion(d.pausaMs) : '—'}</td>
        <td style="padding:6px 8px;color:var(--muted);">${d.numDesplazamientos || '—'}</td>
        <td style="padding:6px 8px;text-align:right;font-weight:700;color:var(--purple);">${fmtDuracion(d.horasMs)}</td>
      </tr>`; }).join('')}
    </tbody>
    <tfoot>
      <tr style="border-top:2px solid var(--border);">
        <td colspan="5" style="padding:8px;font-weight:700;">Total (${dias.length} día${dias.length===1?'':'s'})</td>
        <td style="padding:8px;text-align:right;font-weight:800;color:var(--purple);font-size:13px;">${fmtDuracion(totalMs)}</td>
      </tr>
    </tfoot>
  </table></div>`;
}

// ── Incidencias ────────────────────────────────────────────────────────
// Al elegir el tipo de incidencia, sugiere automáticamente qué tipo de
// fichaje habría que añadir/corregir si se aprueba (la persona puede
// cambiarlo a mano si no encaja).
function _ajustarTipoFichajeIncidencia() {
  const tipo = document.getElementById('fi-tipo')?.value;
  const sel = document.getElementById('fi-tipo-fichaje');
  if (!sel) return;
  const sugerido = INCIDENCIA_A_FICHAJE[tipo];
  if (sugerido) sel.value = sugerido;
}

function abrirModalIncidencia() {
  const body = `
    <div class="form-group">
      <label>Tipo de incidencia</label>
      <select id="fi-tipo" onchange="_ajustarTipoFichajeIncidencia()">
        ${Object.entries(INCIDENCIA_TIPOS_LABEL).map(([k,l]) => `<option value="${k}">${esc(l)}</option>`).join('')}
      </select>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Fecha del incidente</label><input type="date" id="fi-fecha" value="${fechaLocalISO(new Date())}"></div>
      <div class="form-group"><label>Hora que debería constar</label><input type="time" id="fi-hora"></div>
    </div>
    <div class="form-group">
      <label>Fichaje que hay que añadir/corregir si se aprueba</label>
      <select id="fi-tipo-fichaje">
        ${Object.entries(FICHAJE_TIPOS_LABEL).map(([k,l]) => `<option value="${k}" ${k==='entrada'?'selected':''}>${esc(l)}</option>`).join('')}
      </select>
      <p style="font-size:11px;color:var(--muted);margin:4px 0 0;">Se ajusta solo según el tipo de incidencia, pero puedes cambiarlo si no encaja.</p>
    </div>
    <div class="form-group">
      <label>Descripción</label>
      <textarea id="fi-descripcion" placeholder="Explica brevemente qué ha pasado..." style="min-height:70px;"></textarea>
    </div>
    <p style="font-size:12px;color:var(--muted);">Un Admin revisará esta incidencia y, si la aprueba, se añadirá o corregirá el fichaje indicado arriba, ajustando el total de horas del día. Queda constancia de que viene de esta incidencia.</p>`;
  document.getElementById('modal-title').textContent = 'Reportar incidencia de fichaje';
  document.getElementById('modal-body').innerHTML = body;
  document.getElementById('modal-bg').style.display = 'flex';
  _modalCustomCallback = () => {
    const tipo = document.getElementById('fi-tipo')?.value || 'otro';
    const tipoFichaje = document.getElementById('fi-tipo-fichaje')?.value || 'entrada';
    const fecha = document.getElementById('fi-fecha')?.value || '';
    const hora = document.getElementById('fi-hora')?.value || '';
    const descripcion = document.getElementById('fi-descripcion')?.value?.trim() || '';
    if (!fecha || !descripcion) { showToast('Rellena al menos la fecha y la descripción'); return; }
    if (!data.incidencias) data.incidencias = [];
    data.incidencias.push({
      id: 'inc_' + Date.now() + '_' + Math.random().toString(36).slice(2,8),
      uid: currentUser.uid, nombre: currentUserNombre || currentUser.email, empresa: getEmpresaUsuario(currentUser.uid),
      tipo, tipoFichaje, fecha, horaPropuesta: hora, descripcion,
      estado: 'pendiente', creadoTs: Date.now(),
    });
    saveData();
    logAction('REPORTAR INCIDENCIA', 'Registro Horario', `${INCIDENCIA_TIPOS_LABEL[tipo]} — ${fecha}`);
    closeModal();
    renderMisIncidencias();
    showToast('Incidencia enviada. Un Admin la revisará.');
  };
}

const INCIDENCIA_ESTADO_UI = {
  pendiente: { label: 'Pendiente', bg: '#FEF3C7', color: '#B45309' },
  aprobada:  { label: 'Aprobada — fichaje añadido', bg: '#D1FAE5', color: '#065F46' },
  rechazada: { label: 'Rechazada', bg: '#FEE2E2', color: '#9E2B2B' },
};

function renderMisIncidencias() {
  const el = document.getElementById('fichaje-mis-incidencias');
  if (!el || !currentUser) return;
  const propias = (data.incidencias || []).filter(i => i.uid === currentUser.uid).sort((a,b) => b.creadoTs - a.creadoTs);
  if (!propias.length) {
    el.innerHTML = '<p style="color:var(--muted);font-size:13px;">No has reportado ninguna incidencia.</p>';
    return;
  }
  el.innerHTML = propias.map(i => {
    const ui = INCIDENCIA_ESTADO_UI[i.estado] || INCIDENCIA_ESTADO_UI.pendiente;
    return `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:10px 0;border-bottom:1px solid var(--border);">
      <div>
        <div style="font-weight:600;font-size:13px;">${esc(INCIDENCIA_TIPOS_LABEL[i.tipo]||i.tipo)} — ${esc(i.fecha)}${i.horaPropuesta?' · '+esc(i.horaPropuesta):''}</div>
        <div style="font-size:12px;color:var(--muted);margin-top:2px;">${esc(i.descripcion)}</div>
        ${i.resolucionNota ? `<div style="font-size:11px;color:var(--muted);margin-top:4px;font-style:italic;">Respuesta del Admin: ${esc(i.resolucionNota)}</div>` : ''}
      </div>
      <span style="flex-shrink:0;font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px;background:${ui.bg};color:${ui.color};white-space:nowrap;">${ui.label}</span>
    </div>`;
  }).join('');
}

// ── Panel de administración ───────────────────────────────────────────
function limpiarFiltrosFichaje() {
  ['fichaje-filter-empresa','fichaje-filter-empleado','fichaje-filter-desde','fichaje-filter-hasta'].forEach(id => {
    const e = document.getElementById(id); if (e) e.value = '';
  });
  renderFichajeAdminTabla();
}

function getFichajesFiltrados() {
  const fEmpresa = document.getElementById('fichaje-filter-empresa')?.value || '';
  const fEmpleado = document.getElementById('fichaje-filter-empleado')?.value || '';
  const fDesde = document.getElementById('fichaje-filter-desde')?.value || '';
  const fHasta = document.getElementById('fichaje-filter-hasta')?.value || '';
  let eventos = [...(data.fichajes || [])];
  if (fEmpresa) eventos = eventos.filter(f => f.empresa === fEmpresa);
  if (fEmpleado) eventos = eventos.filter(f => f.uid === fEmpleado);
  if (fDesde) eventos = eventos.filter(f => getTsFichaje(f) >= new Date(fDesde+'T00:00:00').getTime());
  if (fHasta) eventos = eventos.filter(f => getTsFichaje(f) <= new Date(fHasta+'T23:59:59').getTime());
  return eventos.sort((a,b) => getTsFichaje(b) - getTsFichaje(a));
}

function renderFichajeAdminFiltros() {
  const selEmpresa = document.getElementById('fichaje-filter-empresa');
  const selEmpleado = document.getElementById('fichaje-filter-empleado');
  if (selEmpresa) {
    const cur = selEmpresa.value;
    selEmpresa.innerHTML = '<option value="">Todas las empresas</option>' +
      (data.empresas||[]).map(e => `<option value="${esc(e)}" ${cur===e?'selected':''}>${esc(e)}</option>`).join('');
  }
  if (selEmpleado) {
    const cur = selEmpleado.value;
    const usuarios = data.usuarios || {};
    const uids = Object.keys(usuarios).filter(k => usuarios[k] && typeof usuarios[k] === 'object');
    selEmpleado.innerHTML = '<option value="">Todos los empleados</option>' +
      uids.map(k => `<option value="${esc(k)}" ${cur===k?'selected':''}>${esc(usuarios[k].nombre||usuarios[k].email||k)}</option>`).join('');
  }
}

function renderFichajeAdminTabla() {
  const el = document.getElementById('fichaje-admin-tabla');
  if (!el) return;
  const eventos = getFichajesFiltrados();
  if (!eventos.length) {
    el.innerHTML = '<p style="color:var(--muted);font-size:13px;">No hay fichajes que coincidan con el filtro.</p>';
    return;
  }

  // ── Resumen por empleado y día (con el filtro aplicado) ──
  const dias = agruparFichajesPorDia(eventos);
  const totalMs = sumaHorasMs(dias);

  const resumenHtml = `<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:12.5px;">
    <thead><tr style="border-bottom:1px solid var(--border);">
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Empleado</th>
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Empresa</th>
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Fecha</th>
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Entrada</th>
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Salida</th>
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Pausa</th>
      <th style="text-align:right;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Horas trabajadas</th>
    </tr></thead>
    <tbody>
      ${dias.map(d => { const es = fmtEntradasSalidasDia(d); return `<tr style="border-bottom:1px solid var(--border);">
        <td style="padding:6px 8px;font-weight:600;">${esc(d.nombre)}</td>
        <td style="padding:6px 8px;color:var(--muted);">${esc(d.empresa||'—')}</td>
        <td style="padding:6px 8px;">${fmtFechaCorta(new Date(d.fecha+'T00:00:00').getTime())}${d.sesiones.length>1?` <span style="font-size:10px;color:var(--muted);font-weight:400;">(${d.sesiones.length} sesiones)</span>`:''}</td>
        <td style="padding:6px 8px;">${es.entrada}</td>
        <td style="padding:6px 8px;">${es.salida}</td>
        <td style="padding:6px 8px;color:var(--muted);">${d.pausaMs ? fmtDuracion(d.pausaMs) : '—'}</td>
        <td style="padding:6px 8px;text-align:right;font-weight:700;color:var(--purple);">${fmtDuracion(d.horasMs)}</td>
      </tr>`; }).join('')}
    </tbody>
    <tfoot>
      <tr style="border-top:2px solid var(--border);">
        <td colspan="6" style="padding:8px;font-weight:700;">Total con el filtro aplicado (${dias.length} día${dias.length===1?'':'s'})</td>
        <td style="padding:8px;text-align:right;font-weight:800;color:var(--purple);font-size:13px;">${fmtDuracion(totalMs)}</td>
      </tr>
    </tfoot>
  </table></div>`;

  // ── Log detallado de eventos (para auditoría/corrección) ──
  const eventosLog = eventos.slice(0, 200);
  const logHtml = `<div style="overflow-x:auto;margin-top:8px;"><table style="width:100%;border-collapse:collapse;font-size:12.5px;">
    <thead><tr style="border-bottom:1px solid var(--border);">
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Empleado</th>
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Empresa</th>
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Fecha</th>
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Hora</th>
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Evento</th>
      <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Estado</th>
      <th style="padding:6px 8px;width:60px;"></th>
    </tr></thead>
    <tbody>
      ${eventosLog.map(f => `<tr style="border-bottom:1px solid var(--border);${f.anulado?'opacity:0.5;':''}">
        <td style="padding:6px 8px;font-weight:600;">${esc(f.nombre||getNombreUsuario(f.uid))}</td>
        <td style="padding:6px 8px;color:var(--muted);">${esc(f.empresa||'—')}</td>
        <td style="padding:6px 8px;">${fmtFechaCorta(getTsFichaje(f))}</td>
        <td style="padding:6px 8px;font-weight:600;">${fmtHora(getTsFichaje(f))}</td>
        <td style="padding:6px 8px;"><i class="ti ${FICHAJE_TIPOS_ICON[f.tipo]||'ti-point'}" style="font-size:12px;color:var(--muted);" aria-hidden="true"></i> ${FICHAJE_TIPOS_LABEL[f.tipo]||f.tipo}</td>
        <td style="padding:6px 8px;">${f.anulado ? `<span style="color:#9E2B2B;font-weight:600;" title="${esc(f.anuladoMotivo||'')}">ANULADO</span>` : (f.origen==='correccion' ? '<span style="color:#B45309;font-weight:600;">Corrección</span>' : '<span style="color:#065F46;">Original</span>')}</td>
        <td style="padding:6px 8px;text-align:right;">
          ${!f.anulado ? `<button onclick="anularFichaje('${f.id}')" class="btn-sm" title="Anular (deja rastro, no borra)"><i class="ti ti-ban" style="font-size:12px;"></i></button>` : ''}
        </td>
      </tr>`).join('')}
    </tbody>
  </table></div>`;

  el.innerHTML = `
    <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:6px;">Resumen por empleado y día</div>
    ${resumenHtml}
    <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;margin:18px 0 6px;padding-top:14px;border-top:1px solid var(--border);">Registro detallado de eventos (auditoría)</div>
    ${logHtml}
    <div style="margin-top:14px;">
      <button onclick="abrirModalCorreccionFichaje()" class="btn-sm" style="color:var(--purple);border:1px solid var(--purple-m);">
        <i class="ti ti-plus" aria-hidden="true"></i> Añadir fichaje de corrección manual
      </button>
    </div>`;
}

// Anular NO borra: marca el evento como anulado, con motivo y autoría, y se
// sigue viendo en el historial (tachado). Es la única forma de "invalidar"
// un fichaje incorrecto sin perder trazabilidad.
function anularFichaje(id) {
  if (!esFichajeAdmin()) return;
  const motivo = prompt('Motivo de la anulación (obligatorio, quedará registrado):');
  if (!motivo || !motivo.trim()) { showToast('Anulación cancelada: el motivo es obligatorio'); return; }
  const f = (data.fichajes || []).find(x => x.id === id);
  if (!f) return;
  f.anulado = true;
  f.anuladoPor = currentUser.email;
  f.anuladoTs = Date.now();
  f.anuladoMotivo = motivo.trim();
  saveData();
  logAction('ANULAR FICHAJE', 'Registro Horario', `${FICHAJE_TIPOS_LABEL[f.tipo]} de ${f.nombre} (${fmtFechaCorta(getTsFichaje(f))} ${fmtHora(getTsFichaje(f))}) — motivo: ${motivo.trim()}`);
  renderFichajeAdminTabla();
  showToast('Fichaje anulado (queda visible en el historial)');
}

function abrirModalCorreccionFichaje() {
  if (!esFichajeAdmin()) return;
  const usuarios = data.usuarios || {};
  const uids = Object.keys(usuarios).filter(k => usuarios[k] && typeof usuarios[k] === 'object');
  const body = `
    <div class="form-group">
      <label>Empleado</label>
      <select id="fc-uid">${uids.map(k => `<option value="${esc(k)}">${esc(usuarios[k].nombre||usuarios[k].email||k)}</option>`).join('')}</select>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Fecha</label><input type="date" id="fc-fecha" value="${fechaLocalISO(new Date())}"></div>
      <div class="form-group"><label>Hora</label><input type="time" id="fc-hora"></div>
    </div>
    <div class="form-group">
      <label>Tipo de evento a añadir</label>
      <select id="fc-tipo">
        ${Object.entries(FICHAJE_TIPOS_LABEL).map(([k,l]) => `<option value="${k}">${esc(l)}</option>`).join('')}
      </select>
    </div>
    <div class="form-group">
      <label>Motivo de la corrección *</label>
      <textarea id="fc-motivo" placeholder="Obligatorio — quedará vinculado a este apunte para siempre" style="min-height:60px;"></textarea>
    </div>`;
  document.getElementById('modal-title').textContent = 'Añadir fichaje de corrección';
  document.getElementById('modal-body').innerHTML = body;
  document.getElementById('modal-bg').style.display = 'flex';
  _modalCustomCallback = () => {
    const uid = document.getElementById('fc-uid')?.value;
    const fecha = document.getElementById('fc-fecha')?.value;
    const hora = document.getElementById('fc-hora')?.value || '00:00';
    const tipo = document.getElementById('fc-tipo')?.value;
    const motivo = document.getElementById('fc-motivo')?.value?.trim();
    if (!uid || !fecha || !motivo) { showToast('Empleado, fecha y motivo son obligatorios'); return; }
    const ts = new Date(fecha + 'T' + hora + ':00').getTime();
    if (!data.fichajes) data.fichajes = [];
    data.fichajes.push({
      id: 'fch_' + Date.now() + '_' + Math.random().toString(36).slice(2,8),
      uid, nombre: getNombreUsuario(uid), empresa: getEmpresaUsuario(uid),
      tipo, modalidad: null, ts, tsCliente: ts, anulado: false,
      origen: 'correccion', creadaPor: currentUser.email, creadaTs: Date.now(), motivo,
      notas: '',
    });
    saveData();
    logAction('CORREGIR FICHAJE', 'Registro Horario', `${FICHAJE_TIPOS_LABEL[tipo]} manual para ${getNombreUsuario(uid)} (${fecha} ${hora}) — motivo: ${motivo}`);
    closeModal();
    renderFichajeAdminTabla();
    showToast('Corrección añadida');
  };
}

function renderFichajeAdminIncidencias() {
  const el = document.getElementById('fichaje-admin-incidencias');
  if (!el) return;
  const pendientes = (data.incidencias || []).filter(i => i.estado === 'pendiente').sort((a,b) => b.creadoTs - a.creadoTs);
  if (!pendientes.length) {
    el.innerHTML = '<p style="color:var(--muted);font-size:13px;">No hay incidencias pendientes de revisar.</p>';
    return;
  }
  el.innerHTML = pendientes.map(i => `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:12px 0;border-bottom:1px solid var(--border);">
      <div>
        <div style="font-weight:600;font-size:13px;">${esc(i.nombre)} — ${esc(INCIDENCIA_TIPOS_LABEL[i.tipo]||i.tipo)}</div>
        <div style="font-size:12px;color:var(--muted);margin-top:2px;">${esc(i.fecha)}${i.horaPropuesta?' · '+esc(i.horaPropuesta):''} — ${esc(i.descripcion)}</div>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0;">
        <button onclick="aprobarIncidencia('${i.id}')" class="btn-sm" style="color:#065F46;border:1px solid #065F46;"><i class="ti ti-check"></i> Aprobar</button>
        <button onclick="rechazarIncidencia('${i.id}')" class="btn-sm" style="color:#9E2B2B;border:1px solid #9E2B2B;"><i class="ti ti-x"></i> Rechazar</button>
      </div>
    </div>`).join('');
}

// Mapeo simple del tipo de incidencia al tipo de fichaje que genera al aprobarla
const INCIDENCIA_A_FICHAJE = { olvido_entrada: 'entrada', olvido_salida: 'salida', olvido_pausa: 'pausa_inicio' };
const FICHAJE_TIPO_CIERRE = { pausa_inicio: 'pausa_fin', desplazamiento_inicio: 'desplazamiento_fin' };

// Al aprobar, se abre un modal de revisión (no se aplica nada a ciegas):
// - Muestra las horas YA computadas ese día antes de tocar nada.
// - Si el tipo de evento a añadir es "inicio de pausa/desplazamiento", exige
//   también su cierre — un evento de inicio suelto, sin su fin, no resta
//   nada del cómputo (por diseño, para no penalizar errores), así que antes
//   una incidencia de "olvidé fichar una pausa" no cambiaba el total: le
//   faltaba siempre el segundo evento.
// - Permite anular, en el mismo paso, el fichaje erróneo del día si la
//   incidencia era de tipo "hora incorrecta" (si no se anula el original y
//   solo se añade uno nuevo, el más antiguo de los dos seguía "ganando" en
//   el cálculo y la corrección no se notaba).
function aprobarIncidencia(id) {
  if (!esFichajeAdmin()) return;
  const inc = (data.incidencias || []).find(x => x.id === id);
  if (!inc) return;

  const eventosDia = (data.fichajes || [])
    .filter(f => f.uid === inc.uid && !f.anulado && fechaLocalISO(new Date(getTsFichaje(f))) === inc.fecha)
    .sort((a, b) => getTsFichaje(a) - getTsFichaje(b));
  const horasAntes = calcularHorasTrabajadas(eventosDia);
  const tipoSugerido = inc.tipoFichaje || INCIDENCIA_A_FICHAJE[inc.tipo] || 'entrada';
  const necesitaCierre = !!FICHAJE_TIPO_CIERRE[tipoSugerido];

  const body = `
    <p style="font-size:13px;margin-bottom:10px;"><b>${esc(inc.nombre)}</b> — ${esc(INCIDENCIA_TIPOS_LABEL[inc.tipo]||inc.tipo)}<br>
    <span style="color:var(--muted);font-size:12px;">${esc(inc.fecha)}${inc.horaPropuesta?' · hora indicada: '+esc(inc.horaPropuesta):''} — ${esc(inc.descripcion)}</span></p>
    <div style="background:var(--bg);border-radius:var(--r);padding:8px 12px;margin-bottom:14px;font-size:12px;">
      Horas computadas ese día <b>antes</b> de aprobar: <b>${fmtDuracion(horasAntes)}</b>${eventosDia.length ? ` (${eventosDia.length} evento${eventosDia.length===1?'':'s'} ya registrado${eventosDia.length===1?'':'s'})` : ' (sin fichajes ese día)'}
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Evento a añadir</label>
        <select id="ai-tipo1" onchange="_toggleCierreIncidencia()">
          ${Object.entries(FICHAJE_TIPOS_LABEL).map(([k,l]) => `<option value="${k}" ${k===tipoSugerido?'selected':''}>${esc(l)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Hora</label><input type="time" id="ai-hora1" value="${esc(inc.horaPropuesta||'')}"></div>
    </div>
    <div class="form-group" id="ai-cierre-wrap" style="display:${necesitaCierre?'':'none'};background:#FEF3C7;border:1px solid #F3D998;border-radius:var(--r);padding:10px;">
      <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#78500A;">
        <i class="ti ti-alert-triangle" aria-hidden="true"></i> Un inicio de pausa/desplazamiento sin su cierre no resta nada del total — añade también cuándo terminó:
      </label>
      <div class="form-row" style="margin-top:8px;">
        <div class="form-group" style="margin:0;">
          <label>Cierra con</label>
          <select id="ai-tipo2">
            <option value="pausa_fin" ${tipoSugerido==='desplazamiento_inicio'?'':'selected'}>Fin de pausa</option>
            <option value="desplazamiento_fin" ${tipoSugerido==='desplazamiento_inicio'?'selected':''}>Fin de desplazamiento</option>
          </select>
        </div>
        <div class="form-group" style="margin:0;"><label>Hora de cierre</label><input type="time" id="ai-hora2"></div>
      </div>
    </div>
    ${eventosDia.length ? `<div class="form-group" style="margin-top:12px;">
      <label>¿Hay que anular algún fichaje de ese día (por ejemplo, si la hora estaba mal registrada)?</label>
      <select id="ai-anular">
        <option value="">No, ninguno — solo añadir lo de arriba</option>
        ${eventosDia.map(f => `<option value="${f.id}">${esc(FICHAJE_TIPOS_LABEL[f.tipo])} — ${fmtHora(getTsFichaje(f))}</option>`).join('')}
      </select>
    </div>` : ''}`;

  document.getElementById('modal-title').textContent = 'Aprobar incidencia — revisar antes de aplicar';
  document.getElementById('modal-body').innerHTML = body;
  document.getElementById('modal-bg').style.display = 'flex';
  _modalCustomCallback = () => {
    const tipo1 = document.getElementById('ai-tipo1')?.value || tipoSugerido;
    const hora1 = document.getElementById('ai-hora1')?.value || inc.horaPropuesta || '00:00';
    const tipo2 = document.getElementById('ai-tipo2')?.value;
    const hora2 = document.getElementById('ai-hora2')?.value;
    const anularId = document.getElementById('ai-anular')?.value || '';
    const cierreVisible = document.getElementById('ai-cierre-wrap')?.style.display !== 'none';

    if (cierreVisible && !hora2) { showToast('Indica también la hora de cierre de la pausa/desplazamiento'); return; }

    if (anularId) {
      const fAnular = (data.fichajes || []).find(f => f.id === anularId);
      if (fAnular) {
        fAnular.anulado = true;
        fAnular.anuladoPor = currentUser.email;
        fAnular.anuladoTs = Date.now();
        fAnular.anuladoMotivo = `Anulado al aprobar la incidencia de ${inc.nombre} (${inc.fecha}): ${inc.descripcion}`;
      }
    }

    const crearFichaje = (tipo, horaStr) => {
      const ts = new Date(inc.fecha + 'T' + horaStr + ':00').getTime();
      const f = {
        id: 'fch_' + Date.now() + '_' + Math.random().toString(36).slice(2,8),
        uid: inc.uid, nombre: inc.nombre, empresa: inc.empresa,
        tipo, modalidad: tipo==='entrada' ? 'presencial' : null,
        ts, tsCliente: ts, anulado: false,
        origen: 'correccion', creadaPor: currentUser.email, creadaTs: Date.now(),
        motivo: `Incidencia aprobada: ${inc.descripcion}`, origenIncidencia: inc.id,
        notas: '',
      };
      if (!data.fichajes) data.fichajes = [];
      data.fichajes.push(f);
      return f;
    };

    const nuevoFichaje = crearFichaje(tipo1, hora1);
    if (cierreVisible) crearFichaje(tipo2, hora2);

    // Recalcular las horas de ese día YA con la corrección aplicada, para
    // poder informar del antes/después real (y no solo dar por hecho que
    // ha cambiado algo).
    const eventosDiaTrasCorregir = (data.fichajes || [])
      .filter(f => f.uid === inc.uid && !f.anulado && fechaLocalISO(new Date(getTsFichaje(f))) === inc.fecha);
    const horasDespues = calcularHorasTrabajadas(eventosDiaTrasCorregir);

    inc.estado = 'aprobada';
    inc.resueltoPor = currentUser.email;
    inc.resueltoTs = Date.now();
    inc.resolucionNota = `Incidencia aprobada. Horas de ese día: ${fmtDuracion(horasAntes)} → ${fmtDuracion(horasDespues)}.`;
    inc.fichajeGeneradoId = nuevoFichaje.id;
    saveData();
    logAction('APROBAR INCIDENCIA', 'Registro Horario', `${inc.nombre} — ${INCIDENCIA_TIPOS_LABEL[inc.tipo]} (${inc.fecha}): ${fmtDuracion(horasAntes)} → ${fmtDuracion(horasDespues)}${anularId ? ' (con anulación de 1 fichaje)' : ''}`);
    closeModal();
    renderFichajeAdminIncidencias();
    renderFichajeAdminTabla();
    showToast(`Incidencia aprobada: ${fmtDuracion(horasAntes)} → ${fmtDuracion(horasDespues)}`);
  };
}

function _toggleCierreIncidencia() {
  const tipo1 = document.getElementById('ai-tipo1')?.value;
  const wrap = document.getElementById('ai-cierre-wrap');
  if (!wrap) return;
  const necesita = !!FICHAJE_TIPO_CIERRE[tipo1];
  wrap.style.display = necesita ? '' : 'none';
  if (necesita) {
    const sel2 = document.getElementById('ai-tipo2');
    if (sel2) sel2.value = FICHAJE_TIPO_CIERRE[tipo1];
  }
}

function rechazarIncidencia(id) {
  if (!esFichajeAdmin()) return;
  const motivo = prompt('Motivo del rechazo (quedará visible para la persona que la reportó):');
  if (motivo === null) return;
  const inc = (data.incidencias || []).find(x => x.id === id);
  if (!inc) return;
  inc.estado = 'rechazada';
  inc.resueltoPor = currentUser.email;
  inc.resueltoTs = Date.now();
  inc.resolucionNota = motivo.trim() || 'Rechazada sin motivo especificado.';
  saveData();
  logAction('RECHAZAR INCIDENCIA', 'Registro Horario', `${inc.nombre} — ${INCIDENCIA_TIPOS_LABEL[inc.tipo]} (${inc.fecha})`);
  renderFichajeAdminIncidencias();
  showToast('Incidencia rechazada');
}

function exportarFichajesCSV() {
  const eventos = getFichajesFiltrados();
  if (!eventos.length) { showToast('No hay fichajes que exportar con este filtro'); return; }
  const filas = [['Empleado','Empresa','Fecha','Hora','Evento','Modalidad','Estado','Motivo/Origen']];
  eventos.forEach(f => {
    filas.push([
      f.nombre || getNombreUsuario(f.uid), f.empresa || '', fmtFechaCorta(getTsFichaje(f)), fmtHora(getTsFichaje(f)),
      FICHAJE_TIPOS_LABEL[f.tipo] || f.tipo, f.modalidad || '',
      f.anulado ? 'ANULADO' : (f.origen === 'correccion' ? 'Corrección' : 'Original'),
      f.anulado ? (f.anuladoMotivo||'') : (f.motivo || ''),
    ]);
  });
  const csv = filas.map(fila => fila.map(v => `"${String(v).replace(/"/g,'""')}"`).join(';')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `registro-horario-${new Date().toISOString().slice(0,10)}.csv`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
  logAction('EXPORTAR', 'Registro Horario', `Exportación CSV (${eventos.length} registros)`);
  showToast('CSV exportado');
}

// ════════════════════════════════════════════════════════════════════════
// CALENDARIO LABORAL
// ════════════════════════════════════════════════════════════════════════

function anadirFestivo() {
  if (!esFichajeAdmin()) return;
  const fecha = document.getElementById('festivo-fecha')?.value;
  const nombre = document.getElementById('festivo-nombre')?.value?.trim();
  const ambito = document.getElementById('festivo-ambito')?.value || 'nacional';
  const empresa = document.getElementById('festivo-empresa')?.value || '';
  if (!fecha || !nombre) { showToast('Indica fecha y nombre del festivo'); return; }
  if (!data.festivos) data.festivos = [];
  data.festivos.push({
    id: 'fes_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    fecha, nombre, ambito, empresa: ambito === 'empresa' ? empresa : '',
    creadoPor: currentUser.email, creadoTs: Date.now(),
  });
  saveData();
  logAction('AÑADIR FESTIVO', 'Registro Horario', `${nombre} — ${fecha}`);
  const nombreEl = document.getElementById('festivo-nombre');
  if (nombreEl) nombreEl.value = '';
  renderFestivosList();
  renderCalendarioLaboral();
  showToast('Festivo añadido');
}

function eliminarFestivo(id) {
  if (!esFichajeAdmin()) return;
  if (!confirm('¿Eliminar este festivo del calendario?')) return;
  const f = (data.festivos || []).find(x => x.id === id);
  data.festivos = (data.festivos || []).filter(x => x.id !== id);
  saveData();
  logAction('ELIMINAR FESTIVO', 'Registro Horario', f ? `${f.nombre} — ${f.fecha}` : id);
  renderFestivosList();
  renderCalendarioLaboral();
}

function renderFestivosList() {
  const el = document.getElementById('fichaje-festivos-list');
  if (!el) return;
  const festivos = [...(data.festivos || [])].sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (!festivos.length) { el.innerHTML = '<p style="color:var(--muted);font-size:12px;">No hay festivos añadidos todavía.</p>'; return; }
  el.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:6px;">` + festivos.map(f => `
    <span style="display:inline-flex;align-items:center;gap:6px;font-size:11px;background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:4px 6px 4px 10px;">
      ${fmtFechaCorta(new Date(f.fecha + 'T00:00:00').getTime())} — ${esc(f.nombre)} ${f.ambito === 'empresa' ? `<span style="color:var(--muted);">(${esc(f.empresa)})</span>` : ''}
      <button onclick="eliminarFestivo('${f.id}')" style="background:none;border:none;cursor:pointer;color:#9E2B2B;padding:2px;" title="Eliminar"><i class="ti ti-x" style="font-size:11px;"></i></button>
    </span>`).join('') + `</div>`;
}

function getFestivosAplicables() {
  return getFestivosAplicablesUsuario(currentUser?.uid);
}
function getFestivosAplicablesUsuario(uid) {
  const empresaUsuario = uid ? getEmpresaUsuario(uid) : '';
  return (data.festivos || []).filter(f => f.ambito === 'nacional' || f.empresa === empresaUsuario);
}

// Días (YYYY-MM-DD) de un año concreto en los que un empleado tiene una
// ausencia (vacaciones/permiso) ya APROBADA — para pintarlos en cualquiera
// de los calendarios.
function getDiasAusenciaAprobada(uid, anio) {
  const dias = new Set();
  (data.ausencias || []).filter(a => a.uid === uid && a.estado === 'aprobada').forEach(a => {
    const cursor = new Date(a.fechaInicio + 'T00:00:00');
    const fin = new Date(a.fechaFin + 'T00:00:00');
    while (cursor <= fin) {
      const fs = fechaLocalISO(cursor);
      if (fs.startsWith(String(anio))) dias.add(fs);
      cursor.setDate(cursor.getDate() + 1);
    }
  });
  return dias;
}

// Dibuja los 12 mini-calendarios de un año, marcando festivos, fin de
// semana, hoy, y (si se pasa) los días de vacaciones/permiso aprobados de
// un empleado concreto. Se reutiliza tanto en "Calendario Laboral" (con los
// propios días del usuario que ha iniciado sesión) como en "Vacaciones del
// Equipo" (con el empleado que se esté consultando).
function construirMesesCalendarioHTML(anio, festivoMap, diasVacacion) {
  const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  const hoyStr = fechaLocalISO(new Date());
  let html = '';
  for (let m = 0; m < 12; m++) {
    const primerDia = new Date(anio, m, 1);
    const diasEnMes = new Date(anio, m + 1, 0).getDate();
    const diaSemanaInicio = (primerDia.getDay() + 6) % 7; // lunes=0
    html += `<div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r);padding:10px;">
      <div style="font-size:12px;font-weight:700;margin-bottom:8px;text-align:center;">${MESES[m]}</div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;font-size:9px;color:var(--muted);text-align:center;margin-bottom:4px;">
        ${['L','M','X','J','V','S','D'].map(d => `<div>${d}</div>`).join('')}
      </div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;">`;
    for (let i = 0; i < diaSemanaInicio; i++) html += '<div></div>';
    for (let d = 1; d <= diasEnMes; d++) {
      const fechaStr = `${anio}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const diaSemana = (diaSemanaInicio + d - 1) % 7; // 0=lunes...6=domingo
      const esFinde = diaSemana >= 5;
      const esFestivo = !!festivoMap[fechaStr];
      const esVacacion = !!(diasVacacion && diasVacacion.has(fechaStr));
      const esHoy = fechaStr === hoyStr;
      let bg = 'var(--surface)';
      if (esVacacion) bg = '#C7D2FE';
      else if (esFestivo) bg = '#FCA5A5';
      else if (esFinde) bg = '#E5E7EB';
      if (esHoy) bg = '#BBF7D0';
      const titulo = esVacacion ? 'Vacaciones / permiso' : (esFestivo ? esc(festivoMap[fechaStr]) : '');
      html += `<div title="${titulo}" style="aspect-ratio:1;display:flex;align-items:center;justify-content:center;font-size:10px;border-radius:3px;background:${bg};${esHoy ? 'font-weight:800;' : ''}">${d}</div>`;
    }
    html += `</div></div>`;
  }
  return html;
}

function renderCalendarioLaboral() {
  const adminBox = document.getElementById('fichaje-calendario-admin');
  if (adminBox) adminBox.style.display = esFichajeAdmin() ? '' : 'none';
  if (esFichajeAdmin()) {
    const selEmp = document.getElementById('festivo-empresa');
    if (selEmp && !selEmp.dataset.built) {
      selEmp.innerHTML = (data.empresas || []).map(e => `<option value="${esc(e)}">${esc(e)}</option>`).join('');
      selEmp.dataset.built = '1';
    }
    renderFestivosList();
  }

  const selAnio = document.getElementById('fichaje-calendario-anio');
  const hoy = new Date();
  if (selAnio && !selAnio.dataset.built) {
    const anioActual = hoy.getFullYear();
    selAnio.innerHTML = [anioActual - 1, anioActual, anioActual + 1].map(y => `<option value="${y}" ${y === anioActual ? 'selected' : ''}>${y}</option>`).join('');
    selAnio.dataset.built = '1';
  }
  const anio = parseInt(selAnio?.value) || hoy.getFullYear();

  const festivos = getFestivosAplicables().filter(f => f.fecha.startsWith(String(anio)));
  const festivoMap = {};
  festivos.forEach(f => { festivoMap[f.fecha] = f.nombre; });

  const grid = document.getElementById('fichaje-calendario-grid');
  if (!grid) return;

  const diasVacacion = currentUser ? getDiasAusenciaAprobada(currentUser.uid, anio) : new Set();
  grid.innerHTML = construirMesesCalendarioHTML(anio, festivoMap, diasVacacion);
}

// ════════════════════════════════════════════════════════════════════════
// ESTADÍSTICAS — horas fichadas vs. necesarias
// ════════════════════════════════════════════════════════════════════════

function getHorasRequeridasUsuario(uid) {
  const n = parseFloat(data.usuarios?.[uid]?.horasJornada);
  return (!isNaN(n) && n > 0) ? n : 8;
}

function esDiaLaborable(fechaStr, uid) {
  const d = new Date(fechaStr + 'T00:00:00');
  const diaSemana = d.getDay(); // 0 domingo, 6 sábado
  if (diaSemana === 0 || diaSemana === 6) return false;
  const empresa = getEmpresaUsuario(uid);
  const esFestivo = (data.festivos || []).some(f => f.fecha === fechaStr && (f.ambito === 'nacional' || f.empresa === empresa));
  if (esFestivo) return false;
  // Un día con vacaciones o permiso ya aprobado tampoco cuenta como
  // "necesario" — igual que un festivo, no debe generar saldo negativo.
  if (estaEnAusenciaAprobada(fechaStr, uid)) return false;
  return true;
}

function estaEnAusenciaAprobada(fechaStr, uid) {
  return (data.ausencias || []).some(a =>
    a.uid === uid && a.estado === 'aprobada' && fechaStr >= a.fechaInicio && fechaStr <= a.fechaFin);
}


// ════════════════════════════════════════════════════════════════════════
// VACACIONES Y PERMISOS
// ════════════════════════════════════════════════════════════════════════

const AUSENCIA_TIPOS_LABEL = { vacaciones: 'Vacaciones', permiso: 'Permiso / asuntos propios' };
const AUSENCIA_ESTADO_UI = {
  pendiente: { label: 'Pendiente', bg: '#FEF3C7', color: '#B45309' },
  aprobada:  { label: 'Aprobada', bg: '#D1FAE5', color: '#065F46' },
  rechazada: { label: 'Rechazada', bg: '#FEE2E2', color: '#9E2B2B' },
};

function abrirModalAusencia() {
  const body = `
    <div class="form-group">
      <label>Tipo</label>
      <select id="au-tipo">
        ${Object.entries(AUSENCIA_TIPOS_LABEL).map(([k,l]) => `<option value="${k}">${esc(l)}</option>`).join('')}
      </select>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Desde</label><input type="date" id="au-desde" value="${fechaLocalISO(new Date())}"></div>
      <div class="form-group"><label>Hasta</label><input type="date" id="au-hasta" value="${fechaLocalISO(new Date())}"></div>
    </div>
    <div class="form-group">
      <label>Motivo (opcional)</label>
      <textarea id="au-motivo" placeholder="..." style="min-height:60px;"></textarea>
    </div>
    <p style="font-size:12px;color:var(--muted);">Un Admin de Registro Horario tiene que aprobarlo. Mientras esté pendiente, esos días se siguen contando como laborables normales.</p>`;
  document.getElementById('modal-title').textContent = 'Solicitar vacaciones o permiso';
  document.getElementById('modal-body').innerHTML = body;
  document.getElementById('modal-bg').style.display = 'flex';
  _modalCustomCallback = () => {
    const tipo = document.getElementById('au-tipo')?.value || 'vacaciones';
    const fechaInicio = document.getElementById('au-desde')?.value;
    const fechaFin = document.getElementById('au-hasta')?.value;
    const motivo = document.getElementById('au-motivo')?.value?.trim() || '';
    if (!fechaInicio || !fechaFin) { showToast('Indica las fechas de inicio y fin'); return; }
    if (fechaFin < fechaInicio) { showToast('La fecha de fin no puede ser anterior a la de inicio'); return; }
    if (!data.ausencias) data.ausencias = [];
    data.ausencias.push({
      id: 'aus_' + Date.now() + '_' + Math.random().toString(36).slice(2,8),
      uid: currentUser.uid, nombre: currentUserNombre || currentUser.email, empresa: getEmpresaUsuario(currentUser.uid),
      tipo, fechaInicio, fechaFin, motivo,
      estado: 'pendiente', creadoTs: Date.now(),
    });
    saveData();
    logAction('SOLICITAR AUSENCIA', 'Registro Horario', `${AUSENCIA_TIPOS_LABEL[tipo]} ${fechaInicio} → ${fechaFin}`);
    closeModal();
    renderMisAusencias();
    showToast('Solicitud enviada. Un Admin la revisará.');
  };
}

function renderMisAusencias() {
  const el = document.getElementById('fichaje-mis-ausencias');
  if (!el || !currentUser) return;
  const propias = (data.ausencias || []).filter(a => a.uid === currentUser.uid).sort((a,b) => b.creadoTs - a.creadoTs);
  if (!propias.length) {
    el.innerHTML = '<p style="color:var(--muted);font-size:13px;">No has solicitado vacaciones ni permisos todavía.</p>';
    return;
  }
  el.innerHTML = propias.map(a => {
    const ui = AUSENCIA_ESTADO_UI[a.estado] || AUSENCIA_ESTADO_UI.pendiente;
    return `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:10px 0;border-bottom:1px solid var(--border);">
      <div>
        <div style="font-weight:600;font-size:13px;">${esc(AUSENCIA_TIPOS_LABEL[a.tipo]||a.tipo)} — ${fmtFechaCorta(new Date(a.fechaInicio+'T00:00:00').getTime())} a ${fmtFechaCorta(new Date(a.fechaFin+'T00:00:00').getTime())}</div>
        ${a.motivo ? `<div style="font-size:12px;color:var(--muted);margin-top:2px;">${esc(a.motivo)}</div>` : ''}
        ${a.resolucionNota ? `<div style="font-size:11px;color:var(--muted);margin-top:4px;font-style:italic;">${esc(a.resolucionNota)}</div>` : ''}
      </div>
      <span style="flex-shrink:0;font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px;background:${ui.bg};color:${ui.color};white-space:nowrap;">${ui.label}</span>
    </div>`;
  }).join('');
}

function renderFichajeAdminAusencias() {
  const el = document.getElementById('fichaje-admin-ausencias');
  if (!el) return;
  const pendientes = (data.ausencias || []).filter(a => a.estado === 'pendiente').sort((a,b) => b.creadoTs - a.creadoTs);
  if (!pendientes.length) {
    el.innerHTML = '<p style="color:var(--muted);font-size:13px;">No hay solicitudes pendientes.</p>';
    return;
  }
  el.innerHTML = pendientes.map(a => `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:12px 0;border-bottom:1px solid var(--border);">
      <div>
        <div style="font-weight:600;font-size:13px;">${esc(a.nombre)} — ${esc(AUSENCIA_TIPOS_LABEL[a.tipo]||a.tipo)}</div>
        <div style="font-size:12px;color:var(--muted);margin-top:2px;">${fmtFechaCorta(new Date(a.fechaInicio+'T00:00:00').getTime())} a ${fmtFechaCorta(new Date(a.fechaFin+'T00:00:00').getTime())}${a.motivo?' — '+esc(a.motivo):''}</div>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0;">
        <button onclick="aprobarAusencia('${a.id}')" class="btn-sm" style="color:#065F46;border:1px solid #065F46;"><i class="ti ti-check"></i> Aprobar</button>
        <button onclick="rechazarAusencia('${a.id}')" class="btn-sm" style="color:#9E2B2B;border:1px solid #9E2B2B;"><i class="ti ti-x"></i> Rechazar</button>
      </div>
    </div>`).join('');
}

function aprobarAusencia(id) {
  if (!esFichajeAdmin()) return;
  const a = (data.ausencias || []).find(x => x.id === id);
  if (!a) return;
  a.estado = 'aprobada';
  a.resueltoPor = currentUser.email;
  a.resueltoTs = Date.now();
  a.resolucionNota = 'Aprobada. Esos días ya no computan como jornada necesaria en las estadísticas.';
  saveData();
  logAction('APROBAR AUSENCIA', 'Registro Horario', `${a.nombre} — ${AUSENCIA_TIPOS_LABEL[a.tipo]} (${a.fechaInicio} a ${a.fechaFin})`);
  renderFichajeAdminAusencias();
  showToast('Ausencia aprobada');
}

function rechazarAusencia(id) {
  if (!esFichajeAdmin()) return;
  const motivo = prompt('Motivo del rechazo (quedará visible para la persona que la solicitó):');
  if (motivo === null) return;
  const a = (data.ausencias || []).find(x => x.id === id);
  if (!a) return;
  a.estado = 'rechazada';
  a.resueltoPor = currentUser.email;
  a.resueltoTs = Date.now();
  a.resolucionNota = motivo.trim() || 'Rechazada sin motivo especificado.';
  saveData();
  logAction('RECHAZAR AUSENCIA', 'Registro Horario', `${a.nombre} — ${AUSENCIA_TIPOS_LABEL[a.tipo]} (${a.fechaInicio} a ${a.fechaFin})`);
  renderFichajeAdminAusencias();
  showToast('Ausencia rechazada');
}

function rangoPeriodoFichaje(periodo) {
  const hoy = new Date();
  let inicio, fin;
  if (periodo === 'semana') {
    const diaSemana = (hoy.getDay() + 6) % 7; // lunes=0
    inicio = new Date(hoy); inicio.setDate(hoy.getDate() - diaSemana);
    fin = new Date(inicio); fin.setDate(inicio.getDate() + 6);
  } else if (periodo === 'anio') {
    inicio = new Date(hoy.getFullYear(), 0, 1);
    fin = new Date(hoy.getFullYear(), 11, 31);
  } else { // mes
    inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    fin = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
  }
  return { inicio: fechaLocalISO(inicio), fin: fechaLocalISO(fin) };
}

function renderEstadisticasFichaje() {
  if (!currentUser) return;
  const selEmpleado = document.getElementById('fichaje-stats-empleado');
  let uidObjetivo = currentUser.uid;
  if (esFichajeAdmin() && selEmpleado) {
    selEmpleado.style.display = '';
    if (!selEmpleado.dataset.built) {
      const usuarios = data.usuarios || {};
      const uids = Object.keys(usuarios).filter(k => usuarios[k] && typeof usuarios[k] === 'object');
      selEmpleado.innerHTML = uids.map(k => `<option value="${esc(k)}" ${k === currentUser.uid ? 'selected' : ''}>${esc(usuarios[k].nombre || usuarios[k].email || k)}</option>`).join('');
      selEmpleado.dataset.built = '1';
    }
    uidObjetivo = selEmpleado.value || currentUser.uid;
  } else if (selEmpleado) {
    selEmpleado.style.display = 'none';
  }

  const kpisEl = document.getElementById('fichaje-stats-kpis');
  const detalleEl = document.getElementById('fichaje-stats-detalle');
  const requiereFichaje = data.usuarios?.[uidObjetivo]?.requiereFichaje !== false;
  if (!requiereFichaje) {
    if (kpisEl) kpisEl.innerHTML = '';
    if (detalleEl) detalleEl.innerHTML = '<p style="color:var(--muted);font-size:13px;">Esta persona no tiene el Registro Horario activado.</p>';
    return;
  }

  const periodo = document.getElementById('fichaje-stats-periodo')?.value || 'mes';
  const { inicio, fin } = rangoPeriodoFichaje(periodo);

  const eventos = (data.fichajes || []).filter(f =>
    f.uid === uidObjetivo &&
    getTsFichaje(f) >= new Date(inicio + 'T00:00:00').getTime() &&
    getTsFichaje(f) <= new Date(fin + 'T23:59:59').getTime());
  const dias = agruparFichajesPorDia(eventos);
  const diasMap = {}; dias.forEach(d => { diasMap[d.fecha] = d; });

  const horasJornada = getHorasRequeridasUsuario(uidObjetivo);
  const DIAS_SEMANA = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];

  const detalleFilas = [];
  let horasNecesariasMs = 0;
  let diasLaborables = 0;
  const cursor = new Date(inicio + 'T00:00:00');
  const finDate = new Date(fin + 'T00:00:00');
  while (cursor <= finDate) {
    const fechaStr = fechaLocalISO(cursor);
    const laborable = esDiaLaborable(fechaStr, uidObjetivo);
    if (laborable) { horasNecesariasMs += horasJornada * 3600000; diasLaborables++; }
    const dEv = diasMap[fechaStr];
    if (laborable || dEv) {
      detalleFilas.push({
        fecha: fechaStr, diaSemana: DIAS_SEMANA[cursor.getDay()],
        laborable, horasNecesariasMs: laborable ? horasJornada * 3600000 : 0,
        horasFichadasMs: dEv ? dEv.horasMs : 0,
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  const horasFichadasMs = sumaHorasMs(dias);
  const saldoMs = horasFichadasMs - horasNecesariasMs;
  const diasTrabajados = dias.length;
  const mediaMs = diasTrabajados ? horasFichadasMs / diasTrabajados : 0;

  // En vista "Este año" agregamos el detalle por mes en vez de mostrar los
  // ~365 días uno a uno.
  const esVisionAnual = periodo === 'anio';
  let detalleMensual = [];
  if (esVisionAnual) {
    const MESES_LARGO = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    const porMes = {};
    detalleFilas.forEach(f => {
      const mesKey = f.fecha.slice(0, 7); // YYYY-MM
      if (!porMes[mesKey]) porMes[mesKey] = { mesKey, horasNecesariasMs: 0, horasFichadasMs: 0, diasLaborables: 0, diasTrabajados: 0 };
      porMes[mesKey].horasNecesariasMs += f.horasNecesariasMs;
      porMes[mesKey].horasFichadasMs += f.horasFichadasMs;
      if (f.laborable) porMes[mesKey].diasLaborables++;
      if (f.horasFichadasMs > 0) porMes[mesKey].diasTrabajados++;
    });
    detalleMensual = Object.values(porMes).sort((a, b) => a.mesKey.localeCompare(b.mesKey)).map(m => ({
      ...m,
      label: MESES_LARGO[parseInt(m.mesKey.slice(5, 7), 10) - 1] + ' ' + m.mesKey.slice(0, 4),
    }));
  }

  if (kpisEl) kpisEl.innerHTML = `
    <div class="kpi-card" style="border-top:3px solid var(--purple);">
      <div class="kpi-label">HORAS FICHADAS</div>
      <div class="kpi-val">${fmtDuracion(horasFichadasMs)}</div>
    </div>
    <div class="kpi-card" style="border-top:3px solid #6B7280;">
      <div class="kpi-label">HORAS NECESARIAS</div>
      <div class="kpi-val">${fmtDuracion(horasNecesariasMs)}</div>
      <div class="kpi-sub">${diasLaborables} días laborables</div>
    </div>
    <div class="kpi-card" style="border-top:3px solid ${saldoMs >= 0 ? '#065F46' : '#9E2B2B'};">
      <div class="kpi-label">SALDO</div>
      <div class="kpi-val" style="color:${saldoMs >= 0 ? '#065F46' : '#9E2B2B'};">${saldoMs >= 0 ? '+' : '-'}${fmtDuracion(Math.abs(saldoMs))}</div>
    </div>
    <div class="kpi-card" style="border-top:3px solid var(--purple-m);">
      <div class="kpi-label">DÍAS TRABAJADOS</div>
      <div class="kpi-val">${diasTrabajados}</div>
    </div>
    <div class="kpi-card" style="border-top:3px solid var(--purple-m);">
      <div class="kpi-label">MEDIA POR DÍA</div>
      <div class="kpi-val">${fmtDuracion(mediaMs)}</div>
    </div>`;

  if (detalleEl) {
    if (esVisionAnual) {
      if (!detalleMensual.length) {
        detalleEl.innerHTML = '<p style="color:var(--muted);font-size:13px;">Sin datos en este periodo.</p>';
      } else {
        detalleEl.innerHTML = `<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:12.5px;">
          <thead><tr style="border-bottom:1px solid var(--border);">
            <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Mes</th>
            <th style="text-align:right;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Días laborables</th>
            <th style="text-align:right;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Días trabajados</th>
            <th style="text-align:right;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Necesarias</th>
            <th style="text-align:right;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Fichadas</th>
            <th style="text-align:right;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Diferencia</th>
          </tr></thead>
          <tbody>
            ${detalleMensual.map(m => {
              const dif = m.horasFichadasMs - m.horasNecesariasMs;
              const sinDatos = m.diasLaborables === 0 && m.horasFichadasMs === 0;
              return `<tr style="border-bottom:1px solid var(--border);${sinDatos ? 'opacity:0.55;' : ''}">
                <td style="padding:6px 8px;font-weight:600;text-transform:capitalize;">${m.label}</td>
                <td style="padding:6px 8px;text-align:right;">${m.diasLaborables || '—'}</td>
                <td style="padding:6px 8px;text-align:right;">${m.diasTrabajados || '—'}</td>
                <td style="padding:6px 8px;text-align:right;">${m.horasNecesariasMs ? fmtDuracion(m.horasNecesariasMs) : '—'}</td>
                <td style="padding:6px 8px;text-align:right;font-weight:600;">${m.horasFichadasMs ? fmtDuracion(m.horasFichadasMs) : '—'}</td>
                <td style="padding:6px 8px;text-align:right;font-weight:700;color:${dif >= 0 ? '#065F46' : '#9E2B2B'};">${!sinDatos ? (dif >= 0 ? '+' : '-') + fmtDuracion(Math.abs(dif)) : '—'}</td>
              </tr>`;
            }).join('')}
          </tbody>
          <tfoot>
            <tr style="border-top:2px solid var(--border);">
              <td colspan="3" style="padding:8px;font-weight:700;">Total del año</td>
              <td style="padding:8px;text-align:right;font-weight:700;">${fmtDuracion(horasNecesariasMs)}</td>
              <td style="padding:8px;text-align:right;font-weight:700;">${fmtDuracion(horasFichadasMs)}</td>
              <td style="padding:8px;text-align:right;font-weight:800;color:${saldoMs >= 0 ? '#065F46' : '#9E2B2B'};">${saldoMs >= 0 ? '+' : '-'}${fmtDuracion(Math.abs(saldoMs))}</td>
            </tr>
          </tfoot>
        </table></div>`;
      }
    } else if (!detalleFilas.length) {
      detalleEl.innerHTML = '<p style="color:var(--muted);font-size:13px;">Sin datos en este periodo.</p>';
    } else {
      detalleEl.innerHTML = `<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:12.5px;">
        <thead><tr style="border-bottom:1px solid var(--border);">
          <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Fecha</th>
          <th style="text-align:left;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Día</th>
          <th style="text-align:right;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Necesarias</th>
          <th style="text-align:right;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Fichadas</th>
          <th style="text-align:right;padding:6px 8px;color:var(--muted);font-size:10px;text-transform:uppercase;">Diferencia</th>
        </tr></thead>
        <tbody>
          ${detalleFilas.map(f => {
            const dif = f.horasFichadasMs - f.horasNecesariasMs;
            return `<tr style="border-bottom:1px solid var(--border);${!f.laborable ? 'opacity:0.55;' : ''}">
              <td style="padding:6px 8px;">${fmtFechaCorta(new Date(f.fecha + 'T00:00:00').getTime())}</td>
              <td style="padding:6px 8px;color:var(--muted);">${f.diaSemana}${!f.laborable ? ' · no laborable' : ''}</td>
              <td style="padding:6px 8px;text-align:right;">${f.laborable ? fmtDuracion(f.horasNecesariasMs) : '—'}</td>
              <td style="padding:6px 8px;text-align:right;font-weight:600;">${f.horasFichadasMs ? fmtDuracion(f.horasFichadasMs) : '—'}</td>
              <td style="padding:6px 8px;text-align:right;font-weight:700;color:${dif >= 0 ? '#065F46' : '#9E2B2B'};">${(f.laborable || f.horasFichadasMs) ? (dif >= 0 ? '+' : '-') + fmtDuracion(Math.abs(dif)) : '—'}</td>
            </tr>`;
          }).join('')}
        </tbody>
        <tfoot>
          <tr style="border-top:2px solid var(--border);">
            <td colspan="2" style="padding:8px;font-weight:700;">Total del periodo</td>
            <td style="padding:8px;text-align:right;font-weight:700;">${fmtDuracion(horasNecesariasMs)}</td>
            <td style="padding:8px;text-align:right;font-weight:700;">${fmtDuracion(horasFichadasMs)}</td>
            <td style="padding:8px;text-align:right;font-weight:800;color:${saldoMs >= 0 ? '#065F46' : '#9E2B2B'};">${saldoMs >= 0 ? '+' : '-'}${fmtDuracion(Math.abs(saldoMs))}</td>
          </tr>
        </tfoot>
      </table></div>`;
    }
  }
}

// ════════════════════════════════════════════════════════════════════════
// VACACIONES DEL EQUIPO — calendario + listado por empleado
// Editores/Visualizadores solo ven las suyas propias (sin selector).
// Admin tiene un selector para consultar las de cualquier empleado.
// ════════════════════════════════════════════════════════════════════════
function renderVacacionesEquipo() {
  if (!currentUser) return;
  const selEmpleado = document.getElementById('fichaje-vac-empleado');
  let uidObjetivo = currentUser.uid;

  if (esFichajeAdmin() && selEmpleado) {
    selEmpleado.style.display = '';
    if (!selEmpleado.dataset.built) {
      const usuarios = data.usuarios || {};
      const uids = Object.keys(usuarios).filter(k => usuarios[k] && typeof usuarios[k] === 'object');
      selEmpleado.innerHTML = uids.map(k => `<option value="${esc(k)}" ${k===currentUser.uid?'selected':''}>${esc(usuarios[k].nombre||usuarios[k].email||k)}</option>`).join('');
      selEmpleado.dataset.built = '1';
    }
    uidObjetivo = selEmpleado.value || currentUser.uid;
  } else if (selEmpleado) {
    selEmpleado.style.display = 'none';
  }

  const selAnio = document.getElementById('fichaje-vac-anio');
  const hoy = new Date();
  if (selAnio && !selAnio.dataset.built) {
    const anioActual = hoy.getFullYear();
    selAnio.innerHTML = [anioActual - 1, anioActual, anioActual + 1].map(y => `<option value="${y}" ${y === anioActual ? 'selected' : ''}>${y}</option>`).join('');
    selAnio.dataset.built = '1';
  }
  const anio = parseInt(selAnio?.value) || hoy.getFullYear();

  const festivos = getFestivosAplicablesUsuario(uidObjetivo).filter(f => f.fecha.startsWith(String(anio)));
  const festivoMap = {};
  festivos.forEach(f => { festivoMap[f.fecha] = f.nombre; });
  const diasVacacion = getDiasAusenciaAprobada(uidObjetivo, anio);

  const grid = document.getElementById('fichaje-vac-grid');
  if (grid) grid.innerHTML = construirMesesCalendarioHTML(anio, festivoMap, diasVacacion);

  const listaEl = document.getElementById('fichaje-vac-lista');
  if (listaEl) {
    const propias = (data.ausencias || []).filter(a => a.uid === uidObjetivo).sort((a,b) => b.creadoTs - a.creadoTs);
    if (!propias.length) {
      listaEl.innerHTML = '<p style="color:var(--muted);font-size:13px;">No hay solicitudes de vacaciones o permisos.</p>';
    } else {
      listaEl.innerHTML = propias.map(a => {
        const ui = AUSENCIA_ESTADO_UI[a.estado] || AUSENCIA_ESTADO_UI.pendiente;
        return `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:10px 0;border-bottom:1px solid var(--border);">
          <div>
            <div style="font-weight:600;font-size:13px;">${esc(AUSENCIA_TIPOS_LABEL[a.tipo]||a.tipo)} — ${fmtFechaCorta(new Date(a.fechaInicio+'T00:00:00').getTime())} a ${fmtFechaCorta(new Date(a.fechaFin+'T00:00:00').getTime())}</div>
            ${a.motivo ? `<div style="font-size:12px;color:var(--muted);margin-top:2px;">${esc(a.motivo)}</div>` : ''}
          </div>
          <span style="flex-shrink:0;font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px;background:${ui.bg};color:${ui.color};white-space:nowrap;">${ui.label}</span>
        </div>`;
      }).join('');
    }
  }
}

// Indicador de estado (punto verde/rojo) visible en el sidebar de escritorio
// y en la barra superior móvil, en TODAS las pantallas — no solo en Registro
// Horario. Se llama tras cada fichaje y en cada render()/switchTab().
function renderEstadoFichajeGlobal() {
  const sideEl = document.getElementById('sidebar-fichaje-status');
  const sideDot = document.getElementById('sidebar-fichaje-dot');
  const sideTxt = document.getElementById('sidebar-fichaje-txt');
  const mobDot = document.getElementById('mobile-fichaje-dot');
  if (!currentUser) {
    if (sideEl) sideEl.style.display = 'none';
    if (mobDot) mobDot.style.display = 'none';
    return;
  }
  const requiereFichaje = data.usuarios?.[currentUser.uid]?.requiereFichaje !== false;
  if (!requiereFichaje) {
    if (sideEl) sideEl.style.display = 'none';
    if (mobDot) mobDot.style.display = 'none';
    return;
  }
  const estado = estadoFichajeUsuario(currentUser.uid);
  const trabajando = estado !== 'FUERA';
  const color = trabajando ? '#22C55E' : '#EF4444';
  const label = { DENTRO: 'Trabajando', EN_PAUSA: 'En pausa', EN_DESPLAZAMIENTO: 'En desplazamiento', FUERA: 'Fuera de jornada' }[estado] || 'Fuera de jornada';

  if (sideEl) sideEl.style.display = 'flex';
  if (sideDot) sideDot.style.background = color;
  if (sideTxt) { sideTxt.textContent = label; sideTxt.style.color = trabajando ? '#B9F6CA' : '#F3AAA6'; }
  if (mobDot) { mobDot.style.display = 'block'; mobDot.style.background = color; }
}

function switchFichajeSubTab(view) {
  document.querySelectorAll('[data-fichajeview]').forEach(b => b.classList.toggle('active', b.dataset.fichajeview === view));
  const vReg = document.getElementById('fichaje-view-registro');
  const vCal = document.getElementById('fichaje-view-calendario');
  const vStat = document.getElementById('fichaje-view-estadisticas');
  const vVac = document.getElementById('fichaje-view-vacaciones');
  if (vReg) vReg.style.display = view === 'registro' ? '' : 'none';
  if (vCal) vCal.style.display = view === 'calendario' ? '' : 'none';
  if (vStat) vStat.style.display = view === 'estadisticas' ? '' : 'none';
  if (vVac) vVac.style.display = view === 'vacaciones' ? '' : 'none';
  if (view === 'registro') renderFichajeTab();
  if (view === 'calendario') renderCalendarioLaboral();
  if (view === 'estadisticas') renderEstadisticasFichaje();
  if (view === 'vacaciones') renderVacacionesEquipo();
}

function renderFichajeTab() {
  renderFichajePanel();
  const requiereFichaje = data.usuarios?.[currentUser.uid]?.requiereFichaje !== false;
  const historialCard = document.getElementById('fichaje-historial-personal')?.closest('.dash-card');
  const incidenciasCard = document.getElementById('fichaje-mis-incidencias')?.closest('.dash-card');
  const ausenciasCard = document.getElementById('fichaje-ausencias-card');
  if (ausenciasCard) ausenciasCard.style.display = requiereFichaje ? '' : 'none';
  if (requiereFichaje) renderMisAusencias();
  if (historialCard) historialCard.style.display = requiereFichaje ? '' : 'none';
  if (incidenciasCard) incidenciasCard.style.display = requiereFichaje ? '' : 'none';
  if (requiereFichaje) {
    renderFichajeHistorialPersonal();
    renderMisIncidencias();
  }
  const adminSection = document.getElementById('fichaje-admin-section');
  if (esFichajeAdmin()) {
    if (adminSection) adminSection.style.display = '';
    renderFichajeAdminFiltros();
    renderFichajeAdminTabla();
    renderFichajeAdminIncidencias();
    renderFichajeAdminAusencias();
  } else {
    if (adminSection) adminSection.style.display = 'none';
  }
}

// Aplicar autocomplete=off a TODOS los inputs del DOM globalmente (evita el
// menú de @ en el resto de la app), EXCEPTO en la pantalla de login y en
// cualquier campo que ya tenga un autocomplete intencionado (login,
// contraseñas nuevas...), para que el navegador pueda ofrecer guardar
// usuario/contraseña donde corresponda.
const AUTOCOMPLETE_RESPETADOS = ['username','current-password','new-password','email'];
document.addEventListener('focusin', e => {
  const el = e.target;
  if ((el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')
      && !el.closest('#login-screen')
      && !AUTOCOMPLETE_RESPETADOS.includes(el.getAttribute('autocomplete'))) {
    el.setAttribute('autocomplete', 'off');
    el.setAttribute('autocorrect', 'off');
    el.setAttribute('autocapitalize', 'off');
    el.setAttribute('spellcheck', 'false');
  }
});


window.addEventListener('load', () => {
  const loginBtn   = document.getElementById('login-btn');
  const loginEmail = document.getElementById('login-email');
  const loginPass  = document.getElementById('login-password');
  const loginErr   = document.getElementById('login-error');
  const btnLogout  = document.getElementById('btn-logout');
  const toggleBtn  = document.getElementById('toggle-password');
  const toggleIcon = document.getElementById('toggle-password-icon');
  const btnForgot  = document.getElementById('btn-forgot-password');

  if (btnForgot) {
    btnForgot.addEventListener('click', () => {
      const email = loginEmail?.value?.trim();
      if (!email) {
        loginErr.textContent = 'Escribe tu email arriba y vuelve a pulsar "¿Has olvidado tu contraseña?".';
        loginErr.style.display = 'block';
        loginEmail?.focus();
        return;
      }
      btnForgot.disabled = true;
      fbAuth.sendPasswordResetEmail(email)
        .then(() => {
          loginErr.style.color = '#3E7259';
          loginErr.textContent = '📧 Te hemos enviado un email a ' + email + ' para restablecer la contraseña.';
          loginErr.style.display = 'block';
        })
        .catch(err => {
          loginErr.style.color = '#e24b4a';
          const msgs = {'auth/user-not-found':'No existe ninguna cuenta con ese email.','auth/invalid-email':'Email no válido.'};
          loginErr.textContent = msgs[err.code] || 'No se ha podido enviar el email. Inténtalo de nuevo.';
          loginErr.style.display = 'block';
        })
        .finally(() => { btnForgot.disabled = false; });
    });
  }

  // Siempre mostrar login al cargar - Firebase decidirá si hay sesión activa
  showLogin();
  // Ocultar la app hasta que Firebase confirme autenticación
  const layout = document.querySelector('.layout');
  if (layout) layout.style.display = 'none';
  initFirebase();

  if (loginBtn) {
    const loginForm = document.getElementById('login-form');
    const doLogin = async (ev) => {
      ev?.preventDefault();
      const email = loginEmail?.value?.trim();
      const pass  = loginPass?.value;
      if (!email||!pass) { loginErr.textContent='Introduce email y contraseña.'; loginErr.style.display='block'; return; }
      loginBtn.disabled=true; loginBtn.textContent='Entrando...';
      try {
        const cred = await fbAuth.signInWithEmailAndPassword(email, pass);
        currentUser = cred.user;
        // Con la regla ".read": "auth != null", la suscripción a los datos
        // registrada antes del login puede haber muerto por permiso
        // denegado. La reactivamos ahora que ya hay un usuario autenticado.
        if (reSubscribeHolding) reSubscribeHolding();
        const snap = await firebase.database().ref('holding-data/usuarios/'+cred.user.uid).once('value');
        const ud = snap.val();
        currentRole = ud?.rol||'viewer';
        currentUserEmpresas = Array.isArray(ud?.empresas) ? ud.empresas : [];
        currentUserAccesoMyA = !!ud?.accesoMyA;
        currentUserAccesoCRM = !!ud?.accesoCRM;
        currentUserAccesoInmensia = !!ud?.accesoInmensia;
        currentUserAccesoMooreMarket = !!ud?.accesoMooreMarket;
        currentUserNombre = (ud?.nombre && ud.nombre.trim()) ? ud.nombre.trim() : (ud?.email || cred.user.email || '');
        // Si el usuario no existe en data.usuarios: solo lo creamos automáticamente
        // si es el primerísimo arranque de la app (sin ningún usuario todavía, se
        // convierte en el primer Admin). En cualquier otro caso, "no existir en
        // data.usuarios" significa que un Admin lo ha eliminado — antes se le
        // volvía a crear como Viewer en cuanto iniciaba sesión, lo que hacía que
        // "Eliminar usuario" nunca funcionase de verdad. Ahora se le bloquea el
        // acceso en vez de resucitar la cuenta.
        if (!ud) {
          // OJO: antes esto miraba data.usuarios (la copia local ya cargada),
          // pero con la regla ".read": "auth != null" la descarga de datos
          // previa al login falla por falta de permiso, así que esa copia
          // podía seguir vacía en este preciso instante aunque la base de
          // datos real ya tuviera usuarios — haciendo creer a la app que
          // esta persona era "la primera" cuando no lo era. Ahora se
          // pregunta a Firebase directamente, ya autenticado, así que es
          // fiable sin depender de si la suscripción de fondo ha terminado.
          const usuariosSnap = await firebase.database().ref('holding-data/usuarios').once('value');
          const usuariosVal = usuariosSnap.val();
          const isFirstAdmin = !usuariosVal || Object.keys(usuariosVal).length === 0;
          if (!data.usuarios) data.usuarios = usuariosVal || {};
          if (!isFirstAdmin) {
            await fbAuth.signOut();
            currentUser = null;
            loginErr.textContent = 'Esta cuenta no tiene acceso a la aplicación. Contacta con un administrador.';
            loginErr.style.display = 'block';
            loginBtn.disabled = false; loginBtn.textContent = 'Entrar';
            return;
          }
        // Seed prescriptores Visalia si no existen
        if (!data.prescriptores || !data.prescriptores.length) {
          data.prescriptores = [{"nombre": "Fernando Urrutia", "rol": "Autónomo", "zona": "Norte (Cantabria, País Vasco, Asturias y Galicia)", "telefono": "673185375", "email": "furrutia@grupovisalia.com", "propuestaEnviada": "SÍ", "obs": "Demo realizada junto con Alfredo Gargallo. Mario le envía propuesta de colaboración para MM."}, {"nombre": "Sergio Moreu", "rol": "Autónomo", "zona": "Catalunya y Aragón", "telefono": "664416430", "email": "smoreu@grupovisalia.com", "propuestaEnviada": "SÍ", "obs": ""}, {"nombre": "José Antonio Alzaga", "rol": "Empleado", "zona": "Castilla y León", "telefono": "692142557", "email": "jaalzaga@grupovisalia.com", "propuestaEnviada": "NO", "obs": "Pendiente de que Mario le presente la propuesta."}, {"nombre": "Alfredo Gargallo", "rol": "Empleado", "zona": "Cargo intermedio", "telefono": "658950335", "email": "agargallo@grupovisalia.com", "propuestaEnviada": "NO", "obs": "Demo realizada de Aifink y muy buena impresión. Le pasaremos propuesta."}, {"nombre": "Ángel / Javier", "rol": "Autónomo", "zona": "Madrid", "telefono": "", "email": "atello@grupovisalia.com / gmendivil@grupovisalia.com", "propuestaEnviada": "NO", "obs": "Tienen miedos a migración. Tienen 200 AAFF con media de 40 CCPP. Posible proveedor en Marketplace."}, {"nombre": "Clemente Gálve", "rol": "Director Comercial Zona Norte-Centro", "zona": "Todas", "telefono": "626315317", "email": "cgalve@grupovisalia.com", "propuestaEnviada": "", "obs": "Director comercial zona Norte-Centro. En contacto con Mariano, pasa AAFF de confianza."}, {"nombre": "Iñaki (Equipo Urrutia)", "rol": "50% Visalia / 50% empresa Urrutia", "zona": "Álava", "telefono": "686403478", "email": "igaldos@grupovisalia.com", "propuestaEnviada": "", "obs": ""}, {"nombre": "Ángel (Equipo Urrutia)", "rol": "Autónomo", "zona": "Asturias y Huelva", "telefono": "605919923", "email": "avazquez@grupovisalia.com", "propuestaEnviada": "", "obs": ""}, {"nombre": "Eufemia Vigo", "rol": "Delegada Comercial Madrid", "zona": "Madrid / Levante", "telefono": "669074954", "email": "evigo@grupovisalia.com", "propuestaEnviada": "", "obs": "Lleva Levante. AAFF con 1.000 CCPP tentado por otras plataformas. Demo realizada, muy satisfecha."}];
          fbRef.child('prescriptores').set(data.prescriptores);
        }
          data.usuarios[cred.user.uid] = {
            email: cred.user.email,
            nombre: cred.user.displayName || '',
            cargo: '',
            rol: 'admin',
            empresas: []
          };
          currentRole = 'admin';
          firebase.database().ref('holding-data/usuarios/'+cred.user.uid).set(data.usuarios[cred.user.uid]);
        }
        hideLogin(); applyRoleUI(); render();
        logAction('LOGIN','sistema','Inicio de sesión');
      } catch(err) {
        const msgs = {'auth/user-not-found':'Usuario no encontrado.','auth/wrong-password':'Contraseña incorrecta.','auth/invalid-email':'Email no válido.','auth/invalid-credential':'Email o contraseña incorrectos.'};
        loginErr.textContent = msgs[err.code]||'Error al iniciar sesión.';
        loginErr.style.display='block';
      } finally { loginBtn.disabled=false; loginBtn.textContent='Entrar'; }
    };
    // Enviar el <form> (en vez de solo escuchar el click del botón) es lo que
    // permite al navegador reconocer esto como un login real y ofrecer
    // guardar el usuario/contraseña. El botón es type="submit" dentro del
    // formulario, así que un click en él o pulsar Enter en los campos
    // dispara este mismo evento 'submit'.
    if (loginForm) loginForm.addEventListener('submit', doLogin);
    else loginBtn.addEventListener('click', doLogin); // fallback por si el form no existe
  }

  if (toggleBtn && loginPass) {
    toggleBtn.addEventListener('click', () => {
      const hidden = loginPass.type==='password';
      loginPass.type = hidden?'text':'password';
      if (toggleIcon) toggleIcon.className = hidden?'ti ti-eye-off':'ti ti-eye';
    });
  }

  if (btnLogout) {
    btnLogout.addEventListener('click', async () => {
      logAction('LOGOUT','sistema','Cierre de sesión');
      await fbAuth.signOut();
      showLogin();
    });
  }

  // Listeners CRM
  document.getElementById('btn-new-crm')?.addEventListener('click',()=>openModalCRM(null));
  document.getElementById('btn-new-crm-sidebar')?.addEventListener('click',()=>{ switchTab('crm'); setTimeout(()=>openModalCRM(null),50); });
  document.getElementById('crm-filter-resp')?.addEventListener('change',()=>renderCRMFiltrosTabla());
  document.getElementById('crm-filter-aifink')?.addEventListener('change',()=>renderCRMFiltrosTabla());
  document.getElementById('crm-filter-normativa')?.addEventListener('change',()=>renderCRMFiltrosTabla());
  document.getElementById('crm-filter-prescriptor')?.addEventListener('change',()=>renderCRMFiltrosTabla());
  document.getElementById('crm-filter-origen')?.addEventListener('change',()=>renderCRMFiltrosTabla());
  document.getElementById('crm-filter-motivo')?.addEventListener('change',()=>renderCRMFiltrosTabla());
  document.getElementById('crm-dash-filter-resp')?.addEventListener('change',()=>renderCRMFiltrosDashboard());
  document.getElementById('crm-dash-filter-prescriptor')?.addEventListener('change',()=>renderCRMFiltrosDashboard());
  document.getElementById('crm-dash-filter-origen')?.addEventListener('change',()=>renderCRMFiltrosDashboard());
  document.getElementById('mya-dash-filter-gestor')?.addEventListener('change',()=>renderMyAFiltrosDashboard());
  document.getElementById('mya-dash-filter-tier')?.addEventListener('change',()=>renderMyAFiltrosDashboard());
  document.getElementById('mya-dash-filter-empresa')?.addEventListener('change',()=>renderMyAFiltrosDashboard());
  document.getElementById('fichaje-filter-empresa')?.addEventListener('change',()=>renderFichajeAdminTabla());
  document.getElementById('fichaje-filter-empleado')?.addEventListener('change',()=>renderFichajeAdminTabla());
  document.getElementById('fichaje-filter-desde')?.addEventListener('change',()=>renderFichajeAdminTabla());
  document.getElementById('fichaje-filter-hasta')?.addEventListener('change',()=>renderFichajeAdminTabla());
  document.getElementById('mya-pipe-filter-tier')?.addEventListener('change',()=>renderMyAPipeline());
  document.getElementById('mya-pipe-filter-etapa')?.addEventListener('change',()=>renderMyAPipeline());
  document.getElementById('mya-pipe-filter-gestor')?.addEventListener('change',()=>renderMyAPipeline());
  document.getElementById('mya-pipe-filter-subadvisor')?.addEventListener('change',()=>renderMyAPipeline());
  document.getElementById('mya-pipe-filter-empresa')?.addEventListener('change',()=>renderMyAPipeline());
});

/* ═══════════════════════════════════════════════════
   MODAL CUSTOM (para usuarios, visitas, OKRs)
   ═══════════════════════════════════════════════════ */

let _modalCustomCallback = null;

function openModalCustom(title, body) {
  // NO resetear _modalCustomCallback aquí — se asigna justo después de llamar esta función
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = body;
  document.getElementById('modal-bg').style.display = 'flex';
  // Por defecto, el modal es estrecho — solo el CRM (más campos, en pareja a
  // dos columnas) pide la variante ancha justo después de esta llamada.
  document.querySelector('.modal')?.classList.remove('modal-wide');
  // Limpiar acciones extra del header (ej. botón "Enviar oferta" del CRM) para que no
  // se filtren a otros formularios (usuarios, OKR, eventos...).
  const hdrActions = document.getElementById('modal-header-actions');
  if (hdrActions) hdrActions.innerHTML = '';
  // Desactivar autocompletado del navegador en todos los campos del modal
  document.querySelectorAll('#modal-body input, #modal-body textarea, #modal-body select').forEach(el => {
    el.setAttribute('autocomplete', 'off');
  });
}



/* ═══════════════════════════════════════════════════
   GESTIÓN DE USUARIOS
   ═══════════════════════════════════════════════════ */

function renderUsuariosConfig() {
  const card = document.getElementById('usuarios-config-card');
  const esAdmin = currentRole === 'admin';
  if (card) card.style.display = esAdmin ? '' : 'none';
  if (!esAdmin) return;
  const container = document.getElementById('usuarios-list');
  if (!container) return;
  const usuarios = data.usuarios || {};
  const uids = Object.keys(usuarios).filter(k => usuarios[k] && typeof usuarios[k] === 'object');

  const RCOL = {
    admin:  {bg:'#EDE9FE', color:'#5B21B6', label:'👑 Admin'},
    editor: {bg:'#DBEAFE', color:'#1D4ED8', label:'✏️ Editor'},
    viewer: {bg:'#F3F4F6', color:'#374151', label:'👁 Viewer'}
  };

  let html = `<div style="overflow-x:auto;">
    <table style="width:100%;border-collapse:collapse;font-size:13px;">
      <thead>
        <tr style="background:var(--bg);border-bottom:2px solid var(--border);">
          <th style="text-align:left;padding:10px 12px;color:var(--muted);font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;white-space:nowrap;">Nombre</th>
          <th style="text-align:left;padding:10px 12px;color:var(--muted);font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;white-space:nowrap;">Email</th>
          <th style="text-align:left;padding:10px 12px;color:var(--muted);font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;white-space:nowrap;">Cargo</th>
          <th style="text-align:left;padding:10px 12px;color:var(--muted);font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;white-space:nowrap;">Perfil</th>
          <th style="text-align:left;padding:10px 12px;color:var(--muted);font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;">Empresas autorizadas</th>
          <th style="text-align:left;padding:10px 12px;color:var(--muted);font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;white-space:nowrap;">Módulos con acceso</th>
          <th style="padding:10px 12px;width:70px;"></th>
        </tr>
      </thead>
      <tbody>`;

  if (!uids.length) {
    html += `<tr><td colspan="7" style="padding:24px;color:var(--muted);text-align:center;font-style:italic;">
      No hay usuarios. Pulsa "+ Nuevo usuario" para añadir.
    </td></tr>`;
  } else {
    // Agrupar por empresa principal (empleador); dentro de cada empresa, admins
    // primero, luego editors, luego viewers. Al final, un grupo aparte para
    // quien todavía no tenga NINGUNA empresa (ni empleadora ni de acceso).
    // Antes, si solo faltaba rellenar la "Empresa empleadora" (un campo
    // aparte de las empresas con acceso), el usuario caía siempre en "Sin
    // empresa asignada" aunque sí tuviera empresas autorizadas — obligaba a
    // editar ficha a ficha solo para que la lista se viera bien agrupada.
    // Ahora, si no hay empleadora, se agrupa por la primera empresa con
    // acceso; solo cae en "Sin empresa asignada" si de verdad no tiene
    // ninguna de las dos (típicamente admins con acceso a "Todas").
    const orden = {admin:0, editor:1, viewer:2};
    const porEmpresa = {};
    uids.forEach(k => {
      const u = usuarios[k] || {};
      const emp = u.empresaPrincipal || (Array.isArray(u.empresas) && u.empresas[0]) || '';
      if (!porEmpresa[emp]) porEmpresa[emp] = [];
      porEmpresa[emp].push(k);
    });
    const empresasOrdenadas = Object.keys(porEmpresa).filter(e => e).sort();
    if (porEmpresa['']) empresasOrdenadas.push(''); // sin empresa, al final

    // Módulos con permiso propio (independiente de las empresas asignadas)
    const MODULOS = [
      { campo: 'accesoMyA',         label: 'M&A',          icon: 'ti-building-bank' },
      { campo: 'accesoCRM',         label: 'CRM',           icon: 'ti-users' },
    ];

    empresasOrdenadas.forEach(emp => {
      const grupo = [...porEmpresa[emp]].sort((a,b) => {
        const ra = orden[usuarios[a]?.rol] ?? 3;
        const rb = orden[usuarios[b]?.rol] ?? 3;
        return ra - rb || (usuarios[a]?.nombre||'').localeCompare(usuarios[b]?.nombre||'');
      });
      html += `<tr>
        <td colspan="7" style="padding:14px 12px 6px;">
          <div style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:${emp ? 'var(--purple)' : 'var(--muted)'};text-transform:uppercase;letter-spacing:0.04em;">
            <i class="ti ${emp ? 'ti-building' : 'ti-help-circle'}" aria-hidden="true"></i>
            ${emp ? esc(emp) : 'Sin empresa asignada'}
            <span style="font-weight:400;color:var(--muted);text-transform:none;letter-spacing:0;">— ${grupo.length} persona${grupo.length===1?'':'s'}</span>
          </div>
        </td>
      </tr>`;

      grupo.forEach(k => {
      const u = usuarios[k] || {};
      const emps = Array.isArray(u.empresas) ? u.empresas : [];
      const rc = RCOL[u.rol] || {bg:'#F3F4F6', color:'#374151', label:'—'};
      const sinAuth = u._sinAuth;
      const esAdminFila = u.rol === 'admin';

      // Empresas: mostrar todas como chips pequeños
      const empsHtml = emps.length
        ? emps.map(e => `<span style="display:inline-block;background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:1px 7px;font-size:11px;margin:1px 2px 1px 0;white-space:nowrap;">${esc(e)}</span>`).join('')
        : `<span style="font-size:11px;color:var(--muted);font-style:italic;">${u.rol==='admin'?'Todas (admin)':'Sin restricción'}</span>`;

      // Módulos: chips clicables que activan/desactivan el permiso al instante,
      // sin necesidad de abrir el editor de usuario.
      const modulosHtml = MODULOS.map(m => {
        const activo = esAdminFila || !!u[m.campo];
        const disabled = esAdminFila; // el admin siempre tiene acceso a todo
        return `<button type="button"
          onclick="${disabled ? '' : `toggleAccesoModulo('${k}','${m.campo}')`}"
          title="${disabled ? 'Admin ve todo' : (activo ? 'Clic para quitar el acceso a ' + m.label : 'Clic para dar acceso a ' + m.label)}"
          style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;padding:3px 9px 3px 7px;border-radius:20px;margin:2px 3px 2px 0;border:1px solid ${activo ? 'transparent' : 'var(--border)'};background:${activo ? 'var(--purple-l)' : 'var(--bg)'};color:${activo ? 'var(--purple)' : 'var(--muted)'};cursor:${disabled ? 'default' : 'pointer'};white-space:nowrap;">
          <i class="ti ${activo ? 'ti-check' : m.icon}" style="font-size:12px;" aria-hidden="true"></i>${esc(m.label)}
        </button>`;
      }).join('');

      html += `<tr style="border-bottom:1px solid var(--border);" onmouseover="this.style.background='var(--surface)'" onmouseout="this.style.background=''">
        <td style="padding:10px 12px;">
          <div style="font-weight:600;font-size:13px;">${esc(u.nombre||'—')}</div>
          ${sinAuth ? '<div style="font-size:10px;color:var(--purple);margin-top:2px;">⚠ Sin acceso a la app</div>' : ''}
        </td>
        <td style="padding:10px 12px;font-size:12px;color:var(--muted);">${esc(u.email||'—')}</td>
        <td style="padding:10px 12px;font-size:12px;color:var(--muted);">${esc(u.cargo||'—')}</td>
        <td style="padding:10px 12px;">
          <span style="display:inline-block;font-size:11px;font-weight:600;padding:3px 10px;border-radius:20px;background:${rc.bg};color:${rc.color};white-space:nowrap;">${rc.label}</span>
        </td>
        <td style="padding:10px 12px;line-height:1.8;">${empsHtml}</td>
        <td style="padding:10px 12px;line-height:2.2;">${modulosHtml}</td>
        <td style="padding:10px 12px;text-align:right;">
          <button onclick="abrirEditorUsuario('${k}')" class="btn-sm" title="Editar ${k}">
            <i class="ti ti-edit" style="font-size:12px;" aria-hidden="true"></i>
          </button>
        </td>
      </tr>`;
      });
    });
  }

  html += `</tbody></table></div>`;
  container.innerHTML = html;

  const btnAdd = document.getElementById('btn-add-usuario');
  if (btnAdd) {
    const newBtn = btnAdd.cloneNode(true);
    btnAdd.parentNode.replaceChild(newBtn, btnAdd);
    newBtn.addEventListener('click', () => abrirEditorUsuario(null));
  }
}

// Activa/desactiva un permiso de módulo directamente desde la tabla de
// usuarios (Configuración → Usuarios), sin necesidad de abrir el editor.
const MODULOS_LABEL = {
  accesoMyA: 'M&A', accesoCRM: 'CRM'
};
function toggleAccesoModulo(uid, campo) {
  if (currentRole !== 'admin') return;
  const u = data.usuarios?.[uid];
  if (!u) return;
  const nuevoValor = !u[campo];
  u[campo] = nuevoValor;
  saveData();
  logAction(nuevoValor ? 'CONCEDER ACCESO' : 'QUITAR ACCESO', 'Usuario', `${u.nombre || u.email || uid} — ${MODULOS_LABEL[campo] || campo}`);
  renderUsuariosConfig();
  // Si es el propio usuario logueado, refrescar su sesión en memoria y el menú
  if (currentUser && currentUser.uid === uid) {
    if (campo === 'accesoMyA') currentUserAccesoMyA = nuevoValor;
    if (campo === 'accesoCRM') currentUserAccesoCRM = nuevoValor;
    applyRoleUI();
  }
  showToast(nuevoValor ? `Acceso a ${MODULOS_LABEL[campo]||campo} concedido` : `Acceso a ${MODULOS_LABEL[campo]||campo} retirado`);
}

// Editor de usuario — usa el modal con campos claros y guarda correctamente
function abrirEditorUsuario(uid) {
  const u = uid ? (data.usuarios?.[uid] || {}) : {};
  const asignadas = Array.isArray(u.empresas) ? u.empresas : [];

  const empresasHTML = (data.empresas || []).map(emp => `
    <label style="display:flex;align-items:center;gap:10px;padding:7px 4px;border-bottom:1px solid var(--border);cursor:pointer;font-size:13px;">
      <input type="checkbox" value="${esc(emp)}" ${asignadas.includes(emp) ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--purple);">
      <span>${esc(emp)}</span>
    </label>`).join('');

  const body = `
    <div class="form-row">
      <div class="form-group">
        <label>Nombre</label>
        <input id="eu-nombre" autocomplete="off" value="${esc(u.nombre||'')}" placeholder="Nombre completo">
      </div>
      <div class="form-group">
        <label>Cargo</label>
        <input id="eu-cargo" autocomplete="off" value="${esc(u.cargo||'')}" placeholder="Ej. Director, Gestor...">
      </div>
    </div>
    <div class="form-group">
      <label>Email${uid ? '' : ' *'}</label>
      <input id="eu-email" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" inputmode="email" value="${esc(u.email||'')}" placeholder="usuario@empresa.com">
    </div>
    <div class="form-group">
      <label>Teléfono <span style="font-weight:400;color:var(--muted);">(para la firma de las ofertas enviadas desde el CRM)</span></label>
      <input id="eu-telefono" type="text" inputmode="tel" autocomplete="off" value="${esc(u.telefono||'')}" placeholder="600 000 000">
    </div>
    <div class="form-group">
      <label>${uid ? 'Nueva contraseña (vacío = no cambiar)' : 'Contraseña *'}</label>
      <input id="eu-pass" autocomplete="new-password" type="password" placeholder="••••••••">
    </div>
    <div class="form-group">
      <label>Nivel de acceso</label>
      <select id="eu-rol" style="width:100%;">
        <option value="viewer" ${(!u.rol||u.rol==='viewer')?'selected':''}>👁 Viewer — solo lectura</option>
        <option value="editor" ${u.rol==='editor'?'selected':''}>✏️ Editor — crea proyectos y tareas</option>
        <option value="admin"  ${u.rol==='admin'?'selected':''}>👑 Admin — acceso total</option>
      </select>
    </div>
    <div class="form-group">
      <label>Empresa <span style="font-weight:400;color:var(--muted);">(empleadora)</span></label>
      <select id="eu-empresa-principal" style="width:100%;">
        <option value="">— Selecciona empresa —</option>
        ${(data.empresas||[]).map(emp => `<option value="${esc(emp)}" ${u.empresaPrincipal===emp?'selected':''}>${esc(emp)}</option>`).join('')}
      </select>
      <p style="font-size:12px;color:var(--muted);margin:4px 0 0;">La empresa a la que pertenece esta persona como empleada. Se usa para agrupar el listado de usuarios.</p>
    </div>
    <div class="form-group" id="eu-empresas-wrap">
      <label>Empresas con acceso</label>
      <p style="font-size:12px;color:var(--muted);margin:0 0 6px;">Solo verá la información de las empresas marcadas. Admin ve todo.</p>
      <div id="eu-empresas-list" style="border:1px solid var(--border);border-radius:var(--r);max-height:220px;overflow-y:auto;padding:0 4px;">
        ${empresasHTML}
      </div>
    </div>
    <div class="form-group" id="eu-mya-wrap">
      <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
        <input type="checkbox" id="eu-acceso-mya" ${u.accesoMyA ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--purple);">
        Acceso al módulo M&amp;A
      </label>
      <p style="font-size:12px;color:var(--muted);margin:4px 0 0;">Permiso independiente de las empresas asignadas — se concede a la persona, no a una empresa. Admin lo tiene siempre.</p>
    </div>
    <div class="form-group" id="eu-crm-wrap">
      <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
        <input type="checkbox" id="eu-acceso-crm" ${u.accesoCRM ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--purple);">
        Acceso al módulo CRM (Aifink / Moore Market)
      </label>
      <p style="font-size:12px;color:var(--muted);margin:4px 0 0;">Permiso independiente de las empresas asignadas — se concede a la persona, no a una empresa. Admin lo tiene siempre.</p>
    </div>
    ${uid ? `<div style="text-align:right;margin-top:8px;display:flex;justify-content:flex-end;gap:16px;flex-wrap:wrap;">
      <button type="button" onclick="enviarResetPassword('${esc(u.email||'')}')" style="font-size:12px;color:var(--purple);background:none;border:none;cursor:pointer;">
        <i class="ti ti-mail"></i> Enviar email para restablecer contraseña
      </button>
      <button onclick="eliminarUsuario('${uid}')" style="font-size:12px;color:var(--danger);background:none;border:none;cursor:pointer;">
        <i class="ti ti-trash"></i> Eliminar usuario
      </button>
    </div>` : ''}`;

  // Abrir modal
  document.getElementById('modal-title').textContent = uid ? 'Editar usuario' : 'Nuevo usuario';
  document.getElementById('modal-body').innerHTML = body;
  document.getElementById('modal-bg').style.display = 'flex';
  document.querySelector('.modal')?.classList.remove('modal-wide');
  const hdrActionsUsu = document.getElementById('modal-header-actions');
  if (hdrActionsUsu) hdrActionsUsu.innerHTML = '';
  setTimeout(() => {
    document.querySelectorAll('#modal-body input, #modal-body textarea').forEach(el => {
      el.setAttribute('autocomplete', 'off');
    });
  }, 10);
  document.querySelectorAll('#modal-body input, #modal-body textarea').forEach(el => {
    el.setAttribute('autocomplete', 'off');
  });

  // Ocultar lista empresas si es Admin
  setTimeout(() => {
    const selRol = document.getElementById('eu-rol');
    const wrap = document.getElementById('eu-empresas-wrap');
    const wrapMyA = document.getElementById('eu-mya-wrap');
    const wrapCRM = document.getElementById('eu-crm-wrap');
    const toggle = () => {
      const esAdmin = selRol?.value === 'admin';
      if (wrap) wrap.style.opacity = esAdmin ? '0.4' : '1';
      if (wrapMyA) wrapMyA.style.opacity = esAdmin ? '0.4' : '1';
      if (wrapCRM) wrapCRM.style.opacity = esAdmin ? '0.4' : '1';
    };
    toggle();
    selRol?.addEventListener('change', toggle);
  }, 80);

  // Asignar callback de guardado
  _modalCustomCallback = async () => {
    const nombre = document.getElementById('eu-nombre')?.value?.trim() || '';
    const cargo  = document.getElementById('eu-cargo')?.value?.trim() || '';
    const email  = document.getElementById('eu-email')?.value?.trim() || '';
    const telefono = document.getElementById('eu-telefono')?.value?.trim() || '';
    const pass   = document.getElementById('eu-pass')?.value || '';
    const rol    = document.getElementById('eu-rol')?.value || 'viewer';
    const emps   = rol === 'admin' ? [] :
      Array.from(document.querySelectorAll('#eu-empresas-list input:checked')).map(cb => cb.value);
    const accesoMyA = document.getElementById('eu-acceso-mya')?.checked || false;
    const accesoCRM = document.getElementById('eu-acceso-crm')?.checked || false;
    const empresaPrincipal = document.getElementById('eu-empresa-principal')?.value || '';

    if (!uid && !email) { showToast('El email es obligatorio'); return; }
    if (!uid && !pass)  { showToast('La contraseña es obligatoria'); return; }

    try {
      let targetUid = uid;
      // Si es una persona migrada (_sinAuth) y tiene email+pass, crear cuenta Auth
      const esSinAuth = uid && u._sinAuth && email && pass;

      if (!uid || esSinAuth) {
        // Crear en Firebase Auth usando segunda instancia para no perder sesión Admin
        const _appName = 'secondary_' + Date.now();
        const _secondApp = firebase.initializeApp(FIREBASE_CONFIG, _appName);
        const _secondAuth = _secondApp.auth();
        try {
          const cred = await _secondAuth.createUserWithEmailAndPassword(email, pass);
          targetUid = cred.user.uid;
          await _secondAuth.signOut();
        } catch(authErr) {
          await _secondApp.delete();
          if (authErr.code === 'auth/email-already-in-use') {
            // El usuario ya existe en Firebase Auth — buscar su UID en data.usuarios
            const existing = Object.entries(data.usuarios || {}).find(([k,v]) => v.email === email);
            if (existing) {
              targetUid = existing[0];
              showToast('ℹ️ Email ya registrado — actualizando datos del usuario');
            } else {
              // Existe en Auth pero no en data.usuarios — hacer sign-in temporal para obtener UID
              showToast('Error: este email ya existe en Firebase Auth pero no en la base de datos. Contacta al administrador.');
              return;
            }
          } else {
            throw authErr;
          }
        }
        if (!targetUid) return;
        try { await _secondApp.delete(); } catch(e) { console.warn('No se pudo cerrar la app secundaria de Firebase:', e); }
      }
      if (!data.usuarios) data.usuarios = {};
      const usuarioData = {
        email: email || u.email || '',  // usar el email del formulario siempre
        nombre, cargo, telefono, rol, empresas: emps, accesoMyA, accesoCRM, empresaPrincipal
        // _sinAuth se elimina al asignar Auth real
      };
      // Si era entrada sin Auth y ahora tiene UID real, eliminar la entrada antigua
      if (esSinAuth && targetUid !== uid) {
        delete data.usuarios[uid];
        fbRef.child('usuarios').child(uid).remove();
      }
      data.usuarios[targetUid] = usuarioData;

      // Guardar SOLO el nodo del usuario, no todo data
      // Esto evita conflictos con el listener onValue
      await new Promise((res, rej) => {
        if (fbConnected && fbRef) {
          fbRef.child('usuarios').child(targetUid).set(usuarioData, err => err ? rej(err) : res());
        } else {
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); res(); } catch(e) { rej(e); }
        }
      });
      closeModal();
      renderUsuariosConfig();
      showToast(uid ? 'Usuario actualizado ✓' : 'Usuario creado ✓');
      logAction(uid ? 'EDITAR' : 'CREAR', 'usuario', email || u.email);
    } catch(err) {
      console.error('Error guardando usuario:', err);
      showToast('Error: ' + (err.message || err.code || String(err)));
    }
  };
}

function enviarResetPassword(email) {
  if (!email) { showToast('Este usuario no tiene email configurado'); return; }
  if (!fbAuth) { showToast('Firebase no disponible'); return; }
  fbAuth.sendPasswordResetEmail(email)
    .then(() => showToast('📧 Email de restablecimiento enviado a ' + email))
    .catch(err => showToast('Error: ' + (err.message || err.code)));
}


function eliminarUsuario(uid) {
  if (!confirm('¿Eliminar este usuario? Esta acción no se puede deshacer.')) return;
  if (!data.usuarios) { showToast('Error: no hay usuarios cargados'); return; }
  if (!uid) { showToast('Error: uid inválido'); return; }

  if (!dataFirebaseLoaded) { showToast('Espera a que carguen los datos'); return; }
  const usuarioBorrado = data.usuarios[uid] || {};
  const nombreUsuario = usuarioBorrado.nombre || usuarioBorrado.email || uid;

  // Eliminar del objeto local
  delete data.usuarios[uid];

  // Si era un usuario "fantasma" migrado desde data.personas (marca _sinAuth,
  // sin email real), hay que quitarlo TAMBIÉN de data.personas — si no, en
  // cuanto vuelva a ejecutarse la migración automática (por ejemplo, la
  // primerísima vez que carga el código con este arreglo, antes de que se
  // guarde el flag de "ya migrado") su nombre seguiría ahí y volvería a
  // crear la misma ficha fantasma una última vez.
  if (usuarioBorrado._sinAuth && usuarioBorrado.nombre && Array.isArray(data.personas)) {
    data.personas = data.personas.filter(n => n !== usuarioBorrado.nombre);
  }

  const onSuccess = () => {
    closeModal();
    renderUsuariosConfig();
    showToast('Usuario "' + nombreUsuario + '" eliminado ✓');
    logAction('ELIMINAR', 'usuario', nombreUsuario);
  };

  const onError = (err) => {
    // Si Firebase falla, restaurar el usuario localmente
    showToast('Error Firebase: ' + (err?.message || err?.code || String(err)));
    console.error('Error al eliminar usuario:', err);
  };

  if (fbConnected && fbRef) {
    // Guardar usuarios y personas juntos en una sola actualización atómica,
    // para que no haya una ventana en la que solo se haya borrado uno de
    // los dos y una recarga a mitad de camino pueda resucitar el fantasma.
    fbRef.update({ usuarios: data.usuarios, personas: data.personas || [] })
      .then(onSuccess)
      .catch(err => {
        console.error('Intento 1 fallido:', err);
        // Intento 2: usar update con null para ese nodo
        const update = {};
        update['usuarios/' + uid] = null;
        fbRef.root ? fbRef.root.update(update).then(onSuccess).catch(onError)
                   : onError(err);
      });
  } else {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch(e) { console.warn('No se pudo guardar en localStorage:', e); }
    onSuccess();
  }
}

function openModalUsuario(uid) {
  const u = uid ? (data.usuarios?.[uid]||{}) : {};
  const asignadas = Array.isArray(u.empresas) ? u.empresas : [];
  const empresasOpts = (data.empresas||[]).map(emp=>`
    <label style="display:flex;align-items:center;gap:10px;font-size:13px;cursor:pointer;padding:8px 4px;border-bottom:1px solid var(--border);">
      <input type="checkbox" value="${esc(emp)}" ${asignadas.includes(emp)?'checked':''} style="width:16px;height:16px;cursor:pointer;">
      <span>${esc(emp)}</span>
    </label>`).join('');
  const body = `
    <div class="form-row">
      <div class="form-group"><label>Nombre</label>
        <input id="f-user-nombre" value="${esc(u.nombre||'')}" placeholder="Nombre completo">
      </div>
      <div class="form-group"><label>Cargo / Puesto</label>
        <input id="f-user-cargo" value="${esc(u.cargo||'')}" placeholder="Ej. Director, Gestor...">
      </div>
    </div>
    <div class="form-group"><label>Email ${uid?'':'*'}</label>
      <input id="f-user-email" type="email" autocomplete="off" value="${esc(u.email||'')}" placeholder="usuario@empresa.com" ${uid?'disabled style="opacity:0.7;background:var(--bg);"':''}>
    </div>
    <div class="form-group"><label>${uid?'Nueva contraseña (vacío = no cambiar)':'Contraseña *'}</label>
      <input id="f-user-password" type="password" placeholder="••••••••">
    </div>
    <div class="form-group"><label>Nivel de acceso</label>
      <select id="f-user-rol">
        <option value="viewer" ${(!u.rol||u.rol==='viewer')?'selected':''}>👁 Viewer — solo lectura</option>
        <option value="editor" ${u.rol==='editor'?'selected':''}>✏️ Editor — crea proyectos y tareas</option>
        <option value="admin"  ${u.rol==='admin'?'selected':''}>👑 Admin — acceso total</option>
      </select>
    </div>
    <div class="form-group" id="f-empresas-section">
      <label>Empresas con acceso</label>
      <p style="font-size:12px;color:var(--muted);margin:0 0 8px;">Solo ve información de las empresas seleccionadas. Los Admins ven todo.</p>
      <div style="border:1px solid var(--border);border-radius:var(--r);max-height:220px;overflow-y:auto;" id="f-user-empresas-list">
        ${empresasOpts}
      </div>
    </div>
    ${uid?`<div style="text-align:right;margin-top:8px;"><button onclick="deleteUsuario('${uid}')" style="font-size:12px;color:var(--danger);background:none;border:none;cursor:pointer;"><i class='ti ti-trash'></i> Eliminar usuario</button></div>`:''}`;

  openModalCustom(uid?'Editar usuario':'Nuevo usuario', body);

  _modalCustomCallback = async () => {
    const email = document.getElementById('f-user-email')?.value?.trim();
    const pass  = document.getElementById('f-user-password')?.value;
    const rol   = document.getElementById('f-user-rol')?.value;
    const emps  = rol==='admin' ? [] : Array.from(document.querySelectorAll('#f-user-empresas-list input:checked')).map(cb=>cb.value);
    if (!uid && (!email||!pass)) { showToast('Email y contraseña son obligatorios'); return; }
    const nombre = document.getElementById('f-user-nombre')?.value?.trim()||'';
    try {
      if (!uid) {
        // Crear segunda instancia de Firebase para no perder sesión del Admin
        const secondApp = firebase.initializeApp(FIREBASE_CONFIG, 'secondApp_' + Date.now());
        const secondAuth = secondApp.auth();
        let newUid;
        try {
          const cred = await secondAuth.createUserWithEmailAndPassword(email, pass);
          newUid = cred.user.uid;
          await secondAuth.signOut();
        } finally {
          await secondApp.delete();
        }
        if (!data.usuarios) data.usuarios={};
        const cargo = document.getElementById('f-user-cargo')?.value?.trim()||'';
        data.usuarios[newUid] = {email, nombre, cargo, rol, empresas:emps};
        logAction('CREAR','usuario',`${email} (${rol})`);
      } else {
        if (!data.usuarios) data.usuarios={};
        const cargo = document.getElementById('f-user-cargo')?.value?.trim()||'';
        data.usuarios[uid] = {email:u.email, nombre, cargo, rol, empresas:emps};
        logAction('EDITAR','usuario',`${u.email} → ${rol}`);
      }
      if (fbConnected && fbRef) { fbRef.child('usuarios').set(data.usuarios); } else { saveData(); }
      closeModal(); renderUsuariosConfig();
      showToast(uid?'Usuario actualizado':'Usuario creado');
    } catch(err) { showToast('Error: '+(err.message||err.code)); }
  };

  setTimeout(()=>{
    const sr=document.getElementById('f-user-rol');
    const se=document.getElementById('f-empresas-section');
    const toggle=()=>{ if(sr&&se) se.style.opacity=sr.value==='admin'?'0.4':'1'; };
    toggle(); sr?.addEventListener('change',toggle);
  },100);
}

function deleteUsuario(uid) {
  if (!confirm('¿Eliminar este usuario?')) return;
  eliminarUsuario(uid);
}

/* ═══════════════════════════════════════════════════
   DRIVE EN CONFIGURACIÓN
   ═══════════════════════════════════════════════════ */

function renderDriveLinks() {
  const container = document.getElementById('drive-links-list');
  if (!container) return;
  const driveLinks = data.driveLinks || {};
  container.innerHTML = (data.empresas||[]).map(emp => {
    const url = driveLinks[emp]||'';
    return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
      <span style="min-width:180px;font-size:13px;font-weight:500;">${esc(emp)}</span>
      <input type="text" class="drive-link-input" data-empresa="${esc(emp)}" value="${esc(url)}" placeholder="https://drive.google.com/drive/folders/..." style="flex:1;font-size:12px;" ${can('canConfig')?'':'disabled'}>
      ${can('canConfig')?`<button class="btn-sm btn-drive-save" data-empresa="${esc(emp)}"><i class="ti ti-check"></i></button>`:''}
    </div>`;
  }).join('');
  container.querySelectorAll('.btn-drive-save').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const emp = btn.dataset.empresa;
      const url = container.querySelector(`.drive-link-input[data-empresa="${emp}"]`)?.value?.trim()||'';
      if (!data.driveLinks) data.driveLinks={};
      data.driveLinks[emp]=url;
      saveData(); showToast('Link Drive actualizado');
      logAction('EDITAR','Drive',emp);
    });
  });
}

/* ─── Manuales / Procesos — 3 espacios fijos (Configuración) ──── */
function renderDocSlots(tipo) {
  // tipo: 'manuales' | 'procesos'
  const container = document.getElementById(tipo + '-list');
  if (!container) return;
  const items = data[tipo] || [];
  const singular = tipo === 'manuales' ? 'Manual' : 'Proceso';
  let html = '';
  for (let i = 0; i < 3; i++) {
    const it = items[i] || {};
    html += `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
      <span style="min-width:70px;font-size:13px;font-weight:500;">${singular} ${i + 1}</span>
      <input type="text" class="doc-slot-titulo" data-tipo="${tipo}" data-idx="${i}" value="${esc(it.titulo || '')}" placeholder="Título…" style="flex:1;min-width:140px;font-size:12px;" ${can('canConfig') ? '' : 'disabled'}>
      <input type="text" class="doc-slot-url" data-tipo="${tipo}" data-idx="${i}" value="${esc(it.url || '')}" placeholder="https://… (enlace de Google Drive u otro)" style="flex:2;min-width:180px;font-size:12px;" ${can('canConfig') ? '' : 'disabled'}>
      ${can('canConfig') ? `<button class="btn-sm btn-doc-slot-save" data-tipo="${tipo}" data-idx="${i}"><i class="ti ti-check" aria-hidden="true"></i></button>` : ''}
    </div>`;
  }
  container.innerHTML = html;
  container.querySelectorAll('.btn-doc-slot-save').forEach(btn => {
    btn.addEventListener('click', () => {
      const tipo2 = btn.dataset.tipo;
      const idx = +btn.dataset.idx;
      const titulo = container.querySelector(`.doc-slot-titulo[data-tipo="${tipo2}"][data-idx="${idx}"]`)?.value?.trim() || '';
      let url = container.querySelector(`.doc-slot-url[data-tipo="${tipo2}"][data-idx="${idx}"]`)?.value?.trim() || '';
      if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
      if (!data[tipo2]) data[tipo2] = [];
      if (!titulo && !url) {
        data[tipo2][idx] = null; // vaciar el espacio
      } else {
        data[tipo2][idx] = { titulo, url };
      }
      saveData();
      logAction('EDITAR', tipo2 === 'manuales' ? 'Manual' : 'Proceso', `${tipo2} ${idx + 1}`);
      showToast('Guardado');
    });
  });
}

function renderManualesProcesos() {
  renderDocSlots('manuales');
  renderDocSlots('procesos');
}

/* ─── Tutoriales y Procesos — vista pública ──────────────────── */
function renderDocsGrid(tipo, gridId) {
  const grid = document.getElementById(gridId);
  if (!grid) return;
  const items = (data[tipo] || []).filter(it => it && it.titulo && it.url);
  if (!items.length) {
    grid.innerHTML = `<p style="color:var(--muted);font-size:14px;">No hay ${tipo === 'manuales' ? 'manuales' : 'procesos'} disponibles todavía.</p>`;
    return;
  }
  grid.innerHTML = items.map(it => `
    <div onclick="window.open('${esc(it.url)}','_blank')" style="background:var(--surface);border:1px solid var(--border);border-radius:var(--r);padding:20px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;" onmouseover="this.style.borderColor='#4C45A5'" onmouseout="this.style.borderColor='var(--border)'">
      <i class="ti ${tipo === 'manuales' ? 'ti-book' : 'ti-list-check'}" style="font-size:32px;color:var(--purple);" aria-hidden="true"></i>
      <p style="font-size:13px;font-weight:500;color:var(--text);margin:0;">${esc(it.titulo)}</p>
      <p style="font-size:12px;color:var(--purple);margin:0;"><i class="ti ti-external-link" style="font-size:11px;" aria-hidden="true"></i> Abrir documento</p>
    </div>`).join('');
}

function renderTutoriales() {
  renderDocsGrid('manuales', 'tutoriales-manuales-grid');
  renderDocsGrid('procesos', 'tutoriales-procesos-grid');
}


/* ─── Documentación / Drive ─────────────────────── */
function renderDocumentacion() {
  const grid = document.getElementById('drive-cards-grid');
  if (!grid) return;
  const driveLinks = data.driveLinks || {};
  // Admin siempre ve todas las empresas
  const empresas = currentRole === 'admin' ? (data.empresas || []) : getUserEmpresas();
  console.log('renderDocumentacion - rol:', currentRole, 'empresas:', empresas.length, 'driveLinks:', Object.keys(driveLinks));
  const conLink  = empresas.filter(e=>driveLinks[e]);
  const sinLink  = empresas.filter(e=>!driveLinks[e]);
  let html = '';
  conLink.forEach(emp=>{
    const url=driveLinks[emp];
    html+=`<div onclick="window.open('${esc(url)}','_blank')" style="background:var(--surface);border:1px solid var(--border);border-radius:var(--r);padding:20px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;" onmouseover="this.style.borderColor='#4C45A5'" onmouseout="this.style.borderColor='var(--border)'">
      <i class="ti ti-brand-google-drive" style="font-size:32px;color:#1a73e8;" aria-hidden="true"></i>
      <p style="font-size:13px;font-weight:500;color:var(--text);margin:0;">${esc(emp)}</p>
      <p style="font-size:12px;color:var(--purple);margin:0;"><i class="ti ti-external-link" style="font-size:11px;" aria-hidden="true"></i> Abrir en Drive</p>
    </div>`;
  });
  if (currentRole==='admin') {
    sinLink.forEach(emp=>{
      html+=`<div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--r);padding:20px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;opacity:0.4;">
        <i class="ti ti-folder-off" style="font-size:32px;color:var(--muted);" aria-hidden="true"></i>
        <p style="font-size:13px;font-weight:500;color:var(--text);margin:0;">${esc(emp)}</p>
        <p style="font-size:12px;color:var(--muted);margin:0;">Sin carpeta configurada</p>
      </div>`;
    });
  }
  if (!html) html='<p style="color:var(--muted);font-size:14px;">No hay carpetas de Drive configuradas. El administrador puede añadirlas desde Configuración.</p>';
  grid.innerHTML = html;
  grid.style.display = 'grid';
  grid.style.gridTemplateColumns = 'repeat(auto-fill,minmax(160px,1fr))';
  grid.style.gap = '16px';
}

/* ═══════════════════════════════════════════════════
   DRIVE EN DASHBOARD
   ═══════════════════════════════════════════════════ */

function renderDriveDashboard() {
  const section = document.getElementById('drive-dashboard-section');
  const grid    = document.getElementById('drive-dashboard-grid');
  if (!section||!grid) return;
  const driveLinks = data.driveLinks||{};
  const empresas = getUserEmpresas();
  const conLink  = empresas.filter(e=>driveLinks[e]);
  const sinLink  = empresas.filter(e=>!driveLinks[e]);
  section.style.display = empresas.length ? '' : 'none';
  let html = '';
  conLink.forEach(emp=>{
    const url = driveLinks[emp];
    html+=`<div onclick="window.open('${esc(url)}','_blank')" style="background:var(--surface);border:0.5px solid var(--border);border-radius:var(--r);padding:12px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;" onmouseover="this.style.borderColor='#4C45A5'" onmouseout="this.style.borderColor='var(--border)'">
      <i class="ti ti-brand-google-drive" style="font-size:26px;color:#1a73e8;" aria-hidden="true"></i>
      <p style="font-size:11px;font-weight:500;color:var(--text);margin:0;">${esc(emp)}</p>
      <p style="font-size:10px;color:var(--purple);margin:0;"><i class="ti ti-external-link" style="font-size:10px;" aria-hidden="true"></i> Abrir</p>
    </div>`;
  });
  if (currentRole==='admin') {
    sinLink.forEach(emp=>{
      html+=`<div style="background:var(--surface);border:0.5px solid var(--border);border-radius:var(--r);padding:12px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;opacity:0.4;">
        <i class="ti ti-folder-off" style="font-size:26px;color:var(--muted);" aria-hidden="true"></i>
        <p style="font-size:11px;font-weight:500;color:var(--text);margin:0;">${esc(emp)}</p>
        <p style="font-size:10px;color:var(--muted);margin:0;">Sin configurar</p>
      </div>`;
    });
  }
  grid.innerHTML = html;
}

/* ═══════════════════════════════════════════════════
   FILTROS POR EMPRESA EN RENDERS
   ═══════════════════════════════════════════════════ */

function syncEmpresaFilters() {
  const empresasVisibles = getUserEmpresas();
  // Rellenar todos los selectores de empresa
  ['filter-empresa-dash','filter-empresa','filt-e-empresa','filt-p-empresa','filt-t-empresa'].forEach(id=>{
    const sel=document.getElementById(id);
    if(!sel) return;
    const cur=sel.value;
    sel.innerHTML='<option value="">Todas las empresas</option>'+
      empresasVisibles.map(e=>`<option value="${esc(e)}"${cur===e?' selected':''}>${esc(e)}</option>`).join('');
  });
  // Rellenar TODOS los selectores de responsable con los usuarios actuales
  const nombresUsuarios = getUsuariosNombres();
  const optsResp = '<option value="">Todos los responsables</option>' +
    nombresUsuarios.map(p=>`<option value="${esc(p)}">${esc(p)}</option>`).join('');
  ['filter-resp-dash','filter-empresa-resp','filt-e-responsable','filt-p-responsable','filt-t-responsable','okr-filter-resp'].forEach(id=>{
    const sel=document.getElementById(id);
    if(!sel) return;
    const cur=sel.value;
    sel.innerHTML = optsResp;
    // Restaurar valor seleccionado si sigue siendo válido
    if(cur && nombresUsuarios.includes(cur)) sel.value = cur;
  });
}

/* ═══════════════════════════════════════════════════
   AGENDA
   ═══════════════════════════════════════════════════ */

let agendaView='mes', agendaDate=new Date();
const MESES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DIAS_S=['D','L','M','X','J','V','S'];
const DIAS_L=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const VEST_COLOR={'Pendiente':{bg:'#FFF3CD',color:'#856404'},'Confirmada':{bg:'#D1FAE5',color:'#065F46'},'Realizada':{bg:'#DBEAFE',color:'#1E40AF'},'Cancelada':{bg:'#FEE2E2',color:'#991B1B'}};
// Color del evento en la Agenda:
// - Eventos generados desde el CRM (próxima acción de un contacto) → azul, para diferenciarlos
// - Eventos generados desde una Tarea, o eventos normales → color habitual según su estado (naranja para "Pendiente")
function getEventColor(v) {
  if (v && v._crmContactoId) return {bg:'#DBEAFE', color:'#1D4ED8'};
  if (v && v._myaId) return {bg:'#DCFCE7', color:'#15803D'};
  if (v && v._tareaId) return {bg:'#E5E7EB', color:'#374151'};
  return VEST_COLOR[v?.estado] || {bg:'#eee', color:'#333'};
}

function isSameDay(a,b){ return a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate(); }

// ── Filtros de la Agenda ──────────────────────────────────────────────────────
// Editor/Viewer: por defecto solo ven SUS tareas/contactos (asignados a ellos),
//                con filtro de empresa y de tipo (tareas / CRM).
// Admin: ve todo, con filtro de tipo, empresa y empleado asignado.
let agendaFiltroTipo = '';      // '' = todos | 'tarea' | 'crm'
let agendaFiltroEmpresa = '';
let agendaFiltroAsignado = '';  // solo aplica para Admin

function renderAgendaFiltros() {
  const cont = document.getElementById('agenda-filtros');
  if (!cont) return;

  const tipoOpts = `
    <option value="" ${agendaFiltroTipo===''?'selected':''}>Tareas, contactos y M&amp;A</option>
    <option value="tarea" ${agendaFiltroTipo==='tarea'?'selected':''}>Solo tareas</option>
    <option value="crm" ${agendaFiltroTipo==='crm'?'selected':''}>Solo contactos CRM</option>
    <option value="mya" ${agendaFiltroTipo==='mya'?'selected':''}>Solo M&amp;A</option>`;

  const empresaOpts = getUserEmpresas().map(e =>
    `<option value="${esc(e)}" ${agendaFiltroEmpresa===e?'selected':''}>${esc(e)}</option>`).join('');

  let asignadoHTML = '';
  if (currentRole === 'admin') {
    const asignadoOpts = getUsuariosNombres().map(n =>
      `<option value="${esc(n)}" ${agendaFiltroAsignado===n?'selected':''}>${esc(n)}</option>`).join('');
    asignadoHTML = `<select id="agenda-filter-asignado" class="select-sm">
      <option value="">Todos los empleados</option>
      ${asignadoOpts}
    </select>`;
  }

  cont.innerHTML = `
    <i class="ti ti-filter" style="color:var(--muted);font-size:14px;"></i>
    <span style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;">${currentRole==='admin' ? 'Ver de:' : 'Mostrar:'}</span>
    <select id="agenda-filter-tipo" class="select-sm">${tipoOpts}</select>
    <select id="agenda-filter-empresa" class="select-sm">
      <option value="">Todas las empresas</option>
      ${empresaOpts}
    </select>
    ${asignadoHTML}
    <button onclick="limpiarFiltrosAgenda()" style="font-size:11px;color:var(--muted);background:none;border:1px solid var(--border);border-radius:var(--r);cursor:pointer;padding:4px 10px;"><i class="ti ti-x"></i> Limpiar</button>`;

  document.getElementById('agenda-filter-tipo')?.addEventListener('change', e => { agendaFiltroTipo = e.target.value; renderAgenda(); });
  document.getElementById('agenda-filter-empresa')?.addEventListener('change', e => { agendaFiltroEmpresa = e.target.value; renderAgenda(); });
  document.getElementById('agenda-filter-asignado')?.addEventListener('change', e => { agendaFiltroAsignado = e.target.value; renderAgenda(); });
}

function limpiarFiltrosAgenda() {
  agendaFiltroTipo = ''; agendaFiltroEmpresa = ''; agendaFiltroAsignado = '';
  renderAgenda();
}

let agendaListenersBound = false;
function initAgenda(){
  // Activar botón mes por defecto
  document.querySelectorAll('.agenda-view-btn').forEach(b=>{
    const isActive = b.dataset.view === agendaView;
    b.style.background = isActive ? 'var(--purple)' : 'transparent';
    b.style.color = isActive ? '#fff' : 'var(--muted)';
  });
  // Los listeners solo se enlazan una vez: initAgenda() se llama cada vez que se
  // entra en la pestaña Agenda, y volver a añadirlos aquí duplicaba los clics
  // (p. ej. al 3ª visita, "Mes siguiente" avanzaba 3 meses en vez de 1).
  if (agendaListenersBound) return;
  agendaListenersBound = true;
  document.querySelectorAll('.agenda-view-btn').forEach(btn=>{
    btn.addEventListener('click',()=>{
      agendaView=btn.dataset.view;
      document.querySelectorAll('.agenda-view-btn').forEach(b=>{
        b.style.background=b===btn?'var(--purple)':'transparent';
        b.style.color=b===btn?'#fff':'var(--muted)';
      });
      renderAgenda();
    });
  });
  document.getElementById('agenda-prev')?.addEventListener('click',()=>moveAgenda(-1));
  document.getElementById('agenda-next')?.addEventListener('click',()=>moveAgenda(1));
  document.getElementById('agenda-hoy')?.addEventListener('click',()=>{agendaDate=new Date();renderAgenda();});
  document.getElementById('btn-new-evento')?.addEventListener('click',()=>openModalEvento(null));
}

function moveAgenda(dir){
  const d=new Date(agendaDate);
  if(agendaView==='dia') d.setDate(d.getDate()+dir);
  if(agendaView==='semana') d.setDate(d.getDate()+dir*7);
  if(agendaView==='mes') d.setMonth(d.getMonth()+dir);
  agendaDate=d; renderAgenda();
}

function renderAgenda(){
  const el=document.getElementById('agenda-content');
  const per=document.getElementById('agenda-periodo');
  if(!el) return;

  renderAgendaFiltros();

  let visitas = data.eventos || [];

  // Nunca mostrar eventos "colgados": vinculados a una tarea, un contacto
  // CRM o una operación M&A que ya se haya borrado (aunque el borrado no
  // haya limpiado el evento correspondiente, por el motivo que sea).
  {
    const idsTareas = new Set((data.tareas||[]).map(t=>t.id));
    const idsContactos = new Set((data.contactos||[]).map(c=>c.id));
    const idsMya = new Set((data.myaPipeline||[]).map(p=>p.id));
    visitas = visitas.filter(v =>
      (!v._tareaId || idsTareas.has(v._tareaId)) &&
      (!v._crmContactoId || idsContactos.has(v._crmContactoId)) &&
      (!v._myaId || idsMya.has(v._myaId))
    );
  }

  if (currentRole === 'admin') {
    // Admin: ve todo por defecto; el filtro de empleado asignado lo acota si se usa
    if (agendaFiltroAsignado) visitas = visitas.filter(v => v.responsable === agendaFiltroAsignado);
  } else {
    // Editor/Viewer: por defecto solo SUS tareas y contactos (asignados a ellos)
    visitas = visitas.filter(v => v.responsable && v.responsable === currentUserNombre);
  }

  if (agendaFiltroTipo === 'tarea') visitas = visitas.filter(v => !!v._tareaId);
  else if (agendaFiltroTipo === 'crm') visitas = visitas.filter(v => !!v._crmContactoId);
  else if (agendaFiltroTipo === 'mya') visitas = visitas.filter(v => !!v._myaId);

  if (agendaFiltroEmpresa) visitas = visitas.filter(v => v.empresa === agendaFiltroEmpresa);

  if(agendaView==='dia'){
    if(per) per.textContent=`${DIAS_L[agendaDate.getDay()]} ${agendaDate.getDate()} de ${MESES[agendaDate.getMonth()]} ${agendaDate.getFullYear()}`;
    const dvs=visitas.filter(v=>v.fecha&&isSameDay(new Date(v.fecha),agendaDate)).sort((a,b)=>(a.hora||'').localeCompare(b.hora||''));
    el.innerHTML=dvs.length?`<div style="display:flex;flex-direction:column;gap:8px;">${dvs.map(v=>visitaCard(v)).join('')}</div>`:'<div class="empty-state"><i class="ti ti-calendar-off"></i><p>Sin visitas este día</p></div>';
  }

  if(agendaView==='semana'){
    const lun=new Date(agendaDate); lun.setDate(agendaDate.getDate()-((agendaDate.getDay()+6)%7));
    const dom=new Date(lun); dom.setDate(lun.getDate()+6);
    if(per) per.textContent=`${lun.getDate()} ${MESES[lun.getMonth()]} — ${dom.getDate()} ${MESES[dom.getMonth()]} ${dom.getFullYear()}`;
    let html='<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;">';
    for(let i=0;i<7;i++){
      const d=new Date(lun); d.setDate(lun.getDate()+i);
      const hoy=isSameDay(d,new Date());
      const dvs=visitas.filter(v=>v.fecha&&isSameDay(new Date(v.fecha),d)).sort((a,b)=>(a.hora||'').localeCompare(b.hora||''));
      html+=`<div style="background:var(--surface);border:1px solid ${hoy?'var(--purple)':'var(--border)'};border-radius:var(--r);padding:10px;min-height:120px;min-width:0;overflow:hidden;box-sizing:border-box;">
        <p style="font-size:11px;font-weight:500;color:${hoy?'var(--purple)':'var(--muted)'};margin:0 0 8px;">${DIAS_S[d.getDay()]} ${d.getDate()}</p>
        ${dvs.map(v=>{const ec=getEventColor(v);return`<div onclick="openModalEvento('${v.id}')" style="background:${ec.bg};border-radius:4px;padding:4px 6px;margin-bottom:4px;cursor:pointer;max-width:100%;box-sizing:border-box;"><p style="font-size:11px;font-weight:500;color:${ec.color};margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(v.titulo||'Visita')}</p><p style="font-size:10px;color:var(--muted);margin:0;">${esc(v.hora||'')}</p></div>`;}).join('')}
      </div>`;
    }
    el.innerHTML=html+'</div>';
  }

  if(agendaView==='mes'){
    const año=agendaDate.getFullYear(),mes=agendaDate.getMonth();
    if(per) per.textContent=`${MESES[mes]} ${año}`;
    const primer=new Date(año,mes,1);
    const diasMes=new Date(año,mes+1,0).getDate();
    const offset=(primer.getDay()+6)%7;
    let html='<div class="agenda-month-grid" style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-bottom:8px;">'+['L','M','X','J','V','S','D'].map(d=>`<div style="font-size:11px;color:var(--muted);text-align:center;padding:4px 0;">${d}</div>`).join('')+'</div>';
    html+='<div class="agenda-month-grid" style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;">';
    for(let i=0;i<offset;i++) html+='<div></div>';
    for(let d=1;d<=diasMes;d++){
      const fecha=new Date(año,mes,d);
      const hoy=isSameDay(fecha,new Date());
      const dvs=visitas.filter(v=>v.fecha&&isSameDay(new Date(v.fecha),fecha));
      html+=`<div class="agenda-day-cell" style="background:transparent;border:1px solid ${hoy?'var(--purple)':'var(--border)'};border-radius:var(--r);padding:6px;min-height:56px;min-width:0;overflow:hidden;box-sizing:border-box;cursor:pointer;" onclick="agendaDate=new Date(${año},${mes},${d});document.querySelector('[data-view=dia]').click();">
        <p class="agenda-day-num" style="font-size:12px;font-weight:${hoy?600:400};color:${hoy?'var(--purple)':'var(--text)'};margin:0 0 3px;">${d}</p>
        ${dvs.slice(0,3).map(v=>{const ec=getEventColor(v);const vinculado=v._crmContactoId||v._tareaId||v._myaId;return`<div class="agenda-day-chip" onclick="event.stopPropagation();openModalEvento('${v.id}')" style="background:${ec.bg};border-radius:3px;padding:1px 5px;margin-bottom:2px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;box-sizing:border-box;${vinculado?'border-left:2px solid #5B21B6;':''}"><span style="font-size:10px;font-weight:500;color:${ec.color};">${vinculado?'🔗 ':''}${esc(v.titulo||'Evento')}</span></div>`;}).join('')}
        ${dvs.length>3?`<span style="font-size:10px;color:var(--muted);padding-left:2px;">+${dvs.length-3} más</span>`:''}
      </div>`;
    }
    el.innerHTML=html+'</div>';
  }
}

function visitaCard(v){
  const ec=getEventColor(v);
  const proy=v.proyecto?(data.proyectos||[]).find(p=>p.id===v.proyecto):null;
  return `<div class="dash-card" style="cursor:pointer;" onclick="openModalEvento('${v.id}')">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
      <div style="flex:1;">
        <p style="font-size:14px;font-weight:500;color:var(--text);margin:0 0 6px;">${esc(v.titulo||'Visita')}</p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;font-size:12px;color:var(--muted);">
          ${v.hora?`<span><i class="ti ti-clock" aria-hidden="true"></i> ${esc(v.hora)}</span>`:''}
          ${v.empresa?`<span><i class="ti ti-building" aria-hidden="true"></i> ${esc(v.empresa)}</span>`:''}
          ${v.responsable?`<span><i class="ti ti-user" aria-hidden="true"></i> ${esc(v.responsable)}</span>`:''}
          ${proy?`<span><i class="ti ti-clipboard-list" aria-hidden="true"></i> ${esc(proy.nombre)}</span>`:''}
        </div>
        ${v.notas?`<p style="font-size:12px;color:var(--muted);margin:6px 0 0;">${esc(v.notas)}</p>`:''}
      </div>
      <span style="font-size:11px;padding:3px 10px;border-radius:var(--r);background:${ec.bg};color:${ec.color};white-space:nowrap;">${esc(v.estado||'Pendiente')}</span>
    </div>
  </div>`;
}

// Función global para filtrar proyectos por empresa en modal evento
function _filtrarProyectosEvento() {
  const selEmp  = document.getElementById('f-e-empresa');
  const selProy = document.getElementById('f-e-proyecto');
  if (!selEmp || !selProy) return;
  const empSel = selEmp.value;
  const proyFiltrados = empSel
    ? getProyectosVisibles().filter(p => p.empresa === empSel)
    : getProyectosVisibles();
  const curVal = selProy.value;
  selProy.innerHTML = '<option value="">Sin vincular</option>' +
    proyFiltrados.map(p => `<option value="${p.id}" ${curVal===p.id?'selected':''}>${esc(p.nombre)}</option>`).join('');
  if (curVal && !proyFiltrados.find(p=>p.id===curVal)) selProy.value = '';
}

function openModalEvento(id){
  const v=id?(data.eventos||[]).find(x=>x.id===id)||{}:{};
  const emps = getUserEmpresas();

  const body=`
    <div class="form-group"><label>Título *</label>
      <input id="f-e-titulo" value="${esc(v.titulo||'')}" placeholder="Ej. Reunión con cliente" autofocus>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Fecha *</label><input type="date" id="f-e-fecha" value="${esc(v.fecha||'')}"></div>
      <div class="form-group"><label>Hora</label><input type="time" id="f-e-hora" value="${esc(v.hora||'')}"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Empresa</label>
        <select id="f-e-empresa" onchange="_filtrarProyectosEvento()">
          <option value="">— Selecciona empresa —</option>
          ${emps.map(e=>`<option value="${esc(e)}" ${v.empresa===e?'selected':''}>${esc(e)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Responsable</label>
        <select id="f-e-resp">
          <option value="">—</option>
          ${optListUsuarios(v.responsable||'')}
        </select>
      </div>
    </div>
    <div class="form-group"><label>Notas</label><textarea id="f-e-notas">${esc(v.notas||'')}</textarea></div>
    ${v._crmContactoId ? `<div style="margin-top:8px;padding:10px;background:var(--purple-l);border-radius:var(--r);display:flex;align-items:center;gap:8px;">
      <i class="ti ti-users" style="color:var(--purple);"></i>
      <span style="font-size:13px;color:var(--purple);font-weight:500;">Este evento está vinculado a un contacto CRM</span>
      <button onclick="closeModal();switchTab('crm');setTimeout(()=>openModalCRM('${v._crmContactoId}'),100)" style="margin-left:auto;font-size:12px;font-weight:600;color:var(--purple);background:none;border:1px solid var(--purple);border-radius:var(--r);padding:3px 10px;cursor:pointer;">
        Ver contacto →
      </button>
    </div>` : ''}
    ${v._tareaId ? `<div style="margin-top:8px;padding:10px;background:var(--purple-l);border-radius:var(--r);display:flex;align-items:center;gap:8px;">
      <i class="ti ti-checkbox" style="color:var(--purple);"></i>
      <span style="font-size:13px;color:var(--purple);font-weight:500;">Este evento está vinculado a una tarea</span>
      <button onclick="closeModal();switchTab('tareas');setTimeout(()=>openModal('tarea','${v._tareaId}'),100)" style="margin-left:auto;font-size:12px;font-weight:600;color:var(--purple);background:none;border:1px solid var(--purple);border-radius:var(--r);padding:3px 10px;cursor:pointer;">
        Ver tarea →
      </button>
    </div>` : ''}
    ${v._myaId ? `<div style="margin-top:8px;padding:10px;background:#DCFCE7;border-radius:var(--r);display:flex;align-items:center;gap:8px;">
      <i class="ti ti-building-bank" style="color:#15803D;"></i>
      <span style="font-size:13px;color:#15803D;font-weight:500;">Este evento está vinculado a una operación M&amp;A</span>
      <button onclick="closeModal();switchTab('mya');setTimeout(()=>{switchMyASubTab('pipeline');openModalMyAPipeline('${v._myaId}');},100)" style="margin-left:auto;font-size:12px;font-weight:600;color:#15803D;background:none;border:1px solid #15803D;border-radius:var(--r);padding:3px 10px;cursor:pointer;">
        Ver operación →
      </button>
    </div>` : ''}
    ${id?`<div style="text-align:right;margin-top:8px;"><button onclick="deleteEvento('${id}')" style="font-size:12px;color:var(--danger);background:none;border:none;cursor:pointer;"><i class='ti ti-trash'></i> Eliminar evento</button></div>`:''}`;

  openModalCustom(id?'Editar evento':'Nuevo evento', body);
  _modalCustomCallback = () => {
    const titulo = document.getElementById('f-e-titulo')?.value?.trim();
    const fecha  = document.getElementById('f-e-fecha')?.value;
    if (!titulo) { showToast('El título es obligatorio'); return; }
    if (!fecha)  { showToast('La fecha es obligatoria'); return; }
    if (!data.eventos) data.eventos = [];
    const obj = {
      titulo, fecha,
      hora:        document.getElementById('f-e-hora')?.value || '',
      empresa:     document.getElementById('f-e-empresa')?.value || '',
      responsable: document.getElementById('f-e-resp')?.value || '',
      proyecto:    document.getElementById('f-e-proyecto')?.value || '',
      estado:      document.getElementById('f-e-estado')?.value || 'Pendiente',
      notas:       document.getElementById('f-e-notas')?.value || ''
    };
    const eventoId = id || ('ev' + Date.now());
    obj.id = eventoId;
    if (!data.eventos) data.eventos = [];
    if (id) {
      const idx = data.eventos.findIndex(x=>x.id===id);
      if (idx>=0) data.eventos[idx] = {...data.eventos[idx], ...obj};
      else data.eventos.push(obj);
    } else {
      data.eventos.push(obj);
    }
    // Guardar directamente en el nodo de eventos para evitar race conditions
    if (fbConnected && fbRef) {
      fbRef.child('eventos').set(data.eventos, err => {
        if (err) { showToast('Error guardando: ' + err.message); return; }
        logAction(id?'EDITAR':'CREAR','evento',titulo);
        closeModal(); renderAgenda();
        showToast(id ? 'Evento actualizado ✓' : 'Evento creado ✓');
      });
    } else {
      saveData(); closeModal(); renderAgenda();
      showToast(id ? 'Evento actualizado ✓' : 'Evento creado ✓');
    }
  };
}
function deleteEvento(id){
  if (!confirm('¿Eliminar este evento?')) return;
  data.eventos = (data.eventos||[]).filter(v=>v.id!==id);
  if (fbConnected && fbRef) {
    fbRef.child('eventos').set(data.eventos);
  } else { saveData(); }
  closeModal(); renderAgenda();
  logAction('ELIMINAR','evento',id);
}

/* ═══════════════════════════════════════════════════
   OKRs
   ═══════════════════════════════════════════════════ */

const OKR_PERIODOS=['Q1 2026','Q2 2026','Q3 2026','Q4 2026','Anual 2026','Q1 2027','Q2 2027','Q3 2027','Q4 2027','Anual 2027'];

function calcPctTiempo(periodo){
  if(!periodo) return 50;
  const now=new Date(), año=parseInt(periodo.match(/\d{4}/)?.[0])||now.getFullYear();
  let inicio,fin;
  if(periodo.startsWith('Q1')){inicio=new Date(año,0,1);fin=new Date(año,2,31);}
  else if(periodo.startsWith('Q2')){inicio=new Date(año,3,1);fin=new Date(año,5,30);}
  else if(periodo.startsWith('Q3')){inicio=new Date(año,6,1);fin=new Date(año,8,30);}
  else if(periodo.startsWith('Q4')){inicio=new Date(año,9,1);fin=new Date(año,11,31);}
  else{inicio=new Date(año,0,1);fin=new Date(año,11,31);}
  return Math.min(100,Math.max(0,Math.round(((now-inicio)/(fin-inicio))*100)));
}

function calcOKRProgreso(okr){
  const krs=okr.krs||[];
  if(!krs.length) return 0;
  return Math.round(krs.reduce((acc,kr)=>acc+Math.min(100,getKRActual(kr)/(parseFloat(kr.objetivo)||1)*100),0)/krs.length);
}

function calcOKREstado(okr){
  if(okr.estadoManual==='Conseguido') return 'Conseguido';
  if(okr.estadoManual==='Cancelado') return 'Cancelado';
  const p=calcOKRProgreso(okr);
  if(p>=100) return 'Conseguido';
  if(calcPctTiempo(okr.periodo)-p>15) return 'En riesgo';
  return 'En curso';
}

function initOKRFilters(){
  const sp=document.getElementById('okr-filter-periodo');
  const se=document.getElementById('okr-filter-empresa');
  const sr=document.getElementById('okr-filter-resp');
  if(sp){sp.innerHTML='<option value="">Todos los períodos</option>'+OKR_PERIODOS.map(p=>`<option>${p}</option>`).join('');sp.addEventListener('change',renderOKRs);}
  if(se){se.innerHTML='<option value="">Todas las empresas</option>'+(getUserEmpresas()||[]).map(e=>`<option>${esc(e)}</option>`).join('');se.addEventListener('change',renderOKRs);}
  if(sr){sr.innerHTML='<option value="">Todos los responsables</option>'+getUsuariosNombres().map(p=>`<option>${esc(p)}</option>`).join('');sr.addEventListener('change',renderOKRs);}
  document.getElementById('btn-new-okr')?.addEventListener('click',()=>openModalOKR(null));
}

function renderOKRs(){
  const el=document.getElementById('okr-list');
  if(!el) return;
  const fP=document.getElementById('okr-filter-periodo')?.value||'';
  const fE=document.getElementById('okr-filter-empresa')?.value||'';
  const fR=document.getElementById('okr-filter-resp')?.value||'';
  let okrs=(data.okrs||[]);
  if(currentRole!=='admin') okrs=okrs.filter(o=>getUserEmpresas().includes(o.empresa));
  if(fP) okrs=okrs.filter(o=>o.periodo===fP);
  if(fE) okrs=okrs.filter(o=>o.empresa===fE);
  if(fR) okrs=okrs.filter(o=>o.responsable===fR);
  if(!okrs.length){el.innerHTML='<div class="empty-state"><i class="ti ti-target"></i><p>No hay objetivos para este período</p></div>';return;}
  const EC={'En curso':{bg:'#D1FAE5',color:'#065F46'},'En riesgo':{bg:'#FEF3C7',color:'#92400E'},'Conseguido':{bg:'#DBEAFE',color:'#1E40AF'},'Cancelado':{bg:'#F3F4F6',color:'#6B7280'}};
  el.innerHTML=okrs.map(okr=>{
    const p=calcOKRProgreso(okr),est=calcOKREstado(okr),ec=EC[est]||EC['En curso'],pt=calcPctTiempo(okr.periodo);
    return `<div class="dash-card" style="margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding-bottom:12px;border-bottom:1px solid var(--border);margin-bottom:12px;">
        <div style="display:flex;align-items:center;gap:10px;flex:1;">
          <div style="width:38px;height:38px;background:${ec.bg};border-radius:var(--r);display:flex;align-items:center;justify-content:center;">
            <i class="ti ti-target" style="font-size:18px;color:${ec.color};" aria-hidden="true"></i>
          </div>
          <div>
            <p style="font-size:14px;font-weight:500;color:var(--text);margin:0 0 3px;">${esc(okr.titulo||'')}</p>
            <p style="font-size:11px;color:var(--muted);margin:0;">${esc(okr.empresa||'')} · ${esc(okr.responsable||'')} · ${esc(okr.periodo||'')}</p>
          </div>
        </div>
        <div style="text-align:right;">
          <p style="font-size:22px;font-weight:500;color:${ec.color};margin:0;">${p}%</p>
          <span style="font-size:11px;padding:2px 10px;border-radius:var(--r);background:${ec.bg};color:${ec.color};">${est}</span>
        </div>
      </div>
      <div style="margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-bottom:4px;"><span>Tiempo del período</span><span>${pt}%</span></div>
        <div style="height:4px;background:var(--border);border-radius:4px;overflow:hidden;"><div style="height:100%;width:${pt}%;background:var(--muted);border-radius:4px;"></div></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${(okr.krs||[]).map((kr,i)=>{const max=parseFloat(kr.objetivo)||1,act=getKRActual(kr),pct=Math.min(100,Math.round(act/max*100)),bar=pct>=70?'#10B981':pct>=40?'#F59E0B':'#EF4444',autoTag=kr.fuente==='ccpp_real'?' <span title="Vinculado al dato real del CRM" style="color:var(--purple);font-weight:600;"><i class="ti ti-refresh" style="font-size:10px;"></i> auto</span>':'';return`<div><div style="display:flex;justify-content:space-between;margin-bottom:4px;"><p style="font-size:12px;color:var(--text-2);margin:0;flex:1;">KR${i+1} — ${esc(kr.descripcion||'')}${autoTag}</p><p style="font-size:12px;font-weight:500;color:var(--text);margin:0;white-space:nowrap;margin-left:12px;">${esc(String(act))} / ${esc(String(kr.objetivo||'?'))} ${esc(kr.unidad||'')} <span style="color:var(--muted);font-weight:400;">— ${pct}%</span></p></div><div style="height:6px;background:var(--border);border-radius:4px;overflow:hidden;"><div style="height:100%;width:${pct}%;background:${bar};border-radius:4px;"></div></div></div>`;}).join('')}
      </div>
      <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end;">
        <button class="btn-ghost" style="font-size:12px;" onclick="openModalOKR('${okr.id}')"><i class="ti ti-edit" aria-hidden="true"></i> Editar</button>
        <button class="btn-ghost" style="font-size:12px;" onclick="openModalProgreso('${okr.id}')"><i class="ti ti-refresh" aria-hidden="true"></i> Actualizar</button>
      </div>
    </div>`;
  }).join('');
}

// Función global para filtrar proyectos por empresa en modal OKR
function _filtrarProyectosTarea() {
  const selEmp  = document.getElementById('f-t-empresa');
  const selProy = document.getElementById('f-proyecto');
  if (!selEmp || !selProy) return;
  const empSel = selEmp.value;
  const proyFiltrados = empSel
    ? getProyectosVisibles().filter(p => p.empresa === empSel)
    : getProyectosVisibles();
  const curVal = selProy.value;
  selProy.innerHTML = '<option value="">— Sin proyecto —</option>' +
    proyFiltrados.map(p => `<option value="${p.id}" ${curVal===p.id?'selected':''}>${esc(p.nombre)}</option>`).join('');
  if (curVal && !proyFiltrados.find(p=>p.id===curVal)) selProy.value = '';
}

function _filtrarProyectosOKR() {
  const selEmp  = document.getElementById('f-okr-empresa');
  const selProy = document.getElementById('f-okr-proyecto');
  if (!selEmp || !selProy) return;
  const empSel = selEmp.value;
  const proyFiltrados = empSel
    ? getProyectosVisibles().filter(p => p.empresa === empSel)
    : getProyectosVisibles();
  const curVal = selProy.value;
  selProy.innerHTML = '<option value="">Sin vincular</option>' +
    proyFiltrados.map(p => `<option value="${p.id}" ${curVal===p.id?'selected':''}>${esc(p.nombre)}</option>`).join('');
  if (curVal && !proyFiltrados.find(p=>p.id===curVal)) selProy.value = '';
}

// Función global para filtrar estrategias por empresa en modal proyecto
function _filtrarEstrategiasProyecto() {
  const selEmp = document.getElementById('f-empresa');
  const selEst = document.getElementById('f-estrategia');
  if (!selEmp || !selEst) return;
  const empSel = selEmp.value;
  const estFiltradas = empSel
    ? data.estrategias.filter(e => e.nombre && e.empresa === empSel)
    : data.estrategias.filter(e => e.nombre);
  const curVal = selEst.value;
  selEst.innerHTML = '<option value="">Sin estrategia</option>' +
    estFiltradas.map(e => `<option value="${e.id}" ${curVal===e.id?'selected':''}>${esc(e.nombre)}</option>`).join('');
  if (curVal && !estFiltradas.find(e=>e.id===curVal)) selEst.value = '';
}


function openModalOKR(id){
  const okr=id?(data.okrs||[]).find(o=>o.id===id)||{}:{};
  const krs=okr.krs||[{descripcion:'',objetivo:'',actual:'0',unidad:''}];
  const krsHTML=krs.map((kr,i)=>{
    const esAuto = kr.fuente==='ccpp_real';
    const act = esAuto ? getComunidadesCaptadasReal() : (parseFloat(kr.actual)||0);
    const obj = parseFloat(kr.objetivo)||0;
    const pct = obj > 0 ? Math.min(100, Math.round(act/obj*100)) : 0;
    const barColor = pct>=70?'#10B981':pct>=40?'#F59E0B':'#EF4444';
    return `<div class="kr-row" style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r);padding:12px;margin-bottom:8px;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <p style="font-size:12px;font-weight:600;color:var(--purple);margin:0;">Resultado clave ${i+1}</p>
      <button type="button" onclick="this.closest('.kr-row').remove()" style="background:none;border:none;cursor:pointer;color:var(--muted);font-size:14px;"><i class='ti ti-x'></i></button>
    </div>
    <div class="form-group"><input placeholder="¿Qué resultado medible quieres conseguir?" value="${esc(kr.descripcion||'')}" class="kr-desc" style="font-size:13px;"></div>
    <div class="form-group">
      <label>Fuente del dato</label>
      <select class="kr-fuente" onchange="toggleKRFuente(this)">
        <option value="" ${!esAuto?'selected':''}>Manual (lo actualizo yo)</option>
        <option value="ccpp_real" ${esAuto?'selected':''}>Automático — Comunidades captadas reales (CRM)</option>
      </select>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Valor objetivo</label><input type="number" class="kr-obj" value="${esc(String(kr.objetivo||''))}" placeholder="100" style="font-size:12px;" oninput="updateKRProgress(this)"></div>
      <div class="form-group kr-act-wrap" style="${esAuto?'display:none;':''}"><label>Valor actual</label><input type="number" class="kr-act" value="${esc(String(kr.actual||'0'))}" placeholder="0" style="font-size:12px;font-weight:600;color:var(--purple);" oninput="updateKRProgress(this)"></div>
      <div class="form-group kr-act-auto-wrap" style="${esAuto?'':'display:none;'}"><label>Valor actual</label><div style="font-size:12px;font-weight:600;color:var(--purple);padding:7px 0;"><i class="ti ti-refresh" style="font-size:11px;"></i> ${fmtNum(act)} (real, en vivo)</div></div>
      <div class="form-group"><label>Unidad</label><input class="kr-uni" value="${esc(kr.unidad||(esAuto?'comunidades':''))}" placeholder="€, %, captaciones..." style="font-size:12px;"></div>
    </div>
    <div class="form-group" style="margin-bottom:4px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <label style="margin:0;">Progreso</label>
        <span class="kr-pct-label" style="font-size:12px;font-weight:600;color:${barColor};">${pct}%</span>
      </div>
      <div style="height:8px;background:var(--border);border-radius:4px;overflow:hidden;">
        <div class="kr-pct-bar" style="height:100%;width:${pct}%;background:${barColor};border-radius:4px;transition:width 0.3s;"></div>
      </div>
    </div>
    <div class="form-group"><label>Fecha límite del KR</label><input type="date" class="kr-fecha" value="${esc(kr.fecha||'')}" style="font-size:12px;"></div>
  </div>`;
  }).join('');
  const proyectosOKR = getProyectosVisibles();
  const proyOptsOKR = proyectosOKR.map(p=>`<option value="${p.id}" ${okr.proyecto===p.id?'selected':''} data-empresa="${esc(p.empresa||'')}">${esc(p.nombre)}</option>`).join('');

  const body=`
    <div class="form-group"><label>Título *</label><input id="f-okr-titulo" value="${esc(okr.titulo||'')}" placeholder="Objetivo principal" autofocus></div>
    <div class="form-row">
      <div class="form-group"><label>Empresa</label><select id="f-okr-empresa" onchange="_filtrarProyectosOKR()"><option value="">—</option>${optList(getUserEmpresas(),okr.empresa||'')}</select></div>
      <div class="form-group"><label>Responsable</label><select id="f-okr-resp"><option value="">—</option>${optListUsuarios(okr.responsable||'')}</select></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Período</label><select id="f-okr-periodo">${OKR_PERIODOS.map(p=>`<option ${okr.periodo===p?'selected':''}>${p}</option>`).join('')}</select></div>
      <div class="form-group"><label>Estado manual</label><select id="f-okr-estado"><option value="">Automático</option>${['Conseguido','Cancelado'].map(e=>`<option ${okr.estadoManual===e?'selected':''}>${e}</option>`).join('')}</select></div>
    </div>
    <div class="form-group"><label>Proyecto vinculado</label>
      <select id="f-okr-proyecto"><option value="">Sin vincular</option>${proyOptsOKR}</select>
    </div>
    <div id="krs-container">${krsHTML}</div>
    <button type="button" onclick="addKRRow()" style="font-size:12px;color:var(--purple);background:none;border:none;cursor:pointer;"><i class='ti ti-plus'></i> Añadir KR</button>
    ${id?`<div style="text-align:right;margin-top:8px;"><button onclick="deleteOKR('${id}')" style="font-size:12px;color:var(--danger);background:none;border:none;cursor:pointer;"><i class='ti ti-trash'></i> Eliminar</button></div>`:''}`;
  openModalCustom(id?'Editar objetivo':'Nuevo objetivo',body);

  // No necesita setTimeout - el filtro es inline via onchange
  _modalCustomCallback=()=>{
    const titulo=document.getElementById('f-okr-titulo')?.value?.trim();
    if(!titulo){showToast('El título es obligatorio');return;}
    const krsData=Array.from(document.querySelectorAll('.kr-row')).map(row=>({descripcion:row.querySelector('.kr-desc')?.value?.trim()||'',objetivo:row.querySelector('.kr-obj')?.value||'100',actual:row.querySelector('.kr-act')?.value||'0',fuente:row.querySelector('.kr-fuente')?.value||'',unidad:row.querySelector('.kr-uni')?.value?.trim()||'',fecha:row.querySelector('.kr-fecha')?.value||''})).filter(k=>k.descripcion);
    const obj={titulo,empresa:document.getElementById('f-okr-empresa')?.value||'',responsable:document.getElementById('f-okr-resp')?.value||'',periodo:document.getElementById('f-okr-periodo')?.value||'',estadoManual:document.getElementById('f-okr-estado')?.value||'',proyecto:document.getElementById('f-okr-proyecto')?.value||'',krs:krsData};
    if(!data.okrs) data.okrs=[];
    const okrId = id || ('okr'+Date.now());
    obj.id = okrId;
    if(id){
      const idx=data.okrs.findIndex(o=>o.id===id);
      if(idx>=0) data.okrs[idx]={...data.okrs[idx],...obj};
      else data.okrs.push(obj);
    } else {
      data.okrs.push(obj);
    }
    // Guardar directamente en el nodo de okrs
    if (fbConnected && fbRef) {
      fbRef.child('okrs').set(data.okrs, err => {
        if (err) { showToast('Error guardando: ' + err.message); return; }
        logAction(id?'EDITAR':'CREAR','OKR',titulo);
        closeModal(); renderOKRs();
        showToast(id ? 'OKR actualizado ✓' : 'OKR creado ✓');
      });
    } else {
      saveData(); closeModal(); renderOKRs();
      showToast(id ? 'OKR actualizado ✓' : 'OKR creado ✓');
    }
  };
}

function toggleKRFuente(sel){
  const row = sel.closest('.kr-row');
  if(!row) return;
  const esAuto = sel.value === 'ccpp_real';
  const manualWrap = row.querySelector('.kr-act-wrap');
  const autoWrap = row.querySelector('.kr-act-auto-wrap');
  if(manualWrap) manualWrap.style.display = esAuto ? 'none' : '';
  if(autoWrap){
    if(esAuto){
      autoWrap.style.display = '';
      const valEl = autoWrap.querySelector('div');
      if(valEl) valEl.innerHTML = '<i class="ti ti-refresh" style="font-size:11px;"></i> ' + fmtNum(getComunidadesCaptadasReal()) + ' (real, en vivo)';
    } else {
      autoWrap.style.display = 'none';
    }
  }
  const uniEl = row.querySelector('.kr-uni');
  if(esAuto && uniEl && !uniEl.value) uniEl.value = 'comunidades';
}

function addKRRow(){
  const c=document.getElementById('krs-container');
  if(!c) return;
  const i=c.querySelectorAll('.kr-row').length;
  const div=document.createElement('div');
  div.className='kr-row';
  div.style.cssText='background:var(--bg);border:1px solid var(--border);border-radius:var(--r);padding:10px;margin-bottom:8px;';
  div.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><p style="font-size:12px;font-weight:600;color:var(--purple);margin:0;">Resultado clave ${i+1}</p><button type="button" onclick="this.closest('.kr-row').remove()" style="background:none;border:none;cursor:pointer;color:var(--muted);font-size:14px;"><i class='ti ti-x'></i></button></div><div class="form-group"><input placeholder="¿Qué resultado medible quieres conseguir?" class="kr-desc" style="font-size:13px;"></div><div class="form-group"><label>Fuente del dato</label><select class="kr-fuente" onchange="toggleKRFuente(this)"><option value="" selected>Manual (lo actualizo yo)</option><option value="ccpp_real">Automático — Comunidades captadas reales (CRM)</option></select></div><div class="form-row"><div class="form-group"><label>Valor objetivo</label><input type="number" class="kr-obj" placeholder="100" style="font-size:12px;"></div><div class="form-group kr-act-wrap"><label>Valor actual</label><input type="number" class="kr-act" placeholder="0" style="font-size:12px;font-weight:600;color:var(--purple);"></div><div class="form-group kr-act-auto-wrap" style="display:none;"><label>Valor actual</label><div style="font-size:12px;font-weight:600;color:var(--purple);padding:7px 0;"></div></div><div class="form-group"><label>Unidad</label><input class="kr-uni" placeholder="€, %, clientes..." style="font-size:12px;"></div></div><div class="form-group"><label>Fecha límite del KR</label><input type="date" class="kr-fecha" style="font-size:12px;"></div>`;
  c.appendChild(div);
}

function openModalProgreso(id){
  const okr=(data.okrs||[]).find(o=>o.id===id);
  if(!okr) return;

  // Usar IDs únicos con el id del OKR para evitar colisiones con otros modales
  const krsHtml = (okr.krs||[]).map((kr,i) => {
    const esAuto = kr.fuente === 'ccpp_real';
    const act = getKRActual(kr);
    const pct = kr.objetivo>0 ? Math.min(100,Math.round(act/(parseFloat(kr.objetivo)||1)*100)) : 0;
    const barColor = pct>=70?'#10B981':pct>=40?'#F59E0B':'#EF4444';
    const inputHtml = esAuto
      ? `<div style="width:100px;font-size:15px;font-weight:700;color:var(--purple);text-align:center;"><i class="ti ti-refresh" style="font-size:12px;"></i> ${fmtNum(act)}</div>`
      : `<input type="number" id="prog-kr-${i}"
          value="${act}"
          style="width:100px;font-size:15px;font-weight:700;color:var(--purple);text-align:center;"
          oninput="(()=>{
            const v=parseFloat(this.value)||0;
            const obj=${parseFloat(kr.objetivo)||1};
            const p=Math.min(100,Math.round(v/obj*100));
            const c=p>=70?'#10B981':p>=40?'#F59E0B':'#EF4444';
            document.getElementById('prog-bar-${i}').style.width=p+'%';
            document.getElementById('prog-bar-${i}').style.background=c;
            document.getElementById('prog-pct-${i}').textContent=p+'%';
            document.getElementById('prog-pct-${i}').style.color=c;
          })()">`;
    return `<div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r);padding:12px;margin-bottom:10px;">
      <label style="font-size:12px;font-weight:600;color:var(--text);display:block;margin-bottom:8px;">KR${i+1} — ${esc(kr.descripcion)}${esAuto?' <span style="color:var(--purple);font-weight:600;">(automático, dato real del CRM)</span>':''}</label>
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
        ${inputHtml}
        <span style="font-size:13px;color:var(--muted);">/ ${esc(String(kr.objetivo||'?'))} ${esc(kr.unidad||'')}</span>
        <span id="prog-pct-${i}" style="font-size:13px;font-weight:700;color:${barColor};margin-left:auto;">${pct}%</span>
      </div>
      <div style="height:8px;background:var(--border);border-radius:4px;overflow:hidden;">
        <div id="prog-bar-${i}" style="height:100%;width:${pct}%;background:${barColor};border-radius:4px;transition:width 0.2s;"></div>
      </div>
    </div>`;
  }).join('');

  const body = `<p style="font-size:13px;color:var(--muted);margin:0 0 12px;">Introduce el valor actual de cada resultado clave de <strong>${esc(okr.titulo)}</strong></p>${krsHtml}`;

  _modalCustomCallback = () => {
    // Normalizar por si Firebase devolvió objeto en vez de array
    if (!Array.isArray(data.okrs)) data.okrs = Object.values(data.okrs||{}).filter(Boolean);
    const okrIdx = data.okrs.findIndex(o=>o.id===id);
    if (okrIdx < 0) { showToast('OKR no encontrado (id: '+id+')'); return; }
    // Leer valores actualizados por ID único garantizado
    const krsActualizados = (data.okrs[okrIdx].krs||[]).map((kr,i) => {
      if (kr.fuente === 'ccpp_real') return kr; // se recalcula en vivo, no se guarda a mano
      const inputEl = document.getElementById('prog-kr-'+i);
      const newVal = inputEl ? inputEl.value : (kr.actual||'0');
      return { ...kr, actual: newVal };
    });
    data.okrs[okrIdx] = { ...data.okrs[okrIdx], krs: krsActualizados };
    if (fbConnected && fbRef) {
      fbRef.child('okrs').set(data.okrs, err => {
        if (err) { showToast('Error Firebase: '+err.message); return; }
        logAction('ACTUALIZAR','OKR',data.okrs[okrIdx].titulo);
        closeModal(); renderOKRs();
        showToast('Progreso actualizado ✓');
      });
    } else {
      saveData(); closeModal(); renderOKRs();
      showToast('Progreso actualizado ✓');
    }
  };

  openModalCustom('Actualizar progreso', body);
}

function deleteOKR(id){
  if(!confirm('¿Eliminar objetivo?'))return;
  data.okrs=(data.okrs||[]).filter(o=>o.id!==id);
  if(fbConnected&&fbRef){ fbRef.child('okrs').set(data.okrs); } else { saveData(); }
  closeModal(); renderOKRs();
}

/* ═══════════════════════════════════════════════════
   HISTORIAL
   ═══════════════════════════════════════════════════ */

function renderHistorial(){
  const el=document.getElementById('historial-list');
  if(!el) return;
  const traz=data.trazabilidad||{};
  const entries=Object.entries(traz).map(([ts,v])=>({ts:parseInt(ts),...v})).sort((a,b)=>b.ts-a.ts).slice(0,100);
  if(!entries.length){el.innerHTML='<div class="empty-state"><i class="ti ti-history"></i><p>No hay actividad registrada aún</p></div>';return;}
  const IC={CREAR:'ti-plus',EDITAR:'ti-edit',ELIMINAR:'ti-trash',LOGIN:'ti-login',LOGOUT:'ti-logout',ACTUALIZAR:'ti-refresh'};
  const CC={CREAR:'#10B981',EDITAR:'#3B82F6',ELIMINAR:'#EF4444',LOGIN:'#8B5CF6',LOGOUT:'#8B5CF6',ACTUALIZAR:'#F59E0B'};
  el.innerHTML='<div style="display:flex;flex-direction:column;gap:8px;">'+entries.map(e=>{
    const fecha=new Date(e.ts),ic=IC[e.accion]||'ti-activity',cc=CC[e.accion]||'var(--muted)';
    return `<div class="dash-card" style="display:flex;align-items:center;gap:12px;padding:10px 14px;">
      <div style="width:32px;height:32px;border-radius:50%;background:${cc}20;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
        <i class="ti ${ic}" style="font-size:14px;color:${cc};" aria-hidden="true"></i>
      </div>
      <div style="flex:1;">
        <p style="font-size:13px;color:var(--text);margin:0;"><strong style="font-weight:500;">${esc(e.accion||'')}</strong> — ${esc(e.entidad||'')} <span style="color:var(--muted);">${esc(e.detalle||'')}</span></p>
        <p style="font-size:11px;color:var(--muted);margin:2px 0 0;">${esc(e.usuario||'')} · ${fecha.toLocaleDateString('es-ES')} ${fecha.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}</p>
      </div>
      <span style="font-size:11px;padding:2px 8px;border-radius:var(--r);background:${cc}20;color:${cc};">${esc(e.accion||'')}</span>
    </div>`;
  }).join('')+'</div>';
}





/* ═══════════════════════════════════════════════════════════════════════════
   CRM — CONTACTOS COMERCIALES
   ═══════════════════════════════════════════════════════════════════════════ */

const CRM_ETAPAS = ['Pendiente Contacto','Pendiente Respuesta','En Seguimiento','Oferta Enviada','En Proceso de Implantación','Cliente Captado','Descartado'];
const CRM_ORIGENES_LEAD = ['Marketing Online','Puerta Fría','Prescripción otro AAFF','Prescripción Visalia','Campaña de captación específica','Colegio Registradores BCN/Lleida'];

// Categorías copiadas de la pestaña "AAFF VISALIA" del Excel de implantación
// (listas desplegables originales de la columna correspondiente).
const CRM_PROGRAMA_ACTUAL_OPTS = ['CIUDADELA','GESFINCAS','PROPIO','SIN PROGRAMA','FYNKUS','NETFINCAS','FINCAS PLUS'];
const CRM_PROVEEDOR_ACTUAL_OPTS = ['LAE','CONVERSIA','DH ONLINE','BEGALVI','OTRO','NINGUNO','ELLOS','IESA','VARIOS'];
const CRM_ETAPA_COLOR = {
  'Pendiente Contacto':          {bg:'#F3F4F6', color:'#6B7280'},
  'Pendiente Respuesta':         {bg:'#FEF3C7', color:'#D97706'},
  'En Seguimiento':              {bg:'#E0E7FF', color:'#4338CA'},
  'Oferta Enviada':              {bg:'#EDE9FE', color:'#6D28D9'},
  'En Proceso de Implantación':  {bg:'#DBEAFE', color:'#1D4ED8'},
  'Cliente Captado':              {bg:'#D1FAE5', color:'#065F46'},
  'Descartado':                  {bg:'#FEE2E2', color:'#991B1B'},
};

// Packs/servicios que se pueden incluir en una oferta enviada por email a un contacto del CRM.
// Los dos packs de normativa llevan precio y "retorno" (comisión para el AAFF) precargados
// según las condiciones estándar de la colaboración Visalia · Moore Market · Aifink.
const MOORE_MARKET_LOGO_B64 = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAeAB4AAD/4QMKRXhpZgAATU0AKgAAAAgABAE7AAIAAAAWAAABSodpAAQAAAABAAABYJydAAEAAAAqAAAC2OocAAcAAAEMAAAAPgAAAAAc6gAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASm9uYXRhbiBSb21lcm8gbXXDsW96AAAFkAMAAgAAABQAAAKukAQAAgAAABQAAALCkpEAAgAAAAMzNQAAkpIAAgAAAAMzNQAA6hwABwAAAQwAAAGiAAAAABzqAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAyMDI2OjA2OjE3IDE1OjU5OjQ4ADIwMjY6MDY6MTcgMTU6NTk6NDgAAABKAG8AbgBhAHQAYQBuACAAUgBvAG0AZQByAG8AIABtAHUA8QBvAHoAAAD/4QQoaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wLwA8P3hwYWNrZXQgYmVnaW49J++7vycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pg0KPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyI+PHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj48cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0idXVpZDpmYWY1YmRkNS1iYTNkLTExZGEtYWQzMS1kMzNkNzUxODJmMWIiIHhtbG5zOmRjPSJodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLyIvPjxyZGY6RGVzY3JpcHRpb24gcmRmOmFib3V0PSJ1dWlkOmZhZjViZGQ1LWJhM2QtMTFkYS1hZDMxLWQzM2Q3NTE4MmYxYiIgeG1sbnM6eG1wPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvIj48eG1wOkNyZWF0ZURhdGU+MjAyNi0wNi0xN1QxNTo1OTo0OC4zNTQ8L3htcDpDcmVhdGVEYXRlPjwvcmRmOkRlc2NyaXB0aW9uPjxyZGY6RGVzY3JpcHRpb24gcmRmOmFib3V0PSJ1dWlkOmZhZjViZGQ1LWJhM2QtMTFkYS1hZDMxLWQzM2Q3NTE4MmYxYiIgeG1sbnM6ZGM9Imh0dHA6Ly9wdXJsLm9yZy9kYy9lbGVtZW50cy8xLjEvIj48ZGM6Y3JlYXRvcj48cmRmOlNlcSB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiPjxyZGY6bGk+Sm9uYXRhbiBSb21lcm8gbXXDsW96PC9yZGY6bGk+PC9yZGY6U2VxPg0KCQkJPC9kYzpjcmVhdG9yPjwvcmRmOkRlc2NyaXB0aW9uPjwvcmRmOlJERj48L3g6eG1wbWV0YT4NCiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAKICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIAogICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8P3hwYWNrZXQgZW5kPSd3Jz8+/9sAQwAHBQUGBQQHBgUGCAcHCAoRCwoJCQoVDxAMERgVGhkYFRgXGx4nIRsdJR0XGCIuIiUoKSssKxogLzMvKjInKisq/9sAQwEHCAgKCQoUCwsUKhwYHCoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioq/8AAEQgAgQGqAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/aAAwDAQACEQMRAD8A+kaKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAori/iH4rm0Gzhs9PbZd3IJ39406Z+pP8jXj9xcz3UxluZnmkbq8jFifxNephcunXhzt2R4+LzSGHn7NRu/uPpSivmeiur+x/wC/+H/BOP8Atz/p3+P/AAD6Yor5noo/sf8Av/h/wQ/tz/p3+P8AwD6Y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";

const MOORE_MARKET_OFERTA_HEADER_BG_B64 = "data:image/jpeg;base64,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";
const CRM_OFERTA_PACKS = [
  {key:'pack_rgpd_cae',      label:'PACK RGPD + CAE',                                                    defPrecio:'170', defRetorno:'65', esPackNormativa:true},
  {key:'pack_completo_cert', label:'PACK RGPD + CAE + Certificado Digital + Gestor de Notificaciones',    defPrecio:'200', defRetorno:'75', esPackNormativa:true},
  {key:'aifink',             label:'Plataforma Aifink',                       flag:'srv_aifink',       defPrecio:'', defRetorno:''},
  {key:'rgpd',                label:'RGPD (individual)',                     flag:'srv_rgpd',          defPrecio:'', defRetorno:''},
  {key:'cae',                 label:'CAE (individual)',                      flag:'srv_cae',           defPrecio:'', defRetorno:''},
  {key:'certificados',        label:'Certificados y notificaciones (individual)', flag:'srv_certificados', defPrecio:'', defRetorno:''}
];

// Bullets de marketing que se muestran en la tarjeta de precio de cada pack, en el PDF de la oferta.
const CRM_OFERTA_PACK_BULLETS = {
  'PACK RGPD + CAE': ['Adaptación e implantación RGPD obligatoria', 'Plataforma activa de Coordinación CAE', 'Soporte continuo ante incidencias'],
  'PACK RGPD + CAE + Certificado Digital + Gestor de Notificaciones': ['Todo lo incluido en el Pack RGPD + CAE', 'Certificado Digital oficial de la comunidad', 'Gestor Inteligente de Notificaciones Electrónicas']
};

function getCRMVisibles() {
  const todos = data.contactos || [];
  if (currentRole === 'admin') return todos;
  const emps = getUserEmpresas();
  return todos.filter(c => !c.empresa || emps.includes(c.empresa));
}

// Total real de comunidades captadas (cierres "Cliente Captado" del CRM),
// usado para vincular KRs de OKR al dato real en vez de introducirlo a mano.
function getComunidadesCaptadasReal() {
  return getCRMVisibles()
    .filter(c => c.etapa === 'Cliente Captado')
    .reduce((s, c) => s + (parseFloat(c.comunidadesCaptadas) || 0), 0);
}

// Valor "actual" de un KR: si está vinculado al CRM (fuente:'ccpp_real') se calcula
// en tiempo real; si no, es el valor manual guardado.
function getKRActual(kr) {
  return kr.fuente === 'ccpp_real' ? getComunidadesCaptadasReal() : (parseFloat(kr.actual) || 0);
}

// ── RENDER PRINCIPAL ─────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
// LEADS — Base fría de AAFF por contactar, previa al CRM
// ═══════════════════════════════════════════════════════════════════════
const LEADS_ESTADOS = ['Sin contactar', 'Contactado', 'No interesado', 'Descartar no ejerce', 'Pasado a CRM'];
const LEADS_ESTADO_COLOR = {
  'Sin contactar': { bg: '#F1F0F9', color: '#6B6690' },
  'Contactado':    { bg: '#E3EAFB', color: '#3457B2' },
  'No interesado':   { bg: '#F6E7E4', color: '#A85C48' },
  'No interesa':   { bg: '#F6E7E4', color: '#A85C48' }, // compatibilidad con leads antiguos ya guardados con este valor
  'Descartar no ejerce': { bg: '#F1E4E4', color: '#8A3B3B' },
  'Pasado a CRM':  { bg: '#D1FAE5', color: '#0F7A5C' },
};
let leadsFiltro = { zona: '', comercial: '', estado: '', buscar: '' };
let leadsSeleccionados = new Set();

function getLeadsVisibles() {
  return data.leads || [];
}

function limpiarFiltrosLeads() {
  ['leads-filter-zona','leads-filter-comercial','leads-filter-origen','leads-filter-estado','leads-filter-buscar'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  renderLeads();
}

// Estado de ordenación de la tabla de leads
let leadsSortState = { col: null, dir: 1 };

function ordenarLeadsPor(col) {
  if (leadsSortState.col === col) {
    leadsSortState.dir = -leadsSortState.dir;
  } else {
    leadsSortState.col = col;
    leadsSortState.dir = 1;
  }
  renderLeads();
}

function filtrarLeadsPorEstado(estado) {
  const sel = document.getElementById('leads-filter-estado');
  if (sel) sel.value = estado;
  renderLeads();
}

function renderLeadsResumen() {
  const cont = document.getElementById('leads-resumen');
  if (!cont) return;

  const todos = data.leads || [];
  const total = todos.length;

  // Normaliza 'No interesa' (valor antiguo) al estado actual 'No interesado' solo para el conteo
  const estadoNormalizado = e => (e === 'No interesa') ? 'No interesado' : (e || 'Sin contactar');

  const conteos = {};
  LEADS_ESTADOS.forEach(e => conteos[e] = 0);
  todos.forEach(l => {
    const e = estadoNormalizado(l.estado);
    conteos[e] = (conteos[e] || 0) + 1;
  });

  const sinContactar = conteos['Sin contactar'] || 0;
  const gestionados = total - sinContactar;

  if (!total) {
    cont.innerHTML = '';
    return;
  }

  const pct = (n, base) => base > 0 ? `${((n / base) * 100).toFixed(1)}%` : '—';

  const colorBorde = {
    'Sin contactar': '#6B6690',
    'Contactado': '#3457B2',
    'No interesado': '#A85C48',
    'Descartar no ejerce': '#8A3B3B',
    'Pasado a CRM': '#0F7A5C',
  };

  cont.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;">
      <div class="kpi-card" style="border-top:3px solid var(--purple);cursor:pointer;" onclick="filtrarLeadsPorEstado('')" title="Ver todos los leads">
        <div class="kpi-icon-row"><i class="ti ti-address-book" style="color:var(--purple)" aria-hidden="true"></i><div class="kpi-label">TOTAL LEADS</div></div>
        <div class="kpi-val">${total}</div>
        <div class="kpi-sub">${gestionados} gestionados · ${sinContactar} sin contactar</div>
      </div>
      ${LEADS_ESTADOS.map(e => {
        const n = conteos[e] || 0;
        const pctTotal = pct(n, total);
        const pctGestionados = (e === 'Sin contactar') ? '—' : pct(n, gestionados);
        return `<div class="kpi-card" style="border-top:3px solid ${colorBorde[e]||'#999'};cursor:pointer;" onclick="filtrarLeadsPorEstado('${e}')" title="Ver leads en estado ${esc(e)}">
          <div class="kpi-icon-row"><div class="kpi-label">${esc(e.toUpperCase())}</div></div>
          <div class="kpi-val">${n}</div>
          <div class="kpi-sub">${pctTotal} del total · ${pctGestionados} de gestionados</div>
        </div>`;
      }).join('')}
    </div>`;
}

function renderLeads() {
  renderLeadsResumen();
  const el = document.getElementById('leads-list');
  if (!el) return;

  const selZona = document.getElementById('leads-filter-zona');
  const selComercial = document.getElementById('leads-filter-comercial');
  if (selZona) {
    const cur = selZona.value;
    const municipios = [...new Set((data.leads||[]).map(l=>l.poblacion).filter(Boolean))].sort();
    selZona.innerHTML = '<option value="">Todos los municipios</option>' + municipios.map(z => `<option value="${esc(z)}" ${cur===z?'selected':''}>${esc(z)}</option>`).join('');
    selZona.value = cur || '';
  }
  if (selComercial) {
    const cur = selComercial.value;
    selComercial.innerHTML = '<option value="">Todos los comerciales</option>' + getUsuariosNombresCRM().map(n => `<option value="${esc(n)}" ${cur===n?'selected':''}>${esc(n)}</option>`).join('');
    selComercial.value = cur || '';
  }
  const selOrigen = document.getElementById('leads-filter-origen');
  if (selOrigen) {
    const cur = selOrigen.value;
    const origenes = [...new Set((data.leads||[]).map(l=>l.origenLead).filter(Boolean))].sort();
    selOrigen.innerHTML = '<option value="">Todos los orígenes</option>' + origenes.map(o => `<option value="${esc(o)}" ${cur===o?'selected':''}>${esc(o)}</option>`).join('');
    selOrigen.value = cur || '';
  }

  const fZona = selZona?.value || '';
  const fComercial = selComercial?.value || '';
  const fOrigen = selOrigen?.value || '';
  const fEstado = document.getElementById('leads-filter-estado')?.value || '';
  const fBuscar = document.getElementById('leads-filter-buscar')?.value?.trim().toLowerCase() || '';

  let leads = getLeadsVisibles();
  if (fZona) leads = leads.filter(l => l.poblacion === fZona);
  if (fComercial) leads = leads.filter(l => l.comercial === fComercial);
  if (fOrigen) leads = leads.filter(l => l.origenLead === fOrigen);
  if (fEstado) leads = leads.filter(l => l.estado === fEstado);
  if (fBuscar) leads = leads.filter(l => (l.nombre||'').toLowerCase().includes(fBuscar));

  if (leadsSortState.col) {
    const col = leadsSortState.col;
    const dir = leadsSortState.dir;
    leads = leads.slice().sort((a, b) => {
      const va = (a[col] ?? '').toString().toLowerCase();
      const vb = (b[col] ?? '').toString().toLowerCase();
      if (va < vb) return -1 * dir;
      if (va > vb) return 1 * dir;
      return 0;
    });
  }

  // Descarta de la selección cualquier id que ya no exista (p.ej. tras borrar o recargar datos)
  const idsExistentes = new Set((data.leads||[]).map(l=>l.id));
  leadsSeleccionados.forEach(id => { if (!idsExistentes.has(id)) leadsSeleccionados.delete(id); });

  const contador = document.getElementById('leads-contador');
  if (contador) contador.textContent = `${leads.length} de ${(data.leads||[]).length} leads`;

  const btnEliminarSel = document.getElementById('leads-btn-eliminar-sel');
  if (btnEliminarSel) {
    if (leadsSeleccionados.size > 0) {
      btnEliminarSel.style.display = 'inline-flex';
      btnEliminarSel.innerHTML = `<i class="ti ti-trash"></i> Eliminar seleccionados (${leadsSeleccionados.size})`;
    } else {
      btnEliminarSel.style.display = 'none';
    }
  }

  if (!leads.length) {
    el.innerHTML = '<div class="empty-state"><i class="ti ti-address-book"></i><p>No hay leads que coincidan. Importa un Excel/CSV o da de alta uno nuevo.</p></div>';
    return;
  }

  const thSort = (col, label) => {
    const active = leadsSortState.col === col;
    const arrow = active ? (leadsSortState.dir === 1 ? ' ▲' : ' ▼') : '';
    return `<th onclick="ordenarLeadsPor('${col}')" style="cursor:pointer;user-select:none;white-space:nowrap;${active?'color:var(--accent, #0F7A5C);':''}" title="Ordenar por ${esc(label)}">${esc(label)}${arrow}</th>`;
  };

  const todosVisiblesSeleccionados = leads.length > 0 && leads.every(l => leadsSeleccionados.has(l.id));

  el.innerHTML = `<div class="crm-table-wrap">
    <table class="crm-table">
      <thead><tr>
        <th style="width:32px;"><input type="checkbox" onclick="event.stopPropagation()" onchange="toggleTodosLeads(this.checked)" ${todosVisiblesSeleccionados?'checked':''} title="Seleccionar todos"></th>
        ${thSort('nombre','AAFF')}${thSort('contacto','Contacto')}${thSort('telefono','Teléfono')}${thSort('email','Email')}${thSort('poblacion','Municipio')}
        ${thSort('origenLead','Origen')}${thSort('comercial','Comercial')}${thSort('estado','Estado')}
        <th class="crm-col-actions" style="width:120px;"></th>
      </tr></thead>
      <tbody>
        ${leads.map(l => {
          const ec = LEADS_ESTADO_COLOR[l.estado] || LEADS_ESTADO_COLOR['Sin contactar'];
          const marcado = leadsSeleccionados.has(l.id);
          return `<tr class="crm-tr" onclick="openModalLead('${l.id}')">
            <td onclick="event.stopPropagation()"><input type="checkbox" data-id="${esc(l.id)}" ${marcado?'checked':''} onchange="toggleLeadSeleccionado('${l.id}', this.checked)"></td>
            <td class="crm-cell-main">${esc(l.nombre||'—')}</td>
            <td>${esc(l.contacto||'—')}</td>
            <td>${esc(l.telefono||'—')}</td>
            <td>${esc(l.email||'—')}</td>
            <td>${esc(l.poblacion||'—')}</td>
            <td>${esc(l.origenLead||'—')}</td>
            <td>${esc(l.comercial||'—')}</td>
            <td><span style="background:${ec.bg};color:${ec.color};font-size:11px;font-weight:600;padding:3px 8px;border-radius:20px;white-space:nowrap;">${esc(l.estado||'Sin contactar')}</span></td>
            <td class="crm-col-actions" onclick="event.stopPropagation()" style="text-align:right;white-space:nowrap;">
              ${l.estado!=='Pasado a CRM' ? `<button onclick="convertirLeadACRM('${l.id}')" class="btn-sm" title="Convertir en contacto CRM" style="padding:0 8px;color:#0F7A5C;"><i class="ti ti-arrow-big-right-lines" style="font-size:12px;"></i></button>` : ''}
              <button onclick="openModalLead('${l.id}')" class="btn-sm" title="Editar" style="padding:0 8px;"><i class="ti ti-edit" style="font-size:12px;"></i></button>
              <button onclick="deleteLead('${l.id}')" class="btn-sm" title="Eliminar" style="padding:0 8px;color:var(--danger);"><i class="ti ti-trash" style="font-size:12px;"></i></button>
            </td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  </div>`;
}

function toggleLeadSeleccionado(id, marcado) {
  if (marcado) leadsSeleccionados.add(id);
  else leadsSeleccionados.delete(id);
  const btnEliminarSel = document.getElementById('leads-btn-eliminar-sel');
  if (btnEliminarSel) {
    if (leadsSeleccionados.size > 0) {
      btnEliminarSel.style.display = 'inline-flex';
      btnEliminarSel.innerHTML = `<i class="ti ti-trash"></i> Eliminar seleccionados (${leadsSeleccionados.size})`;
    } else {
      btnEliminarSel.style.display = 'none';
    }
  }
}

function toggleTodosLeads(marcarTodos) {
  // Solo actúa sobre los leads actualmente visibles según los filtros aplicados
  const checks = document.querySelectorAll('#leads-list tbody input[type="checkbox"][data-id]');
  checks.forEach(chk => {
    const id = chk.getAttribute('data-id');
    if (!id) return;
    if (marcarTodos) leadsSeleccionados.add(id);
    else leadsSeleccionados.delete(id);
    chk.checked = marcarTodos;
  });
  const btnEliminarSel = document.getElementById('leads-btn-eliminar-sel');
  if (btnEliminarSel) {
    if (leadsSeleccionados.size > 0) {
      btnEliminarSel.style.display = 'inline-flex';
      btnEliminarSel.innerHTML = `<i class="ti ti-trash"></i> Eliminar seleccionados (${leadsSeleccionados.size})`;
    } else {
      btnEliminarSel.style.display = 'none';
    }
  }
}

function eliminarLeadsSeleccionados() {
  const n = leadsSeleccionados.size;
  if (!n) return;
  if (!confirm(`¿Eliminar los ${n} leads seleccionados? Esta acción no se puede deshacer.`)) return;
  data.leads = (data.leads||[]).filter(l => !leadsSeleccionados.has(l.id));
  leadsSeleccionados.clear();
  if (fbConnected && fbRef) fbRef.child('leads').set(data.leads);
  else saveData();
  renderLeads();
  showToast(`${n} lead(s) eliminado(s)`);
}

function openModalLead(id) {
  const l = id ? (data.leads||[]).find(x=>x.id===id)||{} : {};
  const prescOpts = (data.prescriptores||[]).map(p => `<option value="${esc(p.nombre)}" ${l.prescriptor===p.nombre?'selected':''}>${esc(p.nombre)}</option>`).join('');
  const body = `
    <div class="form-group"><label>Origen del Lead</label>
      <select id="lead-origen">
        <option value="">— Selecciona origen —</option>
        ${CRM_ORIGENES_LEAD.map(o => `<option value="${esc(o)}" ${l.origenLead===o?'selected':''}>${esc(o)}</option>`).join('')}
      </select>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Empresa / AAFF *</label><input id="lead-nombre" value="${esc(l.nombre||'')}" placeholder="Nombre de la empresa" autocomplete="off"></div>
      <div class="form-group"><label>Persona de Contacto</label><input id="lead-contacto" value="${esc(l.contacto||'')}" placeholder="Nombre y apellidos" autocomplete="off"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Teléfono</label><input id="lead-telefono" value="${esc(l.telefono||'')}" placeholder="600 000 000" autocomplete="off"></div>
      <div class="form-group"><label>Email</label><input id="lead-email" value="${esc(l.email||'')}" placeholder="email@empresa.com" autocomplete="off"></div>
    </div>
    <div class="form-group"><label>Dirección</label><input id="lead-direccion" value="${esc(l.direccion||'')}" placeholder="C/ Ejemplo, 1" autocomplete="off"></div>
    <div class="form-row">
      <div class="form-group"><label>Población</label><input id="lead-poblacion" value="${esc(l.poblacion||'')}" placeholder="Ciudad" autocomplete="off"></div>
      <div class="form-group"><label>Provincia</label><input id="lead-provincia" value="${esc(l.provincia||'')}" placeholder="Provincia" autocomplete="off"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Número Colegiado</label><input id="lead-numcolegiado" value="${esc(l.numeroColegiado||'')}" autocomplete="off"></div>
      <div class="form-group"><label>Web</label><input id="lead-web" value="${esc(l.web||'')}" placeholder="https://..." autocomplete="off"></div>
    </div>
    <div class="form-group"><label>URL Col. Reg.</label><input id="lead-urlcolreg" value="${esc(l.urlColReg||'')}" placeholder="https://..." autocomplete="off"></div>

    <div class="form-row" style="margin-top:6px;">
      <div class="form-group"><label>Prescriptor</label>
        <select id="lead-prescriptor"><option value="">— Sin prescriptor —</option>${prescOpts}</select>
      </div>
      <div class="form-group"><label>Comercial asignado</label>
        <select id="lead-comercial"><option value="">—</option>${optListUsuariosCRM(l.comercial||'')}</select>
      </div>
    </div>
    <div class="form-group"><label>Estado</label>
      <select id="lead-estado">${LEADS_ESTADOS.map(e=>`<option ${l.estado===e?'selected':''}>${e}</option>`).join('')}</select>
    </div>
    <div class="form-group"><label>Notas</label><textarea id="lead-notas" style="min-height:60px;" placeholder="Notas del primer contacto...">${esc(l.notas||'')}</textarea></div>
    ${id ? `<div style="text-align:right;margin-top:4px;"><button onclick="deleteLead('${id}')" style="font-size:12px;color:var(--danger);background:none;border:none;cursor:pointer;"><i class="ti ti-trash"></i> Eliminar lead</button></div>` : ''}`;

  openModalCustom(id ? 'Editar lead' : 'Nuevo lead', body);
  document.querySelector('.modal')?.classList.add('modal-wide');
  _modalCustomCallback = () => {
    const nombre = document.getElementById('lead-nombre')?.value?.trim();
    if (!nombre) { showToast('El nombre de la AAFF es obligatorio'); return; }
    const obj = {
      id: id || ('lead' + Date.now()),
      origenLead: document.getElementById('lead-origen')?.value || '',
      nombre,
      contacto: document.getElementById('lead-contacto')?.value?.trim() || '',
      telefono: document.getElementById('lead-telefono')?.value?.trim() || '',
      email: document.getElementById('lead-email')?.value?.trim() || '',
      direccion: document.getElementById('lead-direccion')?.value?.trim() || '',
      poblacion: document.getElementById('lead-poblacion')?.value?.trim() || '',
      provincia: document.getElementById('lead-provincia')?.value?.trim() || '',
      numeroColegiado: document.getElementById('lead-numcolegiado')?.value?.trim() || '',
      web: document.getElementById('lead-web')?.value?.trim() || '',
      urlColReg: document.getElementById('lead-urlcolreg')?.value?.trim() || '',
      prescriptor: document.getElementById('lead-prescriptor')?.value || '',
      comercial: document.getElementById('lead-comercial')?.value || '',
      estado: document.getElementById('lead-estado')?.value || 'Sin contactar',
      notas: document.getElementById('lead-notas')?.value?.trim() || '',
      contactoCrmId: l.contactoCrmId || null,
    };
    if (!Array.isArray(data.leads)) data.leads = [];
    if (id) {
      const idx = data.leads.findIndex(x=>x.id===id);
      if (idx>=0) data.leads[idx] = obj; else data.leads.push(obj);
    } else {
      data.leads.push(obj);
    }
    if (fbConnected && fbRef) fbRef.child('leads').set(data.leads);
    else saveData();
    closeModal(); renderLeads();
    showToast(id ? 'Lead actualizado ✓' : 'Lead creado ✓');
  };
}

function deleteLead(id) {
  if (!confirm('¿Eliminar este lead? Esta acción no se puede deshacer.')) return;
  data.leads = (data.leads||[]).filter(l=>l.id!==id);
  leadsSeleccionados.delete(id);
  if (fbConnected && fbRef) fbRef.child('leads').set(data.leads);
  else saveData();
  closeModal(); renderLeads();
  showToast('Lead eliminado');
}

// Convierte un lead en un contacto real del CRM, arrastrando lo básico y
// dejando el resto de campos (precios, servicios...) para cuando se hable
// de verdad con el cliente. El lead se marca como "Pasado a CRM" y guarda
// una referencia al contacto nuevo, en vez de borrarse — así queda
// trazabilidad de qué leads han acabado dando fruto.
function convertirLeadACRM(id) {
  const l = (data.leads||[]).find(x=>x.id===id);
  if (!l) return;
  if (!confirm(`¿Convertir "${l.nombre}" en un contacto del CRM? Se creará una nueva ficha en Contactos Comerciales.`)) return;

  const nuevoContacto = {
    id: 'crm' + Date.now(),
    empresa_cliente: l.nombre,
    contacto: l.contacto || '',
    telefono: l.telefono || '',
    email_contacto: l.email || '',
    direccion: l.direccion || '',
    poblacion: l.poblacion || '',
    provincia: l.provincia || '',
    prescriptorVisalia: l.prescriptor || '',
    responsable: l.comercial || '',
    etapa: 'Pendiente Contacto',
    origenLead: l.origenLead || (l.prescriptor ? 'Prescripción Visalia' : 'Puerta Fría'),
    comentariosGenerales: [
      l.numeroColegiado ? `Nº Colegiado: ${l.numeroColegiado}` : '',
      l.web ? `Web: ${l.web}` : '',
      l.urlColReg ? `URL Col. Reg.: ${l.urlColReg}` : '',
      l.notas || '',
    ].filter(Boolean).join('\n'),
  };
  if (!Array.isArray(data.contactos)) data.contactos = [];
  data.contactos.push(nuevoContacto);

  const idx = data.leads.findIndex(x=>x.id===id);
  if (idx>=0) data.leads[idx] = { ...l, estado: 'Pasado a CRM', contactoCrmId: nuevoContacto.id };

  if (!Array.isArray(data.crmActividad)) data.crmActividad = [];
  data.crmActividad.push({
    id: 'act' + Date.now() + Math.random().toString(36).slice(2, 6),
    tipo: 'nuevo_contacto',
    contactoId: nuevoContacto.id,
    empresa: nuevoContacto.empresa_cliente,
    comercial: nuevoContacto.responsable,
    origen: nuevoContacto.origenLead,
    fecha: fechaLocalISO(new Date()),
  });

  if (fbConnected && fbRef) {
    fbRef.update({ leads: data.leads, contactos: data.contactos, crmActividad: data.crmActividad });
  } else {
    saveData();
  }
  renderLeads();
  showToast('Convertido en contacto CRM ✓');
  logAction('CONVERTIR', 'lead_a_crm', l.nombre);
}

// Importación masiva desde Excel (.xlsx/.xls) o CSV. Admite estas columnas
// (no hace falta que estén todas, ni en este orden — se detectan por
// nombre de cabecera, sin distinguir mayúsculas/acentos). Incluye los
// nombres tal cual vienen en el listado de colegios de administradores
// (p. ej. CAFBL): "Nombre sociedad", "Persona de Contacto/Colegiado",
// "Nº colegiado", "Municipio", "URL ficha", "ORIGEN DEL LEAD"...
function importarLeadsArchivo(file) {
  if (!file) return;
  if (!can('canConfig') && currentRole !== 'admin') { showToast('No tienes permiso para importar leads'); return; }

  const normalizaCabecera = (s) => (s||'').toString().trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // quita acentos

  const procesarFilas = (filas) => {
    if (!filas.length) { showToast('El archivo no tiene filas de datos'); return; }
    const cabeceras = Object.keys(filas[0]).reduce((acc, k) => { acc[normalizaCabecera(k)] = k; return acc; }, {});
    const col = (...nombres) => nombres.map(n => cabeceras[n]).find(k => k !== undefined);
    const cSociedad = col('nombre','aaff','empresa','nombre aaff','nombre empresa','empresa / aaff','nombre sociedad');
    const cContacto = col('contacto','persona de contacto','persona contacto','persona de contacto/colegiado');
    if (!cSociedad && !cContacto) { showToast('No se ha encontrado ninguna columna de nombre/AAFF/empresa ni de persona de contacto en el archivo'); return; }
    const cTelefono = col('telefono','teléfono','tel','movil');
    const cEmail = col('email','correo','e-mail');
    const cDireccion = col('direccion','dirección');
    const cPoblacion = col('poblacion','población','ciudad','localidad','municipio');
    const cProvincia = col('provincia','zona','region');
    const cNumColegiado = col('numero colegiado','número colegiado','num colegiado','num. colegiado','nº colegiado','n° colegiado');
    const cWeb = col('web','pagina web','página web');
    const cUrlColReg = col('url col.reg.','url col reg','url colegio registradores','url colegiado','url ficha');
    const cOrigen = col('origen','origen del lead','origen lead');

    // El origen viene a veces en mayúsculas/sin el formato exacto del
    // desplegable (p. ej. "COLEGIO REGISTRADORES BCN/LLEIDA"); se normaliza
    // al valor exacto que ya existe en el desplegable de Origen del Lead
    // cuando se reconoce, para que quede bien seleccionado si luego editas
    // ese lead — si no se reconoce, se guarda tal cual viene.
    const normalizaOrigen = (valor) => {
      const v = normalizaCabecera(valor);
      if (!v) return '';
      const encontrado = CRM_ORIGENES_LEAD.find(o => normalizaCabecera(o) === v);
      return encontrado || valor.toString().trim();
    };

    if (!Array.isArray(data.leads)) data.leads = [];
    let nuevos = 0;
    filas.forEach((fila, i) => {
      // La mayoría de administradores de fincas son personas físicas, no
      // sociedades: si no hay "Nombre sociedad", se usa el nombre de la
      // persona de contacto como AAFF (si no, se perdería la fila entera).
      const nombreSociedad = cSociedad ? (fila[cSociedad]||'').toString().trim() : '';
      const nombrePersona  = cContacto ? (fila[cContacto]||'').toString().trim() : '';
      const nombre = nombreSociedad || nombrePersona;
      if (!nombre) return;
      data.leads.push({
        id: 'lead' + Date.now() + i,
        origenLead: cOrigen ? normalizaOrigen(fila[cOrigen]) : '',
        nombre,
        contacto: nombreSociedad ? nombrePersona : '',
        telefono: cTelefono ? (fila[cTelefono]||'').toString().trim() : '',
        email: cEmail ? (fila[cEmail]||'').toString().trim() : '',
        direccion: cDireccion ? (fila[cDireccion]||'').toString().trim() : '',
        poblacion: cPoblacion ? (fila[cPoblacion]||'').toString().trim() : '',
        provincia: cProvincia ? (fila[cProvincia]||'').toString().trim() : '',
        numeroColegiado: cNumColegiado ? (fila[cNumColegiado]||'').toString().trim() : '',
        web: cWeb ? (fila[cWeb]||'').toString().trim() : '',
        urlColReg: cUrlColReg ? (fila[cUrlColReg]||'').toString().trim() : '',
        prescriptor: '',
        comercial: '',
        estado: 'Sin contactar',
        notas: '',
        contactoCrmId: null,
      });
      nuevos++;
    });

    if (!nuevos) { showToast('No se ha importado ninguna fila válida'); return; }
    if (fbConnected && fbRef) fbRef.child('leads').set(data.leads);
    else saveData();
    renderLeads();
    showToast(`${nuevos} leads importados ✓`);
    logAction('IMPORTAR', 'leads', `${nuevos} leads desde ${file.name}`);
  };

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const wb = XLSX.read(e.target.result, { type: 'array' });
      // Prefiere una hoja que se llame algo con "lead" (evita coger por error
      // una hoja de "Resumen" o similar si el archivo tiene varias pestañas).
      const nombreHoja = wb.SheetNames.find(n => normalizaCabecera(n).includes('lead')) || wb.SheetNames[0];
      const hoja = wb.Sheets[nombreHoja];

      // Las cabeceras no siempre están en la primera fila (algunos listados
      // traen un título y filas en blanco antes) — se busca la primera fila
      // que de verdad parezca de cabeceras, comprobando si alguna de sus
      // celdas coincide con los nombres de columna que reconocemos.
      const filasCrudas = XLSX.utils.sheet_to_json(hoja, { header: 1, defval: '', blankrows: false });
      const nombresConocidos = ['nombre','aaff','empresa','nombre sociedad','contacto','persona de contacto',
        'persona de contacto/colegiado','telefono','teléfono','email','direccion','dirección','poblacion',
        'población','municipio','provincia','numero colegiado','número colegiado','nº colegiado','web',
        'url ficha','url col.reg.','origen','origen del lead'];
      let filaCabecerasIdx = filasCrudas.findIndex(fila =>
        fila.some(celda => nombresConocidos.includes(normalizaCabecera(celda)))
      );
      if (filaCabecerasIdx === -1) filaCabecerasIdx = 0; // no se reconoce ninguna: se asume la primera fila, como antes

      const cabecerasFila = filasCrudas[filaCabecerasIdx];
      const filas = filasCrudas.slice(filaCabecerasIdx + 1)
        .filter(fila => fila.some(celda => celda !== ''))
        .map(fila => {
          const obj = {};
          cabecerasFila.forEach((cab, i) => { if (cab !== '') obj[cab] = fila[i] !== undefined ? fila[i] : ''; });
          return obj;
        });

      procesarFilas(filas);
    } catch (err) {
      console.error('Error importando leads:', err);
      showToast('No se ha podido leer el archivo. Comprueba que es un .xlsx o .csv válido.');
    }
    document.getElementById('leads-import-file').value = '';
  };
  reader.readAsArrayBuffer(file);
}

function renderCRM() {
  renderCRMFiltrosDashboard();
  renderCRMFiltrosTabla();
  // Antes esta función no tocaba Estadísticas ni OKR: si tenías abierta esa
  // sub-pestaña y guardabas un cambio desde el modal (p. ej. reabrir un
  // contacto que estaba "Cliente Captado"), los datos se actualizaban bien
  // por debajo, pero la pantalla se quedaba mostrando los números de antes
  // hasta que cambiabas de sub-pestaña y volvías. Ahora se refrescan las 4
  // siempre, cueste lo que cueste tenerlas todas al día.
  renderCRMEstadisticas();
  renderCRMOkr();
}

// ── Filtro de etapas (multi-selección) del dashboard Pipeline/Seguimiento ──
// Independiente del de la tabla de detalle (distinto array, distintos IDs).
let crmFiltroEtapasDash = [];

// ── Filtro de Probabilidad Aifink / Moore Market (multi-selección) ──
// Un único juego de funciones reutilizado en las 4 combinaciones que existen
// (Aifink/Moore Market × Pipeline/Detalle), igual que ya se hacía con Etapas.
const CRM_PROB_OPTS = ['Pendiente concretar', 'Bajo', 'Medio', 'Alto', 'Muy Alto'];
const CRM_PROB_LABEL_DEFAULT = {
  aifinkDash: 'Probabilidad Aifink (todas)', mmDash: 'Probabilidad Moore Market (todas)',
  aifink: 'Probabilidad Aifink (todas)', mm: 'Probabilidad Moore Market (todas)',
};
let crmFiltroProb = { aifinkDash: [], mmDash: [], aifink: [], mm: [] };

function toggleCRMProbFiltro(ev, key) {
  ev?.stopPropagation();
  const panel = document.getElementById('crm-prob-panel-' + key);
  if (!panel) return;
  const abrir = panel.style.display === 'none';
  document.querySelectorAll('[id^="crm-prob-panel-"]').forEach(p => { p.style.display = 'none'; });
  panel.style.display = abrir ? 'block' : 'none';
}
document.addEventListener('click', (ev) => {
  document.querySelectorAll('.crm-prob-multiselect').forEach(wrap => {
    const key = wrap.dataset.key;
    const panel = document.getElementById('crm-prob-panel-' + key);
    if (panel && panel.style.display !== 'none' && !wrap.contains(ev.target)) panel.style.display = 'none';
  });
});

function crmProbFiltroToggle(key, valor) {
  const arr = crmFiltroProb[key];
  const i = arr.indexOf(valor);
  if (i >= 0) arr.splice(i, 1); else arr.push(valor);
  if (key.endsWith('Dash')) renderCRMFiltrosDashboard(); else renderCRMFiltrosTabla();
}

function crmProbFiltroLimpiar(key) {
  crmFiltroProb[key] = [];
  if (key.endsWith('Dash')) renderCRMFiltrosDashboard(); else renderCRMFiltrosTabla();
}

function renderCRMProbFiltroChecks(key) {
  const box = document.getElementById('crm-prob-checks-' + key);
  const label = document.getElementById('crm-prob-label-' + key);
  if (!box) return;
  const seleccion = crmFiltroProb[key];
  box.innerHTML = CRM_PROB_OPTS.map(o => `<label style="display:flex;align-items:center;gap:8px;padding:5px 4px;cursor:pointer;font-size:12.5px;white-space:nowrap;">
      <input type="checkbox" onchange="crmProbFiltroToggle('${key}','${esc(o)}')" ${seleccion.includes(o) ? 'checked' : ''} style="width:14px;height:14px;accent-color:var(--purple);">
      ${esc(o)}
    </label>`).join('');
  if (label) {
    if (!seleccion.length) label.textContent = CRM_PROB_LABEL_DEFAULT[key];
    else if (seleccion.length === 1) label.textContent = seleccion[0];
    else label.textContent = seleccion.length + ' seleccionadas';
  }
}

function toggleCRMDashEtapaFiltro(ev) {
  ev?.stopPropagation();
  const panel = document.getElementById('crm-dash-filter-etapa-panel');
  if (!panel) return;
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}
document.addEventListener('click', (ev) => {
  const wrap = document.querySelector('.crm-dash-etapa-multiselect');
  const panel = document.getElementById('crm-dash-filter-etapa-panel');
  if (wrap && panel && panel.style.display !== 'none' && !wrap.contains(ev.target)) {
    panel.style.display = 'none';
  }
});

function crmDashEtapaFiltroToggle(etapa) {
  const i = crmFiltroEtapasDash.indexOf(etapa);
  if (i >= 0) crmFiltroEtapasDash.splice(i, 1); else crmFiltroEtapasDash.push(etapa);
  renderCRMFiltrosDashboard();
}

function crmDashEtapaFiltroLimpiar() {
  crmFiltroEtapasDash = [];
  renderCRMFiltrosDashboard();
}

function renderCRMDashEtapaFiltroChecks() {
  const box = document.getElementById('crm-dash-filter-etapa-checks');
  const label = document.getElementById('crm-dash-filter-etapa-label');
  if (!box) return;
  box.innerHTML = CRM_ETAPAS.map(e => {
    const ec = CRM_ETAPA_COLOR[e] || {bg:'#F3F4F6', color:'#6B7280'};
    const checked = crmFiltroEtapasDash.includes(e);
    return `<label style="display:flex;align-items:center;gap:8px;padding:5px 4px;cursor:pointer;font-size:12.5px;">
      <input type="checkbox" onchange="crmDashEtapaFiltroToggle('${esc(e)}')" ${checked?'checked':''} style="width:14px;height:14px;accent-color:${ec.color};">
      <span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${ec.color};flex-shrink:0;"></span>
      ${esc(e)}
    </label>`;
  }).join('');
  if (label) {
    if (!crmFiltroEtapasDash.length) label.textContent = 'Todos los estados';
    else if (crmFiltroEtapasDash.length === 1) label.textContent = crmFiltroEtapasDash[0];
    else label.textContent = crmFiltroEtapasDash.length + ' etapas seleccionadas';
  }
}

// ── Filtro superior: afecta SOLO al dashboard (Pipeline / Seguimiento) ──
// Lleva de Pipeline/Seguimiento a Detalle Contactos Comerciales, trasladando
// los filtros que estén activos ahora mismo en el dashboard (responsable,
// prescriptor, probabilidad Aifink/MM, y las etapas marcadas). Si se pasa
// una etapa concreta (por ejemplo al pulsar el número de una fila de
// "Pipeline por Estado AAFF"), esa etapa sustituye a la selección de etapas
// del dashboard, para ver justo esos contactos.
function irADetalleCRMFiltrado(etapas) {
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
  setVal('crm-filter-resp', document.getElementById('crm-dash-filter-resp')?.value);
  setVal('crm-filter-prescriptor', document.getElementById('crm-dash-filter-prescriptor')?.value);
  setVal('crm-filter-origen', document.getElementById('crm-dash-filter-origen')?.value);
  crmFiltroProb.aifink = [...crmFiltroProb.aifinkDash];
  crmFiltroProb.mm = [...crmFiltroProb.mmDash];
  if (etapas === undefined) crmFiltroEtapas = [...crmFiltroEtapasDash];
  else crmFiltroEtapas = Array.isArray(etapas) ? [...etapas] : [etapas];
  switchCRMSubTab('detalle');
}

function renderCRMFiltrosDashboard() {
  const selResp  = document.getElementById('crm-dash-filter-resp');
  const selPresc = document.getElementById('crm-dash-filter-prescriptor');

  renderCRMDashEtapaFiltroChecks();
  renderCRMProbFiltroChecks('aifinkDash');
  renderCRMProbFiltroChecks('mmDash');

  if (selResp) {
    const cur = selResp.value;
    selResp.innerHTML = '<option value="">Todos los empleados</option>' +
      getUsuariosNombresCRM().map(n => `<option value="${esc(n)}" ${cur===n?'selected':''}>${esc(n)}</option>`).join('');
  }
  if (selPresc) {
    const cur = selPresc.value;
    // Solo los prescriptores dados de alta ACTUALMENTE en Configuración —
    // antes también se sacaban nombres del histórico de contactos, lo que
    // hacía que aparecieran prescriptores antiguos ya borrados/renombrados
    // en Configuración, mezclados con los vigentes.
    const prescriptores = [...new Set((data.prescriptores||[]).map(p=>p.nombre).filter(Boolean))].sort();
    selPresc.innerHTML = '<option value="">Todos los prescriptores Visalia</option>' +
      '<option value="__SIN_PRESCRIPCION__">Sin prescripción</option>' +
      prescriptores.map(p => `<option value="${esc(p)}" ${cur===p?'selected':''}>${esc(p)}</option>`).join('');
    selPresc.value = cur || '';
  }

  const fResp  = selResp?.value  || '';
  const fPresc = selPresc?.value || '';
  const fOrigen = document.getElementById('crm-dash-filter-origen')?.value || '';

  let contactos = getCRMVisibles();
  if (crmFiltroEtapasDash.length) contactos = contactos.filter(c => crmFiltroEtapasDash.includes(c.etapa));
  if (fResp)  contactos = contactos.filter(c => c.responsable === fResp);
  if (fPresc === '__SIN_PRESCRIPCION__') contactos = contactos.filter(c => !c.prescriptorVisalia);
  else if (fPresc) contactos = contactos.filter(c => c.prescriptorVisalia === fPresc);
  if (fOrigen) contactos = contactos.filter(c => c.origenLead === fOrigen);
  if (crmFiltroProb.aifinkDash.length) contactos = contactos.filter(c => crmFiltroProb.aifinkDash.includes(c.probabilidadAifink));
  if (crmFiltroProb.mmDash.length)     contactos = contactos.filter(c => crmFiltroProb.mmDash.includes(c.probabilidadMM));

  renderCRMDashboard(contactos);
}

function limpiarFiltrosCRMDash() {
  crmFiltroEtapasDash = [];
  crmFiltroProb.aifinkDash = [];
  crmFiltroProb.mmDash = [];
  ['crm-dash-filter-resp','crm-dash-filter-prescriptor','crm-dash-filter-origen'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  renderCRMFiltrosDashboard();
}


// ── Filtro de etapas (multi-selección) de la tabla de detalle ──
let crmFiltroEtapas = [];
let crmOrdenCampo = null;  // campo por el que se ordena la tabla de Detalle Contactos (null = orden por etapa, por defecto)
let crmOrdenDir = 'asc';   // 'asc' | 'desc'

// Cambia el campo/orden de la tabla de Detalle Contactos Comerciales al pulsar una cabecera de columna.
function ordenarCRM(campo){
  if (crmOrdenCampo === campo) {
    crmOrdenDir = crmOrdenDir === 'asc' ? 'desc' : 'asc';
  } else {
    crmOrdenCampo = campo;
    crmOrdenDir = 'asc';
  }
  renderCRMFiltrosTabla();
}

function toggleCRMEtapaFiltro(ev) {
  ev?.stopPropagation();
  const panel = document.getElementById('crm-filter-etapa-panel');
  if (!panel) return;
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}
document.addEventListener('click', (ev) => {
  const wrap = document.querySelector('.crm-etapa-multiselect');
  const panel = document.getElementById('crm-filter-etapa-panel');
  if (wrap && panel && panel.style.display !== 'none' && !wrap.contains(ev.target)) {
    panel.style.display = 'none';
  }
});

function crmEtapaFiltroToggle(etapa) {
  const i = crmFiltroEtapas.indexOf(etapa);
  if (i >= 0) crmFiltroEtapas.splice(i, 1); else crmFiltroEtapas.push(etapa);
  renderCRMFiltrosTabla();
}

function crmEtapaFiltroLimpiar() {
  crmFiltroEtapas = [];
  renderCRMFiltrosTabla();
}

function renderCRMEtapaFiltroChecks() {
  const box = document.getElementById('crm-filter-etapa-checks');
  const label = document.getElementById('crm-filter-etapa-label');
  if (!box) return;
  box.innerHTML = CRM_ETAPAS.map(e => {
    const ec = CRM_ETAPA_COLOR[e] || {bg:'#F3F4F6', color:'#6B7280'};
    const checked = crmFiltroEtapas.includes(e);
    return `<label style="display:flex;align-items:center;gap:8px;padding:5px 4px;cursor:pointer;font-size:12.5px;">
      <input type="checkbox" onchange="crmEtapaFiltroToggle('${esc(e)}')" ${checked?'checked':''} style="width:14px;height:14px;accent-color:${ec.color};">
      <span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${ec.color};flex-shrink:0;"></span>
      ${esc(e)}
    </label>`;
  }).join('');
  if (label) {
    if (!crmFiltroEtapas.length) label.textContent = 'Todos los estados';
    else if (crmFiltroEtapas.length === 1) label.textContent = crmFiltroEtapas[0];
    else label.textContent = crmFiltroEtapas.length + ' etapas seleccionadas';
  }
}

// ── Filtro de la tabla de detalle: afecta SOLO a la lista de contactos ──
function renderCRMFiltrosTabla() {
  const selResp   = document.getElementById('crm-filter-resp');
  const selAifink = document.getElementById('crm-filter-aifink');
  const selNormativa = document.getElementById('crm-filter-normativa');
  const selPresc  = document.getElementById('crm-filter-prescriptor');

  renderCRMEtapaFiltroChecks();
  renderCRMProbFiltroChecks('aifink');
  renderCRMProbFiltroChecks('mm');

  if (selResp) {
    const cur = selResp.value;
    selResp.innerHTML = '<option value="">Todos los responsables</option>' +
      getUsuariosNombresCRM().map(n => `<option value="${esc(n)}" ${cur===n?'selected':''}>${esc(n)}</option>`).join('');
  }
  if (selPresc) {
    const cur = selPresc.value;
    const prescriptores = [...new Set((data.prescriptores||[]).map(p=>p.nombre).filter(Boolean))].sort();
    selPresc.innerHTML = '<option value="">Todos los prescriptores</option>' +
      '<option value="__SIN_PRESCRIPCION__">Sin prescripción</option>' +
      prescriptores.map(p => `<option value="${esc(p)}" ${cur===p?'selected':''}>${esc(p)}</option>`).join('');
    selPresc.value = cur || '';
  }

  const fResp      = selResp?.value      || '';
  const fAifink     = selAifink?.value    || '';
  const fNormativa  = selNormativa?.value || '';
  const fPresc      = selPresc?.value     || '';
  const fAAFF       = document.getElementById('crm-filter-aaff')?.value?.trim().toLowerCase() || '';
  const fOrigen     = document.getElementById('crm-filter-origen')?.value || '';

  let contactos = getCRMVisibles();
  if (crmFiltroEtapas.length) contactos = contactos.filter(c => crmFiltroEtapas.includes(c.etapa));
  if (fAAFF)      contactos = contactos.filter(c => (c.empresa_cliente||'').toLowerCase().includes(fAAFF));
  if (fResp)      contactos = contactos.filter(c => c.responsable === fResp);
  if (fAifink)     contactos = contactos.filter(c => c.interesadoAifink === fAifink);
  if (fNormativa)  contactos = contactos.filter(c => c.interesNormativas === fNormativa || (fNormativa==='PENDIENTE DE RESPUESTA' && c.interesNormativas==='INDECISO'));
  if (fPresc === '__SIN_PRESCRIPCION__') contactos = contactos.filter(c => !c.prescriptorVisalia);
  else if (fPresc) contactos = contactos.filter(c => c.prescriptorVisalia === fPresc);
  if (fOrigen)     contactos = contactos.filter(c => c.origenLead === fOrigen);
  if (crmFiltroProb.aifink.length) contactos = contactos.filter(c => crmFiltroProb.aifink.includes(c.probabilidadAifink));
  if (crmFiltroProb.mm.length)     contactos = contactos.filter(c => crmFiltroProb.mm.includes(c.probabilidadMM));
  const fMotivo = document.getElementById('crm-filter-motivo')?.value || '';
  if (fMotivo) contactos = contactos.filter(c => c.etapa === 'Descartado' && c.motivoNoCont === fMotivo);

  renderCRMList(contactos);
}

function limpiarFiltrosCRM() {
  crmFiltroEtapas = [];
  crmFiltroProb.aifink = [];
  crmFiltroProb.mm = [];
  ['crm-filter-resp','crm-filter-aifink','crm-filter-normativa','crm-filter-prescriptor','crm-filter-origen','crm-filter-motivo','crm-filter-aaff'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  renderCRMFiltrosTabla();
}

// ── Sub-tabs de la página CRM: Pipeline/Seguimiento vs Detalle Contactos ──
// ════════════════════════════════════════════════════════════════════════
// OKR DEL CRM — seguimiento de captaciones (Aifink y Moore Market)
// Los "objetivos" (metas) se guardan y los edita un Admin. El "real"
// (lo conseguido) NUNCA se guarda como contador aparte: se recalcula en
// vivo cada vez a partir de los contactos en etapa "Cliente Captado", para
// que nunca se pueda desincronizar de los datos reales del CRM. Por eso,
// en cuanto cierras un contacto como Cliente Captado, el OKR ya lo refleja
// automáticamente sin tener que sumar nada a mano.
// ════════════════════════════════════════════════════════════════════════

// ════════════════════════════════════════════════════════════════════════
// OKR DEL CRM — seguimiento de captaciones (Aifink y Moore Market)
// Cada métrica tiene un OBJETIVO FINAL (valor + fecha) y, opcionalmente,
// METAS VOLANTES intermedias (checkpoints con su propia fecha) para poder
// ver si el ritmo de captación se está desviando antes de llegar a la
// fecha final. El "real" (lo conseguido) nunca se guarda como contador
// aparte: se recalcula en vivo cada vez a partir de los contactos en etapa
// "Cliente Captado", para que nunca se pueda desincronizar de los datos
// reales del CRM. Por eso, en cuanto cierras un contacto como Cliente
// Captado, el OKR ya lo refleja automáticamente sin sumar nada a mano.
// ════════════════════════════════════════════════════════════════════════

const CRM_OKR_SERVICIOS_MM = [
  ['srv_cae', 'CAE'], ['srv_certificados', 'Certificados'], ['srv_rgpd', 'RGPD'],
  ['srv_cae_rgpd', 'CAE + RGPD'], ['srv_pack_completo', 'Pack completo'],
];

// Registro de todas las métricas de OKR: clave, etiqueta, color, grupo y
// formato (número entero o importe en €).
const CRM_OKR_METRICAS = [
  { key: 'aifinkAAFF', label: 'AAFF captados', grupo: 'aifink', color: '#1D4ED8', formato: 'num' },
  { key: 'aifinkCCPP', label: 'CCPP captadas', grupo: 'aifink', color: '#1D4ED8', formato: 'num' },
  { key: 'aifinkFacturacion', label: 'Facturación prevista', grupo: 'aifink', color: '#1D4ED8', formato: 'eur' },
  { key: 'mmAAFF', label: 'AAFF captados', grupo: 'mm', color: 'var(--purple)', formato: 'num' },
  { key: 'mmCCPP', label: 'CCPP captadas', grupo: 'mm', color: 'var(--purple)', formato: 'num' },
  { key: 'mmFacturacion', label: 'Facturación prevista', grupo: 'mm', color: '#3E7259', formato: 'eur' },
  ...CRM_OKR_SERVICIOS_MM.map(([k,l]) => ({ key: 'mmsrv_'+k, label: l, grupo: 'mmsrv', color: 'var(--purple)', formato: 'num' })),
];

// Normaliza el objetivo guardado de una métrica: admite el formato antiguo
// (un simple número) y lo convierte solo, y si no hay nada guardado
// devuelve una estructura vacía lista para editar.
function getCRMOkrObjetivo(key) {
  const raw = (data.crmOkrObjetivos || {})[key];
  if (raw && typeof raw === 'object') {
    return {
      final: { valor: Number(raw.final?.valor) || 0, fecha: raw.final?.fecha || '' },
      metas: Array.isArray(raw.metas) ? raw.metas.map(m => ({ valor: Number(m.valor)||0, fecha: m.fecha||'' })) : [],
    };
  }
  // Formato antiguo: un número suelto (sin fecha ni metas volantes)
  return { final: { valor: Number(raw) || 0, fecha: '' }, metas: [] };
}

// Calcula el "real" de una métrica a partir de los contactos ya cerrados
// como Cliente Captado.
function getCRMOkrRealValor(key) {
  const captados = getCRMVisibles().filter(c => c.etapa === 'Cliente Captado');
  const num = v => Number(v) || 0;
  const conAifink = captados.filter(c => c.srv_aifink);
  const conMM = captados.filter(c => CRM_OKR_SERVICIOS_MM.some(([k]) => c[k]));

  if (key === 'aifinkAAFF') return conAifink.length;
  if (key === 'aifinkCCPP') return conAifink.reduce((s,c) => s + num(c.comunidadesCaptadas ?? c.ccppCaptadas), 0);
  if (key === 'aifinkFacturacion') return conAifink.reduce((s,c) => s + num(c.totalFacturacionAifink), 0);
  if (key === 'mmAAFF') return conMM.length;
  if (key === 'mmCCPP') return conMM.reduce((s,c) => s + num(c.comunidadesCaptadas ?? c.ccppCaptadas), 0);
  if (key === 'mmFacturacion') return conMM.reduce((s,c) => s + num(c.totalFacturacionMM), 0);
  if (key.startsWith('mmsrv_')) {
    const srvKey = key.slice(6); // quita el prefijo "mmsrv_" (6 caracteres) para obtener el campo real, ej. "srv_cae"
    return captados.filter(c => c[srvKey]).length;
  }
  return 0;
}

function crmOkrFmt(valor, formato) {
  return formato === 'eur' ? fmtEUR(valor) : fmtNum(valor);
}

function crmOkrBarra(real, objetivo, color) {
  const pct = objetivo > 0 ? Math.min(100, Math.round(real / objetivo * 100)) : (real > 0 ? 100 : 0);
  return `<div style="display:flex;align-items:center;gap:8px;">
    <div style="flex:1;height:10px;background:var(--border);border-radius:6px;overflow:hidden;">
      <div style="height:100%;width:${pct}%;background:linear-gradient(90deg, ${color}99, ${color});border-radius:6px;"></div>
    </div>
    <span style="font-size:11px;font-weight:700;color:${color};white-space:nowrap;">${pct}%</span>
  </div>`;
}

// Estado de una meta volante o del objetivo final, según fecha de hoy:
// cumplida (ya se alcanzó el valor), a-tiempo (no tocaba aún) o atrasada
// (ya pasó la fecha y no se ha llegado al valor).
// Paleta pensada para evitar el amarillo puro y el rojo estridente: verde
// para lo cumplido, azul (el mismo tono que ya usa la app) para "en plazo"
// y un terracota suave — en vez de rojo vivo — para lo atrasado.
function crmOkrEstadoCheckpoint(real, valor, fecha) {
  if (real >= valor) return { label: 'Cumplida', bg: '#D1FAE5', color: '#0F7A5C' };
  if (!fecha) return { label: 'Pendiente', bg: '#F1F0F9', color: '#6B6690' };
  const hoyStr = fechaLocalISO(new Date());
  if (fecha < hoyStr) return { label: 'Atrasada', bg: '#F6E7E4', color: '#A85C48' };
  return { label: 'En plazo', bg: '#E3EAFB', color: '#3457B2' };
}

// Proyección de una meta (volante o final): estima, según el ritmo de captación mantenido
// desde el 1 de enero del año de la fecha de esa meta, qué valor se alcanzará en esa fecha.
// Se usa el 1 de enero como referencia porque los objetivos de captación son anuales y no
// se guarda una fecha de "inicio" explícita por objetivo.
function crmOkrProyeccion(real, valorObjetivo, fecha) {
  if (!fecha || valorObjetivo <= 0) return null;
  const hoy = new Date();
  const fechaFin = new Date(fecha + 'T00:00:00');
  const inicioAnio = new Date(fechaFin.getFullYear(), 0, 1);
  const diasTotales = Math.max(1, Math.round((fechaFin - inicioAnio) / 86400000));
  const diasTranscurridos = Math.max(0, Math.round((hoy - inicioAnio) / 86400000));
  if (diasTranscurridos <= 0) return null; // el año de referencia de la meta aún no ha empezado
  const ritmoDiario = real / diasTranscurridos;
  const valorProyectado = ritmoDiario * diasTotales;
  const pct = Math.round(Math.min(999, (valorProyectado / valorObjetivo) * 100));
  return { valorProyectado, pct };
}

function crmOkrMetricaHTML(m) {
  const objetivo = getCRMOkrObjetivo(m.key);
  const real = getCRMOkrRealValor(m.key);
  const puedeEditar = can('canConfig');
  const checkpoints = [...objetivo.metas.map(x => ({ ...x, esFinal: false })), { ...objetivo.final, esFinal: true }]
    .filter(cp => cp.valor > 0)
    .sort((a,b) => (a.fecha||'9999').localeCompare(b.fecha||'9999'));

  return `<div style="margin-bottom:18px;padding-bottom:16px;border-bottom:1px solid var(--border);">
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;">
      <span style="font-size:12px;font-weight:600;">${esc(m.label)}</span>
      <span style="font-size:13px;display:flex;align-items:center;gap:8px;">
        <b style="color:${m.color};">${crmOkrFmt(real, m.formato)}</b>
        <span style="color:var(--muted);">/ ${objetivo.final.valor ? crmOkrFmt(objetivo.final.valor, m.formato) + (objetivo.final.fecha ? ' ('+fmtFechaCorta(new Date(objetivo.final.fecha+'T00:00:00').getTime())+')' : '') : 'sin objetivo'}</span>
        ${puedeEditar ? `<button onclick="abrirModalObjetivoOkr('${m.key}')" class="btn-sm" style="padding:2px 8px;" title="Editar objetivo"><i class="ti ti-edit" style="font-size:11px;"></i></button>` : ''}
      </span>
    </div>
    ${crmOkrBarra(real, objetivo.final.valor, m.color)}
    ${checkpoints.length ? `<div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
      ${checkpoints.map(cp => {
        const est = crmOkrEstadoCheckpoint(real, cp.valor, cp.fecha);
        const avancePct = cp.valor > 0 ? Math.round(Math.min(100, real / cp.valor * 100)) : 0;
        const proy = crmOkrProyeccion(real, cp.valor, cp.fecha);
        const proyColor = proy ? (proy.pct >= 100 ? '#0F7A5C' : proy.pct >= 70 ? '#3457B2' : '#A85C48') : null;
        return `<div style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:9px 11px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:7px;">
            <span style="font-size:11px;font-weight:600;">${cp.esFinal ? '🏁 Meta final' : '🚩 Meta volante'} — ${crmOkrFmt(cp.valor, m.formato)}${cp.fecha ? ' · '+fmtFechaCorta(new Date(cp.fecha+'T00:00:00').getTime()) : ''}</span>
            <span style="font-size:10px;font-weight:700;padding:3px 9px;border-radius:12px;background:${est.bg};color:${est.color};white-space:nowrap;">${est.label}</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <div style="flex:1;min-width:60px;height:7px;background:var(--border);border-radius:5px;overflow:hidden;">
              <div style="height:100%;width:${avancePct}%;background:linear-gradient(90deg, ${m.color}99, ${m.color});border-radius:5px;"></div>
            </div>
            <span style="font-size:10px;font-weight:700;color:${m.color};white-space:nowrap;">${avancePct}% avance</span>
            ${proy ? `<span style="font-size:10px;font-weight:700;color:${proyColor};white-space:nowrap;" title="Según el ritmo de captación mantenido desde el 1 de enero, es lo que se proyecta alcanzar en esa fecha">≈ ${proy.pct}% proyección</span>` : ''}
          </div>
        </div>`;
      }).join('')}
    </div>` : ''}
  </div>`;
}

function renderCRMOkr() {
  const el = document.getElementById('crm-okr-content');
  if (!el) return;
  const puedeEditar = can('canConfig');
  const metricasAifink = CRM_OKR_METRICAS.filter(m => m.grupo === 'aifink');
  const metricasMM = CRM_OKR_METRICAS.filter(m => m.grupo === 'mm');
  const metricasMMSrv = CRM_OKR_METRICAS.filter(m => m.grupo === 'mmsrv');

  el.innerHTML = `
    <p style="font-size:12px;color:var(--muted);margin-bottom:16px;">
      El "Real" se calcula solo a partir de los contactos que ya estén en etapa "Cliente Captado" — en cuanto cierras uno, este seguimiento se actualiza al momento. Cada objetivo puede llevar, además de la meta final (🏁), metas volantes intermedias (🚩); cada una muestra su propio % de avance y una proyección (según el ritmo de captación mantenido desde el 1 de enero) de a dónde se llegará en su fecha.
    </p>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px;">
      <div class="dash-card" style="background:#F0FBF6;border-color:#A9CFBB;">
        <div class="dash-card-header"><i class="ti ti-building" style="color:#1D4ED8;" aria-hidden="true"></i><span>Aifink</span></div>
        <div style="margin-top:14px;">
          ${metricasAifink.map(crmOkrMetricaHTML).join('')}
        </div>
      </div>

      <div class="dash-card" style="background:#EFF6FF;border-color:#BFDBFE;">
        <div class="dash-card-header"><i class="ti ti-building-store" style="color:var(--purple);" aria-hidden="true"></i><span>Moore Market</span></div>
        <div style="margin-top:14px;">
          ${metricasMM.map(crmOkrMetricaHTML).join('')}
        </div>
      </div>
    </div>

    <div class="dash-card" style="margin-top:16px;">
      <div class="dash-card-header"><i class="ti ti-list-check" style="color:var(--purple);" aria-hidden="true"></i><span>Servicios Moore Market contratados</span></div>
      <div style="margin-top:14px;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:0 24px;">
        ${metricasMMSrv.map(crmOkrMetricaHTML).join('')}
      </div>
    </div>
    ${!puedeEditar ? '<p style="font-size:11px;color:var(--muted);margin-top:10px;">Solo Admin puede modificar los objetivos.</p>' : ''}`;
}

// ── ESTADÍSTICAS DE VENTA Y CONTACTOS ───────────────────────────────────────
// data.crmActividad guarda un registro independiente por cada "contacto
// nuevo" (alta de un contacto CRM) y cada "seguimiento" (entrada añadida al
// histórico de un contacto ya existente) — ver el registro en el callback
// de guardado de openModalCRM. Aquí se filtran y agregan para el KPI de
// conversión: cuántos contactos se han hecho, por comercial y por periodo.
let chartCRMActividad = null;
let chartCRMSeguimiento = null;
let chartCRMCaptados = null;
let crmStatsFiltro = { comercial: '', origen: '', periodo: 'mes' }; // hoy | semana | mes | anio | todo

function crmStatsRangoDesde(periodo) {
  const hoy = new Date(); hoy.setHours(0,0,0,0);
  if (periodo === 'hoy') return new Date(hoy);
  if (periodo === 'semana') {
    const d = new Date(hoy);
    const dow = (d.getDay() + 6) % 7; // lunes = inicio de semana
    d.setDate(d.getDate() - dow);
    return d;
  }
  if (periodo === 'mes')  return new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  if (periodo === 'anio') return new Date(hoy.getFullYear(), 0, 1);
  return null; // 'todo'
}

function crmStatsSetPeriodo(p) { crmStatsFiltro.periodo = p; renderCRMEstadisticas(); }
function crmStatsSetComercial(v) { crmStatsFiltro.comercial = v; renderCRMEstadisticas(); }
function crmStatsSetOrigen(v) { crmStatsFiltro.origen = v; renderCRMEstadisticas(); }

// Conversión "de cohorte": de los contactos que ENTRARON (nuevo_contacto) o
// tuvieron un SEGUIMIENTO dentro del periodo elegido, ¿cuántos de ESOS
// contactos concretos han llegado a convertirse en cliente, sin importar
// cuándo pasó la conversión en sí? Es distinto de simplemente comparar
// "conversiones en el periodo" contra "altas en el periodo", porque esas
// podrían ser contactos distintos (uno entra en junio y cierra en julio).
function crmCohorteConversion(comercial, desdeStr, origen) {
  const idsContactosReales = new Set((data.contactos||[]).map(c=>c.id));
  const contactoPorId = {};
  (data.contactos||[]).forEach(c => { contactoPorId[c.id] = c; });
  const filtroBase = a => idsContactosReales.has(a.contactoId) && a.fecha && (!desdeStr || a.fecha >= desdeStr) && (!comercial || a.comercial === comercial) && (!origen || a.origen === origen);
  const idsNuevos = new Set((data.crmActividad || []).filter(a => a.tipo === 'nuevo_contacto' && filtroBase(a)).map(a => a.contactoId));
  const idsSeguimiento = new Set((data.crmActividad || []).filter(a => a.tipo === 'seguimiento' && filtroBase(a)).map(a => a.contactoId));
  const idsConvertidos = new Set((data.crmActividad || []).filter(a => a.tipo === 'conversion' && idsContactosReales.has(a.contactoId) && contactoPorId[a.contactoId]?.etapa === 'Cliente Captado' && (!comercial || a.comercial === comercial) && (!origen || a.origen === origen)).map(a => a.contactoId));
  const convDeNuevos = [...idsNuevos].filter(id => idsConvertidos.has(id)).length;
  const convDeSeguimiento = [...idsSeguimiento].filter(id => idsConvertidos.has(id)).length;
  return {
    nuevos: idsNuevos.size, seguimiento: idsSeguimiento.size,
    convDeNuevos, convDeSeguimiento,
    tasaNuevos: idsNuevos.size ? (convDeNuevos / idsNuevos.size * 100) : 0,
    tasaSeguimiento: idsSeguimiento.size ? (convDeSeguimiento / idsSeguimiento.size * 100) : 0,
  };
}

function renderCRMEstadisticas() {
  const el = document.getElementById('crm-stats-content');
  if (!el) return;

  const comerciales = getUsuariosNombresCRM();
  const desde = crmStatsRangoDesde(crmStatsFiltro.periodo);
  const desdeStr = desde ? fechaLocalISO(desde) : null;

  // Nunca contar actividad de contactos que ya no existen (se hayan borrado
  // uno a uno o todos de golpe) — antes solo se limpiaba al pulsar "Vaciar
  // Estadísticas"; ahora se descarta siempre, aunque nadie pulse el botón.
  const idsContactosReales = new Set((data.contactos||[]).map(c=>c.id));
  const contactoPorId = {};
  (data.contactos||[]).forEach(c => { contactoPorId[c.id] = c; });
  let actividad = (data.crmActividad || []).filter(a => idsContactosReales.has(a.contactoId));
  actividad = actividad.filter(a => a.fecha && (!desdeStr || a.fecha >= desdeStr));
  if (crmStatsFiltro.comercial) actividad = actividad.filter(a => a.comercial === crmStatsFiltro.comercial);
  if (crmStatsFiltro.origen) actividad = actividad.filter(a => a.origen === crmStatsFiltro.origen);

  const nuevos = actividad.filter(a => a.tipo === 'nuevo_contacto');
  const segs   = actividad.filter(a => a.tipo === 'seguimiento');
  // Una "conversión"/"descarte" solo cuenta si el contacto SIGUE teniendo esa
  // etapa ahora mismo — si alguien lo reabrió más tarde y ese registro se
  // quedó suelto (p. ej. de antes de que existiera esta comprobación), no
  // debe seguir apareciendo como cerrado para siempre.
  const conversiones = actividad.filter(a => a.tipo === 'conversion' && contactoPorId[a.contactoId]?.etapa === 'Cliente Captado');
  const descartes     = actividad.filter(a => a.tipo === 'descarte' && contactoPorId[a.contactoId]?.etapa === 'Descartado');
  const cohorte = crmCohorteConversion(crmStatsFiltro.comercial, desdeStr, crmStatsFiltro.origen);
  if (currentRole === 'admin') {
    const todasConversiones = (data.crmActividad||[]).filter(a => a.tipo === 'conversion');
    console.log(`Estadísticas CRM: ${todasConversiones.length} registro(s) de tipo "conversion" en crmActividad · filtro periodo desde=${desdeStr||'(todo)'} · comercial=${crmStatsFiltro.comercial||'(todos)'} · origen=${crmStatsFiltro.origen||'(todos)'} · ${conversiones.length} contando tras aplicar todos los filtros`,
      todasConversiones.map(a => ({
        contacto: contactoPorId[a.contactoId]?.empresa_cliente || '(contacto no encontrado, id: '+a.contactoId+')',
        etapaActualDelContacto: contactoPorId[a.contactoId]?.etapa || '(sin contacto)',
        fechaDelRegistro: a.fecha, comercialDelRegistro: a.comercial, origenDelRegistro: a.origen,
        pasaFiltroFecha: !desdeStr || a.fecha >= desdeStr,
        pasaFiltroComercial: !crmStatsFiltro.comercial || a.comercial === crmStatsFiltro.comercial,
        pasaFiltroOrigen: !crmStatsFiltro.origen || a.origen === crmStatsFiltro.origen,
      }))
    );
  }

  const PERIODOS = [['hoy','Hoy'],['semana','Esta semana'],['mes','Este mes'],['anio','Este año'],['todo','Todo']];

  el.innerHTML = `
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px;">
      <select onchange="crmStatsSetComercial(this.value)" class="select-sm">
        <option value="">Todos los comerciales</option>
        ${comerciales.map(n => `<option value="${esc(n)}" ${crmStatsFiltro.comercial===n?'selected':''}>${esc(n)}</option>`).join('')}
      </select>
      <select onchange="crmStatsSetOrigen(this.value)" class="select-sm">
        <option value="">Todos los orígenes</option>
        ${CRM_ORIGENES_LEAD.map(o => `<option value="${esc(o)}" ${crmStatsFiltro.origen===o?'selected':''}>${esc(o)}</option>`).join('')}
      </select>
      <div style="display:flex;gap:4px;background:var(--bg);border:1px solid var(--border);border-radius:var(--r);padding:3px;">
        ${PERIODOS.map(([k,label]) => `<button type="button" onclick="crmStatsSetPeriodo('${k}')" style="font-size:12px;padding:5px 12px;border-radius:6px;border:none;cursor:pointer;white-space:nowrap;background:${crmStatsFiltro.periodo===k?'var(--purple)':'transparent'};color:${crmStatsFiltro.periodo===k?'#fff':'var(--fg)'};font-weight:${crmStatsFiltro.periodo===k?'600':'400'};">${label}</button>`).join('')}
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-bottom:20px;">
      <div class="dash-card" style="padding:16px;">
        <div style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px;">Clientes captados</div>
        <div style="font-size:28px;font-weight:700;color:#0F7A5C;">${conversiones.length}</div>
      </div>
      <div class="dash-card" style="padding:16px;">
        <div style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px;">Conversión · nuevos contactos</div>
        <div style="font-size:28px;font-weight:700;color:${cohorte.tasaNuevos>=30?'#0F7A5C':cohorte.tasaNuevos>=10?'#3457B2':'#A85C48'};">${cohorte.tasaNuevos.toFixed(0)}%</div>
        <div style="font-size:10px;color:var(--muted);margin-top:2px;">${cohorte.convDeNuevos} captados de ${cohorte.nuevos} entrados en el periodo</div>
      </div>
      <div class="dash-card" style="padding:16px;">
        <div style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px;">Conversión · con seguimiento</div>
        <div style="font-size:28px;font-weight:700;color:${cohorte.tasaSeguimiento>=30?'#0F7A5C':cohorte.tasaSeguimiento>=10?'#3457B2':'#A85C48'};">${cohorte.tasaSeguimiento.toFixed(0)}%</div>
        <div style="font-size:10px;color:var(--muted);margin-top:2px;">${cohorte.convDeSeguimiento} captados de ${cohorte.seguimiento} con seguimiento en el periodo</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-bottom:20px;">
      <div class="dash-card" style="padding:16px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px;">
          <div style="font-size:12px;font-weight:600;color:var(--purple);"><i class="ti ti-user-plus" style="font-size:13px;"></i> Nuevos contactos</div>
          <div style="font-size:20px;font-weight:700;color:var(--purple);">${nuevos.length}</div>
        </div>
        <div style="height:180px;"><canvas id="chart-crm-nuevos"></canvas></div>
      </div>
      <div class="dash-card" style="padding:16px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px;">
          <div style="font-size:12px;font-weight:600;color:#1D4ED8;"><i class="ti ti-phone-outgoing" style="font-size:13px;"></i> Contactos de seguimiento</div>
          <div style="font-size:20px;font-weight:700;color:#1D4ED8;">${segs.length}</div>
        </div>
        <div style="height:180px;"><canvas id="chart-crm-seguimiento"></canvas></div>
      </div>
    </div>

    <div class="dash-card" style="padding:16px;margin-bottom:20px;">
      <div style="font-size:12px;font-weight:600;margin-bottom:10px;"><i class="ti ti-chart-bar" style="font-size:13px;color:#0F7A5C;"></i> Clientes captados en el tiempo</div>
      <div style="height:160px;"><canvas id="chart-crm-captados"></canvas></div>
    </div>

    ${!crmStatsFiltro.comercial ? `
    <div class="dash-card" style="padding:0;overflow:hidden;">
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead><tr style="background:var(--bg);">
          <th style="text-align:left;padding:10px 14px;font-size:10px;text-transform:uppercase;color:var(--muted);">Comercial</th>
          <th style="text-align:right;padding:10px 14px;font-size:10px;text-transform:uppercase;color:var(--muted);">Nuevos</th>
          <th style="text-align:right;padding:10px 14px;font-size:10px;text-transform:uppercase;color:var(--muted);">Seguimientos</th>
          <th style="text-align:right;padding:10px 14px;font-size:10px;text-transform:uppercase;color:var(--muted);">Captados</th>
          <th style="text-align:right;padding:10px 14px;font-size:10px;text-transform:uppercase;color:var(--muted);">Descartados</th>
          <th style="text-align:right;padding:10px 14px;font-size:10px;text-transform:uppercase;color:var(--muted);">Conv. · nuevos</th>
          <th style="text-align:right;padding:10px 14px;font-size:10px;text-transform:uppercase;color:var(--muted);">Conv. · seguim.</th>
        </tr></thead>
        <tbody>
          ${comerciales.map(nombre => {
            const n = nuevos.filter(a=>a.comercial===nombre).length;
            const s = segs.filter(a=>a.comercial===nombre).length;
            const c = conversiones.filter(a=>a.comercial===nombre).length;
            const d = descartes.filter(a=>a.comercial===nombre).length;
            if (!n && !s && !c && !d) return '';
            const coh = crmCohorteConversion(nombre, desdeStr, crmStatsFiltro.origen);
            return `<tr style="border-top:1px solid var(--border);">
              <td style="padding:9px 14px;">${esc(nombre)}</td>
              <td style="padding:9px 14px;text-align:right;font-weight:600;">${n}</td>
              <td style="padding:9px 14px;text-align:right;font-weight:600;">${s}</td>
              <td style="padding:9px 14px;text-align:right;font-weight:600;color:#0F7A5C;">${c}</td>
              <td style="padding:9px 14px;text-align:right;font-weight:600;color:#A85C48;">${d}</td>
              <td style="padding:9px 14px;text-align:right;font-weight:600;">${coh.tasaNuevos.toFixed(0)}%</td>
              <td style="padding:9px 14px;text-align:right;font-weight:600;">${coh.tasaSeguimiento.toFixed(0)}%</td>
            </tr>`;
          }).join('') || `<tr><td colspan="7" style="padding:16px;text-align:center;color:var(--muted);">Sin actividad registrada en este periodo.</td></tr>`}
        </tbody>
      </table>
    </div>` : ''}
  `;

  // Tres gráficas independientes (antes era una sola combinada, poco clara):
  // Nuevos contactos, Contactos de seguimiento y Clientes captados, cada
  // una con su color y su propio eje — así se lee de un vistazo cada cosa
  // por separado, en vez de tener que descifrar 3 series apiladas juntas.
  chartCRMActividad = destroyChart(chartCRMActividad);
  chartCRMSeguimiento = destroyChart(chartCRMSeguimiento);
  chartCRMCaptados = destroyChart(chartCRMCaptados);
  const agrupaPorMes = crmStatsFiltro.periodo === 'anio' || crmStatsFiltro.periodo === 'todo';
  const clave = (fecha) => agrupaPorMes ? fecha.slice(0,7) : fecha;
  const claves = [...new Set(actividad.map(a => clave(a.fecha)))].sort();
  const labels = claves.map(k => agrupaPorMes ? k : fmtDate(k));

  const miniChart = (canvasId, serie, valores, color) => {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    return new Chart(canvas, {
      type: 'bar',
      data: { labels, datasets: [{ label: serie, data: valores, backgroundColor: color, borderRadius: 4, maxBarThickness: 34 }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
      }
    });
  };

  const nuevosPorClave = claves.map(k => nuevos.filter(a => clave(a.fecha) === k).length);
  const segsPorClave   = claves.map(k => segs.filter(a => clave(a.fecha) === k).length);
  const convPorClave   = claves.map(k => conversiones.filter(a => clave(a.fecha) === k).length);
  chartCRMActividad   = miniChart('chart-crm-nuevos', 'Nuevos contactos', nuevosPorClave, '#4C45A5');
  chartCRMSeguimiento = miniChart('chart-crm-seguimiento', 'Seguimientos', segsPorClave, '#1D4ED8');
  chartCRMCaptados    = miniChart('chart-crm-captados', 'Clientes captados', convPorClave, '#0F7A5C');
}


// ── Modal de edición de un objetivo (final + metas volantes) ─────────────
let _okrEditandoKey = null;
let _okrMetasTemp = [];

function abrirModalObjetivoOkr(key) {
  if (!can('canConfig')) return;
  const m = CRM_OKR_METRICAS.find(x => x.key === key);
  if (!m) return;
  const objetivo = getCRMOkrObjetivo(key);
  _okrEditandoKey = key;
  _okrMetasTemp = objetivo.metas.map(x => ({ ...x }));

  const body = `
    <p style="font-size:13px;font-weight:600;margin-bottom:12px;">${esc(m.label)} ${m.grupo!=='aifink'?'— Moore Market':'— Aifink'}</p>
    <div style="background:var(--bg);border-radius:var(--r);padding:12px;margin-bottom:14px;">
      <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;margin-bottom:8px;">🏁 Objetivo final</div>
      <div class="form-row">
        <div class="form-group" style="margin:0;"><label>Valor${m.formato==='eur'?' (€)':''}</label><input type="number" min="0" id="okr-final-valor" value="${objetivo.final.valor||''}"></div>
        <div class="form-group" style="margin:0;"><label>Fecha</label><input type="date" id="okr-final-fecha" value="${esc(objetivo.final.fecha||'')}"></div>
      </div>
    </div>
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;">🚩 Metas volantes (opcional)</span>
        <button type="button" onclick="_anadirMetaOkrTemp()" class="btn-sm"><i class="ti ti-plus" aria-hidden="true"></i> Añadir meta</button>
      </div>
      <div id="okr-metas-list"></div>
    </div>`;
  document.getElementById('modal-title').textContent = 'Editar objetivo';
  document.getElementById('modal-body').innerHTML = body;
  document.getElementById('modal-bg').style.display = 'flex';
  document.querySelector('.modal')?.classList.remove('modal-wide');
  const hdrActions = document.getElementById('modal-header-actions');
  if (hdrActions) hdrActions.innerHTML = '';
  _renderOkrMetasTempList();
  _modalCustomCallback = () => {
    _okrMetasTemp = _leerOkrMetasTempDesdeDOM();
    const valorFinal = parseFloat(document.getElementById('okr-final-valor')?.value) || 0;
    const fechaFinal = document.getElementById('okr-final-fecha')?.value || '';
    if (!data.crmOkrObjetivos) data.crmOkrObjetivos = {};
    data.crmOkrObjetivos[_okrEditandoKey] = {
      final: { valor: valorFinal, fecha: fechaFinal },
      metas: _okrMetasTemp.filter(x => x.valor > 0),
    };
    saveData();
    logAction('EDITAR', 'OKR CRM', `Objetivo "${m.label}" actualizado`);
    closeModal();
    renderCRMOkr();
    showToast('Objetivo guardado');
  };
}

function _leerOkrMetasTempDesdeDOM() {
  const filas = document.querySelectorAll('#okr-metas-list [data-meta-row]');
  const metas = [];
  filas.forEach(fila => {
    const valor = parseFloat(fila.querySelector('[data-meta-valor]')?.value) || 0;
    const fecha = fila.querySelector('[data-meta-fecha]')?.value || '';
    if (valor > 0) metas.push({ valor, fecha });
  });
  return metas;
}

function _renderOkrMetasTempList() {
  const el = document.getElementById('okr-metas-list');
  if (!el) return;
  if (!_okrMetasTemp.length) {
    el.innerHTML = '<p style="font-size:12px;color:var(--muted);">Sin metas volantes todavía.</p>';
    return;
  }
  el.innerHTML = _okrMetasTemp.map((meta, i) => `
    <div data-meta-row style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
      <input type="number" min="0" data-meta-valor value="${meta.valor||''}" placeholder="Valor" style="flex:1;">
      <input type="date" data-meta-fecha value="${esc(meta.fecha||'')}" style="flex:1;">
      <button type="button" onclick="_quitarMetaOkrTemp(${i})" class="btn-sm" style="color:#9E2B2B;"><i class="ti ti-trash" style="font-size:12px;"></i></button>
    </div>`).join('');
}

function _anadirMetaOkrTemp() {
  _okrMetasTemp = _leerOkrMetasTempDesdeDOM();
  _okrMetasTemp.push({ valor: 0, fecha: '' });
  _renderOkrMetasTempList();
}

function _quitarMetaOkrTemp(idx) {
  _okrMetasTemp = _leerOkrMetasTempDesdeDOM();
  _okrMetasTemp.splice(idx, 1);
  _renderOkrMetasTempList();
}



function switchCRMSubTab(view) {
  document.querySelectorAll('.crm-subtab-btn').forEach(b => b.classList.toggle('active', b.dataset.crmview === view));
  const vDash  = document.getElementById('crm-view-dashboard');
  const vDet   = document.getElementById('crm-view-detalle');
  const vLeads = document.getElementById('crm-view-leads');
  const vOkr   = document.getElementById('crm-view-okr');
  const vStats = document.getElementById('crm-view-stats');
  if (vDash)  vDash.style.display  = view === 'dashboard' ? '' : 'none';
  if (vDet)   vDet.style.display   = view === 'detalle'   ? '' : 'none';
  if (vLeads) vLeads.style.display = view === 'leads'      ? '' : 'none';
  if (vOkr)   vOkr.style.display   = view === 'okr'        ? '' : 'none';
  if (vStats) vStats.style.display = view === 'stats'      ? '' : 'none';
  if (view === 'dashboard') renderCRMFiltrosDashboard();
  if (view === 'detalle')   renderCRMFiltrosTabla();
  if (view === 'leads')     renderLeads();
  if (view === 'okr')       renderCRMOkr();
  if (view === 'stats')     renderCRMEstadisticas();
}

// ── DASHBOARD CRM ─────────────────────────────────────────────────────────────
function renderCRMDashboard(contactos) {
  const el = document.getElementById('crm-dashboard');
  if (!el) return;

  const todos = contactos;

  // KPIs
  const total     = todos.length;
  const activos   = todos.filter(c => !['Cliente Captado','Descartado'].includes(c.etapa)).length;
  // AAFF en gestión = contactos activos (sin Cliente Captado ni Descartado)
  const enGestion      = todos.filter(c => c.etapa !== 'Cliente Captado' && c.etapa !== 'Descartado');
  const captados       = todos.filter(c => c.etapa === 'Cliente Captado');
  const noCaptados     = todos.filter(c => c.etapa === 'Descartado');

  const aaffEnGestion  = enGestion.length;
  const ccppEnGestion  = enGestion.reduce((s,c)  => s + (parseInt(c.ccppCaptadas)||0), 0);
  const aaffCaptTotal  = captados.length;
  const ccppCaptTotal  = captados.reduce((s,c)   => s + (parseInt(c.ccppCaptadas)||0), 0);
  const aaffNoCapt     = noCaptados.length;
  const ccppNoCapt     = noCaptados.reduce((s,c) => s + (parseInt(c.ccppCaptadas)||0), 0);


  // Funnel por etapa (incluye Descartado, para ver el pipeline completo)
  const funnelHTML = CRM_ETAPAS.map(etapa => {
    const n = todos.filter(c => c.etapa === etapa).length;
    const pct = total > 0 ? Math.round(n/total*100) : 0;
    const ec = CRM_ETAPA_COLOR[etapa] || {bg:'#F3F4F6', color:'#6B7280'};
    return `<div onclick="irADetalleCRMFiltrado('${esc(etapa)}')" style="display:flex;align-items:center;gap:10px;margin-bottom:6px;cursor:pointer;" title="Ver estos contactos en Detalle">
      <span style="font-size:11px;width:140px;flex-shrink:0;color:var(--text);">${esc(etapa)}</span>
      <div style="flex:1;height:20px;background:var(--border);border-radius:4px;overflow:hidden;">
        <div style="height:100%;width:${pct}%;background:${ec.bg};border-right:2px solid ${ec.color};transition:width 0.4s;"></div>
      </div>
      <span style="font-size:12px;font-weight:600;color:${ec.color};width:24px;text-align:right;">${n}</span>
    </div>`;
  }).join('');

  // Cierre de contactos: % captados vs % descartados sobre el total de cerrados,
  // y desglose de los descartados por motivo
  const cerrados     = aaffCaptTotal + aaffNoCapt;
  const pctCaptados   = cerrados > 0 ? Math.round(aaffCaptTotal / cerrados * 100) : 0;
  const pctDescartados = cerrados > 0 ? 100 - pctCaptados : 0;
  const MOTIVOS = ['Precio','Servicio','Relacional','Otros'];
  const motivosBreakdown = MOTIVOS.map(m => {
    const n = noCaptados.filter(c => c.motivoNoCont === m).length;
    const pct = aaffNoCapt > 0 ? Math.round(n / aaffNoCapt * 100) : 0;
    return { motivo: m, n, pct };
  });
  const sinMotivo = noCaptados.filter(c => !c.motivoNoCont).length;

  // Facturación prevista y reparto de comisiones de los cierres "Cliente Captado"
  const totalFacturacionCaptados        = captados.reduce((s,c) => s + (parseFloat(c.totalFacturacionPrevista)||0), 0);
  const totalComisionAAFF               = captados.reduce((s,c) => s + (parseFloat(c.comisionAAFF)||0), 0);
  const totalComisionProveedorVisalia   = captados.reduce((s,c) => s + (parseFloat(c.comisionProveedorVisalia)||0), 0);
  const totalComisionPropia             = captados.reduce((s,c) => s + (parseFloat(c.comisionPropia)||0), 0);
  const totalComunidadesCapt            = captados.reduce((s,c) => s + (parseFloat(c.comunidadesCaptadas)||0), 0);

  const cierreHTML = cerrados === 0
    ? `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;color:var(--muted);font-size:12px;text-align:center;padding:20px 0;">
        <i class="ti ti-target-arrow" style="font-size:22px;margin-bottom:6px;"></i>
        Aún no hay contactos cerrados<br>(Cliente Captado / Descartado)
      </div>`
    : `
      <div style="display:flex;height:22px;border-radius:6px;overflow:hidden;margin-bottom:8px;">
        <div style="width:${pctCaptados}%;background:#7FB89A;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#fff;">${pctCaptados > 12 ? pctCaptados+'%' : ''}</div>
        <div style="width:${pctDescartados}%;background:#D98C8C;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#fff;">${pctDescartados > 12 ? pctDescartados+'%' : ''}</div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:14px;">
        <span style="color:#3E7259;font-weight:600;"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#7FB89A;margin-right:4px;"></span>Captados: ${pctCaptados}% (${aaffCaptTotal})</span>
        <span style="color:#A15A56;font-weight:600;"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#D98C8C;margin-right:4px;"></span>Descartados: ${pctDescartados}% (${aaffNoCapt})</span>
      </div>
      ${aaffNoCapt > 0 ? `
      <div style="font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:8px;padding-top:8px;border-top:1px solid var(--border);">Motivo de descarte</div>
      ${motivosBreakdown.map(mb => `
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;">
          <span style="font-size:11px;width:64px;flex-shrink:0;color:var(--text);">${esc(mb.motivo)}</span>
          <div style="flex:1;height:10px;background:var(--border);border-radius:4px;overflow:hidden;">
            <div style="height:100%;width:${mb.pct}%;background:#F6E7E6;border-right:2px solid #A15A56;"></div>
          </div>
          <span style="font-size:11px;font-weight:700;color:#A15A56;width:52px;text-align:right;">${mb.n} · ${mb.pct}%</span>
        </div>`).join('')}
      ${sinMotivo > 0 ? `<div style="font-size:10px;color:var(--muted);margin-top:4px;">${sinMotivo} descartado(s) sin motivo indicado</div>` : ''}
      ` : ''}`;

  // Filtros rápidos encima de tabla (se añaden al final del dashboard)
  const fAifinkActual    = document.getElementById('crm-filter-aifink')?.value || '';
  const fMotivo = document.getElementById('crm-filter-motivo')?.value || '';

  el.innerHTML = `
    <!-- KPIs + Cierre de contactos -->
    <div style="display:flex;gap:12px;margin-bottom:16px;flex-wrap:wrap;align-items:stretch;">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;flex:2 1 380px;">
        <div class="kpi-card" style="border-top:3px solid var(--purple);cursor:pointer;" onclick="irADetalleCRMFiltrado()" title="Ver estos contactos en Detalle">
          <div class="kpi-icon-row"><i class="ti ti-users" style="color:var(--purple)" aria-hidden="true"></i><div class="kpi-label">TOTAL CONTACTOS</div></div>
          <div class="kpi-val">${total}</div>
          <div class="kpi-sub">${activos} activos</div>
        </div>
        <div class="kpi-card" style="border-top:3px solid #F59E0B;cursor:pointer;" onclick="irADetalleCRMFiltrado(['Pendiente Contacto','Pendiente Respuesta','En Seguimiento','En Proceso de Implantación'])" title="Ver estos contactos en Detalle">
          <div class="kpi-icon-row"><i class="ti ti-building" style="color:#F59E0B" aria-hidden="true"></i><div class="kpi-label">AAFF EN GESTIÓN</div></div>
          <div class="kpi-val">${aaffEnGestion}</div>
          <div class="kpi-sub">${fmtNum(ccppEnGestion)} CCPP gestionadas</div>
        </div>
        <div class="kpi-card" style="border-top:3px solid #7FB89A;cursor:pointer;" onclick="irADetalleCRMFiltrado('Cliente Captado')" title="Ver estos contactos en Detalle">
          <div class="kpi-icon-row"><i class="ti ti-circle-check" style="color:#7FB89A" aria-hidden="true"></i><div class="kpi-label">AAFF CAPTADOS</div></div>
          <div class="kpi-val">${aaffCaptTotal}</div>
          <div class="kpi-sub">${fmtNum(ccppCaptTotal)} CCPP captadas</div>
        </div>
        <div class="kpi-card" style="border-top:3px solid #D98C8C;cursor:pointer;" onclick="irADetalleCRMFiltrado('Descartado')" title="Ver estos contactos en Detalle">
          <div class="kpi-icon-row"><i class="ti ti-circle-x" style="color:#D98C8C" aria-hidden="true"></i><div class="kpi-label">AAFF DESCARTADOS</div></div>
          <div class="kpi-val">${aaffNoCapt}</div>
          <div class="kpi-sub">${fmtNum(ccppNoCapt)} CCPP descartadas</div>
        </div>
      </div>
      <div class="dash-card" style="flex:1 1 260px;margin:0;">
        <div class="dash-card-header">
          <i class="ti ti-target-arrow" aria-hidden="true"></i>
          <span>Cierre de Contactos</span>
        </div>
        <div style="margin-top:12px;">${cierreHTML}</div>
      </div>
    </div>
    <!-- Funnel + Servicios -->
    <div class="crm-funnel-servicios" style="display:grid;grid-template-columns:0.8fr 1.2fr;gap:12px;">
      <div class="dash-card">
        <div class="dash-card-header">
          <i class="ti ti-filter" aria-hidden="true"></i>
          <span>Pipeline por Estado AAFF</span>
        </div>
        <div style="margin-top:12px;">${funnelHTML}</div>
        <div class="pipeline-resumen" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
          <div style="text-align:center;background:var(--bg);border-radius:var(--r);padding:8px;">
            <div style="font-size:16px;font-weight:700;color:#F59E0B;">${aaffEnGestion}</div>
            <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;">AAFF en gestión</div>
            <div style="font-size:10px;color:var(--muted);">${fmtNum(ccppEnGestion)} CCPP</div>
          </div>
          <div style="text-align:center;background:var(--bg);border-radius:var(--r);padding:8px;">
            <div style="font-size:16px;font-weight:700;color:#7FB89A;">${aaffCaptTotal}</div>
            <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;">AAFF captados</div>
            <div style="font-size:10px;color:var(--muted);">${fmtNum(ccppCaptTotal)} CCPP</div>
          </div>
          <div style="text-align:center;background:var(--bg);border-radius:var(--r);padding:8px;">
            <div style="font-size:16px;font-weight:700;color:#D98C8C;">${aaffNoCapt}</div>
            <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;">AAFF no captados</div>
            <div style="font-size:10px;color:var(--muted);">${fmtNum(ccppNoCapt)} CCPP</div>
          </div>
        </div>
      </div>
      <div class="dash-card">
        <div class="dash-card-header">
          <i class="ti ti-chart-pie" aria-hidden="true"></i>
          <span>Seguimiento de servicios</span>
        </div>
        <div style="margin-top:12px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
          <!-- TOTAL OFERTADOS -->
          <div>
            <div style="font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:10px;padding-bottom:4px;border-bottom:2px solid var(--border);">📋 Total Ofertados</div>
            <div style="font-size:11px;font-weight:700;color:#1D4ED8;margin-bottom:6px;">Aifink</div>
            ${(()=>{const n=todos.filter(c=>c.srv_aifink).length;const pct=total>0?Math.round(n/total*100):0;return '<div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;"><div style="flex:1;height:12px;background:var(--border);border-radius:4px;overflow:hidden;"><div style="height:100%;width:'+pct+'%;background:#DBEAFE;border-right:2px solid #1D4ED8;"></div></div><span style="font-size:12px;font-weight:700;color:#1D4ED8;width:20px;">'+n+'</span></div>';})()}
            <div style="font-size:11px;font-weight:700;color:var(--purple);margin-bottom:6px;">Moore Market</div>
            ${(()=>{
              return [['CAE','srv_cae'],['Cert.','srv_certificados'],['RGPD','srv_rgpd'],['CAE+RGPD','srv_cae_rgpd'],['Pack','srv_pack_completo']].map(([label,key])=>{
                const n=todos.filter(c=>c[key]).length;
                const pct=total>0?Math.round(n/total*100):0;
                return '<div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;"><span style="font-size:11px;width:60px;flex-shrink:0;color:var(--text);">'+label+'</span><div style="flex:1;height:10px;background:var(--border);border-radius:4px;overflow:hidden;"><div style="height:100%;width:'+pct+'%;background:#EDE9FE;border-right:2px solid #5B21B6;"></div></div><span style="font-size:11px;font-weight:700;color:#5B21B6;width:18px;">'+n+'</span></div>';
              }).join('');
            })()}
          </div>
          <!-- PENDIENTES (ofertados que siguen en gestión: ni Cliente Captado ni Descartado) -->
          <div style="background:#F4F4F5;border-radius:var(--r);padding:10px;">
            <div style="font-size:10px;font-weight:700;color:#71717A;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:10px;padding-bottom:4px;border-bottom:2px solid #D4D4D8;">⏳ Pendientes</div>
            <div style="font-size:11px;font-weight:700;color:#1D4ED8;margin-bottom:6px;">Aifink</div>
            ${(()=>{const n=enGestion.filter(c=>c.srv_aifink).length;const pct=total>0?Math.round(n/total*100):0;return '<div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;"><div style="flex:1;height:12px;background:#E4E4E7;border-radius:4px;overflow:hidden;"><div style="height:100%;width:'+pct+'%;background:#D4D4D8;border-right:2px solid #71717A;"></div></div><span style="font-size:12px;font-weight:700;color:#52525B;width:20px;">'+n+'</span></div>';})()}
            <div style="font-size:11px;font-weight:700;color:var(--purple);margin-bottom:6px;">Moore Market</div>
            ${(()=>{
              return [['CAE','srv_cae'],['Cert.','srv_certificados'],['RGPD','srv_rgpd'],['CAE+RGPD','srv_cae_rgpd'],['Pack','srv_pack_completo']].map(([label,key])=>{
                const n=enGestion.filter(c=>c[key]).length;
                const pct=total>0?Math.round(n/total*100):0;
                return '<div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;"><span style="font-size:11px;width:60px;flex-shrink:0;color:var(--text);">'+label+'</span><div style="flex:1;height:10px;background:#E4E4E7;border-radius:4px;overflow:hidden;"><div style="height:100%;width:'+pct+'%;background:#D4D4D8;border-right:2px solid #71717A;"></div></div><span style="font-size:11px;font-weight:700;color:#52525B;width:18px;">'+n+'</span></div>';
              }).join('');
            })()}
          </div>
          <!-- CONTRATADOS (solo Cliente Captado) -->
          <div style="background:#F3F7F4;border-radius:var(--r);padding:10px;">
            <div style="font-size:10px;font-weight:700;color:#3E7259;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:10px;padding-bottom:4px;border-bottom:2px solid #7FB89A;">✅ Contratados</div>
            <div style="font-size:11px;font-weight:700;color:#1D4ED8;margin-bottom:6px;">Aifink</div>
            ${(()=>{const n=captados.filter(c=>c.srv_aifink).length;const pct=captados.length>0?Math.round(n/captados.length*100):0;return '<div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;"><div style="flex:1;height:12px;background:#E6F2EB;border-radius:4px;overflow:hidden;"><div style="height:100%;width:'+pct+'%;background:#A9CFBB;border-right:2px solid #5C9E7C;"></div></div><span style="font-size:12px;font-weight:700;color:#3E7259;width:20px;">'+n+'</span></div>';})()}
            <div style="font-size:11px;font-weight:700;color:var(--purple);margin-bottom:6px;">Moore Market</div>
            ${(()=>{
              return [['CAE','srv_cae'],['Cert.','srv_certificados'],['RGPD','srv_rgpd'],['CAE+RGPD','srv_cae_rgpd'],['Pack','srv_pack_completo']].map(([label,key])=>{
                const n=captados.filter(c=>c[key]).length;
                const pct=captados.length>0?Math.round(n/captados.length*100):0;
                return '<div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;"><span style="font-size:11px;width:60px;flex-shrink:0;color:var(--text);">'+label+'</span><div style="flex:1;height:10px;background:#E6F2EB;border-radius:4px;overflow:hidden;"><div style="height:100%;width:'+pct+'%;background:#A9CFBB;border-right:2px solid #5C9E7C;"></div></div><span style="font-size:11px;font-weight:700;color:#3E7259;width:18px;">'+n+'</span></div>';
              }).join('');
            })()}
          </div>
        </div>
      </div>
    </div>

    <!-- Facturación prevista y reparto de comisiones (cierres "Cliente Captado") -->
    <div class="dash-card" style="margin-top:12px;">
      <div class="dash-card-header">
        <i class="ti ti-cash" aria-hidden="true"></i>
        <span>Facturación y Comisiones — Cierres Captados</span>
      </div>
      ${aaffCaptTotal === 0 ? `
      <p style="color:var(--muted);font-size:13px;margin-top:12px;">Aún no hay contactos cerrados como "Cliente Captado".</p>
      ` : `
      <div class="crm-facturacion-kpis" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:12px;">
        <div style="text-align:center;background:#F0FBF6;border:1px solid #A9CFBB;border-radius:var(--r);padding:10px;">
          <div style="font-size:16px;font-weight:700;color:#3E7259;">${fmtEUR(totalFacturacionCaptados)}</div>
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;">Facturación prevista</div>
          <div style="font-size:10px;color:var(--muted);">${fmtNum(totalComunidadesCapt)} comunidades</div>
        </div>
        <div style="text-align:center;background:var(--bg);border-radius:var(--r);padding:10px;">
          <div style="font-size:16px;font-weight:700;color:var(--purple);">${fmtEUR(totalComisionAAFF)}</div>
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;">Comisión AAFF</div>
        </div>
        <div style="text-align:center;background:var(--bg);border-radius:var(--r);padding:10px;">
          <div style="font-size:16px;font-weight:700;color:var(--purple);">${fmtEUR(totalComisionProveedorVisalia)}</div>
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;">Comisión Proveedor Visalia</div>
        </div>
        <div style="text-align:center;background:var(--bg);border-radius:var(--r);padding:10px;">
          <div style="font-size:16px;font-weight:700;color:var(--purple);">${fmtEUR(totalComisionPropia)}</div>
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;">Comisión Propia</div>
        </div>
      </div>
      <div style="overflow-x:auto;margin-top:14px;">
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead>
            <tr style="border-bottom:1px solid var(--border);">
              <th style="text-align:left;padding:6px 8px;color:var(--muted);font-weight:600;font-size:10px;text-transform:uppercase;">AAFF</th>
              <th style="text-align:right;padding:6px 8px;color:var(--muted);font-weight:600;font-size:10px;text-transform:uppercase;">Comunidades</th>
              <th style="text-align:right;padding:6px 8px;color:#1D4ED8;font-weight:600;font-size:10px;text-transform:uppercase;">Facturación Aifink</th>
              <th style="text-align:right;padding:6px 8px;color:var(--purple);font-weight:600;font-size:10px;text-transform:uppercase;">Facturación MM</th>
              <th style="text-align:right;padding:6px 8px;color:var(--muted);font-weight:600;font-size:10px;text-transform:uppercase;">Total Facturación</th>
              <th style="text-align:right;padding:6px 8px;color:var(--muted);font-weight:600;font-size:10px;text-transform:uppercase;">Com. AAFF</th>
              <th style="text-align:right;padding:6px 8px;color:var(--muted);font-weight:600;font-size:10px;text-transform:uppercase;">Com. Prov. Visalia</th>
              <th style="text-align:right;padding:6px 8px;color:var(--muted);font-weight:600;font-size:10px;text-transform:uppercase;">Com. Propia</th>
            </tr>
          </thead>
          <tbody>
            ${captados.filter(c => (parseFloat(c.totalFacturacionPrevista)||0) > 0).map(c => `
            <tr style="border-bottom:1px solid var(--border);">
              <td style="padding:6px 8px;font-weight:600;">${esc(c.empresa_cliente||'—')}</td>
              <td style="padding:6px 8px;text-align:right;">${fmtNum(c.comunidadesCaptadas||0)}</td>
              <td style="padding:6px 8px;text-align:right;color:#1D4ED8;">${fmtEUR(c.totalFacturacionAifink||0)}</td>
              <td style="padding:6px 8px;text-align:right;color:var(--purple);">${fmtEUR(c.totalFacturacionMM||0)}</td>
              <td style="padding:6px 8px;text-align:right;font-weight:600;color:#3E7259;">${fmtEUR(c.totalFacturacionPrevista||0)}</td>
              <td style="padding:6px 8px;text-align:right;">${fmtEUR(c.comisionAAFF||0)}</td>
              <td style="padding:6px 8px;text-align:right;">${fmtEUR(c.comisionProveedorVisalia||0)}</td>
              <td style="padding:6px 8px;text-align:right;">${fmtEUR(c.comisionPropia||0)}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
      `}
    </div>`;
}

// ── LISTA DE CONTACTOS ────────────────────────────────────────────────────────
function renderCRMList(contactos) {
  const el = document.getElementById('crm-list');
  if (!el) return;

  if (!contactos.length) {
    el.innerHTML = `<div class="empty-state"><i class="ti ti-users"></i><p>No hay contactos comerciales. Pulsa "+ Nuevo contacto" para añadir.</p></div>`;
    return;
  }

  const ordenEtapa = Object.fromEntries(CRM_ETAPAS.map((e,i) => [e,i]));
  if (crmOrdenCampo) {
    const dir = crmOrdenDir === 'asc' ? 1 : -1;
    contactos = [...contactos].sort((a,b) => {
      let va, vb;
      if (crmOrdenCampo === 'etapa') {
        va = ordenEtapa[a.etapa] ?? 99; vb = ordenEtapa[b.etapa] ?? 99;
      } else if (crmOrdenCampo === 'ccpp') {
        va = parseFloat(a.ccppCaptadas) || 0; vb = parseFloat(b.ccppCaptadas) || 0;
      } else {
        va = (a[crmOrdenCampo] || '').toString().toLowerCase();
        vb = (b[crmOrdenCampo] || '').toString().toLowerCase();
      }
      if (va < vb) return -1 * dir;
      if (va > vb) return 1 * dir;
      return 0;
    });
  } else {
    contactos = [...contactos].sort((a,b) => (ordenEtapa[a.etapa]??99) - (ordenEtapa[b.etapa]??99));
  }
  // Flecha indicadora de orden actual, para pintar en la cabecera de la columna correspondiente
  const flechaOrden = campo => crmOrdenCampo === campo ? (crmOrdenDir === 'asc' ? ' <i class="ti ti-arrow-up" style="font-size:11px;"></i>' : ' <i class="ti ti-arrow-down" style="font-size:11px;"></i>') : '';
  const thOrden = (campo, label, extraStyle) => `<th onclick="ordenarCRM('${campo}')" style="cursor:pointer;user-select:none;${extraStyle||''}${crmOrdenCampo===campo?'color:var(--purple);':''}" title="Ordenar por ${label}">${label}${flechaOrden(campo)}</th>`;

  // Helper badges servicios
  const srvBadges = c => {
    const items = [];
    if (c.srv_aifink)        items.push('<span style="background:#DBEAFE;color:#1D4ED8;" class="crm-badge">Aifink</span>');
    if (c.srv_cae)           items.push('<span style="background:#EDE9FE;color:#5B21B6;" class="crm-badge">CAE</span>');
    if (c.srv_certificados)  items.push('<span style="background:#EDE9FE;color:#5B21B6;" class="crm-badge">Cert.</span>');
    if (c.srv_rgpd)          items.push('<span style="background:#EDE9FE;color:#5B21B6;" class="crm-badge">RGPD</span>');
    if (c.srv_cae_rgpd)      items.push('<span style="background:#EDE9FE;color:#5B21B6;" class="crm-badge">CAE+RGPD</span>');
    if (c.srv_pack_completo) items.push('<span style="background:#5B21B6;color:#fff;" class="crm-badge">Pack</span>');
    return items.join('');
  };

  const aifinkBadge = c => {
    if (c.interesadoAifink === 'SI')                        return '<span style="background:#DBEAFE;color:#1D4ED8;" class="crm-badge">✅ Sí</span>';
    if (c.interesadoAifink === 'NO')                        return '<span style="background:#FEE2E2;color:#991B1B;" class="crm-badge">❌ No</span>';
    if (c.interesadoAifink === 'A la espera de contabilidad') return '<span style="background:#FEF3C7;color:#B45309;" class="crm-badge">⏳ Contab.</span>';
    return '<span style="color:var(--muted);font-size:11px;">—</span>';
  };

  const normativaBadge = c => {
    if (c.interesNormativas === 'SI')                       return '<span style="background:#DBEAFE;color:#1D4ED8;" class="crm-badge">✅ Sí</span>';
    if (c.interesNormativas === 'NO')                        return '<span style="background:#FEE2E2;color:#991B1B;" class="crm-badge">❌ No</span>';
    if (c.interesNormativas === 'PENDIENTE DE RESPUESTA' || c.interesNormativas === 'INDECISO') return '<span style="background:#F3F4F6;color:#6B7280;" class="crm-badge">⏳ Pend.</span>';
    return '<span style="color:var(--muted);font-size:11px;">—</span>';
  };

  // ── VISTA DESKTOP: tabla ────────────────────────────────────────────────
  const tablaHTML = `
    <div class="crm-table-wrap">
      <table class="crm-table">
        <thead>
          <tr>
            ${thOrden('empresa_cliente', 'AAFF / Empresa', 'white-space:nowrap;')}
            ${thOrden('contacto', 'Contacto')}
            <th onclick="ordenarCRM('responsable')" class="crm-col-presc" style="cursor:pointer;user-select:none;white-space:nowrap;${crmOrdenCampo==='responsable'?'color:var(--purple);':''}" title="Ordenar por Prescriptor / Responsable">Prescriptor / Responsable${flechaOrden('responsable')}</th>
            <th onclick="ordenarCRM('etapa')" class="crm-col-etapa" style="cursor:pointer;user-select:none;${crmOrdenCampo==='etapa'?'color:var(--purple);':''}" title="Ordenar por Etapa">Etapa${flechaOrden('etapa')}</th>
            ${thOrden('interesadoAifink', 'Aifink')}
            ${thOrden('interesNormativas', 'Normativa')}
            <th onclick="ordenarCRM('programaActual')" class="crm-col-programa" style="cursor:pointer;user-select:none;white-space:nowrap;${crmOrdenCampo==='programaActual'?'color:var(--purple);':''}" title="Ordenar por Programa / Competidor">Programa / Competidor${flechaOrden('programaActual')}</th>
            <th>Servicios MM</th>
            ${thOrden('ccpp', 'CCPP')}
            ${thOrden('fechaUltimoContacto', 'Último contacto', 'white-space:nowrap;')}
            <th onclick="ordenarCRM('fechaProximaAccion')" class="crm-col-proxima" style="cursor:pointer;user-select:none;${crmOrdenCampo==='fechaProximaAccion'?'color:var(--purple);':''}" title="Ordenar por Próx. acción">Próx. acción${flechaOrden('fechaProximaAccion')}</th>
            <th class="crm-col-actions" style="width:96px;"></th>
          </tr>
        </thead>
        <tbody>
          ${contactos.map(c => {
            const ec = CRM_ETAPA_COLOR[c.etapa] || {bg:'#F3F4F6', color:'#6B7280'};
            return `<tr class="crm-tr" onclick="openModalCRM('${c.id}')">
              <td>
                <div class="crm-cell-main">${esc(c.empresa_cliente||'—')}</div>
                ${c.etapa==='Descartado'&&c.motivoNoCont ? `<div class="crm-cell-sub" style="color:#991B1B;">✗ ${esc(c.motivoNoCont)}</div>` : ''}
              </td>
              <td>
                <div class="crm-cell-main">${esc(c.contacto||'—')}</div>
                ${c.telefono ? `<div class="crm-cell-sub"><i class="ti ti-phone" style="font-size:10px;"></i> ${esc(c.telefono)}</div>` : ''}
              </td>
              <td class="crm-cell-sub crm-col-presc">
                ${c.prescriptorVisalia ? `<div><i class="ti ti-star" style="color:#F59E0B;font-size:10px;"></i> ${esc(c.prescriptorVisalia)}</div>` : '—'}
                ${c.responsable ? `<div style="color:var(--purple);"><i class="ti ti-user" style="font-size:10px;"></i> ${esc(c.responsable)}</div>` : ''}
              </td>
              <td class="crm-col-etapa">
                <span style="background:${ec.bg};color:${ec.color};font-size:11px;font-weight:600;padding:3px 8px;border-radius:20px;display:inline-block;line-height:1.3;">${esc(c.etapa||'—')}</span>
              </td>
              <td>${aifinkBadge(c)}</td>
              <td>${normativaBadge(c)}</td>
              <td class="crm-cell-sub crm-col-programa">
                ${c.programaActual ? `<div><i class="ti ti-device-desktop" style="font-size:10px;"></i> ${esc(c.programaActual)}</div>` : ''}
                ${c.competidor ? `<div style="color:#A15A56;"><i class="ti ti-briefcase" style="font-size:10px;"></i> ${esc(c.competidor)}</div>` : ''}
                ${(!c.programaActual && !c.competidor) ? '<span style="color:var(--muted);font-size:11px;">—</span>' : ''}
              </td>
              <td>${srvBadges(c) || '<span style="color:var(--muted);font-size:11px;">—</span>'}</td>
              <td class="crm-cell-main" style="text-align:center;">
                ${parseInt(c.ccppCaptadas)||0}
                ${c.etapa==='Cliente Captado' && parseFloat(c.comunidadesCaptadas)>0 ? `<div style="font-size:10px;font-weight:600;color:#065F46;white-space:nowrap;">${fmtNum(c.comunidadesCaptadas)} captadas</div>` : ''}
              </td>
              <td class="crm-cell-sub" style="white-space:nowrap;">
                ${c.fechaUltimoContacto ? fmtDate(c.fechaUltimoContacto) : '<span style="color:var(--muted);font-size:11px;">—</span>'}
              </td>
              <td class="crm-col-proxima">
                ${c.proximaAccion ? `<div class="crm-cell-main" style="color:var(--purple);font-size:11px;">${esc(c.proximaAccion)}</div>` : '<span style="color:var(--muted);font-size:11px;">—</span>'}
                ${c.fechaProximaAccion ? `<div class="crm-cell-sub">${fmtDate(c.fechaProximaAccion)}</div>` : ''}
              </td>
              <td class="crm-col-actions" onclick="event.stopPropagation()" style="text-align:right;white-space:nowrap;">
                <button onclick="openModalCRM('${c.id}')" class="btn-sm" title="Editar" style="padding:0 8px;"><i class="ti ti-edit" style="font-size:12px;"></i></button>
                <button onclick="deleteCRM('${c.id}')" class="btn-sm" title="Eliminar" style="padding:0 8px;color:var(--danger);"><i class="ti ti-trash" style="font-size:12px;"></i></button>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;

  // ── VISTA MÓVIL: cards apiladas ─────────────────────────────────────────
  const cardsHTML = `
    <div class="crm-cards-mob">
      ${contactos.map(c => {
        const ec = CRM_ETAPA_COLOR[c.etapa] || {bg:'#F3F4F6', color:'#6B7280'};
        return `<div class="crm-card-mob" onclick="openModalCRM('${c.id}')">
          <div class="crm-card-mob-header">
            <div>
              <div class="crm-cell-main">${esc(c.empresa_cliente||'Sin nombre')}</div>
              ${c.contacto ? `<div class="crm-cell-sub">${esc(c.contacto)}${c.telefono?' · '+esc(c.telefono):''}</div>` : ''}
            </div>
            <span style="background:${ec.bg};color:${ec.color};font-size:10px;font-weight:600;padding:2px 8px;border-radius:20px;flex-shrink:0;">${esc(c.etapa||'—')}</span>
          </div>
          <div class="crm-card-mob-body">
            ${c.prescriptorVisalia ? `<div class="crm-cell-sub"><i class="ti ti-star" style="color:#F59E0B;font-size:10px;"></i> ${esc(c.prescriptorVisalia)}</div>` : ''}
            ${c.responsable ? `<div class="crm-cell-sub" style="color:var(--purple);"><i class="ti ti-user" style="font-size:10px;"></i> ${esc(c.responsable)}</div>` : ''}
            ${c.programaActual ? `<div class="crm-cell-sub"><i class="ti ti-device-desktop" style="font-size:10px;"></i> ${esc(c.programaActual)}</div>` : ''}
            ${c.competidor ? `<div class="crm-cell-sub" style="color:#A15A56;"><i class="ti ti-briefcase" style="font-size:10px;"></i> ${esc(c.competidor)}</div>` : ''}
            <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px;">
              ${aifinkBadge(c)}
              ${normativaBadge(c)}
              ${srvBadges(c)}
              ${parseInt(c.ccppCaptadas)>0 ? `<span class="crm-badge" style="background:#EDE9FE;color:#5B21B6;">${c.ccppCaptadas} CCPP</span>` : ''}
              ${c.etapa==='Cliente Captado' && parseFloat(c.comunidadesCaptadas)>0 ? `<span class="crm-badge" style="background:#D1FAE5;color:#065F46;">${fmtNum(c.comunidadesCaptadas)} captadas</span>` : ''}
            </div>
            ${c.proximaAccion ? `<div class="crm-cell-sub" style="color:var(--purple);margin-top:4px;"><i class="ti ti-clock" style="font-size:10px;"></i> ${esc(c.proximaAccion)}</div>` : ''}
          </div>
          <div class="crm-card-mob-actions" onclick="event.stopPropagation()">
            <button onclick="openModalCRM('${c.id}')" class="btn-sm"><i class="ti ti-edit" style="font-size:12px;"></i> Editar</button>
            <button onclick="deleteCRM('${c.id}')" class="btn-sm" style="color:var(--danger);"><i class="ti ti-trash" style="font-size:12px;"></i></button>
          </div>
        </div>`;
      }).join('')}
    </div>`;

  el.innerHTML = tablaHTML + cardsHTML;
}


// Gestiona el clic en los chips de etapa del pipeline CRM:
// marca el chip activo, guarda el valor en el input oculto, muestra el aviso
// de "cierre de contacto" para Cliente Captado/Descartado y el motivo para Descartado
function seleccionarEtapaCRM(etapa) {
  const hidden = document.getElementById('crm-etapa');
  if (hidden) hidden.value = etapa;

  document.querySelectorAll('.crm-etapa-chip').forEach(chip => {
    const activo = chip.dataset.etapa === etapa;
    const ec = CRM_ETAPA_COLOR[chip.dataset.etapa] || {color:'#6B7280'};
    chip.style.outline   = activo ? `2px solid ${ec.color}` : 'none';
    chip.style.boxShadow = activo ? `0 0 0 1px ${ec.color}` : 'none';
    const check = chip.querySelector('.crm-etapa-check');
    if (check) check.style.display = activo ? 'inline' : 'none';
  });

  const esCierre = etapa === 'Cliente Captado' || etapa === 'Descartado';
  const aviso = document.getElementById('crm-etapa-cierre-aviso');
  if (aviso) aviso.style.display = esCierre ? 'flex' : 'none';

  const motivoWrap = document.getElementById('crm-motivo-wrap');
  if (motivoWrap) motivoWrap.style.display = etapa === 'Descartado' ? '' : 'none';

  const captadoWrap = document.getElementById('crm-captado-wrap');
  if (captadoWrap) captadoWrap.style.display = etapa === 'Cliente Captado' ? '' : 'none';
}

// Recalcula en tiempo real, dentro del submenú de cierre "Cliente Captado":
// - Total Facturación Prevista = Comunidades Captadas × Precio por Comunidad
// - Comisión Propia = Total Facturación Prevista − Comisión AAFF − Comisión Proveedor Visalia
// ── Formato numérico español (separador de miles "." y decimales ",") ──
// fmtNum: para cifras sueltas (recuentos, CCPP...) sin símbolo de moneda.
// agruparMiles: inserta "." cada 3 dígitos, sin depender de toLocaleString
// (que en algunos navegadores no agrupa correctamente números de 4 cifras).
function agruparMiles(enteroStr) {
  return enteroStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
function fmtNum(v) {
  const n = Number(v || 0);
  const neg = n < 0;
  const abs = Math.round(Math.abs(n) * 100) / 100;
  const entero = Math.trunc(abs);
  const decimales = Math.round((abs - entero) * 100);
  let str = agruparMiles(String(entero));
  if (decimales > 0) str += ',' + String(decimales).padStart(2, '0');
  return (neg ? '-' : '') + str;
}

// parseNumES: convierte un texto con formato español ("1.234,56") a número.
function parseNumES(str) {
  if (str === null || str === undefined || str === '') return 0;
  const limpio = String(str).replace(/\./g, '').replace(',', '.');
  const n = parseFloat(limpio);
  return isNaN(n) ? 0 : n;
}

// formatearMilesCRM: reformatea en vivo un <input> de texto con separador de
// miles mientras el usuario escribe, conservando los decimales tras la coma.
function formatearMilesCRM(el) {
  let valor = el.value;
  // Solo dígitos y una coma decimal
  valor = valor.replace(/[^\d,]/g, '');
  const partes = valor.split(',');
  let entero = partes[0].replace(/^0+(?=\d)/, ''); // quitar ceros a la izquierda
  const decimales = partes.length > 1 ? ',' + partes.slice(1).join('').slice(0,2) : '';
  entero = entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  el.value = entero + decimales;
  if (typeof calcularFacturacionCRM === 'function') calcularFacturacionCRM();
}

// initFormatoMilesCRM: formatea un número guardado (ej. 1234.5) al abrir el
// formulario, para que se muestre ya con separador de miles ("1.234,5").
function initFormatoMilesCRM(v) {
  if (v === undefined || v === null || v === '') return '';
  const n = Number(v);
  if (isNaN(n)) return '';
  const neg = n < 0;
  const abs = Math.round(Math.abs(n) * 100) / 100;
  const entero = Math.trunc(abs);
  const decimales = Math.round((abs - entero) * 100);
  let decStr = '';
  if (decimales > 0) decStr = (decimales % 10 === 0) ? ',' + (decimales / 10) : ',' + String(decimales).padStart(2, '0');
  return (neg ? '-' : '') + agruparMiles(String(entero)) + decStr;
}

// parsePorcentaje: extrae el número de un texto tipo "0,50%" o "2.5" -> 0.5 / 2.5
function parsePorcentaje(str) {
  if (!str) return 0;
  const m = String(str).replace(',', '.').match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : 0;
}

// calcularComisionesMyA: recalcula en vivo, en el formulario de operación M&A,
// el importe de la comisión de Moore Market y el importe a pagar al Sub-Advisor,
// multiplicando cada % por el importe de la inversión.
function calcularComisionesMyA() {
  const inversion = parseNumES(document.getElementById('myap-inversion')?.value);

  const comisionPct = parseNumES(document.getElementById('myap-comision-pct')?.value);
  const elImporte = document.getElementById('myap-comision-importe');
  if (elImporte) elImporte.value = fmtEUR(inversion * (comisionPct / 100));

  const subPct = parsePorcentaje(document.getElementById('myap-comision-sub-pct')?.value);
  const elImporteSub = document.getElementById('myap-comision-sub-importe');
  if (elImporteSub) elImporteSub.value = fmtEUR(inversion * (subPct / 100));
}

// Evita que se marquen a la vez un pack combinado (CAE+RGPD, Pack completo)
// y alguno de los servicios individuales que ya incluye — si no, el
// seguimiento/facturación se duplicaría contando el mismo servicio dos veces.
// Al marcar uno, desmarca automáticamente los que entran en conflicto y avisa.
// Deshabilita (y atenúa visualmente) los campos de precio/cesión de cada
// servicio de Moore Market mientras ese servicio no esté marcado como
// contratado en "Servicios de interés" — así queda claro de un vistazo que,
// si no está marcado, ese importe no cuenta para el total, en vez de dejar
// que se rellene un campo que en realidad no se está sumando a nada.
function actualizarDisponibilidadPreciosMM() {
  const mapa = { cae: 'crm-srv-cae', certificados: 'crm-srv-certificados', rgpd: 'crm-srv-rgpd', cae_rgpd: 'crm-srv-cae-rgpd', pack_completo: 'crm-srv-pack-completo' };
  document.querySelectorAll('.crm-mm-precio-fila').forEach(fila => {
    const srv = fila.dataset.srv;
    const chk = document.getElementById(mapa[srv]);
    const activo = !!chk?.checked;
    fila.style.opacity = activo ? '1' : '0.45';
    fila.querySelectorAll('input').forEach(inp => {
      inp.disabled = !activo;
      inp.style.cursor = activo ? '' : 'not-allowed';
      inp.style.background = activo ? '' : 'var(--bg)';
    });
  });
}

function resolverConflictoServiciosMM(checkbox, key) {
  if (!checkbox.checked) return;
  const desmarcar = (ids) => {
    let huboConflicto = false;
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el && el.checked) { el.checked = false; huboConflicto = true; }
    });
    return huboConflicto;
  };
  let huboConflicto = false;
  if (key === 'srv_pack_completo') {
    huboConflicto = desmarcar(['crm-srv-cae','crm-srv-certificados','crm-srv-rgpd','crm-srv-cae-rgpd']);
  } else if (key === 'srv_cae_rgpd') {
    huboConflicto = desmarcar(['crm-srv-cae','crm-srv-rgpd','crm-srv-pack-completo']);
  } else if (key === 'srv_cae' || key === 'srv_rgpd') {
    huboConflicto = desmarcar(['crm-srv-cae-rgpd','crm-srv-pack-completo']);
  } else if (key === 'srv_certificados') {
    huboConflicto = desmarcar(['crm-srv-pack-completo']);
  }
  if (huboConflicto) showToast('He desmarcado el servicio individual que ya incluye ese pack, para no duplicar el seguimiento.');
}

function calcularFacturacionCRM() {
  const nComunidades = parseNumES(document.getElementById('crm-comunidadesCaptadas')?.value);

  // ── Aifink ──
  const aifinkContratado = document.getElementById('crm-srv-aifink')?.checked || false;
  const precioAifink = parseNumES(document.getElementById('crm-precioComunidadAifink')?.value);
  const totalAifink = aifinkContratado ? nComunidades * precioAifink : 0;
  const elAifink = document.getElementById('crm-totalFacturacionAifink');
  if (elAifink) elAifink.value = fmtEUR(totalAifink);
  const avisoAifink = document.getElementById('crm-aifink-aviso');
  if (avisoAifink) avisoAifink.style.display = (!aifinkContratado && precioAifink > 0) ? 'block' : 'none';

  // ── Moore Market: solo suman los servicios marcados como contratados ──
  // (facturación con el precio, y comisión AAFF con la cesión — el AAFF solo
  // recibe comisión por servicios de Moore Market, nunca por Aifink)
  const serviciosMM = [
    ['crm-srv-cae',          'crm-precioSrv-cae',          'crm-cesionSrv-cae'],
    ['crm-srv-certificados', 'crm-precioSrv-certificados', 'crm-cesionSrv-certificados'],
    ['crm-srv-rgpd',         'crm-precioSrv-rgpd',         'crm-cesionSrv-rgpd'],
    ['crm-srv-cae-rgpd',     'crm-precioSrv-cae_rgpd',     'crm-cesionSrv-cae_rgpd'],
    ['crm-srv-pack-completo','crm-precioSrv-pack_completo','crm-cesionSrv-pack_completo'],
  ];
  let totalMM = 0;
  let comisionAAFF = 0;
  serviciosMM.forEach(([chkId, precioId, cesionId]) => {
    const marcado = document.getElementById(chkId)?.checked || false;
    const precio = parseNumES(document.getElementById(precioId)?.value);
    const cesion = parseNumES(document.getElementById(cesionId)?.value);
    if (marcado) {
      totalMM += nComunidades * precio;
      comisionAAFF += nComunidades * cesion;
    }
  });
  const elMM = document.getElementById('crm-totalFacturacionMM');
  if (elMM) elMM.value = fmtEUR(totalMM);
  const elComisionAAFF = document.getElementById('crm-comisionAAFF');
  if (elComisionAAFF) elComisionAAFF.value = fmtEUR(comisionAAFF);

  // ── Total combinado y reparto de comisiones ──
  const total = totalAifink + totalMM;
  const totalEl = document.getElementById('crm-totalFacturacionPrevista');
  if (totalEl) totalEl.value = fmtEUR(total);

  const comisionVisalia  = parseNumES(document.getElementById('crm-comisionProveedorVisalia')?.value);
  const comisionPropia = total - comisionAAFF - comisionVisalia;
  const propiaEl = document.getElementById('crm-comisionPropia');
  if (propiaEl) {
    const signo = comisionPropia < 0 ? '-' : '';
    propiaEl.value = signo + fmtEUR(Math.abs(comisionPropia));
    propiaEl.style.color = comisionPropia < 0 ? '#B91C1C' : '#3E7259';
    propiaEl.title = comisionPropia < 0 ? 'El reparto asignado a AAFF + Proveedor Visalia supera la facturación prevista.' : '';
  }
}

// ── MODAL NUEVO / EDITAR CONTACTO ─────────────────────────────────────────────
// Seguimiento fechado del contacto CRM: lista de entradas {fecha, texto} que
// se van acumulando cada vez que se registra una llamada/gestión. Se editan
// en memoria (crmSeguimientoTemp) mientras el modal está abierto y se
// guardan junto al resto del contacto al pulsar "Guardar". crmSeguimientoEditIdx
// indica qué entrada (si alguna) se está editando ahora mismo, para pintarla
// como formulario en vez de como texto fijo.
let crmSeguimientoEditIdx = null;

function renderCRMSeguimientoList() {
  const el = document.getElementById('crm-seguimiento-list');
  if (!el) return;
  if (!crmSeguimientoTemp.length) {
    el.innerHTML = `<p style="font-size:12px;color:var(--muted);margin:0;">Todavía no hay entradas de seguimiento.</p>`;
    return;
  }
  // Más recientes primero; las sin fecha (migradas de datos antiguos) van al final.
  const orden = crmSeguimientoTemp
    .map((e, i) => ({ ...e, _i: i }))
    .sort((a, b) => (b.fecha||'').localeCompare(a.fecha||''));
  el.innerHTML = orden.map(e => {
    if (e._i === crmSeguimientoEditIdx) {
      return `<div style="background:var(--bg);border:1px solid var(--purple);border-radius:var(--r);padding:8px 10px;margin-bottom:6px;">
        <div style="display:flex;gap:8px;align-items:flex-start;">
          <input type="date" id="crm-seg-edit-fecha-${e._i}" value="${esc(e.fecha||'')}" style="flex:0 0 140px;">
          <textarea id="crm-seg-edit-texto-${e._i}" style="flex:1;min-height:44px;font-size:12.5px;">${esc(e.texto)}</textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
          <button type="button" onclick="cancelarEdicionCRMSeguimiento()" style="font-size:11px;color:var(--muted);background:none;border:none;cursor:pointer;">Cancelar</button>
          <button type="button" onclick="guardarEdicionCRMSeguimiento(${e._i})" class="btn-sm" style="font-size:11px;"><i class="ti ti-check" style="font-size:12px;"></i> Guardar</button>
        </div>
      </div>`;
    }
    return `<div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r);padding:8px 10px;margin-bottom:6px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
        <span style="font-size:11px;font-weight:700;color:var(--purple);white-space:nowrap;">${e.fecha ? esc(fmtDate(e.fecha)) : 'Sin fecha'}</span>
        <span style="display:flex;gap:10px;flex-shrink:0;">
          <button type="button" onclick="editarCRMSeguimiento(${e._i})" title="Editar esta entrada" style="font-size:11px;color:var(--purple);background:none;border:none;cursor:pointer;"><i class="ti ti-edit" style="font-size:12px;"></i></button>
          <button type="button" onclick="eliminarCRMSeguimiento(${e._i})" title="Eliminar esta entrada" style="font-size:11px;color:var(--danger);background:none;border:none;cursor:pointer;"><i class="ti ti-trash" style="font-size:12px;"></i></button>
        </span>
      </div>
      <div style="font-size:12.5px;color:var(--fg);white-space:pre-wrap;margin-top:2px;">${esc(e.texto)}</div>
    </div>`;
  }).join('');
}

function anadirCRMSeguimiento() {
  const fechaEl = document.getElementById('crm-seg-fecha');
  const textoEl = document.getElementById('crm-seg-texto');
  const texto = textoEl?.value?.trim();
  if (!texto) { showToast('Escribe algo antes de añadir la entrada'); return; }
  const nuevaEntrada = { fecha: fechaEl?.value || fechaLocalISO(new Date()), texto };
  crmSeguimientoTemp.push(nuevaEntrada);
  crmSeguimientoNuevosTemp.push(nuevaEntrada);
  if (textoEl) textoEl.value = '';
  if (fechaEl) fechaEl.value = fechaLocalISO(new Date());
  renderCRMSeguimientoList();
}

function editarCRMSeguimiento(idx) {
  crmSeguimientoEditIdx = idx;
  renderCRMSeguimientoList();
}

function cancelarEdicionCRMSeguimiento() {
  crmSeguimientoEditIdx = null;
  renderCRMSeguimientoList();
}

function guardarEdicionCRMSeguimiento(idx) {
  const fechaEl = document.getElementById('crm-seg-edit-fecha-'+idx);
  const textoEl = document.getElementById('crm-seg-edit-texto-'+idx);
  const texto = textoEl?.value?.trim();
  if (!texto) { showToast('El texto no puede quedar vacío'); return; }
  crmSeguimientoTemp[idx] = { fecha: fechaEl?.value || '', texto };
  crmSeguimientoEditIdx = null;
  renderCRMSeguimientoList();
}

function eliminarCRMSeguimiento(idx) {
  const [borrada] = crmSeguimientoTemp.splice(idx, 1);
  const iNueva = crmSeguimientoNuevosTemp.indexOf(borrada);
  if (iNueva >= 0) crmSeguimientoNuevosTemp.splice(iNueva, 1);
  if (crmSeguimientoEditIdx === idx) crmSeguimientoEditIdx = null;
  renderCRMSeguimientoList();
}

function openModalCRM(id) {
  const c = id ? (data.contactos||[]).find(x=>x.id===id)||{} : {};

  // Histórico de seguimiento (llamadas/notas fechadas): partimos de una copia
  // de lo ya guardado, independiente de los "Comentarios generales".
  crmSeguimientoTemp = Array.isArray(c.seguimiento) ? c.seguimiento.map(e => ({...e})) : [];
  crmSeguimientoEditIdx = null;
  crmSeguimientoNuevosTemp = [];
  // Etapa con la que estaba el contacto ANTES de abrir el modal — se usa al
  // guardar para saber si "acaba de" convertirse en Cliente Captado (o
  // Descartado) en este guardado, y así registrar la conversión una sola
  // vez, no cada vez que se edita un contacto que ya estaba captado.
  crmEtapaOriginal = c.etapa || '';

  // Chips de color para el estado del pipeline (sustituye al <select> nativo)
  // Cliente Captado y Descartado son etapas de CIERRE: se marcan con 🔒 y disparan el aviso
  const ETAPAS_CIERRE = ['Cliente Captado','Descartado'];
  const etapaActual = c.etapa || CRM_ETAPAS[0];
  const etapaChips = CRM_ETAPAS.map(e => {
    const ec = CRM_ETAPA_COLOR[e] || {bg:'#F3F4F6', color:'#6B7280'};
    const esCierre = ETAPAS_CIERRE.includes(e);
    const activo = etapaActual === e;
    return `<button type="button" class="crm-etapa-chip" data-etapa="${esc(e)}" onclick="seleccionarEtapaCRM('${esc(e)}')"
      style="display:flex;align-items:center;gap:6px;padding:7px 12px;border-radius:20px;background:${ec.bg};color:${ec.color};font-size:12px;font-weight:600;cursor:pointer;border:${esCierre?'1.5px dashed '+ec.color+'88':'1px solid '+ec.color+'33'};${activo?`outline:2px solid ${ec.color};box-shadow:0 0 0 1px ${ec.color};`:''}">
      <span class="crm-etapa-check" style="display:${activo?'inline':'none'};">✓</span>${esCierre?'🔒 ':''}${esc(e)}
    </button>`;
  }).join('');

  const motivoOpts = ['Precio','Servicio','Relacional','Otros'].map(m =>
    `<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:13px;background:var(--bg);border:1px solid var(--border);border-radius:var(--r);padding:6px 10px;">
      <input type="radio" name="crm-motivo" value="${m}" ${c.motivoNoCont===m?'checked':''} style="accent-color:var(--purple);">${m}
    </label>`).join('');

  const prescOpts = (data.prescriptores||[]).map(p =>
    `<option value="${esc(p.nombre)}" ${c.prescriptorVisalia===p.nombre?'selected':''}>${esc(p.nombre)} — ${esc(p.zona||'')}</option>`).join('');

  const mmSrvOpts = [
    ['crm-srv-cae','srv_cae','CAE'],
    ['crm-srv-certificados','srv_certificados','Certificados'],
    ['crm-srv-rgpd','srv_rgpd','RGPD'],
    ['crm-srv-cae-rgpd','srv_cae_rgpd','CAE + RGPD'],
    ['crm-srv-pack-completo','srv_pack_completo','Pack completo']
  ].map(([id2,key,label]) =>
    `<label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px;margin-bottom:5px;">
      <input type="checkbox" id="${id2}" ${c[key]?'checked':''} onchange="resolverConflictoServiciosMM(this,'${key}'); actualizarDisponibilidadPreciosMM(); calcularFacturacionCRM();" style="width:15px;height:15px;accent-color:var(--purple);">
      ${label}
    </label>`).join('') +
    `<p style="font-size:11px;color:#A85C48;margin:6px 0 0;display:flex;align-items:flex-start;gap:4px;">
      <i class="ti ti-alert-triangle" style="font-size:12px;flex-shrink:0;margin-top:1px;"></i>
      <span>Si marcas "CAE + RGPD" o "Pack completo", no marques también el servicio individual — se descuenta solo para no duplicar el seguimiento.</span>
    </p>`;

  const aifinkInteresOpts = [
    ['SI','✅ Sí'],['NO','❌ No'],
    ['A la espera de contabilidad','⏳ A la espera de contabilidad']
  ].map(([v,l]) => `<option value="${v}" ${c.interesadoAifink===v?'selected':''}>${l}</option>`).join('');

  const normativaInteresOpts = [
    ['SI','✅ Sí'],['NO','❌ No'],
    ['PENDIENTE DE RESPUESTA','⏳ Pendiente de respuesta']
  ].map(([v,l]) => `<option value="${v}" ${(c.interesNormativas===v || (v==='PENDIENTE DE RESPUESTA' && c.interesNormativas==='INDECISO'))?'selected':''}>${l}</option>`).join('');

  const buildDropdownOpts = (opciones, valorActual) => {
    const lista = (valorActual && !opciones.includes(valorActual)) ? [valorActual, ...opciones] : opciones;
    return lista.map(v => `<option value="${esc(v)}" ${valorActual===v?'selected':''}>${esc(v)}</option>`).join('');
  };
  const programaActualOpts  = buildDropdownOpts(CRM_PROGRAMA_ACTUAL_OPTS, c.programaActual||'');
  const proveedorActualOpts = buildDropdownOpts(CRM_PROVEEDOR_ACTUAL_OPTS, c.competidor||'');

  const eliminarBtn = id ? `<div style="text-align:right;margin-top:4px;">
    <button onclick="deleteCRM('${id}')" style="font-size:12px;color:var(--danger);background:none;border:none;cursor:pointer;">
      <i class="ti ti-trash"></i> Eliminar contacto
    </button>
  </div>` : '';

  const body = `<div class="crm-form-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:0 16px;">

    <div style="grid-column:1/-1;display:grid;grid-template-columns:1.3fr 1fr;gap:0 20px;align-items:start;">
      <div>
        <div style="font-size:11px;font-weight:700;color:var(--purple);text-transform:uppercase;letter-spacing:0.05em;margin:8px 0 12px;padding-bottom:6px;border-bottom:2px solid var(--purple-l);">Estado Pipeline</div>
        <div class="form-group">
          <div style="display:flex;flex-wrap:wrap;gap:8px;">${etapaChips}</div>
          <input type="hidden" id="crm-etapa" value="${esc(etapaActual)}">
          <div id="crm-etapa-cierre-aviso" style="display:${ETAPAS_CIERRE.includes(etapaActual)?'flex':'none'};align-items:center;gap:8px;margin-top:10px;padding:8px 12px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:var(--r);font-size:12px;color:#92400E;">
            <i class="ti ti-lock" style="font-size:14px;"></i>
            <span>Esta etapa <strong>cierra</strong> el contacto: deja de contar como "en gestión" y pasa al sumatorio de captados/descartados del dashboard.</span>
          </div>
        </div>
      </div>
      <div>
        <div style="font-size:11px;font-weight:700;color:var(--purple);text-transform:uppercase;letter-spacing:0.05em;margin:8px 0 12px;padding-bottom:6px;border-bottom:2px solid var(--purple-l);">Prescriptor Visalia</div>
        <div class="form-group">
          <label>Origen del Lead</label>
          <select id="crm-origenLead">
            <option value="">— Selecciona origen —</option>
            ${CRM_ORIGENES_LEAD.map(o => `<option value="${esc(o)}" ${c.origenLead===o?'selected':''}>${esc(o)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label>Prescriptor</label>
          <select id="crm-prescriptorVisalia">
            <option value="">— Sin prescriptor —</option>
            ${prescOpts}
          </select>
        </div>
      </div>
    </div>

    <div class="form-group" id="crm-motivo-wrap" style="display:${c.etapa==='Descartado'?'':'none'};grid-column:1/-1;">
      <label>Motivo de no contratación</label>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">${motivoOpts}</div>
      <textarea id="crm-motivoDetalle" style="margin-top:8px;font-size:12px;min-height:48px;" placeholder="Detalle adicional...">${esc(c.motivoDetalle||'')}</textarea>
    </div>
    <div class="form-group" id="crm-captado-wrap" style="display:${c.etapa==='Cliente Captado'?'':'none'};grid-column:1/-1;background:#F0FBF6;border:1px solid #A9CFBB;border-radius:var(--r);padding:12px 14px;">
      <label style="color:#3E7259;font-weight:700;"><i class="ti ti-circle-check" style="font-size:14px;"></i> Datos del cierre</label>
      <div class="form-group" style="margin:10px 0 0;">
        <label style="font-size:12px;">Comunidades Captadas</label>
        <input id="crm-comunidadesCaptadas" type="text" inputmode="decimal" value="${esc(initFormatoMilesCRM(c.comunidadesCaptadas ?? c.ccppCaptadas))}" placeholder="Nº comunidades" autocomplete="off" oninput="formatearMilesCRM(this)">
      </div>

      <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:var(--r);padding:10px 12px;margin-top:10px;">
        <div style="font-size:11px;font-weight:700;color:#1D4ED8;text-transform:uppercase;margin-bottom:8px;"><i class="ti ti-device-desktop" style="font-size:11px;"></i> Aifink</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div class="form-group" style="margin:0;">
            <label style="font-size:12px;">Facturación por comunidad (€)</label>
            <input id="crm-precioComunidadAifink" type="text" inputmode="decimal" value="${esc(initFormatoMilesCRM(c.precioComunidadAifink))}" placeholder="0" autocomplete="off" oninput="formatearMilesCRM(this)">
          </div>
          <div class="form-group" style="margin:0;">
            <label style="font-size:12px;">Total facturación Aifink (€)</label>
            <input id="crm-totalFacturacionAifink" type="text" value="${esc(fmtEUR(c.totalFacturacionAifink||0))}" readonly style="background:var(--bg);font-weight:700;color:#1D4ED8;">
          </div>
        </div>
        <p id="crm-aifink-aviso" style="font-size:11px;color:#B45309;margin:8px 0 0;display:none;"><i class="ti ti-alert-triangle" style="font-size:11px;"></i> Aifink no está marcado como servicio contratado (más abajo, en "Servicios de interés") — este importe no se sumará al total mientras no lo marques.</p>
      </div>

      <div style="background:#F5F3FF;border:1px solid #DDD6FE;border-radius:var(--r);padding:10px 12px;margin-top:10px;">
        <div style="font-size:11px;font-weight:700;color:var(--purple);text-transform:uppercase;margin-bottom:8px;"><i class="ti ti-building-community" style="font-size:11px;"></i> Moore Market — precio y cesión AAFF por comunidad de cada servicio</div>
        <p style="font-size:11px;color:var(--muted);margin:0 0 10px;">El "Precio/comunidad" de cada servicio es el precio total, con la comisión cedida ya incluida cuando corresponda. Los campos de un servicio se habilitan solo cuando lo marcas como contratado en "Servicios de interés" (más abajo) — así queda claro que si no está marcado, no cuenta.</p>
        <div style="display:flex;flex-direction:column;gap:10px;" id="crm-mm-precios-wrap">
          <div class="crm-mm-precio-fila" data-srv="cae" style="padding-bottom:8px;border-bottom:1px solid #E4DEFB;">
            <label style="font-size:11px;font-weight:600;">CAE</label>
            <div style="display:flex;gap:8px;margin-top:4px;">
              <div style="flex:1;"><label style="font-size:10px;color:var(--muted);">Precio/comunidad (€)</label>
                <input id="crm-precioSrv-cae" type="text" inputmode="decimal" value="${esc(initFormatoMilesCRM(c.precioSrv_cae))}" placeholder="0" autocomplete="off" oninput="formatearMilesCRM(this)"></div>
              <div style="flex:1;"><label style="font-size:10px;color:var(--muted);">Cesión AAFF/comunidad (€)</label>
                <input id="crm-cesionSrv-cae" type="text" inputmode="decimal" value="${esc(initFormatoMilesCRM(c.cesionSrv_cae))}" placeholder="0" autocomplete="off" oninput="formatearMilesCRM(this)"></div>
            </div>
          </div>
          <div class="crm-mm-precio-fila" data-srv="certificados" style="padding-bottom:8px;border-bottom:1px solid #E4DEFB;">
            <label style="font-size:11px;font-weight:600;">Certificados</label>
            <div style="display:flex;gap:8px;margin-top:4px;">
              <div style="flex:1;"><label style="font-size:10px;color:var(--muted);">Precio/comunidad (€)</label>
                <input id="crm-precioSrv-certificados" type="text" inputmode="decimal" value="${esc(initFormatoMilesCRM(c.precioSrv_certificados))}" placeholder="0" autocomplete="off" oninput="formatearMilesCRM(this)"></div>
              <div style="flex:1;"><label style="font-size:10px;color:var(--muted);">Cesión AAFF/comunidad (€)</label>
                <input id="crm-cesionSrv-certificados" type="text" inputmode="decimal" value="${esc(initFormatoMilesCRM(c.cesionSrv_certificados))}" placeholder="0" autocomplete="off" oninput="formatearMilesCRM(this)"></div>
            </div>
          </div>
          <div class="crm-mm-precio-fila" data-srv="rgpd" style="padding-bottom:8px;border-bottom:1px solid #E4DEFB;">
            <label style="font-size:11px;font-weight:600;">RGPD</label>
            <div style="display:flex;gap:8px;margin-top:4px;">
              <div style="flex:1;"><label style="font-size:10px;color:var(--muted);">Precio/comunidad (€)</label>
                <input id="crm-precioSrv-rgpd" type="text" inputmode="decimal" value="${esc(initFormatoMilesCRM(c.precioSrv_rgpd))}" placeholder="0" autocomplete="off" oninput="formatearMilesCRM(this)"></div>
              <div style="flex:1;"><label style="font-size:10px;color:var(--muted);">Cesión AAFF/comunidad (€)</label>
                <input id="crm-cesionSrv-rgpd" type="text" inputmode="decimal" value="${esc(initFormatoMilesCRM(c.cesionSrv_rgpd))}" placeholder="0" autocomplete="off" oninput="formatearMilesCRM(this)"></div>
            </div>
          </div>
          <div class="crm-mm-precio-fila" data-srv="cae_rgpd" style="padding-bottom:8px;border-bottom:1px solid #E4DEFB;">
            <label style="font-size:11px;font-weight:600;">CAE + RGPD</label>
            <div style="display:flex;gap:8px;margin-top:4px;">
              <div style="flex:1;"><label style="font-size:10px;color:var(--muted);">Precio/comunidad (€)</label>
                <input id="crm-precioSrv-cae_rgpd" type="text" inputmode="decimal" value="${esc(initFormatoMilesCRM(c.precioSrv_cae_rgpd))}" placeholder="0" autocomplete="off" oninput="formatearMilesCRM(this)"></div>
              <div style="flex:1;"><label style="font-size:10px;color:var(--muted);">Cesión AAFF/comunidad (€)</label>
                <input id="crm-cesionSrv-cae_rgpd" type="text" inputmode="decimal" value="${esc(initFormatoMilesCRM(c.cesionSrv_cae_rgpd))}" placeholder="0" autocomplete="off" oninput="formatearMilesCRM(this)"></div>
            </div>
          </div>
          <div class="crm-mm-precio-fila" data-srv="pack_completo">
            <label style="font-size:11px;font-weight:600;">Pack completo</label>
            <div style="display:flex;gap:8px;margin-top:4px;">
              <div style="flex:1;"><label style="font-size:10px;color:var(--muted);">Precio/comunidad (€)</label>
                <input id="crm-precioSrv-pack_completo" type="text" inputmode="decimal" value="${esc(initFormatoMilesCRM(c.precioSrv_pack_completo))}" placeholder="0" autocomplete="off" oninput="formatearMilesCRM(this)"></div>
              <div style="flex:1;"><label style="font-size:10px;color:var(--muted);">Cesión AAFF/comunidad (€)</label>
                <input id="crm-cesionSrv-pack_completo" type="text" inputmode="decimal" value="${esc(initFormatoMilesCRM(c.cesionSrv_pack_completo))}" placeholder="0" autocomplete="off" oninput="formatearMilesCRM(this)"></div>
            </div>
          </div>
        </div>
        <p style="font-size:11px;color:var(--muted);margin:10px 0 0;">Solo se suman al total (facturación y cesión AAFF) los servicios marcados como contratados en "Servicios de interés" (más abajo en este formulario).</p>
        <div class="form-group" style="margin:8px 0 0;">
          <label style="font-size:12px;">Total facturación Moore Market (€)</label>
          <input id="crm-totalFacturacionMM" type="text" value="${esc(fmtEUR(c.totalFacturacionMM||0))}" readonly style="background:var(--bg);font-weight:700;color:var(--purple);">
        </div>
      </div>

      <div class="form-group" style="margin:10px 0 0;">
        <label style="font-size:12px;">Total Facturación Prevista (€) <span style="font-weight:400;color:var(--muted);">— Aifink + Moore Market</span></label>
        <input id="crm-totalFacturacionPrevista" type="text" value="${esc(fmtEUR(c.totalFacturacionPrevista||0))}" readonly style="background:var(--bg);font-weight:700;color:#3E7259;">
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px 14px;">
        <div style="grid-column:1/-1;font-size:11px;font-weight:700;color:#3E7259;text-transform:uppercase;letter-spacing:0.04em;margin-top:6px;padding-top:8px;border-top:1px solid #A9CFBB;">Reparto de comisiones</div>
        <div class="form-group" style="margin:0;">
          <label style="font-size:12px;">Comisión AAFF (€) <span style="font-weight:400;color:var(--muted);">— automática, solo servicios MM</span></label>
          <input id="crm-comisionAAFF" type="text" value="${esc(fmtEUR(c.comisionAAFF||0))}" readonly style="background:var(--bg);font-weight:700;color:#3E7259;">
        </div>
        <div class="form-group" style="margin:0;">
          <label style="font-size:12px;">Comisión Proveedor Visalia (€)</label>
          <input id="crm-comisionProveedorVisalia" type="text" inputmode="decimal" value="${esc(initFormatoMilesCRM(c.comisionProveedorVisalia))}" placeholder="0" autocomplete="off" oninput="formatearMilesCRM(this)">
        </div>
        <div class="form-group" style="margin:0;">
          <label style="font-size:12px;">Comisión Propia (€) <span style="font-weight:400;color:var(--muted);">— automática</span></label>
          <input id="crm-comisionPropia" type="text" value="${esc(fmtEUR(c.comisionPropia||0))}" readonly style="background:var(--bg);font-weight:700;color:#3E7259;">
        </div>
      </div>
    </div>

    <div style="grid-column:1/-1;"><div style="font-size:11px;font-weight:700;color:var(--purple);text-transform:uppercase;letter-spacing:0.05em;margin:16px 0 12px;padding-bottom:6px;border-bottom:2px solid var(--purple-l);">Datos del contacto</div></div>
    <div style="grid-column:1/-1;display:grid;grid-template-columns:repeat(4,1fr);gap:0 14px;">
      <div class="form-group"><label>Empresa / AAFF *</label>
        <input id="crm-empresa_cliente" value="${esc(c.empresa_cliente||'')}" placeholder="Nombre de la empresa cliente" autocomplete="off">
      </div>
      <div class="form-group"><label>Persona de contacto</label>
        <input id="crm-contacto" value="${esc(c.contacto||'')}" placeholder="Nombre y apellidos" autocomplete="off">
      </div>
      <div class="form-group"><label>Teléfono</label>
        <input id="crm-telefono" value="${esc(c.telefono||'')}" placeholder="600 000 000" autocomplete="off">
      </div>
      <div class="form-group"><label>Email</label>
        <input id="crm-email_contacto" type="text" inputmode="email" value="${esc(c.email_contacto||'')}" placeholder="email@empresa.com" autocomplete="off">
      </div>
      <div class="form-group" style="margin-bottom:0;"><label>Dirección</label>
        <input id="crm-direccion" value="${esc(c.direccion||'')}" placeholder="C/ Ejemplo, 1" autocomplete="off">
      </div>
      <div class="form-group" style="margin-bottom:0;"><label>Población</label>
        <input id="crm-poblacion" value="${esc(c.poblacion||'')}" placeholder="Ciudad" autocomplete="off">
      </div>
      <div class="form-group" style="margin-bottom:0;"><label>Provincia</label>
        <input id="crm-provincia" value="${esc(c.provincia||'')}" placeholder="Provincia" autocomplete="off">
      </div>
      <div class="form-group" style="margin-bottom:0;"><label>CP</label>
        <input id="crm-cp" value="${esc(c.cp||'')}" placeholder="00000" autocomplete="off">
      </div>
    </div>

    <div style="grid-column:1/-1;"><div style="font-size:11px;font-weight:700;color:var(--purple);text-transform:uppercase;letter-spacing:0.05em;margin:16px 0 12px;padding-bottom:6px;border-bottom:2px solid var(--purple-l);">Oportunidad comercial</div></div>
    <div class="form-group" style="grid-column:1/-1;max-width:260px;"><label>Comunidades en gestión (CCPP)</label>
      <input id="crm-ccppCaptadas" type="number" value="${esc(String(c.ccppCaptadas||''))}" placeholder="Nº comunidades" autocomplete="off">
    </div>

    <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:var(--r);padding:12px;">
      <div style="font-size:11px;font-weight:700;color:#1D4ED8;text-transform:uppercase;margin-bottom:8px;"><i class="ti ti-device-desktop" style="font-size:11px;"></i> Aifink</div>
      <div class="form-group"><label>Interesado en Aifink</label>
        <select id="crm-interesadoAifink">
          <option value="">—</option>
          ${aifinkInteresOpts}
        </select>
      </div>
      <div class="form-group" style="margin-bottom:0;"><label>Programa actual del cliente</label>
        <select id="crm-programaActual">
          <option value="">—</option>
          ${programaActualOpts}
        </select>
      </div>
    </div>
    <div style="background:#F5F3FF;border:1px solid #DDD6FE;border-radius:var(--r);padding:12px;">
      <div style="font-size:11px;font-weight:700;color:var(--purple);text-transform:uppercase;margin-bottom:8px;"><i class="ti ti-building-community" style="font-size:11px;"></i> Moore Market — Normativa</div>
      <div class="form-group"><label>Interés en Normativa</label>
        <select id="crm-interesNormativas">
          <option value="">—</option>
          ${normativaInteresOpts}
        </select>
      </div>
      <div class="form-group"><label>Proveedor competidor</label>
        <select id="crm-competidor">
          <option value="">—</option>
          ${proveedorActualOpts}
        </select>
      </div>
      <div class="form-group" style="margin-bottom:0;"><label>Precio competidor (€) <span style="font-weight:400;color:var(--muted);">— con comisión cedida incluida</span></label>
        <input id="crm-precioCompetidor" value="${esc(c.precioCompetidor||'')}" placeholder="0" autocomplete="off">
      </div>
      <div class="form-group" style="margin-bottom:0;margin-top:10px;"><label>Importe cedido (€)</label>
        <input id="crm-importeCedido" value="${esc(c.importeCedido||'')}" placeholder="0" autocomplete="off">
      </div>
    </div>

    <div style="grid-column:1/-1;"><div style="font-size:11px;font-weight:700;color:var(--purple);text-transform:uppercase;letter-spacing:0.05em;margin:16px 0 12px;padding-bottom:6px;border-bottom:2px solid var(--purple-l);">Servicios de interés</div></div>
    <div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r);padding:12px;">
      <div style="font-size:11px;font-weight:700;color:#1D4ED8;text-transform:uppercase;margin-bottom:8px;">Aifink</div>
      <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px;">
        <input type="checkbox" id="crm-srv-aifink" ${c.srv_aifink?'checked':''} onchange="calcularFacturacionCRM()" style="width:15px;height:15px;accent-color:#1D4ED8;">
        Plataforma Aifink
      </label>
      <div style="margin-top:10px;">
        <label style="font-size:11px;font-weight:600;color:var(--muted);display:block;margin-bottom:3px;">Probabilidad de cierre</label>
        <select id="crm-probabilidadAifink" style="font-size:12px;">
          ${['','Pendiente concretar','Bajo','Medio','Alto','Muy Alto'].map(v => `<option value="${v}" ${c.probabilidadAifink===v?'selected':''}>${v||'—'}</option>`).join('')}
        </select>
      </div>
    </div>
    <div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r);padding:12px;">
      <div style="font-size:11px;font-weight:700;color:var(--purple);text-transform:uppercase;margin-bottom:8px;">Moore Market</div>
      ${mmSrvOpts}
      <div style="margin-top:10px;">
        <label style="font-size:11px;font-weight:600;color:var(--muted);display:block;margin-bottom:3px;">Probabilidad de cierre</label>
        <select id="crm-probabilidadMM" style="font-size:12px;">
          ${['','Pendiente concretar','Bajo','Medio','Alto','Muy Alto'].map(v => `<option value="${v}" ${c.probabilidadMM===v?'selected':''}>${v||'—'}</option>`).join('')}
        </select>
      </div>
    </div>

    <div style="grid-column:1/-1;"><div style="font-size:11px;font-weight:700;color:var(--purple);text-transform:uppercase;letter-spacing:0.05em;margin:16px 0 12px;padding-bottom:6px;border-bottom:2px solid var(--purple-l);">Vinculación y seguimiento</div></div>
    <div style="grid-column:1/-1;display:grid;grid-template-columns:repeat(4,1fr);gap:0 14px;">
      <div class="form-group"><label>Responsable comercial</label>
        <select id="crm-responsable">
          <option value="">—</option>
          ${optListUsuariosCRM(c.responsable||'')}
          ${(c.responsable && !getUsuariosNombresCRM().includes(c.responsable)) ? `<option value="${esc(c.responsable)}" selected>${esc(c.responsable)} (sin acceso al CRM)</option>` : ''}
        </select>
      </div>
      <div class="form-group"><label>Fecha demo</label>
        <input type="date" id="crm-fechaDemo" value="${esc(c.fechaDemo||'')}">
      </div>
      <div class="form-group"><label>Fecha envío propuesta</label>
        <input type="date" id="crm-fechaPropuesta" value="${esc(c.fechaPropuesta||'')}">
      </div>
      <div class="form-group"><label>Fecha firma contrato</label>
        <input type="date" id="crm-fechaContrato" value="${esc(c.fechaContrato||'')}">
      </div>
      <div class="form-group" style="margin-bottom:0;"><label>Fecha inicio implantación</label>
        <input type="date" id="crm-fechaImplantacion" value="${esc(c.fechaImplantacion||'')}">
      </div>
      <div class="form-group" style="margin-bottom:0;"><label>Detalle Próxima Acción</label>
        <input id="crm-proximaAccion" value="${esc(c.proximaAccion||'')}" placeholder="Ej. Llamar para seguimiento" autocomplete="off">
      </div>
      <div class="form-group" style="margin-bottom:0;grid-column:span 2;"><label>Fecha próxima acción</label>
        <input type="date" id="crm-fechaProximaAccion" class="input-proxima-accion" value="${esc(c.fechaProximaAccion||'')}">
      </div>
    </div>

    <div style="grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:0 16px;align-items:start;margin-top:6px;">
      <div class="form-group">
        <label>Comentarios Generales del cliente</label>
        <textarea id="crm-comentariosGenerales" style="min-height:150px;" placeholder="Contexto general del cliente: cómo es, qué le importa, particularidades...">${esc(c.comentariosGenerales || c.observaciones || '')}</textarea>
      </div>
      <div class="form-group">
        <label>Seguimiento</label>
        <p style="font-size:11px;color:var(--muted);margin:0 0 8px;">Registra cada llamada o gestión con su fecha, para poder ver el histórico completo de la captación.</p>
        <div id="crm-seguimiento-list" style="max-height:180px;overflow-y:auto;margin-bottom:8px;"></div>
        <div style="display:flex;gap:8px;align-items:flex-start;background:var(--bg);border:1px solid var(--border);border-radius:var(--r);padding:8px;">
          <input type="date" id="crm-seg-fecha" value="${esc(fechaLocalISO(new Date()))}" style="flex:0 0 140px;">
          <textarea id="crm-seg-texto" placeholder="Ej. Le he llamado y hemos hablado de..." style="flex:1;min-height:44px;font-size:12.5px;"></textarea>
          <button type="button" onclick="anadirCRMSeguimiento()" class="btn-sm" style="flex-shrink:0;white-space:nowrap;"><i class="ti ti-plus" style="font-size:12px;"></i> Añadir</button>
        </div>
      </div>
    </div>
    ${eliminarBtn}
  </div>`;

  _modalCustomCallback = () => {
    const empresa_cliente = document.getElementById('crm-empresa_cliente')?.value?.trim();
    if (!empresa_cliente) { showToast('El nombre de empresa/AAFF es obligatorio'); return; }

    const campos = ['empresa_cliente','contacto','telefono','email_contacto','direccion',
      'poblacion','provincia','cp','etapa','ccppCaptadas','programaActual',
      'origenLead','prescriptorVisalia','interesadoAifink','interesNormativas','competidor','precioCompetidor','importeCedido','motivoDetalle',
      'responsable','fechaDemo','fechaPropuesta','fechaContrato',
      'fechaImplantacion','proximaAccion','fechaProximaAccion','comentariosGenerales'];

    const obj = { id: id || ('crm'+Date.now()) };
    campos.forEach(f => {
      const el = document.getElementById('crm-'+f);
      if (el) obj[f] = el.value?.trim ? el.value.trim() : el.value;
    });
    obj.seguimiento = crmSeguimientoTemp;
    // Fecha del último contacto = la más reciente del histórico de
    // seguimiento (comparación de texto funciona bien porque son fechas
    // ISO "YYYY-MM-DD"). Se recalcula cada vez que se guarda el contacto,
    // así que añadir una entrada de seguimiento nueva la actualiza sola.
    obj.fechaUltimoContacto = crmSeguimientoTemp.reduce((max, e) => (e.fecha && e.fecha > max) ? e.fecha : max, '') || '';

    // Campos numéricos del cierre "Cliente Captado": vienen con formato español
    // (separador de miles ".", decimales ",") desde el input de texto — se
    // convierten aquí a números limpios antes de guardar en Firebase.
    obj.comunidadesCaptadas       = parseNumES(document.getElementById('crm-comunidadesCaptadas')?.value);
    obj.comisionProveedorVisalia  = parseNumES(document.getElementById('crm-comisionProveedorVisalia')?.value);

    // ── Aifink: Comunidades Captadas × Facturación por comunidad (solo si está marcado como contratado) ──
    obj.precioComunidadAifink = parseNumES(document.getElementById('crm-precioComunidadAifink')?.value);
    const aifinkContratadoGuardar = document.getElementById('crm-srv-aifink')?.checked || false;
    obj.totalFacturacionAifink = aifinkContratadoGuardar ? obj.comunidadesCaptadas * obj.precioComunidadAifink : 0;

    // ── Moore Market: suma de (Comunidades Captadas × precio) de cada servicio marcado como contratado,
    // y Comisión AAFF = suma de (Comunidades Captadas × cesión) de esos mismos servicios — el AAFF solo
    // recibe comisión por servicios de Moore Market, nunca por Aifink.
    obj.precioSrv_cae           = parseNumES(document.getElementById('crm-precioSrv-cae')?.value);
    obj.precioSrv_certificados  = parseNumES(document.getElementById('crm-precioSrv-certificados')?.value);
    obj.precioSrv_rgpd          = parseNumES(document.getElementById('crm-precioSrv-rgpd')?.value);
    obj.precioSrv_cae_rgpd      = parseNumES(document.getElementById('crm-precioSrv-cae_rgpd')?.value);
    obj.precioSrv_pack_completo = parseNumES(document.getElementById('crm-precioSrv-pack_completo')?.value);
    obj.cesionSrv_cae           = parseNumES(document.getElementById('crm-cesionSrv-cae')?.value);
    obj.cesionSrv_certificados  = parseNumES(document.getElementById('crm-cesionSrv-certificados')?.value);
    obj.cesionSrv_rgpd          = parseNumES(document.getElementById('crm-cesionSrv-rgpd')?.value);
    obj.cesionSrv_cae_rgpd      = parseNumES(document.getElementById('crm-cesionSrv-cae_rgpd')?.value);
    obj.cesionSrv_pack_completo = parseNumES(document.getElementById('crm-cesionSrv-pack_completo')?.value);
    const serviciosMMGuardar = [
      [document.getElementById('crm-srv-cae')?.checked,           obj.precioSrv_cae,           obj.cesionSrv_cae],
      [document.getElementById('crm-srv-certificados')?.checked,  obj.precioSrv_certificados,  obj.cesionSrv_certificados],
      [document.getElementById('crm-srv-rgpd')?.checked,          obj.precioSrv_rgpd,          obj.cesionSrv_rgpd],
      [document.getElementById('crm-srv-cae-rgpd')?.checked,      obj.precioSrv_cae_rgpd,      obj.cesionSrv_cae_rgpd],
      [document.getElementById('crm-srv-pack-completo')?.checked, obj.precioSrv_pack_completo, obj.cesionSrv_pack_completo],
    ];
    obj.totalFacturacionMM = serviciosMMGuardar.reduce((s,[marcado,precio]) => s + (marcado ? obj.comunidadesCaptadas * (precio||0) : 0), 0);
    obj.comisionAAFF = serviciosMMGuardar.reduce((s,[marcado,,cesion]) => s + (marcado ? obj.comunidadesCaptadas * (cesion||0) : 0), 0);

    // Total facturación prevista del cierre = Facturación Aifink + Facturación Moore Market
    obj.totalFacturacionPrevista = obj.totalFacturacionAifink + obj.totalFacturacionMM;
    // Comisión Propia = Total Facturación Prevista − Comisión AAFF − Comisión Proveedor Visalia
    obj.comisionPropia = obj.totalFacturacionPrevista - obj.comisionAAFF - obj.comisionProveedorVisalia;

    // Radio motivo
    const motivoRadio = document.querySelector('input[name="crm-motivo"]:checked');
    obj.motivoNoCont = motivoRadio ? motivoRadio.value : '';

    // Checkboxes servicios
    obj.srv_aifink        = document.getElementById('crm-srv-aifink')?.checked || false;
    obj.srv_cae           = document.getElementById('crm-srv-cae')?.checked || false;
    obj.srv_certificados  = document.getElementById('crm-srv-certificados')?.checked || false;
    obj.srv_rgpd          = document.getElementById('crm-srv-rgpd')?.checked || false;
    obj.srv_cae_rgpd      = document.getElementById('crm-srv-cae-rgpd')?.checked || false;
    obj.srv_pack_completo = document.getElementById('crm-srv-pack-completo')?.checked || false;
    obj.probabilidadAifink = document.getElementById('crm-probabilidadAifink')?.value || '';
    obj.probabilidadMM = document.getElementById('crm-probabilidadMM')?.value || '';

    if (!data.contactos) data.contactos = [];
    if (id) {
      const idx = data.contactos.findIndex(x=>x.id===id);
      if (idx>=0) data.contactos[idx] = obj; else data.contactos.push(obj);
    } else {
      data.contactos.push(obj);
    }

    // Crear/actualizar/eliminar evento en agenda según la fecha de próxima acción
    // Solo se exige la FECHA; el texto de la acción es opcional (se usa un título por defecto si falta)
    const tieneProxAccion = !!obj.fechaProximaAccion;
    if (!Array.isArray(data.eventos)) data.eventos = [];
    const evId = 'ev_crm_' + obj.id; // id determinista y estable por contacto
    if (tieneProxAccion) {
      obj._eventoAgendaId = evId;  // guardar referencia en el contacto
      const tituloAccion = obj.proximaAccion || 'Seguimiento comercial';
      const eventoAgenda = {
        id: evId,
        titulo: '[CRM] ' + tituloAccion + ' — ' + (obj.empresa_cliente || empresa_cliente),
        fecha: obj.fechaProximaAccion,
        hora: '',
        empresa: obj.empresa || '',
        responsable: obj.responsable || '',
        estado: 'Pendiente',
        notas: 'Próxima acción CRM: ' + (obj.empresa_cliente || empresa_cliente),
        _crmContactoId: obj.id
      };
      const evIdx = data.eventos.findIndex(e => e.id === evId);
      if (evIdx >= 0) data.eventos[evIdx] = eventoAgenda;
      else data.eventos.push(eventoAgenda);
    } else {
      // Sin fecha de próxima acción: eliminar el evento vinculado si existía
      delete obj._eventoAgendaId;
      const evIdx = data.eventos.findIndex(e => e.id === evId);
      if (evIdx >= 0) data.eventos.splice(evIdx, 1);
    }

    // Asegurar que el contacto tiene _eventoAgendaId actualizado
    const idxFinal = data.contactos.findIndex(x => x.id === obj.id);
    if (idxFinal >= 0) data.contactos[idxFinal] = obj;

    // ── Registro de actividad para "Estadísticas de venta y contactos" ──
    // Un "nuevo contacto" (alta del contacto) y cada entrada de seguimiento
    // añadida en esta sesión cuentan como actividades independientes, cada
    // una con su propia fecha, para poder filtrar por comercial y periodo.
    if (!Array.isArray(data.crmActividad)) data.crmActividad = [];
    if (!id) {
      data.crmActividad.push({
        id: 'act' + Date.now() + Math.random().toString(36).slice(2, 6),
        tipo: 'nuevo_contacto',
        contactoId: obj.id,
        empresa: obj.empresa_cliente,
        comercial: obj.responsable || '',
        origen: obj.origenLead || '',
        fecha: fechaLocalISO(new Date()),
      });
    }
    // Conversión / descarte: solo cuenta la primera vez que la etapa pasa a
    // ser esa (si ya estaba "Cliente Captado" y se vuelve a guardar sin
    // cambiar de etapa, no se registra una segunda conversión). Y a la
    // inversa: si un contacto que SÍ estaba captado/descartado se reabre
    // (se le cambia a otra etapa "en curso"), hay que retirar esa conversión
    // o descarte ya registrados — si no, Estadísticas lo sigue contando como
    // cerrado para siempre aunque en el pipeline ya no lo esté.
    if (obj.etapa === 'Cliente Captado' && crmEtapaOriginal !== 'Cliente Captado') {
      data.crmActividad.push({
        id: 'act' + Date.now() + Math.random().toString(36).slice(2, 6),
        tipo: 'conversion',
        contactoId: obj.id,
        empresa: obj.empresa_cliente,
        comercial: obj.responsable || '',
        origen: obj.origenLead || '',
        fecha: fechaLocalISO(new Date()),
      });
    } else if (obj.etapa === 'Descartado' && crmEtapaOriginal !== 'Descartado') {
      data.crmActividad.push({
        id: 'act' + Date.now() + Math.random().toString(36).slice(2, 6),
        tipo: 'descarte',
        contactoId: obj.id,
        empresa: obj.empresa_cliente,
        comercial: obj.responsable || '',
        origen: obj.origenLead || '',
        fecha: fechaLocalISO(new Date()),
      });
    } else if (obj.etapa !== 'Cliente Captado' && crmEtapaOriginal === 'Cliente Captado') {
      // Se reabre un contacto que estaba captado: quitar su(s) conversión(es) registradas
      data.crmActividad = data.crmActividad.filter(a => !(a.contactoId === obj.id && a.tipo === 'conversion'));
    } else if (obj.etapa !== 'Descartado' && crmEtapaOriginal === 'Descartado') {
      // Se reabre un contacto que estaba descartado: quitar su(s) descarte(s) registrados
      data.crmActividad = data.crmActividad.filter(a => !(a.contactoId === obj.id && a.tipo === 'descarte'));
    }
    crmSeguimientoNuevosTemp.forEach(entrada => {
      data.crmActividad.push({
        id: 'act' + Date.now() + Math.random().toString(36).slice(2, 6),
        tipo: 'seguimiento',
        contactoId: obj.id,
        empresa: obj.empresa_cliente,
        comercial: obj.responsable || '',
        origen: obj.origenLead || '',
        fecha: entrada.fecha || fechaLocalISO(new Date()),
      });
    });

    if (fbConnected && fbRef) {
      // IMPORTANTE: escribir contactos y eventos en UNA sola actualización atómica.
      // Si se hacen dos .set() seguidos, el listener realtime de 'holding-data' puede
      // disparar entre medias y sobreescribir el "data" local con la versión del
      // servidor (que aún no tiene el evento nuevo), perdiendo el evento antes de
      // llegar a guardarlo. update() con varias rutas evita esa condición de carrera.
      fbRef.update({ contactos: data.contactos, eventos: data.eventos, crmActividad: data.crmActividad }, err => {
        if (err) { showToast('Error guardando: ' + err.message); return; }
        logAction(id ? 'EDITAR' : 'CREAR', 'contacto_crm', empresa_cliente);
        closeModal(); renderCRM();
        showToast((id ? 'Contacto actualizado ✓' : 'Contacto creado ✓') +
          (tieneProxAccion ? ' · 📅 Evento en agenda creado' : ''));
      });
    } else {
      saveData(); closeModal(); renderCRM();
      showToast(id ? 'Contacto actualizado ✓' : 'Contacto creado ✓');
    }
  };

  openModalCustom(id ? 'Editar contacto' : 'Nuevo contacto comercial', body);
  document.querySelector('.modal')?.classList.add('modal-wide');
  renderCRMSeguimientoList();
  actualizarDisponibilidadPreciosMM();

  // Botón "Enviar oferta" arriba a la derecha del modal (solo disponible en contactos ya guardados)
  const hdrActions = document.getElementById('modal-header-actions');
  if (hdrActions) {
    hdrActions.innerHTML = `<button type="button" class="btn-ghost" style="font-size:12px;white-space:nowrap;padding:6px 10px;" onclick="abrirModalOferta('${esc(id||'')}')" title="${id?'Enviar una oferta de servicios por email':'Guarda el contacto primero para poder enviarle una oferta'}"><i class="ti ti-mail-forward" style="font-size:13px;" aria-hidden="true"></i> Enviar oferta</button>`;
  }
}

/* ═══════════════════════════════════════════════════
   ENVIAR OFERTA (CRM) — servicios + precio → PDF y email
   ═══════════════════════════════════════════════════ */

function abrirModalOferta(id){
  if(!id){ showToast('Guarda primero el contacto para poder enviarle una oferta'); return; }
  const c = (data.contactos||[]).find(x=>x.id===id);
  if(!c){ showToast('Contacto no encontrado'); return; }
  if(!c.email_contacto){ showToast('Este contacto no tiene email. Añádelo y guarda el contacto antes de enviar la oferta.'); return; }

  const rowsHTML = CRM_OFERTA_PACKS.map(s => `
    <div class="oferta-srv-row" data-key="${s.key}" data-label="${esc(s.label)}" style="padding:10px 0;border-bottom:1px solid var(--border);">
      <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;margin:0 0 6px;">
        <input type="checkbox" class="oferta-srv-check" ${(s.flag && c[s.flag]) ? 'checked':''} style="width:15px;height:15px;accent-color:${s.esPackNormativa?'var(--purple)':'#1D4ED8'};flex-shrink:0;">
        ${esc(s.label)}
      </label>
      <div style="display:flex;gap:8px;padding-left:23px;">
        <input type="text" inputmode="decimal" class="oferta-srv-precio" placeholder="Precio €/comunidad/año" value="${esc(s.defPrecio||'')}" autocomplete="off" style="flex:1;font-size:12px;" oninput="formatearMilesCRM(this)">
        <input type="text" inputmode="decimal" class="oferta-srv-retorno" placeholder="Retorno €/comunidad/año" value="${esc(s.defRetorno||'')}" autocomplete="off" style="flex:1;font-size:12px;" oninput="formatearMilesCRM(this)">
      </div>
    </div>`).join('');

  // Documentos ya guardados en Configuración → Manuales y Procesos (enlaces a Drive u otro):
  // se pueden marcar para incluirlos en el email.
  const librosDisponibles = [...(data.manuales||[]), ...(data.procesos||[])].filter(d => d && d.titulo && d.url);
  const librosHTML = librosDisponibles.length
    ? librosDisponibles.map(d => `
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;margin-bottom:6px;">
          <input type="checkbox" class="oferta-doc-check" data-titulo="${esc(d.titulo)}" data-url="${esc(d.url)}" style="width:15px;height:15px;accent-color:var(--purple);">
          <i class="ti ti-file-type-pdf" style="color:#DC2626;font-size:14px;" aria-hidden="true"></i> ${esc(d.titulo)}
        </label>`).join('')
    : `<p style="font-size:12px;color:var(--muted);margin:0;">No hay documentos guardados todavía. Añade enlaces desde Configuración → Manuales y Procesos.</p>`;

  const body = `
    <label style="display:flex;align-items:flex-start;gap:8px;cursor:pointer;background:#EFF6FF;border:1px solid #BFDBFE;border-radius:var(--r);padding:10px 12px;margin-bottom:14px;">
      <input type="checkbox" id="oferta-visalia" ${c.prescriptorVisalia ? 'checked' : ''} style="width:15px;height:15px;accent-color:#1D4ED8;margin-top:1px;flex-shrink:0;">
      <span style="font-size:12px;color:#1D4ED8;"><strong>Este contacto surge de la colaboración con Visalia.</strong> Si lo marcas, tanto el email como el PDF incluirán el párrafo sobre el acuerdo Visalia · Moore Market · Aifink y sus condiciones especiales.</span>
    </label>
    <p style="font-size:12px;color:var(--muted);margin:0 0 12px;">Marca los packs/servicios que quieres ofrecer a <strong>${esc(c.empresa_cliente||'este contacto')}</strong>. El precio es por comunidad/año y el retorno es la comisión que se lleva el AAFF por comunidad/año.</p>
    <div id="oferta-srv-list">${rowsHTML}</div>
    <div class="form-group" style="margin-top:14px;"><label>Mensaje adicional (opcional)</label>
      <textarea id="oferta-mensaje" placeholder="Comentario extra para incluir en el email, antes del cierre..." style="min-height:60px;font-size:13px;"></textarea>
    </div>
    <div class="form-group"><label>Documentos a incluir (enlace)</label>
      <div style="background:var(--bg);border:1px solid var(--border);border-radius:var(--r);padding:10px 12px;">${librosHTML}</div>
    </div>
    <div class="form-group"><label>Otro documento para esta oferta (opcional)</label>
      <div style="display:flex;gap:8px;">
        <input type="text" id="oferta-doc-extra-titulo" placeholder="Título (ej. Dossier de servicios)" autocomplete="off" style="flex:1;font-size:12px;">
        <input type="text" id="oferta-doc-extra-url" placeholder="Enlace de Google Drive u otro" autocomplete="off" style="flex:2;font-size:12px;">
      </div>
      <div style="font-size:11px;color:var(--muted);margin-top:4px;">Sube antes el archivo a Google Drive, ponlo en "Cualquier persona con el enlace puede ver" y pega aquí el enlace.</div>
    </div>
    <div style="font-size:11px;color:var(--muted);display:flex;gap:6px;align-items:flex-start;background:var(--bg);border:1px solid var(--border);border-radius:var(--r);padding:8px 10px;">
      <i class="ti ti-info-circle" style="font-size:13px;flex-shrink:0;margin-top:1px;" aria-hidden="true"></i>
      <span>El navegador no permite adjuntar archivos de verdad a un email. Los documentos marcados/pegados aquí se incluyen automáticamente como enlace en el propio texto del email — el destinatario hace clic y lo descarga igual.</span>
    </div>`;

  document.getElementById('modal-oferta-title').textContent = 'Enviar oferta — ' + (c.empresa_cliente || c.contacto || '');
  document.getElementById('modal-oferta-body').innerHTML = body;
  document.getElementById('modal-oferta-bg').style.display = 'flex';

  document.getElementById('btn-oferta-pdf').onclick = () => generarOfertaPDF(c);
  document.getElementById('btn-oferta-email').onclick = () => abrirBorradorEmailOferta(c);
}

function cerrarModalOferta(){
  const el = document.getElementById('modal-oferta-bg');
  if (el) el.style.display = 'none';
}

function recopilarOfertaSeleccion(){
  return Array.from(document.querySelectorAll('#oferta-srv-list .oferta-srv-row'))
    .filter(row => row.querySelector('.oferta-srv-check')?.checked)
    .map(row => ({
      label: row.dataset.label,
      precio: row.querySelector('.oferta-srv-precio')?.value?.trim() || '',
      retorno: row.querySelector('.oferta-srv-retorno')?.value?.trim() || ''
    }));
}

// Documentos a incluir en la oferta: los marcados de la librería (Manuales/Procesos) + el enlace suelto pegado a mano, si lo hay.
// Datos del gestor (usuario logueado) para la firma del PDF y del email de la oferta.
function getFirmanteOferta(){
  const u = data.usuarios?.[currentUser?.uid] || {};
  return {
    nombre: currentUserNombre || u.nombre || (currentUser?.email || 'Moore Market'),
    telefono: u.telefono || '',
    email: u.email || currentUser?.email || ''
  };
}

function recopilarDocumentosOferta(){
  const docs = Array.from(document.querySelectorAll('.oferta-doc-check'))
    .filter(chk => chk.checked)
    .map(chk => ({ titulo: chk.dataset.titulo, url: chk.dataset.url }));
  let urlExtra = document.getElementById('oferta-doc-extra-url')?.value?.trim() || '';
  if (urlExtra) {
    if (!/^https?:\/\//i.test(urlExtra)) urlExtra = 'https://' + urlExtra;
    const tituloExtra = document.getElementById('oferta-doc-extra-titulo')?.value?.trim() || 'Documento adjunto';
    docs.push({ titulo: tituloExtra, url: urlExtra });
  }
  return docs;
}

function generarOfertaPDF(c){
  const servicios = recopilarOfertaSeleccion();
  if(!servicios.length){ showToast('Selecciona al menos un servicio para la propuesta'); return; }
  const esVisalia = document.getElementById('oferta-visalia')?.checked || false;
  if(!window.jspdf){ showToast('No se pudo cargar el generador de PDF'); return; }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const ML = 14, MR = 196, CW = 182; // margen izq/dcha y ancho de contenido (mm, A4)
  const firmante = getFirmanteOferta();

  // ── Modo compacto ──────────────────────────────────────────────────────
  // Cuantos más packs/servicios se marquen, menos espacio libre queda en la
  // hoja. En vez de dejar que el contenido se salga de la página (lo que
  // "desencuadraba" el PDF), reducimos tipografías/espaciados a partir de 4
  // servicios marcados, y a partir de 5 quitamos el bloque genérico de
  // "Especialistas" (ya redundante con las propias tarjetas de precio) para
  // garantizar que todo siga cabiendo en una única hoja.
  const nCards = servicios.length;
  const compact = nCards > 3;
  const showEspecialistas = nCards <= 4;
  const maxBulletsPorTarjeta = compact ? 2 : 99;

  // ── Cabecera publicitaria: foto + velo azul + título + claim + logo ──
  const HEADER_H = 62;
  try { doc.addImage(MOORE_MARKET_OFERTA_HEADER_BG_B64, 'JPEG', 0, 0, 210, HEADER_H); } catch(e) { doc.setFillColor(15,55,100); doc.rect(0,0,210,HEADER_H,'F'); }
  try {
    doc.setGState(new doc.GState({opacity: 0.68}));
    doc.setFillColor(15,55,100);
    doc.rect(0, 0, 210, HEADER_H, 'F');
    doc.setGState(new doc.GState({opacity: 1}));
  } catch(e) { /* si el navegador no soporta GState, se queda la foto sin velo */ }

  const tituloL1 = 'SOLUCIONES DE NORMATIVAS DE';
  const tituloL2 = 'OBLIGADO CUMPLIMIENTO';
  doc.setFontSize(13); doc.setFont(undefined,'bold');
  const tituloBoxW = Math.max(doc.getTextWidth(tituloL1), doc.getTextWidth(tituloL2)) + 12;
  doc.setFillColor(10,30,58);
  doc.roundedRect(ML, 8, tituloBoxW, 20, 2, 2, 'F');
  doc.setTextColor(255,255,255);
  doc.text(tituloL1, ML+6, 16.5);
  doc.text(tituloL2, ML+6, 24.5);
  doc.setFontSize(10); doc.setFont(undefined,'normal');
  doc.text('PARA COMUNIDADES DE PROPIETARIOS', ML, 36);

  try { doc.addImage(MOORE_MARKET_LOGO_B64, 'JPEG', ML, HEADER_H-16, 30, 9.1); } catch(e) { /* si falla el logo, seguimos sin él */ }

  const claimBoxX = 112, claimBoxY = HEADER_H-19, claimBoxW = 84, claimBoxH = 14;
  const claimCenterX = claimBoxX + claimBoxW/2;
  doc.setFillColor(255,255,255);
  doc.roundedRect(claimBoxX, claimBoxY, claimBoxW, claimBoxH, 1.5, 1.5, 'F');
  doc.setFontSize(7.3); doc.setFont(undefined,'bold'); doc.setTextColor(10,30,58);
  doc.text('CUMPLE CON LAS NORMATIVAS · REDUCE RIESGOS', claimCenterX, claimBoxY+6, {align:'center'});
  doc.text('GANA TRANQUILIDAD Y TIEMPO', claimCenterX, claimBoxY+11, {align:'center'});

  let y = HEADER_H + (compact ? 6 : 8);
  doc.setTextColor(30,30,30);

  // ── Introducción comercial ──
  doc.setFontSize(9.5); doc.setFont(undefined,'normal');
  let lineas = doc.splitTextToSize('Adjuntamos nuestra propuesta de colaboración para la gestión de las normativas de obligado cumplimiento para las comunidades de propietarios que gestionáis.', CW);
  doc.text(lineas, ML, y); y += lineas.length*4.4 + 2.5;

  // ── Párrafo Visalia (condicional) ──
  if (esVisalia) {
    const vLineas = doc.splitTextToSize('Gracias al acuerdo de colaboración entre Visalia, Moore Market y la plataforma inteligente Aifink, podemos ofrecer a vuestras comunidades una solución integral para cumplir con las principales obligaciones normativas, con condiciones preferentes y sin que vuestro equipo tenga que asumir ninguna carga de gestión.', CW-10);
    const boxH = vLineas.length*4.3 + 5.5;
    doc.setFillColor(239,246,255); doc.setDrawColor(191,219,254); doc.setLineWidth(0.4);
    doc.roundedRect(ML, y, CW, boxH, 2, 2, 'FD');
    doc.setFontSize(8.7); doc.setFont(undefined,'bold'); doc.setTextColor(29,78,216);
    doc.text(vLineas, ML+5, y+5.6);
    y += boxH + 6;
    doc.setFont(undefined,'normal'); doc.setTextColor(30,30,30);
  }

  // Cabecera de sección con barra de color a la izquierda (estilo plantilla)
  const seccionHeader = (label) => {
    doc.setFillColor(29,78,216);
    doc.rect(ML, y-3.6, 1.2, 4.6, 'F');
    doc.setFontSize(compact ? 9.5 : 10.5); doc.setFont(undefined,'bold'); doc.setTextColor(15,42,74);
    doc.text(label, ML+4, y);
    y += compact ? 4.5 : 6;
  };

  // ── Especialistas en cumplimiento normativo (3 columnas) ──
  // Se omite cuando hay 5+ servicios marcados: es contenido genérico que ya
  // queda cubierto por las propias tarjetas de precio, y quitarlo es lo que
  // más espacio libera para que la oferta siga cabiendo en una única hoja.
  if (showEspecialistas) {
    seccionHeader('ESPECIALISTAS EN CUMPLIMIENTO NORMATIVO');
    const cols = [
      { t: 'Protección de Datos (RGPD)', d: 'Adecuación legal completa, Registro de Actividades (RAT), cláusulas informativas, contratos de encargo y soporte continuo.' },
      { t: 'Coordinación CAE', d: 'Cumplimiento de prevención de riesgos laborales con proveedores externos, mantenimiento y gestión documental.' },
      { t: 'Certificados y Notificaciones', d: 'Como Autoridad de Registro emitimos certificados digitales y monitorizamos buzones oficiales.' },
    ];
    const colW = (CW - 2*5) / 3;
    const colPad = compact ? 2.6 : 3.5;
    doc.setFontSize(7.6);
    const colTextsH = cols.map(col => doc.splitTextToSize(col.d, colW-colPad*2));
    const colTitlesH = cols.map(col => doc.splitTextToSize(col.t, colW-colPad*2));
    const maxColH = Math.max(...colTextsH.map((l,i)=> colTitlesH[i].length*3.9 + l.length*3.6)) + colPad*2 + 2;
    cols.forEach((col,i) => {
      const cx = ML + i*(colW+5);
      doc.setFillColor(255,255,255); doc.setDrawColor(215,215,225); doc.setLineWidth(0.4);
      doc.roundedRect(cx, y, colW, maxColH, 1.5, 1.5, 'FD');
      doc.setFontSize(8.3); doc.setFont(undefined,'bold'); doc.setTextColor(20,20,20);
      doc.text(colTitlesH[i], cx+colPad, y+colPad+3);
      doc.setFontSize(7.6); doc.setFont(undefined,'normal'); doc.setTextColor(90,90,90);
      doc.text(colTextsH[i], cx+colPad, y+colPad+3+colTitlesH[i].length*3.9+2.5);
    });
    y += maxColH + (compact ? 3.5 : 5);
  }

  // ── Condiciones económicas exclusivas (tarjetas, 2 por fila) ──
  seccionHeader('CONDICIONES ECONÓMICAS EXCLUSIVAS');
  const cardGap = compact ? 3 : 4;
  const cardW = (CW - cardGap*(Math.min(nCards,2)-1)) / Math.min(nCards,2);
  let maxPrecio = 0;
  servicios.forEach(s => { const p = parseNumES(s.precio); if (p > maxPrecio) maxPrecio = p; });

  // Métricas de la tarjeta (offsets/tamaños de fuente): más ajustadas cuando
  // hay muchos servicios marcados, para que cada fila ocupe menos alto.
  const titleFont   = compact ? 8.6 : 9.5;
  const priceFont    = compact ? 11.5 : 13;
  const bulletFont    = compact ? 6.8 : 7.4;
  const titleOffset   = compact ? 6 : 7.5;
  const titleGap    = compact ? 2.6 : 3.5;
  const priceGap    = compact ? 5 : 6;
  const retornoGap    = compact ? 5.2 : 6.5;
  const bulletLineH   = compact ? 3.5 : 3.9;
  const bulletExtra   = compact ? 0.6 : 0.9;
  const cardBottomPad  = compact ? 3 : 4.5;
  const bulletsDe = (label) => (CRM_OFERTA_PACK_BULLETS[label] || []).slice(0, maxBulletsPorTarjeta);

  let rowY = y, colIdx = 0, rowMaxH = 0;
  const cardHeights = servicios.map(s => {
    doc.setFontSize(titleFont); doc.setFont(undefined,'bold');
    const titleLines = doc.splitTextToSize(s.label, cardW-10);
    let h = titleOffset + titleLines.length*4 + titleGap; // offset inicial + título (según nº de líneas real)
    h += priceGap; // línea de precio
    if (s.retorno && parseNumES(s.retorno) > 0) h += retornoGap; // pill de retorno
    const bullets = bulletsDe(s.label);
    doc.setFontSize(bulletFont); doc.setFont(undefined,'normal');
    bullets.forEach(b => {
      const bLines = doc.splitTextToSize(b, cardW-15);
      h += bLines.length*bulletLineH + bulletExtra;
    });
    return h + cardBottomPad; // margen inferior para que el último bullet no toque el borde
  });
  servicios.forEach((s, idx) => {
    const cx = ML + colIdx*(cardW+cardGap);
    const cardH = cardHeights[idx];
    rowMaxH = Math.max(rowMaxH, cardH);
    const recomendado = maxPrecio > 0 && parseNumES(s.precio) === maxPrecio && nCards > 1;
    doc.setFillColor(recomendado ? 239 : 255, recomendado ? 246 : 255, recomendado ? 255 : 255);
    doc.setDrawColor(recomendado ? 29 : 210, recomendado ? 78 : 210, recomendado ? 216 : 225);
    doc.setLineWidth(recomendado ? 0.6 : 0.4);
    doc.roundedRect(cx, rowY, cardW, cardH, 2, 2, 'FD');
    if (recomendado) {
      doc.setFontSize(6.3); doc.setFont(undefined,'bold');
      const badgeW = doc.getTextWidth('RECOMENDADO') + 8;
      const badgeX = cx + cardW/2 - badgeW/2;
      doc.setFillColor(29,78,216);
      doc.roundedRect(badgeX, rowY-3, badgeW, 6, 3, 3, 'F');
      doc.setTextColor(255,255,255);
      doc.text('RECOMENDADO', cx+cardW/2, rowY+1, {align:'center'});
    }
    let cy = rowY + titleOffset;
    doc.setFontSize(titleFont); doc.setFont(undefined,'bold'); doc.setTextColor(29,78,216);
    const labelLines = doc.splitTextToSize(s.label, cardW-10);
    doc.text(labelLines, cx+5, cy);
    cy += labelLines.length*4 + titleGap;
    doc.setFontSize(priceFont); doc.setFont(undefined,'bold'); doc.setTextColor(15,42,74);
    const precioTxt = (s.precio||'0') + '€';
    doc.text(precioTxt, cx+5, cy);
    doc.setFontSize(compact ? 6.8 : 7.5); doc.setFont(undefined,'normal'); doc.setTextColor(90,90,90);
    doc.text(' + IVA / anual', cx+5+doc.getTextWidth(precioTxt)+1, cy);
    cy += priceGap;
    if (s.retorno && parseNumES(s.retorno) > 0) {
      doc.setFillColor(recomendado ? 255 : 239, recomendado ? 255 : 246, recomendado ? 255 : 255);
      doc.roundedRect(cx+5, cy-3.3, cardW-10, 5, 1, 1, 'F');
      doc.setFontSize(compact ? 6.6 : 7.3); doc.setFont(undefined,'bold'); doc.setTextColor(29,78,216);
      doc.text('Retorno para vosotros: ' + s.retorno + '€ + IVA / año', cx+7, cy);
      cy += retornoGap;
    }
    const bullets = bulletsDe(s.label);
    doc.setFontSize(bulletFont); doc.setFont(undefined,'normal');
    bullets.forEach(b => {
      doc.setTextColor(29,150,90);
      doc.text('✓', cx+5, cy);
      doc.setTextColor(60,60,60);
      const bLines = doc.splitTextToSize(b, cardW-15);
      doc.text(bLines, cx+9, cy);
      cy += bLines.length*bulletLineH + bulletExtra;
    });
    colIdx++;
    if (colIdx >= 2) { colIdx = 0; rowY += rowMaxH + cardGap; rowMaxH = 0; }
  });
  if (colIdx !== 0) rowY += rowMaxH + cardGap;
  y = rowY;
  doc.setTextColor(30,30,30);

  // ── Frase de flexibilidad ──
  y += compact ? 2.5 : 3.5; // más aire respecto a las tarjetas de precio
  const flexLineas = doc.splitTextToSize('"Nuestro objetivo es construir una colaboración a largo plazo, por lo que, si en algún momento fuera necesario adaptar la propuesta para que encaje mejor con vuestra estrategia comercial, estaremos encantados de valorarlo conjuntamente."', CW-20);
  doc.setFontSize(compact ? 7.6 : 8.3); doc.setFont(undefined,'italic'); doc.setTextColor(100,100,100);
  doc.text(flexLineas, 105, y, {align:'center'}); y += flexLineas.length*(compact ? 3.6 : 4) + (compact ? 3 : 4);
  doc.setFont(undefined,'normal'); doc.setTextColor(30,30,30);

  // ── Compromiso operativo ──
  const compromisoTxt = 'Desde Moore Market nos encargamos de todo el ciclo de principio a fin: recopilación de datos, gestión documental, implantación, seguimiento y mantenimiento continuo de los servicios. Garantizamos una implantación ágil, sencilla y completamente libre de carga de trabajo para vuestro equipo.';
  doc.setFontSize(compact ? 7 : 7.6);
  const compLineas = doc.splitTextToSize(compromisoTxt, CW-10);
  const compLineH = compact ? 3.5 : 3.9;
  const compBoxH = (compact ? 5 : 6) + compLineas.length*compLineH + (compact ? 3 : 4);
  doc.setFillColor(248,250,252);
  doc.rect(ML+1, y, CW-1, compBoxH, 'F');
  doc.setDrawColor(15,42,74); doc.setLineWidth(0.5);
  doc.line(ML, y, ML, y+compBoxH);
  doc.setFontSize(compact ? 8.6 : 9.5); doc.setFont(undefined,'bold'); doc.setTextColor(15,42,74);
  doc.text('COMPROMISO OPERATIVO', ML+5, y+(compact ? 5 : 6));
  doc.setFontSize(compact ? 7 : 7.6); doc.setFont(undefined,'normal'); doc.setTextColor(60,60,60);
  doc.text(compLineas, ML+5, y+(compact ? 10 : 11.5));
  y += compBoxH + (compact ? 4 : 6);

  // ── Frase de llamada a la acción (sin botón: no hay ningún enlace/acción real conectado) ──
  doc.setFontSize(compact ? 8.6 : 9.5); doc.setFont(undefined,'bold'); doc.setTextColor(29,78,216);
  doc.text('¿Seguimos adelante? Confirmadnos vuestro interés y agendamos juntos los siguientes pasos.', 105, y, {align:'center'});
  y += compact ? 7 : 9;
  doc.setTextColor(30,30,30);

  // ── Firma del gestor: una sola columna vertical (saludo, logo, nombre, teléfono, email) ──
  doc.setFontSize(compact ? 8.2 : 9); doc.setFont(undefined,'bold'); doc.setTextColor(15,42,74);
  doc.text('Un saludo,', ML, y); y += compact ? 5 : 6;
  const sigLogoW = compact ? 18 : 22, sigLogoH = sigLogoW / 3.303;
  try { doc.addImage(MOORE_MARKET_LOGO_B64, 'JPEG', ML, y, sigLogoW, sigLogoH); } catch(e) { /* seguimos sin logo si falla */ }
  y += sigLogoH + (compact ? 2 : 2.8);
  doc.setFontSize(compact ? 8.2 : 9); doc.setFont(undefined,'bold'); doc.setTextColor(30,30,30);
  doc.text(firmante.nombre, ML, y); y += compact ? 3.4 : 3.8;
  doc.setFont(undefined,'normal'); doc.setFontSize(compact ? 7.2 : 7.8); doc.setTextColor(80,80,80);
  if (firmante.telefono) { doc.text(firmante.telefono, ML, y); y += compact ? 3.2 : 3.6; }
  if (firmante.email)    { doc.setTextColor(29,78,216); doc.text(firmante.email, ML, y); y += compact ? 3.2 : 3.6; }
  y += compact ? 2 : 3;

  // ── Pie de página ──
  doc.setDrawColor(220,220,225); doc.setLineWidth(0.3);
  doc.line(ML, y, MR, y); y += compact ? 4 : 5;
  doc.setFontSize(7.5); doc.setFont(undefined,'normal'); doc.setTextColor(140,140,140);
  doc.text('Moore Market © 2026 — En colaboración con Visalia & Aifink', 105, y, {align:'center'});
  y += compact ? 3.4 : 3.8;
  doc.setFontSize(6.6); doc.setTextColor(170,170,170);
  doc.text('Oferta válida durante 30 días desde su emisión, salvo error tipográfico o de impresión.', 105, y, {align:'center'});

  // ── Red de seguridad ── Si aun así el contenido no cupiera en una única
  // hoja (caso extremo con etiquetas muy largas), avisamos por consola en
  // vez de dejar que el PDF se corte en silencio; el diseño de arriba está
  // calculado para que esto no debería llegar a pasar con los servicios
  // actuales del catálogo.
  if (y > 297) console.warn('Oferta PDF: el contenido ha superado el alto de una hoja A4 (' + Math.round(y) + 'mm).');

  const nombreArchivo = 'Propuesta_' + (c.empresa_cliente||'contacto').replace(/[^a-z0-9]+/gi,'_') + '.pdf';
  doc.save(nombreArchivo);
  showToast('Propuesta PDF descargada ✓');
}


function abrirBorradorEmailOferta(c){
  const servicios = recopilarOfertaSeleccion();
  if(!servicios.length){ showToast('Selecciona al menos un pack o servicio para la oferta'); return; }
  const mensajeExtra = document.getElementById('oferta-mensaje')?.value?.trim() || '';
  const esVisalia = document.getElementById('oferta-visalia')?.checked || false;
  const nombreContacto = c.contacto ? c.contacto.split(' ')[0] : '';
  const firmante = getFirmanteOferta();

  const condicionesTxt = servicios.map(s => {
    let bloque = `• ${s.label}:`;
    if (s.precio) bloque += `\n${s.precio}€ + IVA / anual por comunidad`;
    if (s.retorno && parseNumES(s.retorno) > 0) bloque += `\nIncluyendo un retorno para vosotros de ${s.retorno}€ + IVA / anual por comunidad.`;
    return bloque;
  }).join('\n\n');

  let cuerpo = `Buenas tardes${nombreContacto?' '+nombreContacto:''},\n\n`;
  cuerpo += `Tras la reunión mantenida, quería agradeceros el tiempo que nos dedicasteis. Fue un placer conoceros, compartir impresiones y poder explorar vías de colaboración.\n\n`;
  cuerpo += `Adjuntamos propuesta para la gestión de las normativas de obligado cumplimiento para las comunidades de propietarios que gestionáis.\n\n`;
  if (esVisalia) {
    cuerpo += `Gracias al acuerdo de colaboración entre Visalia, Moore Market y la plataforma inteligente Aifink, podemos ofrecer a vuestras comunidades una solución integral para cumplir con las principales obligaciones normativas, con condiciones preferentes y sin que vuestro equipo tenga que asumir ninguna carga de gestión.\n\n`;
  }
  cuerpo += `Moore Market es una empresa especializada en:\n\n`;
  cuerpo += `- Protección de datos (RGPD)\n- Coordinación de Actividades Empresariales (CAE)\n- Certificados Digitales y gestión de notificaciones electrónicas\n\n`;
  cuerpo += `Las condiciones propuestas serían las siguientes:\n\n`;
  cuerpo += condicionesTxt + '\n\n';
  cuerpo += `"Nuestro objetivo es construir una colaboración a largo plazo, por lo que, si en algún momento fuera necesario adaptar la propuesta para que encaje mejor con vuestra estrategia comercial, estaremos encantados de valorarlo conjuntamente."\n\n`;
  cuerpo += `Además, uno de los puntos más importantes de esta colaboración es que no tendríais que ocuparos absolutamente de nada. Desde Moore Market nos encargaríamos íntegramente de todo el proceso: recopilación de datos, gestión documental, implantación, seguimiento y mantenimiento de los servicios, facilitando así una implantación sencilla, cómoda y sin carga de trabajo para vosotros.\n\n`;
  const documentos = recopilarDocumentosOferta();
  if (documentos.length) {
    cuerpo += `Documentación adjunta:\n`;
    documentos.forEach(d => { cuerpo += `- ${d.titulo}: ${d.url}\n`; });
    cuerpo += '\n';
  }
  if (mensajeExtra) cuerpo += mensajeExtra + '\n\n';
  cuerpo += `Creemos que esta colaboración puede aportar un gran valor añadido tanto a vosotros como a vuestros clientes.\n\n`;
  cuerpo += `Quedamos a vuestra disposición para cualquier duda o consulta.\n\n`;
  cuerpo += `Un saludo,\n${firmante.nombre}\n`;
  if (firmante.telefono) cuerpo += `${firmante.telefono}\n`;
  if (firmante.email)    cuerpo += `${firmante.email}\n`;
  cuerpo += `Moore Market — mooremarket.es`;

  const asunto = 'Propuesta de servicios de normativa — ' + (c.empresa_cliente||'');
  const mailtoUrl = 'mailto:' + encodeURIComponent(c.email_contacto) +
    '?subject=' + encodeURIComponent(asunto) +
    '&body=' + encodeURIComponent(cuerpo);
  window.location.href = mailtoUrl;
  registrarFechaPropuestaEnviada(c);
  showToast('Borrador de email abierto ✓ (los documentos marcados van como enlace en el propio texto)');
}

// Al enviar una oferta, rellena y guarda automáticamente "Fecha envío propuesta" del contacto con la fecha de hoy.
// Si el modal de edición del contacto sigue abierto detrás, también actualiza el campo en pantalla.
function registrarFechaPropuestaEnviada(c){
  const hoy = new Date().toISOString().slice(0,10); // YYYY-MM-DD
  const idx = (data.contactos||[]).findIndex(x => x.id === c.id);
  if (idx === -1) return;
  data.contactos[idx].fechaPropuesta = hoy;
  c.fechaPropuesta = hoy;
  if (fbConnected && fbRef) { fbRef.child('contactos').set(data.contactos); } else { saveData(); }
  if (campoFecha) campoFecha.value = hoy;
  logAction('EDITAR', 'Contacto CRM', `Fecha envío propuesta actualizada automáticamente (${hoy})`);
}

function deleteCRM(id) {
  if (!confirm('¿Eliminar este contacto comercial?')) return;
  data.contactos = (data.contactos||[]).filter(c=>c.id!==id);
  // Eliminar también el evento de agenda vinculado a este contacto, si existe
  const evId = 'ev_crm_' + id;
  data.eventos = (data.eventos||[]).filter(e=>e.id!==evId);
  // Y su actividad en Estadísticas (nuevo contacto, seguimientos, conversión...)
  // — si no, el contacto desaparece del CRM pero sus números se quedan
  // contando en Estadísticas para siempre.
  data.crmActividad = (data.crmActividad||[]).filter(a=>a.contactoId!==id);
  if (fbConnected && fbRef) {
    fbRef.update({ contactos: data.contactos, eventos: data.eventos, crmActividad: data.crmActividad });
  } else {
    saveData();
  }
  closeModal(); renderCRM();
  showToast('Contacto eliminado');
}

/* ═══════════════════════════════════════════════════════════════════════════
   PRESCRIPTORES VISALIA — Configuración
   ═══════════════════════════════════════════════════════════════════════════ */

function renderPrescriptores() {
  const el = document.getElementById('prescriptores-list');
  if (!el) return;
  const lista = data.prescriptores || [];

  if (!lista.length) {
    el.innerHTML = '<p style="color:var(--muted);font-size:13px;">No hay prescriptores. Pulsa "+ Nuevo prescriptor".</p>';
  } else {
    el.innerHTML = `<div style="overflow-x:auto;">
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr style="background:var(--bg);border-bottom:2px solid var(--border);">
            <th style="text-align:left;padding:8px 12px;color:var(--muted);font-size:11px;text-transform:uppercase;">Nombre</th>
            <th style="text-align:left;padding:8px 12px;color:var(--muted);font-size:11px;text-transform:uppercase;">Rol</th>
            <th style="text-align:left;padding:8px 12px;color:var(--muted);font-size:11px;text-transform:uppercase;">Zona</th>
            <th style="text-align:left;padding:8px 12px;color:var(--muted);font-size:11px;text-transform:uppercase;">Teléfono</th>
            <th style="text-align:left;padding:8px 12px;color:var(--muted);font-size:11px;text-transform:uppercase;">Email</th>
            <th style="padding:8px;width:60px;"></th>
          </tr>
        </thead>
        <tbody>
          ${lista.map((p,i) => `<tr style="border-bottom:1px solid var(--border);" onmouseover="this.style.background='var(--surface)'" onmouseout="this.style.background=''">
            <td style="padding:10px 12px;font-weight:600;">${esc(p.nombre||'')}</td>
            <td style="padding:10px 12px;font-size:12px;color:var(--muted);">${esc(p.rol||'')}</td>
            <td style="padding:10px 12px;font-size:12px;color:var(--muted);">${esc(p.zona||'')}</td>
            <td style="padding:10px 12px;font-size:12px;">${esc(p.telefono||'')}</td>
            <td style="padding:10px 12px;font-size:12px;">${esc(p.email||'')}</td>
            <td style="padding:10px 8px;text-align:right;">
              <button onclick="openModalPrescriptor(${i})" class="btn-sm"><i class="ti ti-edit" style="font-size:12px;"></i></button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
  }

  const btn = document.getElementById('btn-add-prescriptor');
  if (btn) {
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.addEventListener('click', () => openModalPrescriptor(null));
  }
}

function openModalPrescriptor(idx) {
  const p = idx !== null ? (data.prescriptores||[])[idx] || {} : {};
  const body = `
    <div class="form-row">
      <div class="form-group"><label>Nombre *</label>
        <input id="presc-nombre" value="${esc(p.nombre||'')}" placeholder="Nombre completo" autocomplete="off">
      </div>
      <div class="form-group"><label>Rol</label>
        <input id="presc-rol" value="${esc(p.rol||'')}" placeholder="Autónomo, Empleado..." autocomplete="off">
      </div>
    </div>
    <div class="form-group"><label>Zona geográfica</label>
      <input id="presc-zona" value="${esc(p.zona||'')}" placeholder="Ej. Catalunya y Aragón" autocomplete="off">
    </div>
    <div class="form-row">
      <div class="form-group"><label>Teléfono</label>
        <input id="presc-telefono" value="${esc(p.telefono||'')}" placeholder="600 000 000" autocomplete="off">
      </div>
      <div class="form-group"><label>Email</label>
        <input id="presc-email" type="text" inputmode="email" value="${esc(p.email||'')}" placeholder="email@grupovisalia.com" autocomplete="off">
      </div>
    </div>
    <div class="form-group"><label>Observaciones</label>
      <textarea id="presc-obs" style="min-height:64px;" autocomplete="off">${esc(p.obs||'')}</textarea>
    </div>
    ${idx!==null ? `<div style="text-align:right;margin-top:8px;">
      <button onclick="eliminarPrescriptor(${idx})" style="font-size:12px;color:var(--danger);background:none;border:none;cursor:pointer;">
        <i class="ti ti-trash"></i> Eliminar
      </button>
    </div>` : ''}`;

  openModalCustom(idx !== null ? 'Editar prescriptor' : 'Nuevo prescriptor', body);

  _modalCustomCallback = () => {
    const nombre = document.getElementById('presc-nombre')?.value?.trim();
    if (!nombre) { showToast('El nombre es obligatorio'); return; }
    const obj = {
      nombre,
      rol:              document.getElementById('presc-rol')?.value?.trim() || '',
      zona:             document.getElementById('presc-zona')?.value?.trim() || '',
      telefono:         document.getElementById('presc-telefono')?.value?.trim() || '',
      email:            document.getElementById('presc-email')?.value?.trim() || '',
      obs:              document.getElementById('presc-obs')?.value?.trim() || '',
    };
    if (!data.prescriptores) data.prescriptores = [];
    if (idx !== null) data.prescriptores[idx] = obj;
    else data.prescriptores.push(obj);

    if (fbConnected && fbRef) {
      fbRef.child('prescriptores').set(data.prescriptores, err => {
        if (err) { showToast('Error: '+err.message); return; }
        closeModal(); renderPrescriptores();
        showToast(idx !== null ? 'Prescriptor actualizado ✓' : 'Prescriptor añadido ✓');
      });
    } else { saveData(); closeModal(); renderPrescriptores(); }
  };
}

function eliminarPrescriptor(idx) {
  if (!confirm('¿Eliminar este prescriptor?')) return;
  data.prescriptores.splice(idx, 1);
  if (fbConnected && fbRef) fbRef.child('prescriptores').set(data.prescriptores);
  else saveData();
  closeModal(); renderPrescriptores();
  showToast('Prescriptor eliminado');
}

/* ═══════════════════════════════════════════════════
   M&A — MOORE CAPITAL PARTNERS
   ═══════════════════════════════════════════════════ */

function getMyAInversores() { if (!Array.isArray(data.myaInversores)) data.myaInversores = []; return data.myaInversores; }
function getMyAPipeline()   { if (!Array.isArray(data.myaPipeline))   data.myaPipeline   = []; return data.myaPipeline; }

const MYA_ETAPAS = ['Contacto','Email enviado','Teaser + NDA','IM enviado','Reunión','KYC / Doc Legal','Firmado','Descartado'];
const MYA_ETAPA_COLOR = {
  'Contacto':          {bg:'#F3F4F6', color:'#4B5563'},
  'Email enviado':     {bg:'#E4EEF9', color:'#1762A8'},
  'Teaser + NDA':      {bg:'#FDF0DC', color:'#B06C10'},
  'IM enviado':        {bg:'#EEEDF8', color:'#4C45A5'},
  'Reunión':           {bg:'#E0F4EE', color:'#0D6B52'},
  'KYC / Doc Legal':   {bg:'#FDECDC', color:'#D9660D'},
  'Firmado':           {bg:'#E8F4E0', color:'#2E6B14'},
  'Descartado':        {bg:'#FAEAEA', color:'#9E2B2B'},
};
const MYA_TIERS = {
  '1': 'Tier 1 — Contacto directo',
  '2': 'Tier 2 — A través de sub-advisor',
  '3': 'Tier 3 — Necesita acceso',
  '4': 'Tier 4 — Institucional',
};

function switchMyASubTab(view) {
  document.querySelectorAll('.mya-subtab-btn').forEach(b => b.classList.toggle('active', b.dataset.myaview === view));
  const vDash = document.getElementById('mya-view-dashboard');
  const vPipe = document.getElementById('mya-view-pipeline');
  const vConf = document.getElementById('mya-view-config');
  if (vDash) vDash.style.display = view === 'dashboard' ? '' : 'none';
  if (vPipe) vPipe.style.display = view === 'pipeline'  ? '' : 'none';
  if (vConf) vConf.style.display = view === 'config'    ? '' : 'none';
  if (view === 'dashboard') renderMyAFiltrosDashboard();
  if (view === 'pipeline')  renderMyAPipeline();
  if (view === 'config')    { renderMyAConfig(); renderMyASubadvisor(); }
}

function fmtEUR(v) { return v ? fmtNum(v) + ' €' : '—'; }

// ── Filtros del Dashboard M&A ────────────────────────────────────────────
let myaFiltroEtapasDash = [];

function toggleMyADashEtapaFiltro(ev) {
  ev?.stopPropagation();
  const panel = document.getElementById('mya-dash-filter-etapa-panel');
  if (!panel) return;
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}
document.addEventListener('click', (ev) => {
  const wrap = document.querySelector('.mya-dash-etapa-multiselect');
  const panel = document.getElementById('mya-dash-filter-etapa-panel');
  if (wrap && panel && panel.style.display !== 'none' && !wrap.contains(ev.target)) {
    panel.style.display = 'none';
  }
});

function myaDashEtapaFiltroToggle(etapa) {
  const i = myaFiltroEtapasDash.indexOf(etapa);
  if (i >= 0) myaFiltroEtapasDash.splice(i, 1); else myaFiltroEtapasDash.push(etapa);
  renderMyAFiltrosDashboard();
}

function myaDashEtapaFiltroLimpiar() {
  myaFiltroEtapasDash = [];
  renderMyAFiltrosDashboard();
}

function renderMyADashEtapaFiltroChecks() {
  const box = document.getElementById('mya-dash-filter-etapa-checks');
  const label = document.getElementById('mya-dash-filter-etapa-label');
  if (!box) return;
  box.innerHTML = MYA_ETAPAS.map(e => {
    const ec = MYA_ETAPA_COLOR[e] || {bg:'#F3F4F6', color:'#6B7280'};
    const checked = myaFiltroEtapasDash.includes(e);
    return `<label style="display:flex;align-items:center;gap:8px;padding:5px 4px;cursor:pointer;font-size:12.5px;">
      <input type="checkbox" onchange="myaDashEtapaFiltroToggle('${esc(e)}')" ${checked?'checked':''} style="width:14px;height:14px;accent-color:${ec.color};">
      <span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${ec.color};flex-shrink:0;"></span>
      ${esc(e)}
    </label>`;
  }).join('');
  if (label) {
    if (!myaFiltroEtapasDash.length) label.textContent = 'Todas las etapas';
    else if (myaFiltroEtapasDash.length === 1) label.textContent = myaFiltroEtapasDash[0];
    else label.textContent = myaFiltroEtapasDash.length + ' etapas seleccionadas';
  }
}

function renderMyAFiltrosDashboard() {
  const items = getMyAPipeline();
  const selGestor  = document.getElementById('mya-dash-filter-gestor');
  const selTier    = document.getElementById('mya-dash-filter-tier');
  const selEmpresa = document.getElementById('mya-dash-filter-empresa');

  renderMyADashEtapaFiltroChecks();

  if (selGestor) {
    const cur = selGestor.value;
    const gestores = [...new Set(items.map(p=>p.relacion).filter(Boolean))].sort();
    selGestor.innerHTML = '<option value="">Todos los gestores</option>' +
      gestores.map(g => `<option value="${esc(g)}" ${cur===g?'selected':''}>${esc(g)}</option>`).join('');
  }
  if (selTier) {
    const cur = selTier.value;
    selTier.innerHTML = '<option value="">Todos los tiers</option>' +
      Object.entries(MYA_TIERS).map(([k,label]) => `<option value="${esc(k)}" ${cur===k?'selected':''}>${esc(label)}</option>`).join('');
  }
  if (selEmpresa) {
    const cur = selEmpresa.value;
    const empresas = [...new Set(items.map(p=>p.inversorEmpresa).filter(Boolean))].sort();
    selEmpresa.innerHTML = '<option value="">Todas las empresas inversoras</option>' +
      empresas.map(e => `<option value="${esc(e)}" ${cur===e?'selected':''}>${esc(e)}</option>`).join('');
  }

  const fGestor  = selGestor?.value  || '';
  const fTier    = selTier?.value    || '';
  const fEmpresa = selEmpresa?.value || '';

  let filtrados = items;
  if (myaFiltroEtapasDash.length) filtrados = filtrados.filter(p => myaFiltroEtapasDash.includes(p.etapa));
  if (fGestor)  filtrados = filtrados.filter(p => p.relacion === fGestor);
  if (fTier)    filtrados = filtrados.filter(p => String(p.tier) === fTier);
  if (fEmpresa) filtrados = filtrados.filter(p => p.inversorEmpresa === fEmpresa);

  renderMyADashboard(filtrados);
}

function limpiarFiltrosMyADash() {
  myaFiltroEtapasDash = [];
  ['mya-dash-filter-gestor','mya-dash-filter-tier','mya-dash-filter-empresa'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  renderMyAFiltrosDashboard();
}

function renderMyADashboard(itemsOverride) {
  const el = document.getElementById('mya-dashboard-content');
  if (!el) return;

  const items = itemsOverride || getMyAPipeline();
  const activos = items.filter(p => p.etapa !== 'Firmado' && p.etapa !== 'Descartado');
  const firmados = items.filter(p => p.etapa === 'Firmado');
  const descartados = items.filter(p => p.etapa === 'Descartado');
  const num = v => Number(v) || 0;

  const pipelineActivoEUR = activos.reduce((s,p) => s + num(p.inversion), 0);
  const totalFirmadoEUR   = firmados.reduce((s,p) => s + num(p.inversion), 0);
  const totalDescartadoEUR = descartados.reduce((s,p) => s + num(p.inversion), 0);

  // Comisiones Moore
  const comisionCobrada  = items.filter(p => p.comisionImporte && p.comisionEstado === 'Cobrada').reduce((s,p) => s + num(p.comisionImporte), 0);
  const comisionPendiente = items.filter(p => p.comisionImporte && p.comisionEstado !== 'Cobrada').reduce((s,p) => s + num(p.comisionImporte), 0);
  const comisionTotal = comisionCobrada + comisionPendiente;

  // Comisiones Sub-Advisor
  const subPagada    = items.filter(p => p.comisionSubadvisorImporte && p.comisionSubadvisorEstado === 'Pagada').reduce((s,p) => s + num(p.comisionSubadvisorImporte), 0);
  const subPendiente = items.filter(p => p.comisionSubadvisorImporte && p.comisionSubadvisorEstado !== 'Pagada').reduce((s,p) => s + num(p.comisionSubadvisorImporte), 0);
  const subTotal = subPagada + subPendiente;

  // Importe neto para Moore: lo que se cobra de comisión, descontando lo que hay que pagarle al Sub-Advisor
  const importeNeto = comisionTotal - subTotal;
  const netoCobrado = comisionCobrada - subPagada;
  const netoPendiente = comisionPendiente - subPendiente;

  // Funnel por etapa
  const funnelHTML = MYA_ETAPAS.map(etapa => {
    const n = items.filter(p => p.etapa === etapa).length;
    const pct = items.length > 0 ? Math.round(n/items.length*100) : 0;
    const ec = MYA_ETAPA_COLOR[etapa] || {bg:'#F3F4F6', color:'#6B7280'};
    return `<div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
      <span style="font-size:11px;width:130px;flex-shrink:0;color:var(--text);">${esc(etapa)}</span>
      <div style="flex:1;height:20px;background:var(--border);border-radius:4px;overflow:hidden;">
        <div style="height:100%;width:${pct}%;background:${ec.bg};border-right:2px solid ${ec.color};transition:width 0.4s;"></div>
      </div>
      <span style="font-size:12px;font-weight:600;color:${ec.color};width:24px;text-align:right;">${n}</span>
    </div>`;
  }).join('');

  // Desglose por Tier
  const tierHTML = Object.entries(MYA_TIERS).map(([k,label]) => {
    const enTier = items.filter(p => String(p.tier) === k);
    if (!enTier.length) return '';
    const suma = enTier.reduce((s,p) => s + num(p.inversion), 0);
    return `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);">
      <span style="font-size:12px;color:var(--text);">${esc(label)}</span>
      <span style="font-size:12px;font-weight:600;">${enTier.length} op. · ${fmtEUR(suma)}</span>
    </div>`;
  }).join('') || `<p style="font-size:12px;color:var(--muted);">Sin datos todavía</p>`;

  // Desglose por Gestor / Relación
  const gestores = [...new Set(items.map(p=>p.relacion).filter(Boolean))];
  const gestorHTML = gestores.length ? gestores.map(g => {
    const deGestor = items.filter(p => p.relacion === g);
    const suma = deGestor.reduce((s,p) => s + num(p.inversion), 0);
    return `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);">
      <span style="font-size:12px;color:var(--text);">${esc(g)}</span>
      <span style="font-size:12px;font-weight:600;">${deGestor.length} op. · ${fmtEUR(suma)}</span>
    </div>`;
  }).join('') : `<p style="font-size:12px;color:var(--muted);">Sin datos todavía</p>`;

  el.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:16px;">
      <div class="kpi-card" style="border-top:3px solid var(--purple);">
        <div class="kpi-icon-row"><i class="ti ti-route" style="color:var(--purple)" aria-hidden="true"></i><div class="kpi-label">PIPELINE ACTIVO</div></div>
        <div class="kpi-val" style="font-size:22px;font-weight:600;letter-spacing:normal;">${fmtEUR(pipelineActivoEUR)}</div>
        <div class="kpi-sub">${activos.length} operaciones en curso</div>
      </div>
      <div class="kpi-card" style="border-top:3px solid #2E6B14;">
        <div class="kpi-icon-row"><i class="ti ti-circle-check" style="color:#2E6B14" aria-hidden="true"></i><div class="kpi-label">TOTAL FIRMADO</div></div>
        <div class="kpi-val" style="font-size:22px;font-weight:600;letter-spacing:normal;">${fmtEUR(totalFirmadoEUR)}</div>
        <div class="kpi-sub">${firmados.length} operaciones cerradas</div>
      </div>
      <div class="kpi-card" style="border-top:3px solid #991B1B;">
        <div class="kpi-icon-row"><i class="ti ti-circle-x" style="color:#991B1B" aria-hidden="true"></i><div class="kpi-label">DESCARTADO</div></div>
        <div class="kpi-val" style="font-size:22px;font-weight:600;letter-spacing:normal;">${fmtEUR(totalDescartadoEUR)}</div>
        <div class="kpi-sub">${descartados.length} operaciones descartadas</div>
      </div>
      <div class="kpi-card" style="border-top:3px solid #065F46;">
        <div class="kpi-icon-row"><i class="ti ti-cash" style="color:#065F46" aria-hidden="true"></i><div class="kpi-label">COMISIÓN MOORE</div></div>
        <div style="display:flex;flex-direction:column;gap:4px;margin-top:6px;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <span style="font-size:11px;color:var(--muted);">Cobrada</span>
            <span style="font-size:13px;font-weight:600;color:#065F46;">${fmtEUR(comisionCobrada)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <span style="font-size:11px;color:var(--muted);">Pendiente</span>
            <span style="font-size:13px;font-weight:600;color:${comisionPendiente>0?'#B45309':'var(--muted)'};">${fmtEUR(comisionPendiente)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:baseline;padding-top:5px;margin-top:2px;border-top:1px solid var(--border);">
            <span style="font-size:11px;font-weight:600;color:var(--text);">Total comisiones</span>
            <span style="font-size:14px;font-weight:700;color:var(--purple);">${fmtEUR(comisionTotal)}</span>
          </div>
        </div>
      </div>
      <div class="kpi-card" style="border-top:3px solid #4C45A5;">
        <div class="kpi-icon-row"><i class="ti ti-briefcase" style="color:#4C45A5" aria-hidden="true"></i><div class="kpi-label">COMISIÓN SUB-ADVISOR</div></div>
        <div style="display:flex;flex-direction:column;gap:4px;margin-top:6px;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <span style="font-size:11px;color:var(--muted);">Cobrada (pagada)</span>
            <span style="font-size:13px;font-weight:600;color:#4C45A5;">${fmtEUR(subPagada)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <span style="font-size:11px;color:var(--muted);">Pendiente</span>
            <span style="font-size:13px;font-weight:600;color:${subPendiente>0?'#B45309':'var(--muted)'};">${fmtEUR(subPendiente)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:baseline;padding-top:5px;margin-top:2px;border-top:1px solid var(--border);">
            <span style="font-size:11px;font-weight:600;color:var(--text);">Total comisiones</span>
            <span style="font-size:14px;font-weight:700;color:var(--purple);">${fmtEUR(subTotal)}</span>
          </div>
        </div>
      </div>
      <div class="kpi-card" style="border-top:3px solid #B45309;">
        <div class="kpi-icon-row"><i class="ti ti-scale" style="color:#B45309" aria-hidden="true"></i><div class="kpi-label">IMPORTE NETO</div></div>
        <div style="display:flex;flex-direction:column;gap:4px;margin-top:6px;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <span style="font-size:11px;color:var(--muted);">Comisiones cobradas</span>
            <span style="font-size:13px;font-weight:600;color:#065F46;">${fmtEUR(netoCobrado)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <span style="font-size:11px;color:var(--muted);">Comisiones pendientes</span>
            <span style="font-size:13px;font-weight:600;color:${netoPendiente>0?'#B45309':'var(--muted)'};">${fmtEUR(netoPendiente)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:baseline;padding-top:5px;margin-top:2px;border-top:1px solid var(--border);">
            <span style="font-size:11px;font-weight:600;color:var(--text);">Total comisiones</span>
            <span style="font-size:14px;font-weight:700;color:var(--purple);">${fmtEUR(importeNeto)}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="mya-dashboard-grid">
      <div class="dash-card">
        <div class="dash-card-header">
          <i class="ti ti-filter" aria-hidden="true"></i>
          <span>Pipeline por Etapa</span>
        </div>
        <div style="margin-top:12px;">${funnelHTML}</div>
      </div>
      <div class="dash-card">
        <div class="dash-card-header">
          <i class="ti ti-stack" aria-hidden="true"></i>
          <span>Por Tier</span>
        </div>
        <div style="margin-top:8px;">${tierHTML}</div>
      </div>
      <div class="dash-card" style="grid-column:1/-1;">
        <div class="dash-card-header">
          <i class="ti ti-user-star" aria-hidden="true"></i>
          <span>Por Gestor / Relación</span>
        </div>
        <div style="margin-top:8px;">${gestorHTML}</div>
      </div>
    </div>`;
}

/* ─── PIPELINE Y SEGUIMIENTO ─────────────────────── */
function poblarFiltrosMyAPipeline() {
  const items = getMyAPipeline();
  const rellenar = (id, valores, formatear) => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const actual = sel.value;
    const base = sel.querySelector('option[value=""]')?.outerHTML || '<option value="">Todos</option>';
    sel.innerHTML = base + valores.map(v => `<option value="${esc(v)}" ${actual===v?'selected':''}>${esc(formatear?formatear(v):v)}</option>`).join('');
    sel.value = actual;
  };
  rellenar('mya-pipe-filter-etapa', MYA_ETAPAS);
  rellenar('mya-pipe-filter-gestor', [...new Set(items.map(p=>p.relacion).filter(Boolean))].sort());
  rellenar('mya-pipe-filter-subadvisor', [...new Set(items.map(p=>p.subAdvisor).filter(Boolean))].sort());
  rellenar('mya-pipe-filter-empresa', [...new Set(items.map(p=>p.inversorEmpresa).filter(Boolean))].sort());
}

function limpiarFiltrosMyAPipeline() {
  ['mya-pipe-filter-tier','mya-pipe-filter-etapa','mya-pipe-filter-gestor','mya-pipe-filter-subadvisor','mya-pipe-filter-empresa'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  renderMyAPipeline();
}

function renderMyAPipeline() {
  const el = document.getElementById('mya-pipeline-list');
  if (!el) return;

  poblarFiltrosMyAPipeline();

  const filterTier   = document.getElementById('mya-pipe-filter-tier')?.value || '';
  const filterEtapa  = document.getElementById('mya-pipe-filter-etapa')?.value || '';
  const filterGestor = document.getElementById('mya-pipe-filter-gestor')?.value || '';
  const filterSub    = document.getElementById('mya-pipe-filter-subadvisor')?.value || '';
  const filterEmp    = document.getElementById('mya-pipe-filter-empresa')?.value || '';

  const items = getMyAPipeline().filter(p =>
    (!filterTier   || String(p.tier) === filterTier) &&
    (!filterEtapa  || p.etapa === filterEtapa) &&
    (!filterGestor || p.relacion === filterGestor) &&
    (!filterSub    || p.subAdvisor === filterSub) &&
    (!filterEmp    || (p.inversorEmpresa||'') === filterEmp)
  );

  // Badge de estado de comisión (Pendiente = ámbar, Cobrada/Pagada = verde)
  const badgeEstado = (estado, textoOk) => {
    const ok = estado === textoOk;
    return `<span style="background:${ok?'#D1FAE5':'#FEF3C7'};color:${ok?'#065F46':'#92400E'};font-size:10px;font-weight:700;padding:1px 6px;border-radius:10px;white-space:nowrap;">${ok?'✓ '+textoOk:'Pendiente'}</span>`;
  };

  if (!items.length) {
    el.innerHTML = '<div class="empty-state"><i class="ti ti-route"></i><p>Sin operaciones registradas todavía</p></div>';
    return;
  }

  const tablaHTML = `
    <div class="crm-table-wrap">
      <table class="crm-table">
        <thead>
          <tr>
            <th>Tier</th>
            <th>Inversor</th>
            <th>Gestor / Relación</th>
            <th>Inversión</th>
            <th>Comisión Moore</th>
            <th>Sub-Advisor</th>
            <th>Etapa</th>
            <th>Próx. acción</th>
            <th style="width:70px;"></th>
          </tr>
        </thead>
        <tbody>
          ${items.map(p => {
            const ec = MYA_ETAPA_COLOR[p.etapa] || {bg:'#F3F4F6', color:'#6B7280'};
            return `<tr class="crm-tr" onclick="openModalMyAPipeline('${p.id}')">
              <td>${p.tier ? `<span class="crm-badge" style="background:var(--purple-l);color:var(--purple);">Tier ${esc(p.tier)}</span>` : '—'}</td>
              <td>
                <div class="crm-cell-main">${esc(p.inversorEmpresa||p.inversorNombre||'—')}</div>
                ${p.inversorEmpresa && p.inversorNombre ? `<div class="crm-cell-sub">${esc(p.inversorNombre)}</div>` : ''}
              </td>
              <td class="crm-cell-sub">
                ${p.gestor ? `<div>${esc(p.gestor)}</div>` : ''}
                ${p.relacion ? `<div style="color:var(--purple);">${esc(p.relacion)}</div>` : ''}
              </td>
              <td class="crm-cell-main">${fmtEUR(p.inversion)}${p.probabilidad?`<div class="crm-cell-sub">${esc(p.probabilidad)}% prob.</div>`:''}</td>
              <td class="crm-cell-sub">
                ${p.comisionImporte ? `<div class="crm-cell-main" style="font-size:12px;">${fmtEUR(p.comisionImporte)}</div>` : '—'}
                ${p.comisionImporte ? `<div>${badgeEstado(p.comisionEstado,'Cobrada')}</div>` : ''}
              </td>
              <td class="crm-cell-sub">
                ${p.subAdvisor ? `<div>${esc(p.subAdvisor)}</div>` : '—'}
                ${p.comisionSubadvisorImporte ? `<div class="crm-cell-main" style="font-size:12px;">${fmtEUR(p.comisionSubadvisorImporte)}</div>` : ''}
                ${p.comisionSubadvisorImporte ? `<div>${badgeEstado(p.comisionSubadvisorEstado,'Pagada')}</div>` : ''}
              </td>
              <td><span style="background:${ec.bg};color:${ec.color};font-size:11px;font-weight:600;padding:3px 8px;border-radius:20px;white-space:nowrap;">${esc(p.etapa||'—')}</span></td>
              <td class="crm-cell-sub">${p.fechaProximaAccion ? fmtDate(p.fechaProximaAccion) : '—'}</td>
              <td onclick="event.stopPropagation()" style="text-align:right;">
                <button onclick="openModalMyAPipeline('${p.id}')" class="btn-sm" title="Editar"><i class="ti ti-edit" style="font-size:12px;"></i></button>
                <button onclick="deleteMyAPipeline('${p.id}')" class="btn-sm" style="color:var(--danger);" title="Eliminar"><i class="ti ti-trash" style="font-size:12px;"></i></button>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;

  const cardsHTML = `
    <div class="crm-cards-mob">
      ${items.map(p => {
        const ec = MYA_ETAPA_COLOR[p.etapa] || {bg:'#F3F4F6', color:'#6B7280'};
        return `<div class="crm-card-mob" onclick="openModalMyAPipeline('${p.id}')">
          <div class="crm-card-mob-header">
            <div>
              <div class="crm-cell-main">${esc(p.inversorEmpresa||p.inversorNombre||'Sin nombre')}</div>
              ${p.inversorEmpresa && p.inversorNombre ? `<div class="crm-cell-sub">${esc(p.inversorNombre)}</div>` : ''}
            </div>
            <span style="background:${ec.bg};color:${ec.color};font-size:11px;font-weight:600;padding:3px 8px;border-radius:20px;white-space:nowrap;">${esc(p.etapa||'—')}</span>
          </div>
          <div class="crm-card-mob-body">
            <div class="crm-cell-sub">${p.tier?`Tier ${esc(p.tier)} · `:''}${esc(p.gestor||'')}</div>
            <div class="crm-cell-sub">${fmtEUR(p.inversion)}${p.comisionImporte?` · Com. ${fmtEUR(p.comisionImporte)} ${badgeEstado(p.comisionEstado,'Cobrada')}`:''}</div>
            ${p.fechaProximaAccion ? `<div class="crm-cell-sub">Próx. acción: ${fmtDate(p.fechaProximaAccion)}</div>` : ''}
            ${p.observaciones ? `<div class="crm-cell-sub" style="margin-top:4px;">${esc(p.observaciones)}</div>` : ''}
          </div>
          <div class="crm-card-mob-actions" onclick="event.stopPropagation()">
            <button onclick="openModalMyAPipeline('${p.id}')" class="btn-sm"><i class="ti ti-edit"></i></button>
            <button onclick="deleteMyAPipeline('${p.id}')" class="btn-sm" style="color:var(--danger);"><i class="ti ti-trash"></i></button>
          </div>
        </div>`;
      }).join('')}
    </div>`;

  el.innerHTML = tablaHTML + cardsHTML;
}

function openModalMyAPipeline(id) {
  const list = getMyAPipeline();
  const p = id ? list.find(x=>x.id===id) : {};
  if (!p) return;

  const body = `<div class="crm-form-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:0 20px;">
    <div style="grid-column:1/-1;" class="form-row">
      <div class="form-group">
        <label>Tier</label>
        <select id="myap-tier">
          <option value="">—</option>
          ${Object.entries(MYA_TIERS).map(([k,v])=>`<option value="${k}" ${String(p.tier)===k?'selected':''}>${esc(v)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Etapa</label>
        <select id="myap-etapa">
          ${MYA_ETAPAS.map(e=>`<option value="${esc(e)}" ${p.etapa===e?'selected':''}>${esc(e)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div style="grid-column:1/-1;" class="form-row">
      <div class="form-group">
        <label>Inversor / Empresa</label>
        <input id="myap-empresa" list="mya-inversores-datalist" autocomplete="off" value="${esc(p.inversorEmpresa||'')}" placeholder="Ej. Catalonia Inver SL">
        <datalist id="mya-inversores-datalist">
          ${getMyAInversores().filter(i=>i.empresa).map(i=>`<option value="${esc(i.empresa)}"></option>`).join('')}
        </datalist>
        <p style="font-size:11px;color:var(--muted);margin-top:4px;">Si coincide con un inversor ya dado de alta en Configuración, se rellenan los demás campos automáticamente.</p>
      </div>
      <div class="form-group">
        <label>Nombre del inversor</label>
        <input id="myap-nombre" autocomplete="off" value="${esc(p.inversorNombre||'')}" placeholder="Ej. David Sala">
      </div>
    </div>
    <div class="form-group">
      <label>Gestor</label>
      <input id="myap-gestor" autocomplete="off" value="${esc(p.gestor||'')}">
    </div>
    <div class="form-group">
      <label>Empleado responsable <span style="font-weight:400;color:var(--muted);">(interno)</span></label>
      <select id="myap-relacion">
        <option value="">— Selecciona empleado —</option>
        ${optListUsuarios(p.relacion||'')}
      </select>
    </div>
    <div class="form-group">
      <label>Inversión (€)</label>
      <input id="myap-inversion" type="text" inputmode="decimal" autocomplete="off" value="${initFormatoMilesCRM(p.inversion)}" oninput="formatearMilesCRM(this); calcularComisionesMyA();">
    </div>
    <div class="form-group">
      <label>Probabilidad de cierre (%)</label>
      <input id="myap-probabilidad" type="number" min="0" max="100" autocomplete="off" value="${p.probabilidad||''}" placeholder="Ej. 50">
    </div>

    <div class="mya-form-section" style="margin-top:14px;padding-top:14px;">
      <p class="mya-form-section-title"><i class="ti ti-coin" aria-hidden="true"></i> Comisión Moore</p>
      <div class="form-group">
        <label>Comisión Moore Market (%)</label>
        <input id="myap-comision-pct" type="text" inputmode="decimal" autocomplete="off" value="${esc(String(p.comisionPct ?? ''))}" placeholder="Ej. 2,5" oninput="calcularComisionesMyA()">
      </div>
      <div class="form-group">
        <label>Importe (€) <span style="font-weight:400;color:var(--muted);">— automático</span></label>
        <input id="myap-comision-importe" type="text" readonly style="background:var(--bg);font-weight:700;color:#3E7259;" value="${fmtEUR(p.comisionImporte||0)}">
      </div>
      <div class="form-row">
        <div class="form-group" style="margin-bottom:0;">
          <label>Fecha prevista de cobro</label>
          <input id="myap-comision-fecha" type="date" autocomplete="off" value="${esc(p.comisionFecha||'')}">
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label>Estado</label>
          <select id="myap-comision-estado">
            <option value="Pendiente" ${(p.comisionEstado||'Pendiente')==='Pendiente'?'selected':''}>Pendiente</option>
            <option value="Cobrada" ${p.comisionEstado==='Cobrada'?'selected':''}>Cobrada ✓</option>
          </select>
        </div>
      </div>
      <div class="form-group" style="margin-bottom:0;margin-top:10px;">
        <label>Nota (opcional)</label>
        <input id="myap-comision-nota" autocomplete="off" value="${esc(p.comisionNota||'')}" placeholder="Ej. 1% adicional si supera 5M">
      </div>
    </div>

    <div class="mya-form-section" style="margin-top:14px;padding-top:14px;">
      <p class="mya-form-section-title"><i class="ti ti-briefcase" aria-hidden="true"></i> Sub-Advisor</p>
      <div class="form-group">
        <label>Sub-Advisor</label>
        <input id="myap-subadvisor" list="mya-subadvisors-datalist" autocomplete="off" value="${esc(p.subAdvisor||'')}">
        <datalist id="mya-subadvisors-datalist">
          ${getMyASubadvisors().map(s=>`<option value="${esc(s.nombre)}"></option>`).join('')}
        </datalist>
      </div>
      <p style="font-size:11px;color:var(--muted);margin:6px 0 8px;">Comisión que Moore le paga al Sub-Advisor por esta operación (solo si participa uno). El % viene de su ficha en Configuración; el importe se calcula solo.</p>
      <div class="form-group">
        <label>Comisión negociada <span style="font-weight:400;color:var(--muted);">— automática</span></label>
        <input id="myap-comision-sub-pct" type="text" readonly style="background:var(--bg);" value="${esc(p.comisionSubadvisorPct||'')}">
      </div>
      <div class="form-group">
        <label>Importe a pagar (€) <span style="font-weight:400;color:var(--muted);">— automático</span></label>
        <input id="myap-comision-sub-importe" type="text" readonly style="background:var(--bg);font-weight:700;color:#3E7259;" value="${fmtEUR(p.comisionSubadvisorImporte||0)}">
      </div>
      <div class="form-row">
        <div class="form-group" style="margin-bottom:0;">
          <label>Fecha prevista de pago</label>
          <input id="myap-comision-sub-fecha" type="date" autocomplete="off" value="${esc(p.comisionSubadvisorFecha||'')}">
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label>Estado</label>
          <select id="myap-comision-sub-estado">
            <option value="Pendiente" ${(p.comisionSubadvisorEstado||'Pendiente')==='Pendiente'?'selected':''}>Pendiente</option>
            <option value="Pagada" ${p.comisionSubadvisorEstado==='Pagada'?'selected':''}>Pagada ✓</option>
          </select>
        </div>
      </div>
      <div class="form-group" style="margin-bottom:0;margin-top:10px;">
        <label>Nota (opcional)</label>
        <input id="myap-comision-sub-nota" autocomplete="off" value="${esc(p.comisionSubadvisorNota||'')}">
      </div>
    </div>

    <div class="mya-form-section" style="margin-top:14px;padding-top:14px;">
      <p class="mya-form-section-title"><i class="ti ti-calendar-event" aria-hidden="true"></i> Seguimiento</p>
      <div class="form-group" style="margin-bottom:0;">
        <label>Fecha próxima acción</label>
        <input id="myap-fecha-proxima" type="date" class="input-proxima-accion" autocomplete="off" value="${esc(p.fechaProximaAccion||'')}">
        <p style="font-size:11px;color:var(--muted);margin-top:4px;">Si la indicas, se crea automáticamente un evento en la Agenda.</p>
      </div>
    </div>
    <div class="mya-form-section" style="margin-top:14px;padding-top:14px;">
      <p class="mya-form-section-title"><i class="ti ti-link" aria-hidden="true"></i> Contrato</p>
      <div class="form-group" style="margin-bottom:0;">
        <label>Enlace contrato / NDA</label>
        <input id="myap-contrato" autocomplete="off" value="${esc(p.contratoUrl||'')}" placeholder="https://...">
      </div>
    </div>

    <div class="form-group" style="grid-column:1/-1;">
      <label>Observaciones</label>
      <textarea id="myap-obs" style="min-height:70px;" autocomplete="off">${esc(p.observaciones||'')}</textarea>
    </div>
    ${id ? `<div style="grid-column:1/-1;text-align:right;margin-top:8px;">
      <button onclick="deleteMyAPipeline('${id}')" style="font-size:12px;color:var(--danger);background:none;border:none;cursor:pointer;">
        <i class="ti ti-trash"></i> Eliminar
      </button>
    </div>` : ''}
  </div>`;

  openModalCustom(id ? 'Editar operación M&A' : 'Nueva operación M&A', body);
  document.querySelector('.modal')?.classList.add('modal-wide');

  setTimeout(() => {
    const inputEmpresa = document.getElementById('myap-empresa');
    const inputSubadvisor = document.getElementById('myap-subadvisor');
    const setIfExists = (elId, val) => { const el = document.getElementById(elId); if (el) el.value = val || ''; };

    const autofillComisionSubadvisor = () => {
      const nombreSub = (document.getElementById('myap-subadvisor')?.value||'').trim().toLowerCase();
      const campoPct = document.getElementById('myap-comision-sub-pct');
      if (!nombreSub) {
        if (campoPct) campoPct.value = '';
        calcularComisionesMyA();
        return;
      }
      const sub = getMyASubadvisors().find(s => (s.nombre||'').trim().toLowerCase() === nombreSub);
      if (campoPct) campoPct.value = (sub && sub.comision) ? sub.comision : 'Sin comisión definida';
      calcularComisionesMyA();
    };

    const autofillDesdeInversor = () => {
      const val = inputEmpresa.value.trim().toLowerCase();
      if (!val) return;
      const inv = getMyAInversores().find(i => (i.empresa||'').trim().toLowerCase() === val);
      if (!inv) return;
      setIfExists('myap-nombre', inv.nombre);
      setIfExists('myap-gestor', inv.gestor);
      setIfExists('myap-subadvisor', inv.subAdvisor);
      setIfExists('myap-relacion', inv.relacion);
      autofillComisionSubadvisor();
      showToast('Datos del inversor rellenados desde Configuración ✓');
    };

    inputEmpresa?.addEventListener('change', autofillDesdeInversor);
    inputEmpresa?.addEventListener('blur', autofillDesdeInversor);
    inputSubadvisor?.addEventListener('change', autofillComisionSubadvisor);
    inputSubadvisor?.addEventListener('blur', autofillComisionSubadvisor);

    // Si al editar una operación ya hay Sub-Advisor pero aún no se había
    // guardado su % (operaciones creadas antes de este cambio), lo rellena.
    if (inputSubadvisor?.value?.trim() && !document.getElementById('myap-comision-sub-pct')?.value) {
      autofillComisionSubadvisor();
    }
    calcularComisionesMyA();
  }, 80);

  _modalCustomCallback = () => {
    const inversorEmpresa = document.getElementById('myap-empresa')?.value?.trim() || '';
    const inversorNombre  = document.getElementById('myap-nombre')?.value?.trim() || '';
    if (!inversorEmpresa && !inversorNombre) { showToast('Indica al menos el nombre o la empresa del inversor'); return; }
    const obj = {
      id: id || uid(),
      tier: document.getElementById('myap-tier')?.value || '',
      etapa: document.getElementById('myap-etapa')?.value || MYA_ETAPAS[0],
      inversorEmpresa, inversorNombre,
      gestor: document.getElementById('myap-gestor')?.value?.trim() || '',
      relacion: document.getElementById('myap-relacion')?.value?.trim() || '',
      inversion: parseNumES(document.getElementById('myap-inversion')?.value),
      probabilidad: document.getElementById('myap-probabilidad')?.value || '',
      // Comisión Moore: % introducido a mano, importe calculado (% × inversión)
      comisionPct: document.getElementById('myap-comision-pct')?.value?.trim() || '',
      comisionImporte: parseNumES(document.getElementById('myap-inversion')?.value) * (parseNumES(document.getElementById('myap-comision-pct')?.value) / 100),
      comisionFecha: document.getElementById('myap-comision-fecha')?.value || '',
      comisionEstado: document.getElementById('myap-comision-estado')?.value || 'Pendiente',
      comisionNota: document.getElementById('myap-comision-nota')?.value?.trim() || '',
      // Sub-Advisor: % viene de su ficha (Configuración), importe calculado (% × inversión)
      subAdvisor: document.getElementById('myap-subadvisor')?.value?.trim() || '',
      comisionSubadvisorPct: document.getElementById('myap-comision-sub-pct')?.value?.trim() || '',
      comisionSubadvisorImporte: parseNumES(document.getElementById('myap-inversion')?.value) * (parsePorcentaje(document.getElementById('myap-comision-sub-pct')?.value) / 100),
      comisionSubadvisorFecha: document.getElementById('myap-comision-sub-fecha')?.value || '',
      comisionSubadvisorEstado: document.getElementById('myap-comision-sub-estado')?.value || 'Pendiente',
      comisionSubadvisorNota: document.getElementById('myap-comision-sub-nota')?.value?.trim() || '',
      // Seguimiento
      fechaProximaAccion: document.getElementById('myap-fecha-proxima')?.value || '',
      fechaUltimaActualizacion: new Date().toISOString().slice(0,10),
      contratoUrl: document.getElementById('myap-contrato')?.value?.trim() || '',
      observaciones: document.getElementById('myap-obs')?.value?.trim() || '',
    };
    const arr = getMyAPipeline();
    const idx = arr.findIndex(x=>x.id===obj.id);
    if (idx>-1) arr[idx] = obj; else arr.push(obj);

    // Crear/actualizar/eliminar evento de Agenda vinculado a la fecha de próxima acción
    if (!Array.isArray(data.eventos)) data.eventos = [];
    const evId = 'ev_mya_' + obj.id;
    if (obj.fechaProximaAccion) {
      const eventoAgenda = {
        id: evId,
        titulo: '[M&A] ' + (obj.inversorEmpresa || obj.inversorNombre) + ' — ' + (obj.etapa || ''),
        fecha: obj.fechaProximaAccion,
        hora: '',
        empresa: 'Moore Capital Partners',
        responsable: obj.relacion || '',
        estado: 'Pendiente',
        notas: 'Próxima acción M&A: ' + (obj.inversorEmpresa || obj.inversorNombre),
        _myaId: obj.id
      };
      const evIdx = data.eventos.findIndex(e => e.id === evId);
      if (evIdx >= 0) data.eventos[evIdx] = eventoAgenda;
      else data.eventos.push(eventoAgenda);
    } else {
      const evIdx = data.eventos.findIndex(e => e.id === evId);
      if (evIdx >= 0) data.eventos.splice(evIdx, 1);
    }

    saveData();
    logAction(id?'EDITAR':'CREAR','mya_pipeline', obj.inversorEmpresa||obj.inversorNombre);
    closeModal(); renderMyAPipeline();
    showToast(id ? 'Operación actualizada ✓' : 'Operación añadida ✓');
  };
}

function deleteMyAPipeline(id) {
  if (!confirm('¿Eliminar esta operación del pipeline?')) return;
  const arr = getMyAPipeline();
  const idx = arr.findIndex(x=>x.id===id);
  if (idx>-1) arr.splice(idx,1);
  const evId = 'ev_mya_' + id;
  data.eventos = (data.eventos||[]).filter(e=>e.id!==evId);
  saveData();
  logAction('ELIMINAR','mya_pipeline', id);
  closeModal(); renderMyAPipeline();
  showToast('Operación eliminada');
}

/* ─── CONFIGURACIÓN — BASE DE DATOS DE INVERSORES ── */
function renderMyAConfig() {
  const el = document.getElementById('mya-config-list');
  if (!el) return;
  const list = getMyAInversores();

  if (!list.length) {
    el.innerHTML = '<div class="empty-state"><i class="ti ti-database"></i><p>Sin inversores registrados todavía</p></div>';
    return;
  }

  const tablaHTML = `
    <div class="crm-table-wrap">
      <table class="crm-table">
        <thead>
          <tr>
            <th>Empresa</th>
            <th>Nombre</th>
            <th>Tipo</th>
            <th>Gestor / Sub-Advisor</th>
            <th>Potencial</th>
            <th>Contacto</th>
            <th>Ubicación</th>
            <th>Contrato</th>
            <th style="width:70px;"></th>
          </tr>
        </thead>
        <tbody>
          ${list.map(inv => `<tr class="crm-tr" onclick="openModalMyAInversor('${inv.id}')">
            <td class="crm-cell-main">${esc(inv.empresa||'—')}</td>
            <td class="crm-cell-sub">${esc(inv.nombre||'—')}</td>
            <td class="crm-cell-sub">${esc(inv.tipoEmpresa||'—')}</td>
            <td class="crm-cell-sub">
              ${inv.gestor ? `<div>${esc(inv.gestor)}</div>` : ''}
              ${inv.subAdvisor ? `<div style="color:var(--purple);">${esc(inv.subAdvisor)}</div>` : ''}
            </td>
            <td class="crm-cell-main">${fmtEUR(inv.potencial)}</td>
            <td class="crm-cell-sub">
              ${inv.telefono ? `<div>${esc(inv.telefono)}</div>` : ''}
              ${inv.email ? `<div>${esc(inv.email)}</div>` : ''}
            </td>
            <td class="crm-cell-sub">${[inv.poblacion, inv.pais].filter(Boolean).map(esc).join(', ')||'—'}</td>
            <td onclick="event.stopPropagation()">${inv.contratoUrl ? `<a href="${esc(inv.contratoUrl)}" target="_blank" rel="noopener" style="font-size:11px;color:var(--purple);">Ver</a>` : '—'}</td>
            <td onclick="event.stopPropagation()" style="text-align:right;">
              <button onclick="openModalMyAInversor('${inv.id}')" class="btn-sm" title="Editar"><i class="ti ti-edit" style="font-size:12px;"></i></button>
              <button onclick="deleteMyAInversor('${inv.id}')" class="btn-sm" style="color:var(--danger);" title="Eliminar"><i class="ti ti-trash" style="font-size:12px;"></i></button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;

  const cardsHTML = `
    <div class="crm-cards-mob">
      ${list.map(inv => `<div class="crm-card-mob" onclick="openModalMyAInversor('${inv.id}')">
        <div class="crm-card-mob-header">
          <div>
            <div class="crm-cell-main">${esc(inv.empresa||inv.nombre||'Sin nombre')}</div>
            ${inv.nombre && inv.empresa ? `<div class="crm-cell-sub">${esc(inv.nombre)}</div>` : ''}
          </div>
          <div class="crm-cell-main">${fmtEUR(inv.potencial)}</div>
        </div>
        <div class="crm-card-mob-body">
          <div class="crm-cell-sub">${esc(inv.tipoEmpresa||'')}${inv.gestor?` · ${esc(inv.gestor)}`:''}</div>
          ${inv.telefono||inv.email ? `<div class="crm-cell-sub">${[inv.telefono, inv.email].filter(Boolean).map(esc).join(' · ')}</div>` : ''}
        </div>
        <div class="crm-card-mob-actions" onclick="event.stopPropagation()">
          <button onclick="openModalMyAInversor('${inv.id}')" class="btn-sm"><i class="ti ti-edit"></i></button>
          <button onclick="deleteMyAInversor('${inv.id}')" class="btn-sm" style="color:var(--danger);"><i class="ti ti-trash"></i></button>
        </div>
      </div>`).join('')}
    </div>`;

  el.innerHTML = tablaHTML + cardsHTML;
}

function openModalMyAInversor(id) {
  const list = getMyAInversores();
  const inv = id ? list.find(x=>x.id===id) : {};
  if (!inv) return;

  const body = `<div class="crm-form-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:0 20px;">
    <div class="mya-form-section" style="grid-column:1/-1;margin-top:0;padding-top:0;border-top:none;">
      <p class="mya-form-section-title"><i class="ti ti-id-badge" aria-hidden="true"></i> Datos de contacto</p>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0 14px;">
        <div class="form-group">
          <label>Empresa Inversora</label>
          <input id="myai-empresa" autocomplete="off" value="${esc(inv.empresa||'')}">
        </div>
        <div class="form-group">
          <label>NIF</label>
          <input id="myai-nif" autocomplete="off" value="${esc(inv.nif||'')}">
        </div>
        <div class="form-group">
          <label>Persona Contacto</label>
          <input id="myai-nombre" autocomplete="off" value="${esc(inv.nombre||'')}">
        </div>
        <div class="form-group">
          <label>Tipo de Empresa</label>
          <input id="myai-tipo" autocomplete="off" value="${esc(inv.tipoEmpresa||'')}" placeholder="Ej. Family Office...">
        </div>
        <div class="form-group">
          <label>Teléfono</label>
          <input id="myai-telefono" autocomplete="off" value="${esc(inv.telefono||'')}">
        </div>
        <div class="form-group">
          <label>Mail</label>
          <input id="myai-email" autocomplete="off" value="${esc(inv.email||'')}">
        </div>
        <div class="form-group">
          <label>Dirección</label>
          <input id="myai-direccion" autocomplete="off" value="${esc(inv.direccion||'')}">
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label>Población</label>
          <input id="myai-poblacion" autocomplete="off" value="${esc(inv.poblacion||'')}">
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label>País</label>
          <input id="myai-pais" autocomplete="off" value="${esc(inv.pais||'')}">
        </div>
      </div>
    </div>

    <div class="mya-form-section">
      <p class="mya-form-section-title"><i class="ti ti-coin" aria-hidden="true"></i> Potencial de Capital</p>
      <div class="form-group" style="margin-bottom:0;">
        <label>Importe (€)</label>
        <input id="myai-potencial" type="text" inputmode="decimal" autocomplete="off" value="${initFormatoMilesCRM(inv.potencial)}" oninput="formatearMilesCRM(this)">
      </div>
    </div>

    <div class="mya-form-section">
      <p class="mya-form-section-title"><i class="ti ti-user-star" aria-hidden="true"></i> Empleado responsable</p>
      <div class="form-group" style="margin-bottom:0;">
        <label>Empleado responsable</label>
        <select id="myai-relacion">
          <option value="">— Selecciona empleado —</option>
          ${optListUsuarios(inv.relacion||'')}
        </select>
      </div>
    </div>

    <div class="mya-form-section">
      <p class="mya-form-section-title"><i class="ti ti-briefcase" aria-hidden="true"></i> Subadvisor</p>
      <div class="form-group" style="margin-bottom:0;">
        <label>Subadvisor</label>
        <select id="myai-subadvisor">
          <option value="">Sin Subadvisor</option>
          ${getMyASubadvisors().map(s=>`<option value="${esc(s.nombre)}" ${inv.subAdvisor===s.nombre?'selected':''}>${esc(s.nombre)}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="mya-form-section">
      <p class="mya-form-section-title"><i class="ti ti-file-check" aria-hidden="true"></i> Contrato Firmado</p>
      <div class="form-group" style="margin-bottom:0;">
        <label>Enlace al documento (Drive, Dropbox...)</label>
        <input id="myai-contrato" autocomplete="off" value="${esc(inv.contratoUrl||'')}" placeholder="https://...">
        <p style="font-size:11px;color:var(--muted);margin-top:4px;">La app guarda un enlace, no el archivo.</p>
      </div>
    </div>

    <div class="mya-form-section" style="grid-column:1/-1;">
      <p class="mya-form-section-title"><i class="ti ti-notes" aria-hidden="true"></i> Observaciones</p>
      <div class="form-group" style="margin-bottom:0;">
        <textarea id="myai-obs" style="min-height:70px;" autocomplete="off">${esc(inv.observaciones||'')}</textarea>
      </div>
    </div>
    ${id ? `<div style="grid-column:1/-1;text-align:right;margin-top:8px;">
      <button onclick="deleteMyAInversor('${id}')" style="font-size:12px;color:var(--danger);background:none;border:none;cursor:pointer;">
        <i class="ti ti-trash"></i> Eliminar
      </button>
    </div>` : ''}
  </div>`;

  openModalCustom(id ? 'Editar inversor' : 'Nuevo inversor', body);
  document.querySelector('.modal')?.classList.add('modal-wide');

  _modalCustomCallback = () => {
    const empresa = document.getElementById('myai-empresa')?.value?.trim() || '';
    const nombre  = document.getElementById('myai-nombre')?.value?.trim() || '';
    if (!empresa && !nombre) { showToast('Indica al menos la empresa o el nombre del inversor'); return; }
    const obj = {
      id: id || uid(),
      empresa, nombre,
      nif: document.getElementById('myai-nif')?.value?.trim() || '',
      tipoEmpresa: document.getElementById('myai-tipo')?.value?.trim() || '',
      subAdvisor: document.getElementById('myai-subadvisor')?.value?.trim() || '',
      relacion: document.getElementById('myai-relacion')?.value?.trim() || '',
      potencial: parseNumES(document.getElementById('myai-potencial')?.value),
      telefono: document.getElementById('myai-telefono')?.value?.trim() || '',
      email: document.getElementById('myai-email')?.value?.trim() || '',
      direccion: document.getElementById('myai-direccion')?.value?.trim() || '',
      poblacion: document.getElementById('myai-poblacion')?.value?.trim() || '',
      pais: document.getElementById('myai-pais')?.value?.trim() || '',
      contratoUrl: document.getElementById('myai-contrato')?.value?.trim() || '',
      observaciones: document.getElementById('myai-obs')?.value?.trim() || '',
    };
    const arr = getMyAInversores();
    const idx = arr.findIndex(x=>x.id===obj.id);
    if (idx>-1) arr[idx] = obj; else arr.push(obj);
    saveData();
    logAction(id?'EDITAR':'CREAR','mya_inversor', obj.empresa||obj.nombre);
    closeModal(); renderMyAConfig();
    showToast(id ? 'Inversor actualizado ✓' : 'Inversor añadido ✓');
  };
}

function deleteMyAInversor(id) {
  if (!confirm('¿Eliminar este inversor de la base de datos?')) return;
  const arr = getMyAInversores();
  const idx = arr.findIndex(x=>x.id===id);
  if (idx>-1) arr.splice(idx,1);
  saveData();
  logAction('ELIMINAR','mya_inversor', id);
  closeModal(); renderMyAConfig();
  showToast('Inversor eliminado');
}

/* ─── SUBADVISORS ─────────────────────────────────── */
function getMyASubadvisors() { if (!Array.isArray(data.myaSubadvisors)) data.myaSubadvisors = []; return data.myaSubadvisors; }

function renderMyASubadvisor() {
  const el = document.getElementById('mya-subadvisor-list');
  if (!el) return;
  const list = getMyASubadvisors();

  if (!list.length) {
    el.innerHTML = '<div class="empty-state"><i class="ti ti-briefcase"></i><p>Sin subadvisors registrados todavía</p></div>';
    return;
  }

  const tablaHTML = `
    <div class="crm-table-wrap">
      <table class="crm-table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Comisión</th>
            <th>Contacto</th>
            <th>Empresas vinculadas</th>
            <th>Observaciones</th>
            <th>Contrato</th>
            <th style="width:70px;"></th>
          </tr>
        </thead>
        <tbody>
          ${list.map(s => `<tr class="crm-tr" onclick="openModalMyASubadvisor('${s.id}')">
            <td class="crm-cell-main">${esc(s.nombre||'—')}</td>
            <td class="crm-cell-sub">${esc(s.comision||'—')}</td>
            <td class="crm-cell-sub">
              ${s.telefono ? `<div>${esc(s.telefono)}</div>` : ''}
              ${s.email ? `<div>${esc(s.email)}</div>` : ''}
            </td>
            <td class="crm-cell-sub">${[s.empresa1, s.empresa2, s.empresa3, s.empresa4].filter(Boolean).map(esc).join(' · ')||'—'}</td>
            <td class="crm-cell-sub" style="max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(s.observaciones||'')}</td>
            <td onclick="event.stopPropagation()">${s.contratoUrl ? `<a href="${esc(s.contratoUrl)}" target="_blank" rel="noopener" style="font-size:11px;color:var(--purple);">Ver</a>` : '—'}</td>
            <td onclick="event.stopPropagation()" style="text-align:right;">
              <button onclick="openModalMyASubadvisor('${s.id}')" class="btn-sm" title="Editar"><i class="ti ti-edit" style="font-size:12px;"></i></button>
              <button onclick="deleteMyASubadvisor('${s.id}')" class="btn-sm" style="color:var(--danger);" title="Eliminar"><i class="ti ti-trash" style="font-size:12px;"></i></button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;

  const cardsHTML = `
    <div class="crm-cards-mob">
      ${list.map(s => `<div class="crm-card-mob" onclick="openModalMyASubadvisor('${s.id}')">
        <div class="crm-card-mob-header">
          <div class="crm-cell-main">${esc(s.nombre||'Sin nombre')}</div>
          <div class="crm-cell-sub">${esc(s.comision||'')}</div>
        </div>
        <div class="crm-card-mob-body">
          ${s.telefono||s.email ? `<div class="crm-cell-sub">${[s.telefono, s.email].filter(Boolean).map(esc).join(' · ')}</div>` : ''}
          ${s.empresa1||s.empresa2||s.empresa3||s.empresa4 ? `<div class="crm-cell-sub">${[s.empresa1, s.empresa2, s.empresa3, s.empresa4].filter(Boolean).map(esc).join(' · ')}</div>` : ''}
        </div>
        <div class="crm-card-mob-actions" onclick="event.stopPropagation()">
          <button onclick="openModalMyASubadvisor('${s.id}')" class="btn-sm"><i class="ti ti-edit"></i></button>
          <button onclick="deleteMyASubadvisor('${s.id}')" class="btn-sm" style="color:var(--danger);"><i class="ti ti-trash"></i></button>
        </div>
      </div>`).join('')}
    </div>`;

  el.innerHTML = tablaHTML + cardsHTML;
}

function openModalMyASubadvisor(id) {
  const list = getMyASubadvisors();
  const s = id ? list.find(x=>x.id===id) : {};
  if (!s) return;

  const body = `<div class="crm-form-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:0 20px;">
    <div class="mya-form-section" style="margin-top:0;padding-top:0;border-top:none;">
      <p class="mya-form-section-title"><i class="ti ti-briefcase" aria-hidden="true"></i> Datos del Subadvisor</p>
      <div class="form-group">
        <label>Nombre</label>
        <input id="myas-nombre" autocomplete="off" value="${esc(s.nombre||'')}">
      </div>
      <div class="form-group">
        <label>Comisión</label>
        <input id="myas-comision" autocomplete="off" value="${esc(s.comision||'')}" placeholder="Ej. 0,50%">
      </div>
      <div class="form-group">
        <label>Teléfono</label>
        <input id="myas-telefono" autocomplete="off" value="${esc(s.telefono||'')}">
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label>Email</label>
        <input id="myas-email" autocomplete="off" value="${esc(s.email||'')}">
      </div>
    </div>

    <div class="mya-form-section" style="margin-top:0;padding-top:0;border-top:none;">
      <p class="mya-form-section-title"><i class="ti ti-building" aria-hidden="true"></i> Empresas vinculadas</p>
      <div class="form-group">
        <label>Empresa 1</label>
        <input id="myas-empresa1" autocomplete="off" value="${esc(s.empresa1||'')}">
      </div>
      <div class="form-group">
        <label>Empresa 2</label>
        <input id="myas-empresa2" autocomplete="off" value="${esc(s.empresa2||'')}">
      </div>
      <div class="form-group">
        <label>Empresa 3</label>
        <input id="myas-empresa3" autocomplete="off" value="${esc(s.empresa3||'')}">
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label>Empresa 4</label>
        <input id="myas-empresa4" autocomplete="off" value="${esc(s.empresa4||'')}">
      </div>
    </div>

    <div class="mya-form-section">
      <p class="mya-form-section-title"><i class="ti ti-file-check" aria-hidden="true"></i> Contrato</p>
      <div class="form-group" style="margin-bottom:0;">
        <label>Enlace al documento (Drive, Dropbox...)</label>
        <input id="myas-contrato" autocomplete="off" value="${esc(s.contratoUrl||'')}" placeholder="https://...">
      </div>
    </div>

    <div class="mya-form-section">
      <p class="mya-form-section-title"><i class="ti ti-notes" aria-hidden="true"></i> Observaciones</p>
      <div class="form-group" style="margin-bottom:0;">
        <textarea id="myas-obs" style="min-height:70px;" autocomplete="off">${esc(s.observaciones||'')}</textarea>
      </div>
    </div>
    ${id ? `<div style="grid-column:1/-1;text-align:right;margin-top:8px;">
      <button onclick="deleteMyASubadvisor('${id}')" style="font-size:12px;color:var(--danger);background:none;border:none;cursor:pointer;">
        <i class="ti ti-trash"></i> Eliminar
      </button>
    </div>` : ''}
  </div>`;

  openModalCustom(id ? 'Editar Subadvisor' : 'Nuevo Subadvisor', body);
  document.querySelector('.modal')?.classList.add('modal-wide');

  _modalCustomCallback = () => {
    const nombre = document.getElementById('myas-nombre')?.value?.trim() || '';
    if (!nombre) { showToast('El nombre del subadvisor es obligatorio'); return; }
    const obj = {
      id: id || uid(),
      nombre,
      comision: document.getElementById('myas-comision')?.value?.trim() || '',
      telefono: document.getElementById('myas-telefono')?.value?.trim() || '',
      email: document.getElementById('myas-email')?.value?.trim() || '',
      empresa1: document.getElementById('myas-empresa1')?.value?.trim() || '',
      empresa2: document.getElementById('myas-empresa2')?.value?.trim() || '',
      empresa3: document.getElementById('myas-empresa3')?.value?.trim() || '',
      empresa4: document.getElementById('myas-empresa4')?.value?.trim() || '',
      contratoUrl: document.getElementById('myas-contrato')?.value?.trim() || '',
      observaciones: document.getElementById('myas-obs')?.value?.trim() || '',
    };
    const arr = getMyASubadvisors();
    const idx = arr.findIndex(x=>x.id===obj.id);
    if (idx>-1) arr[idx] = obj; else arr.push(obj);
    saveData();
    logAction(id?'EDITAR':'CREAR','mya_subadvisor', obj.nombre);
    closeModal(); renderMyASubadvisor();
    showToast(id ? 'Subadvisor actualizado ✓' : 'Subadvisor añadido ✓');
  };
}

function deleteMyASubadvisor(id) {
  if (!confirm('¿Eliminar este subadvisor?')) return;
  const arr = getMyASubadvisors();
  const idx = arr.findIndex(x=>x.id===id);
  if (idx>-1) arr.splice(idx,1);
  saveData();
  logAction('ELIMINAR','mya_subadvisor', id);
  closeModal(); renderMyASubadvisor();
  showToast('Subadvisor eliminado');
}

// ═══════════════════════════════════════════════════════════
// INMENSIA — Dashboard Financiero (widget embebido)
// Motor de cálculo y renderizado del simulador. Todo el DOM que
// toca vive dentro de #inmensia-root (ver index.html). Los
// nombres de función/variable de este bloque son propios de
// Inmensia y no colisionan con los del resto de app.js.
// ═══════════════════════════════════════════════════════════
// ════════════════════════════════════════════════════════════
// EXACT EXCEL VALUES — read cell by cell from each sheet
// ════════════════════════════════════════════════════════════

// P&L PARTICIPADAS (hoja 'P&L Participadas')
const BASE_PART = {
  rc:  [3366000, 6589440, 10707840, 15590615.04, 19920351.56],       // D12-H12
  cr:  [165405.24, 1050963.57, 3007499.71, 5236294.63, 7758786.59],  // D13-H13
  pr:  [47423.88, 327375.75, 1124546.07, 2885104.56, 5087804.05],    // D14-H14
  rt:  [3578829.12, 7967779.32, 14839885.78, 23712014.22, 32766942.20], // D15-H15
  // Costes (negativos en Excel, los guardamos como positivos)
  cPers:[2147297.47, 4382278.63, 7419942.89, 10670406.40, 13106776.88], // D19-H19
  cOG:  [715765.82,  1434200.28, 2374381.72, 3556802.13,  4587371.91],  // D20-H20
  cPS:  [71576.58,   159355.59,  296797.72,  474240.28,   655338.84],   // D21-H21 (fee que cobra HoldCo)
  cTot: [2934639.88, 5975834.49, 10091122.33,14701448.82, 18349487.63], // D22-H22
  ebP:  [644189.24, 1991944.83, 4748763.45, 9010565.41, 14417454.57],   // D23-H23
  mebP: [0.18, 0.25, 0.32, 0.38, 0.44],                                 // D24-H24
  amP:  [107364.87, 239033.38, 445196.57, 711360.43, 983008.27],        // D28-H28
  ebitP:[536824.37, 1752911.45, 4303566.88, 8299204.98, 13434446.30],   // D29-H29
  isP:  [134206.09, 438227.86, 1075891.72, 2074801.24, 3358611.58],     // D30-H30
  bnP:  [402618.28, 1314683.59, 3227675.16, 6224403.73, 10075834.73],   // D31-H31
  mnetP:[0.1125, 0.165, 0.2175, 0.2625, 0.3075],                        // D32-H32
  divP: [402618.28, 1314683.59, 3227675.16, 6224403.73, 10075834.73],   // D37-H37 (100% distribuido)
  divH: [301963.71, 986012.69, 2420756.37, 4668302.80, 7556876.05],     // D38-H38 (×stake 75%)
};

// P&L HOLDCO (hoja 'P&L Inmensia') — ESTRUCTURA EXACTA
// A. INGRESOS:
//    1. Dividendos recibidos = bnP × stake (D38 Participadas)
//    2. - Tributación dividendos (5% no exento × 25% IS)
//    = Dividendos netos
//    + Fee gestión = 2% × ingresos totales participadas 100% (= Gastos Prest.Servicio Participadas)
// B. COSTES: Personal + Tecnología + Asesoría + Oficinas + Marketing
// C. RESULTADO: EBITDA → -Amort.cartera → EBIT → -Intereses préstamo → EBT → -IS → BN

const BASE_HOLD = {
  // Ingresos (C7-G7, C8-G8, C9-G9, C10-G10, C11-G11)
  divRecib:[301963.71, 986012.69, 2420756.37, 4668302.80, 7556876.05],
  tribDiv: [3774.55, 12325.16, 30259.45, 58353.79, 94460.95],           // positivos (son costes)
  divNeto: [298189.16, 973687.53, 2390496.91, 4609949.02, 7462415.09],
  fee:     [71576.58, 159355.59, 296797.72, 474240.28, 655338.84],      // = cPS participadas
  ingH:    [369765.74, 1133043.12, 2687294.63, 5084189.30, 8117753.94],
  // Costes corporativos exactos (C15-G19)
  cPers:   [230000, 257500, 315000, 372500, 400000],   // C15-G15
  cTecno:  [20000, 20000, 20000, 20000, 20000],         // C16-G16 (fijo)
  cAses:   [10000, 30000, 40000, 50000, 60000],          // C17-G17
  cOfic:   [10000, 30000, 40000, 50000, 60000],           // C18-G18
  cMark:   [10000, 30000, 40000, 50000, 60000],           // C19-G19
  cTotH:   [280000, 367500, 455000, 542500, 600000],      // C20-G20
  // Resultado (C21-G31)
  ebH:     [89765.74, 765543.12, 2232294.63, 4541689.30, 7517753.94],
  mebH:    [0.2428, 0.6757, 0.8307, 0.8933, 0.9261],
  amH:     [80523.66, 179275.03, 333897.43, 533520.32, 737256.20],      // C26-G26
  ebitH:   [9242.09, 586268.08, 1898397.20, 4008168.98, 6780497.74],
  intH:    [168149.33, 314569.30, 451036.11, 540475.17, 577946.20],     // C28-G28
  ebtH:    [-158907.25, 271698.79, 1447361.09, 3467693.81, 6202551.54],
  isH:     [0, 67924.70, 361840.27, 866923.45, 1550637.89],             // C30-G30 positivos
  bnH:     [-158907.25, 203774.09, 1085520.82, 2600770.35, 4651913.66],
  mnetH:   [-0.4298, 0.1798, 0.4039, 0.5115, 0.5731],
  // CF
  amHcf:   [80523.66, 179275.03, 333897.43, 533520.32, 737256.20],
  capexH:  [53682.44, 119516.69, 222598.29, 355680.21, 491504.13],     // C40-G40 positivos
  nofH:    [14909.46, 33774.92, 70840.47, 110972.61, 142623.30],       // C41-G41 positivos
  fcf:     [-146975.49, 229757.52, 1125979.49, 2667637.86, 4755042.42],
  invAdq:  [3281850, 2895750, 3474900, 3861000, 3088800],              // positivos (salida)
  capS:    [3362986.67, 2928399.24, 3001557.97, 2443768.91, 1966906.55],
  devK:    [0, 272221.73, 654987.58, 1217486.06, 1966906.55],          // positivos (salida)
  caja:    [34161.19, 24346.22, 21996.11, 54916.81, 1721159.23],
  capAcum: [3362986.67, 6291385.92, 9292943.89, 11736712.80, 13703619.35],
};

// Dev.K Socios — datos exactos del Excel (hoja Dev.K)
// C49:G49 amort acum, C50:G50 intereses, C52:G52 capital pendiente, C53:G53 capital inyectado acum
const DEV_K = {
  capInjAcum: [3362986.67, 6291385.92, 9292943.89, 11736712.80, 13703619.35], // C53:G53
  amortKAcum: [0, 272221.73, 654987.58, 1217486.06, 1966906.55],               // C49:G49 acum
  capPendAcum:[3362986.67, 6019164.18, 8365734.58, 9592017.43, 9592017.43],    // C52:G52
  cuotaTot:   [168149.33, 586791.03, 1106023.68, 1757961.24, 2544852.75],       // C48:G48
  interestTot:[168149.33, 314569.30, 451036.11, 540475.17, 577946.20],          // C50:G50
  // Inversión neta = inyectado acumulado − amortizado acumulado
  invNetaAcum:[3362986.67, 6019164.18, 8637956.31, 10519226.74, 11736712.80],
};

// VALORACIÓN (Dashboard G7/G8/G9 + row 13)
const BASE_VAL = {
  eqDCF0: 24897011.22,   // G7 Dashboard
  eqEB0:  21128516.56,   // G8 Dashboard
  eqRev0: 17845275.26,   // G9 Dashboard
  evDCF5: 48501432.66,   // D7
  evEB5:  45106523.63,   // D8
  evRev5: 39320330.64,   // D9
  eqDCF5: 40630574.46,   // E7
  eqEB5:  37235665.43,   // E8
  eqRev5: 31449472.44,   // E9
  capAportado: 13703619.35, // B13
  capPendiente: 9592017.43, // C13
  mom:    2.3912,            // E13
  momInv: 1.9737,            // F13
  tir:    0.2410,            // G13
  pvFCF: [-131228.11, 183161.29, 801449.96, 1695332.08, 2698138.77],
  pvVT:   27521015.43,
};

// Community/Property — exact from sheet (rows 27-42 comm, 50-56 prop)
// [name, penet, prima(€), margen, c1,c2,c3,c4,c5, e1,e2,e3,e4,e5]
const BASE_COMM = [
  ['Software gestión',    1.00, 36,     0.20, 0,    0,    0,    0,    0,    0,0,0,0,0],
  ['Luz',                 1.50, 800,    0.10, 0.10, 0.40, 0.55, 0.65, 0.75, 20655,196033,488007,875417,1356892],
  ['Gas comunidad',       0.10, 5000,   0.10, 0,    0.03, 0.05, 0.06, 0.08, 0,6126,18485,33670,60306],
  ['Telefonía comunidad', 0.47, 600,    0.10, 0.12, 0.40, 0.58, 0.67, 0.70, 5825,46068,120937,212053,297612],
  ['Internet comunidad',  0.47, 500,    0.10, 0.08, 0.25, 0.40, 0.50, 0.55, 3236,23994,69504,131874,194865],
  ['Ascensores',          0.47, 1200,   0.10, 0.08, 0.35, 0.50, 0.60, 0.70, 7766,80619,208512,379796,595224],
  ['Extintores',          1.00, 120,    0.10, 0.15, 0.55, 0.70, 0.80, 0.85, 3098,26955,62110,107744,153781],
  ['OCAs',                1.00, 200,    0.15, 0.05, 0.15, 0.30, 0.45, 0.50, 2582,18378,66546,151514,226149],
  ['Protección datos',    1.00, 60,     0.50, 0.20, 0.50, 0.75, 0.85, 0.90, 10328,61260,166366,286194,407068],
  ['PRL-CAE',             1.00, 150,    0.40, 0.20, 0.50, 0.75, 0.82, 0.90, 20655,122521,332732,552186,814135],
  ['Certificados digit.', 1.00, 50,     0.20, 0.25, 0.50, 0.70, 0.80, 0.90, 4303,20420,51758,89786,135689],
  ['Fontanería',          0.40, 500,    0.10, 0.15, 0.35, 0.60, 0.65, 0.75, 5164,28588,88729,145903,226149],
  ['Obras',               0.40, 1800,   0.10, 0.10, 0.25, 0.50, 0.58, 0.65, 12393,73513,266186,468685,705584],
  ['Limpieza',            0.70, 180,    0.10, 0.20, 0.40, 0.65, 0.72, 0.80, 4338,20584,60557,101818,151972],
  ['Seguridad',           0.20, 400,    0.15, 0.15, 0.35, 0.55, 0.62, 0.70, 3098,17153,48801,83501,126643],
  ['Seguros RC',          1.00, 1200,   0.15, 0.20, 0.42, 0.72, 0.80, 0.85, 61965,308753,958269,1616154,2306717],
];
const BASE_PROP = [
  ['Gas propietarios',   0.40, 800,    0.08, 0,    0,    0.04, 0.08, 0.12, 0,0,90858,275824,555783],
  ['Energía propiet.',   0.95, 800,    0.08, 0.02, 0.04, 0.08, 0.12, 0.15, 25116,119188,431576,982622,1649981],
  ['Internet propiet.',  0.90, 600,    0.05, 0.02, 0.04, 0.06, 0.09, 0.12, 11154,52929,143740,327271,586178],
  ['Telefonía propiet.', 0,    0,      0,    0,    0,    0,    0,    0,    0,0,0,0,0],
  ['Alarmas propiet.',   0.30, 600,    0.08, 0,    0.02, 0.04, 0.07, 0.10, 0,14114,51108,135757,260523],
  ['Seguros Hogar',      0.90, 300,    0.10, 0.02, 0.04, 0.07, 0.12, 0.15, 11154,52929,167697,436362,732722],
  ['Asesoría/inmobil.',  0.04, 150000, 0.03, 0,    0.01, 0.015,0.03, 0.04, 0,88215,239567,727269,1302617],
];

// ════════════ MUTABLE STATE (starts at BASE) ════════════
const BASE_P = {
  ccpp:90, fact:1100, mult:1.30, stake:0.75, gcr:0.04, viv:12, priceInc:[0.03,0.03,0.03,0.03], gps:0.02,
  wacc:0.12, g:0.02, meb:6, mrev:1.6, tax:0.25,
  p1:0.60, p2:0.55, p3:0.50, p4:0.45, p5:0.40,
  og1:0.20, og2:0.18, og3:0.16, og4:0.15, og5:0.14,
  am:0.03, amh:0.0225, cx:0.015, nof:0.05, tis:0.05,
  hp1:230000, hp2:257500, hp3:315000, hp4:372500, hp5:400000,
  tecno:20000,
  as1:10000, as2:30000, as3:40000, as4:50000, as5:60000,
  of1:10000, of2:30000,
  comm: JSON.parse(JSON.stringify(BASE_COMM)),
  prop: JSON.parse(JSON.stringify(BASE_PROP)),
};
let P = JSON.parse(JSON.stringify(BASE_P));

// Fixed AAFF schedule (número de AAFF por semestre - nunca cambia)
const AAFF_SCHED = [17,17,15,15,18,18,20,20,16,16];
const AAFF_Y=[34,64,100,140,172];
const SEMESTRE_LABELS=['Año 1 — S1','Año 1 — S2','Año 2 — S1','Año 2 — S2','Año 3 — S1','Año 3 — S2','Año 4 — S1','Año 4 — S2','Año 5 — S1','Año 5 — S2'];
const SEMESTRE_YEAR=[2025,2025,2026,2026,2027,2027,2028,2028,2029,2029];

// Función dinámica: recalcula CCPP_EF, CCPP_Y, INV_Y, INV_AC, PLAN según P.ccpp, P.fact, P.mult, P.stake
function computePlanData(){
  const ccpp = P.ccpp;
  const fact = P.fact;
  const mult = P.mult;
  const stake = P.stake;

  // CCPP por semestre
  const ccppSched = AAFF_SCHED.map(a => a * ccpp);

  // CCPP acumulado por semestre
  const ccppAcum = [];
  let cum = 0;
  for(let s=0;s<10;s++){ cum += ccppSched[s]; ccppAcum.push(cum); }

  // CCPP total fin de año (semestres 1,3,5,7,9 → índices 1,3,5,7,9)
  const CCPP_Y_dyn = [ccppAcum[1],ccppAcum[3],ccppAcum[5],ccppAcum[7],ccppAcum[9]];

  // CCPP efectivas ponderadas (ramp-up) — Parámetros Modelo D47:H47
  // Factores madurez: S1_año_compra=0.8, S2_año_compra=0.7, año+1=0.9, año+2+=1.0
  const CCPP_EF_dyn = [1,2,3,4,5].map(year => {
    let total = 0;
    for(let s=0;s<10;s++){
      const yPurchase = Math.floor(s/2)+1;
      const yearsSince = year - yPurchase;
      if(yearsSince < 0) continue;
      let factor;
      if(yearsSince === 0) factor = (s%2===0) ? 0.8 : 0.7;
      else if(yearsSince === 1) factor = 0.9;
      else factor = 1.0;
      total += ccppSched[s] * factor;
    }
    return total;
  });

  // Precio por AAFF (100%) = ccpp * fact * mult
  // Inversión efectiva por AAFF = precio * stake
  // Inversión por año = AAFF_año * precio_por_AAFF * stake
  const INV_Y_dyn = [0,1,2,3,4].map(y => {
    const aaffY = AAFF_SCHED[2*y] + AAFF_SCHED[2*y+1];
    return aaffY * ccpp * fact * mult * stake;
  });
  const INV_AC_dyn = [];
  let invCum = 0;
  for(let y=0;y<5;y++){ invCum += INV_Y_dyn[y]; INV_AC_dyn.push(invCum); }

  // PLAN dinámico (tabla adquisiciones por semestre)
  const PLAN_dyn = [];
  let iaCum = 0;
  let caCum = 0;
  for(let s=0;s<10;s++){
    const cn = ccppSched[s];
    caCum += cn;
    const precio100 = AAFF_SCHED[s] * ccpp * fact * mult;
    const invSem = AAFF_SCHED[s] * ccpp * fact * mult * stake;
    iaCum += invSem;
    PLAN_dyn.push({
      s: SEMESTRE_LABELS[s],
      a: AAFF_SCHED[s],
      cn: cn,
      ca: caCum,
      p: precio100,
      i: invSem,
      ia: iaCum,
      y: SEMESTRE_YEAR[s]
    });
  }

  return { CCPP_EF: CCPP_EF_dyn, CCPP_Y: CCPP_Y_dyn, INV_Y: INV_Y_dyn, INV_AC: INV_AC_dyn, PLAN: PLAN_dyn };
}

// ════════════ COMPUTATION ════════════
// Función auxiliar Dev.K: C1 tal que suma amortizaciones = capital del tramo
// Cuota creciente con g=0.30 (cuota total = C1*(1+g)^t, no solo el principal)
function calcC1(capital, tis, gC, n){
  if(capital<=0) return 0;
  let lo=capital*tis*0.01, hi=capital*20;
  for(let k=0;k<300;k++){
    const C1=(lo+hi)/2; let pend=capital,tot=0,ok=true;
    for(let t=0;t<n;t++){
      const at=C1*Math.pow(1+gC,t)-pend*tis;
      if(at<=0){ok=false;break;}
      pend-=at; tot+=at;
    }
    if(!ok||Math.abs(tot-capital)<0.001) return C1;
    if(tot<capital) lo=C1; else hi=C1;
  }
  return (lo+hi)/2;
}
// When sliders at base values → reproduces Excel exactly.
// Scale factors applied when sliders change.

function scaleVec(base, factor){
  return base.map(v=>v*factor);
}

function compute(){
  // Recalcular plan de adquisiciones dinámicamente según P.ccpp, P.fact, P.mult, P.stake
  const planData = computePlanData();
  const CCPP_EF = planData.CCPP_EF;
  const CCPP_Y_dyn = planData.CCPP_Y;
  const INV_Y_dyn = planData.INV_Y;
  const INV_AC_dyn = planData.INV_AC;
  const PLAN_dyn = planData.PLAN;

  // Revenue scale: (fact/1100) × (ccpp/90) × annual_growth
  const factK = P.fact/1100;
  const ccppK = P.ccpp/90;
  const gcBase = 0.04;
  const gcScale = [1];
  for(let i=1;i<5;i++) gcScale.push(gcScale[i-1]*(1+P.gcr)/(1+gcBase));
  const revScale = gcScale.map(g => factK*ccppK*g);

  // P&L PARTICIPADAS — scale revenue, recompute costs
  const rc  = BASE_PART.rc.map((v,i)=>v*revScale[i]);
  // Community & Property — scale by conv% change ratio
  const cpE = cpSvcEuros();
  const cr  = [0,1,2,3,4].map(yi=>cpE.comm.reduce((s,row)=>s+row[yi],0));
  const pr  = [0,1,2,3,4].map(yi=>cpE.prop.reduce((s,row)=>s+row[yi],0));
  const rt  = rc.map((_,i)=>rc[i]+cr[i]+pr[i]);

  const PP  = [P.p1,P.p2,P.p3,P.p4,P.p5];
  const OG  = [P.og1,P.og2,P.og3,P.og4,P.og5];
  const cPers = rt.map((r,i)=>r*PP[i]);
  const cOG   = rt.map((r,i)=>r*OG[i]);
  const cPS   = rt.map(r=>r*P.gps);  // fee = gps% × ingresos participadas 100%
  const cTot  = rt.map((_,i)=>cPers[i]+cOG[i]+cPS[i]);
  const ebP   = rt.map((_,i)=>rt[i]-cTot[i]);
  const mebP  = ebP.map((e,i)=>rt[i]>0?e/rt[i]:0);
  const amP   = rt.map(r=>r*P.am);
  const ebitP = ebP.map((e,i)=>e-amP[i]);
  const isP   = ebitP.map(e=>Math.max(0,e)*P.tax);
  const bnP   = ebitP.map((e,i)=>e-isP[i]);

  // P&L HOLDCO — exact structure from Excel
  // 1. Dividendos recibidos = BN participadas × stake
  const divRecib = bnP.map(b=>b*P.stake);
  // 2. Tributación: 5% del dividendo no exento × IS
  const tribDiv  = divRecib.map(d=>d*0.05*P.tax);
  // 3. Dividendos netos
  const divNeto  = divRecib.map((d,i)=>d-tribDiv[i]);
  // 4. Fee = gps% × ingresos totales participadas 100% (= cPS de participadas)
  const fee      = rt.map(r=>r*P.gps);
  // 5. Ingresos totales HoldCo
  const ingH     = divNeto.map((d,i)=>d+fee[i]);

  // Costes corporativos HoldCo (exactos del Excel, modificables via sliders)
  const cPersH = [P.hp1,P.hp2,P.hp3,P.hp4,P.hp5];
  const cTecnoH= [P.tecno,P.tecno,P.tecno,P.tecno,P.tecno];
  const cAsesH = [P.as1,P.as2,P.as3,P.as4,P.as5];
  // Oficinas y Marketing: mismo patrón que Asesoría (verificado contra Excel)
  const cOficH = [P.of1,P.of2,P.as3,P.as4,P.as5];
  const cMarkH = [P.of1,P.of2,P.as3,P.as4,P.as5];
  const cTotH  = cPersH.map((_,i)=>cPersH[i]+cTecnoH[i]+cAsesH[i]+cOficH[i]+cMarkH[i]);

  const ebH    = ingH.map((v,i)=>v-cTotH[i]);
  const mebH   = ebH.map((e,i)=>ingH[i]>0?e/ingH[i]:0);

  // Amortización cartera HoldCo = % amort × ingresos totales participadas 100%
  // (Verificado contra Excel: amH = rt × amh)
  const amH    = rt.map(r=>r*P.amh);

  const ebitH  = ebH.map((e,i)=>e-amH[i]);

  // CF HOLDCO
  // CAPEX HoldCo = % × ingresos totales participadas
  const capexH = rt.map(r=>r*P.cx);
  // NOF HoldCo = nof% × delta_dividendos_netos
  const nofV   = divNeto.map((d,i)=>d*P.nof-(i===0?0:divNeto[i-1]*P.nof));

  // ── ALGORITMO SECUENCIAL DEV.K (reproduce Excel exactamente) ──────────────
  const G_CUOTA=0.30, N_AMORT=5, CAJA_MIN=100000, CAJA_INI=100000;
  const capSCalc=[0,0,0,0,0], devKScaled=[0,0,0,0,0], interest=[0,0,0,0,0];
  const tramoC1=[0,0,0,0,0], tramoPend=[0,0,0,0,0];
  const invAdqScaled = INV_Y_dyn;

  for(let y=0;y<5;y++){
    // 1. devK[y] e intereses previos de tramos 0..y-1
    let dK=0, intPrev=0;
    for(let t=0;t<y;t++){
      const yrAmort=y-(t+1);
      if(yrAmort>=0&&yrAmort<N_AMORT){
        const intT=tramoPend[t]*P.tis;
        const CT=tramoC1[t]*Math.pow(1+G_CUOTA,yrAmort);
        const amortT=CT-intT;
        intPrev+=intT; dK+=amortT; tramoPend[t]-=amortT;
      }
    }
    // 2. FCFop estimado con prior-year interest (EBIT-based, sin circular)
    const priorInt = y===0 ? 0 : interest[y-1];
    const ebtEst = ebitH[y]-priorInt;
    const fcfEst = (ebtEst>0 ? ebtEst*(1-P.tax) : ebtEst) + amH[y]-capexH[y]-nofV[y];
    // 3. capS[y] = max(formula, devK[y])  — socios cubren amortización deficitaria
    const capSFormula = invAdqScaled[y]+CAJA_MIN+dK-fcfEst;
    const capSY = Math.max(capSFormula, dK);
    capSCalc[y]=capSY; devKScaled[y]=dK;
    // 4. interest[y] = intereses previos + carencia tramo y
    interest[y]=intPrev+capSY*P.tis;
    // 5. Inicializar tramo y
    tramoC1[y]=calcC1(capSY,P.tis,G_CUOTA,N_AMORT); tramoPend[y]=capSY;
  }
  // ── FIN ALGORITMO DEV.K ───────────────────────────────────────────────────

  const ebtH   = ebitH.map((e,i)=>e-interest[i]);
  const isH    = ebtH.map(e=>e>0?e*P.tax:0);
  const bnH    = ebtH.map((e,i)=>e-isH[i]);

  const fcf    = bnH.map((b,i)=>b+amH[i]-capexH[i]-nofV[i]);

  const cajaY=[]; let c0=CAJA_INI;
  for(let i=0;i<5;i++){
    c0 += fcf[i] - invAdqScaled[i] + capSCalc[i] - devKScaled[i];
    cajaY.push(c0);
  }

  // Capital pendiente al final del año 5 (recalcular cuadros amort)
  const tp=[...capSCalc], tC1=capSCalc.map(c=>calcC1(c,P.tis,G_CUOTA,N_AMORT));
  for(let y=0;y<5;y++){
    for(let t=0;t<y;t++){
      const yrAmort=y-(t+1);
      if(yrAmort>=0&&yrAmort<N_AMORT){
        const it=tp[t]*P.tis; const Ct=tC1[t]*Math.pow(1+G_CUOTA,yrAmort);
        tp[t]-=(Ct-it);
      }
    }
  }
  const cpend = tp.reduce((a,b)=>a+b,0);

  // invScaleTotal solo para escalar gráfica capital pendiente (cDEU)
  const multK = 1.30;
  const invScaleTotal = factK * ccppK * (P.mult / multK) * (P.stake / 0.75);

  const capSAcum = capSCalc.reduce((a,b)=>a+b,0);

  // Total Viviendas = CCPP_total_año5 × viviendas_por_comunidad (N19 Excel)
  const totalViv = Math.round(CCPP_Y_dyn[4] * P.viv);

  // VALORACIÓN
  const disc  = Array.from({length:5},(_,i)=>1/Math.pow(1+P.wacc,i+1));
  const pvFCF = fcf.map((f,i)=>f*disc[i]);
  const pvSum = pvFCF.reduce((a,b)=>a+b,0);
  const vt    = fcf[4]*(1+P.g)/(P.wacc-P.g);
  const pvVT  = vt*disc[4];
  const ev0   = pvSum+pvVT;
  const eqDCF0= ev0+cajaY[4]-cpend;

  const evEB5 = ebH[4]*P.meb;
  const eqEB5 = evEB5-cpend+cajaY[4];
  const eqEB0 = eqEB5*disc[4];
  const evR5  = rt[4]*P.stake*P.mrev;
  const eqR5  = evR5-cpend+cajaY[4];
  const eqR0  = eqR5*disc[4];

  const capTot= capSAcum;  // recalculated capital total injected by partners
  const invTot= invAdqScaled.reduce((a,b)=>a+b,0);  // scaled total acquisition investment
  // MoM (E13) = EV DCF (sin deducir deuda) / capital aportado
  // Verificado: mom = ev0 / capTot (NO eqDCF0)
  const mom   = ev0/capTot;
  // MoM inversión (F13) = ev0 / inversión total adquisiciones (al 100%)
  const momI  = ev0/invTot;
  // TIR: método conservador Excel — flujo Año 0 = -(capTotal + 100k inicial), Año 5 = eqDCF5
  // eqDCF5 = vt (valor terminal sin descontar) - deuda pendiente + caja año 5
  const eqDCF5 = vt - cpend + cajaY[4];
  const tir   = Math.pow(Math.max(0.001, eqDCF5/(capTot + 100000)), 0.2)-1;

  return {rc,cr,pr,rt, cPers,cOG,cPS,cTot,ebP,mebP,amP,ebitP,isP,bnP,
    divRecib,tribDiv,divNeto,fee,ingH, cPersH,cTecnoH,cAsesH,cOficH,cMarkH,cTotH,
    ebH,mebH,amH,ebitH,interest,ebtH,isH,bnH,
    capexH,nofV,fcf,cajaY,capSCalc,devKScaled,invAdqScaled, pvFCF,pvVT,pvSum,vt,ev0,
    eqDCF0,eqDCF5,evEB5,eqEB5,eqEB0,evR5,eqR5,eqR0,
    capTot,invTot,mom,momI,tir,cpend,invScaleTotal,totalViv,
    PLAN_dyn,CCPP_Y_dyn,INV_Y_dyn,INV_AC_dyn};
}

function cpSvcEuros(){
  // Recalcular correctamente usando CCPP efectivas dinámicas (dependen de P.ccpp)
  // Fórmula Excel: CCPP_eff[y] × TAM × conv% × maturity_avg[y]
  // donde CCPP_eff se recalcula con P.ccpp, P.fact, P.mult, P.stake actuales
  const planData = computePlanData();
  const CCPP_EF_dyn = planData.CCPP_EF;
  const CCPP_Y_dyn = planData.CCPP_Y;

  // maturity_avg[y] = CCPP_eff[y] / CCPP_total[y]  (igual que D23:H23 en Excel)
  const matAvg = CCPP_EF_dyn.map((eff, i) => CCPP_Y_dyn[i] > 0 ? eff / CCPP_Y_dyn[i] : 0);

  // TAM base del Excel = penet * prima * margen (community) o penet * prima * margen * 12 (property)
  // Los valores en BASE_COMM[8+yi] ya son: CCPP_eff_base[y] * TAM_per_ccpp * conv_base[y] * matAvg_base[y]
  // Para escalar correctamente: ratio = (CCPP_eff_dyn[y] * matAvg_dyn[y]) / (CCPP_eff_base[y] * matAvg_base[y])
  // CCPP_eff_base[y] = [2295,4779,7920,11376,14400], matAvg_base = eff/ccpp_total_base
  const CCPP_EF_base = [2295,4779,7920,11376,14400];
  const CCPP_Y_base = [3060,5760,9000,12600,15480];
  const matAvgBase = CCPP_EF_base.map((eff,i) => CCPP_Y_base[i]>0 ? eff/CCPP_Y_base[i] : 0);

  const gcBase = 0.04;
  const gcScale = [1];
  for(let i=1;i<5;i++) gcScale.push(gcScale[i-1]*(1+P.gcr)/(1+gcBase));

  const comm = P.comm.map((r,i)=>{
    const base=BASE_COMM[i];
    return [0,1,2,3,4].map(yi=>{
      const bE=base[9+yi], bC=base[4+yi], bPt=base[1];
      const nC=r[4+yi], nPt=r[1];
      if(bE>0 && bC>0 && bPt>0){
        const ccppRatio = (CCPP_EF_dyn[yi] * matAvg[yi]) / (CCPP_EF_base[yi] * matAvgBase[yi]);
        let priceScale = 1;
        for(let pi=0; pi<yi; pi++) priceScale *= (1+P.priceInc[pi])/(1+0.03);
        const primaScale = (base[2]>0) ? r[2]/base[2] : 1;
        const margenScale = (base[3]>0) ? r[3]/base[3] : 1;
        return bE*(nC/bC)*(nPt/bPt)*ccppRatio*gcScale[yi]*priceScale*primaScale*margenScale;
      }
      return 0;
    });
  });
  const prop = P.prop.map((r,i)=>{
    const base=BASE_PROP[i];
    return [0,1,2,3,4].map(yi=>{
      const bE=base[9+yi], bC=base[4+yi], bPt=base[1];
      const nC=r[4+yi], nPt=r[1];
      if(bE>0 && bC>0 && bPt>0){
        const ccppRatio = (CCPP_EF_dyn[yi] * matAvg[yi]) / (CCPP_EF_base[yi] * matAvgBase[yi]);
        const vivRatio = P.viv / 12;
        let priceScale = 1;
        for(let pi=0; pi<yi; pi++) priceScale *= (1+P.priceInc[pi])/(1+0.03);
        const primaScale = (base[2]>0) ? r[2]/base[2] : 1;
        const margenScale = (base[3]>0) ? r[3]/base[3] : 1;
        return bE*(nC/bC)*(nPt/bPt)*ccppRatio*gcScale[yi]*vivRatio*priceScale*primaScale*margenScale;
      }
      return 0;
    });
  });
  return{comm,prop};
}

// ════════════ FORMATTERS ════════════
function fm(v){
  if(v==null||isNaN(v))return'—';
  const a=Math.abs(v),s=v<0?'−':'';
  if(a>=1e6)return s+'€'+(a/1e6).toFixed(2)+'M';
  if(a>=1000)return s+'€'+(a/1000).toFixed(0)+'k';
  return s+'€'+Math.round(a);
}
function pc(v){return v!=null&&!isNaN(v)?(v*100).toFixed(1)+'%':'—';}
function xf(v){return v!=null&&!isNaN(v)?v.toFixed(2)+'×':'—';}
function ns(id,v){const e=document.getElementById(id);if(e)e.textContent=v;}
function sm(a){return a.reduce((x,b)=>x+b,0);}

// ════════════ CHARTS ════════════
let CH={};
function rc2(id,cfg){
  const el=document.getElementById(id);if(!el)return;
  if(CH[id])CH[id].destroy();
  try{CH[id]=new Chart(el,cfg);}catch(e){ console.warn('Error creando gráfica:', e); }
}
const YR=['Año 1','Año 2','Año 3','Año 4','Año 5'];
const CO='#B85450',BL='#7E95B0',AM='#A89060',GR='#5DA57A',DK='#3A3A3C';
const gO={responsive:true,maintainAspectRatio:false,
  plugins:{legend:{labels:{font:{size:10,family:"'Manrope',sans-serif"},boxWidth:9}}},
  scales:{x:{grid:{display:false},ticks:{font:{size:10}}},y:{grid:{color:'#F3F4F6'},ticks:{font:{size:10}}}}};

function uch(M){
  rc2('cV',{type:'bar',data:{labels:YR,datasets:[
    {label:'Core AAFF',data:M.rc,backgroundColor:'#B8545088',stack:'a'},
    {label:'Community',data:M.cr,backgroundColor:'#7E95B099',stack:'a'},
    {label:'Property',data:M.pr,backgroundColor:'#A8906088',stack:'a'},
  ]},options:{...gO,plugins:{...gO.plugins,tooltip:{callbacks:{label:c=>` ${c.dataset.label}: ${fm(c.raw)}`}}},
    scales:{x:{...gO.scales.x,stacked:true},y:{...gO.scales.y,stacked:true,ticks:{font:{size:10},callback:v=>fm(v)}}}}});
  rc2('cEB',{type:'bar',data:{labels:YR,datasets:[
    {label:'EBITDA Inmensia',data:M.ebH,backgroundColor:CO+'99',yAxisID:'y'},
    {label:'Margen EBITDA Part.%',data:M.mebP.map(v=>+(v*100).toFixed(1)),type:'line',borderColor:DK,tension:.4,pointRadius:3,fill:false,yAxisID:'y2'},
  ]},options:{...gO,scales:{x:gO.scales.x,y:{...gO.scales.y,ticks:{font:{size:10},callback:v=>fm(v)}},
    y2:{position:'right',grid:{display:false},ticks:{font:{size:10},callback:v=>v+'%'}}}}});
  rc2('cMX',{type:'doughnut',data:{labels:['Core AAFF','Community','Property'],
    datasets:[{data:[M.rc[4],M.cr[4],M.pr[4]],backgroundColor:['#B85450','#7E95B0','#A89060'],borderWidth:2,borderColor:'#fff'}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom',labels:{font:{size:10},boxWidth:9}},
      tooltip:{callbacks:{label:c=>` ${c.label}: ${pc(M.rt[4]>0?c.raw/M.rt[4]:0)}`}}}}});
  rc2('cCF',{type:'bar',data:{labels:YR,datasets:[
    {label:'FCF Operativo',data:M.fcf,backgroundColor:M.fcf.map(v=>v>=0?GR+'BB':CO+'BB'),order:2},
  ]},options:{...gO,scales:{x:gO.scales.x,y:{...gO.scales.y,ticks:{font:{size:10},callback:v=>fm(v)}}}}});
  rc2('cVAL',{type:'bar',data:{labels:['DCF','EBITDA ×'+P.meb,'Rev ×'+P.mrev],
    datasets:[{label:'Equity Value Año 0',data:[M.eqDCF0,M.eqEB0,M.eqR0],backgroundColor:[CO+'DD',BL+'99',AM+'99']}]},
    options:{...gO,scales:{x:gO.scales.x,y:{...gO.scales.y,ticks:{font:{size:10},callback:v=>fm(v)}}}}});
  rc2('cCAR',{type:'bar',data:{labels:YR,datasets:[
    {label:'CCPP gestionadas',data:M.CCPP_Y_dyn,backgroundColor:BL+'99',yAxisID:'y'},
    {label:'AAFF activos',data:AAFF_Y,backgroundColor:CO+'99',yAxisID:'y2'},
  ]},options:{...gO,scales:{x:gO.scales.x,y:{...gO.scales.y,ticks:{font:{size:10}}},y2:{position:'right',grid:{display:false},ticks:{font:{size:10}}}}}});
  rc2('cINV',{type:'bar',data:{labels:YR,datasets:[
    {label:'Inversión año',data:M.INV_Y_dyn,backgroundColor:AM+'99'},
    {label:'Inv. acum.',data:M.INV_AC_dyn,type:'line',borderColor:DK,tension:.4,fill:false,pointRadius:3},
  ]},options:{...gO,scales:{x:gO.scales.x,y:{...gO.scales.y,ticks:{font:{size:10},callback:v=>fm(v)}}}}});
  rc2('cCP',{type:'bar',data:{labels:YR,datasets:[
    {label:'Community',data:M.cr,backgroundColor:'#7E95B099',stack:'a'},
    {label:'Property',data:M.pr,backgroundColor:'#A8906088',stack:'a'},
  ]},options:{...gO,scales:{x:{...gO.scales.x,stacked:true},y:{...gO.scales.y,stacked:true,ticks:{font:{size:10},callback:v=>fm(v)}}}}});
  rc2('cBN',{type:'bar',data:{labels:YR,datasets:[{label:'BN Inmensia',data:M.bnH,backgroundColor:M.bnH.map(v=>v>=0?GR+'BB':CO+'BB')}]},
    options:{...gO,scales:{x:gO.scales.x,y:{...gO.scales.y,ticks:{font:{size:10},callback:v=>fm(v)}}}}});
  rc2('cDEU',{type:'bar',data:{labels:YR,datasets:[
    {label:'Capital aportado acum.',data:M.capSCalc.map((_,i)=>M.capSCalc.slice(0,i+1).reduce((a,b)=>a+b,0)),backgroundColor:BL+'77'},
    {label:'Capital pendiente',data:(()=>{
      // Recalcular capital pendiente por año (acum. inyectado - acum. devuelto)
      const r=[]; let injAc=0,devAc=0;
      for(let i=0;i<5;i++){injAc+=M.capSCalc[i];devAc+=M.devKScaled[i];r.push(injAc-devAc);}
      return r;
    })(),backgroundColor:CO+'77'},
  ]},options:{...gO,scales:{x:gO.scales.x,y:{...gO.scales.y,ticks:{font:{size:10},callback:v=>fm(v)}}}}});
  rc2('cDCF',{type:'bar',data:{labels:['PV A1','PV A2','PV A3','PV A4','PV A5','PV VT'],
    datasets:[{label:'VP',data:[...M.pvFCF,M.pvVT],backgroundColor:[...Array(5).fill(CO+'99'),DK+'BB']}]},
    options:{...gO,scales:{x:gO.scales.x,y:{...gO.scales.y,ticks:{font:{size:10},callback:v=>fm(v)}}}}});
  const sl=M.PLAN_dyn.map(r=>r.s.replace('Año ','A').replace(' — S','/S'));
  rc2('cAC',{type:'bar',data:{labels:sl,datasets:[{label:'CCPP acum.',data:M.PLAN_dyn.map(r=>r.ca),backgroundColor:BL+'99'}]},
    options:{...gO,scales:{x:{...gO.scales.x,ticks:{font:{size:8}}},y:{...gO.scales.y,ticks:{font:{size:10}}}}}});
  rc2('cAI',{type:'bar',data:{labels:sl,datasets:[
    {label:'Inversión bruta acum.',data:M.PLAN_dyn.map(r=>r.ia),backgroundColor:CO+'88'},
  ]},options:{...gO,scales:{x:{...gO.scales.x,ticks:{font:{size:8}}},y:{...gO.scales.y,ticks:{font:{size:10},callback:v=>fm(v)}}}}});
}

function updateUI(){
  const M=compute();

  // ── KPI BAR ──
  ns('b_eq',fm(M.eqDCF0)); ns('b_mom',xf(M.mom)); ns('b_tir',pc(M.tir));
  ns('b_eb5',fm(M.ebH[4])); ns('b_ebm','Marg. '+pc(M.mebH[4]));
  ns('b_rev5',fm(M.rt[4])); ns('b_cap',fm(M.capTot));
  ns('b_viv',M.totalViv.toLocaleString('es-ES'));
  ns('b_cpend',fm(M.cpend)); ns('b_caja',AAFF_SCHED.reduce((a,b)=>a+b,0).toLocaleString('es-ES'));
  ns('b_ccpp5', M.CCPP_Y_dyn[4].toLocaleString('es-ES'));
  ns('b_bn5',fm(M.bnH[4])); ns('b_marg',pc(M.mebH[4]));

  // ── Actualizar panel KPI móvil ──
  ns('mb_eq',fm(M.eqDCF0)); ns('mb_mom',xf(M.mom));
  ns('mb_tir',pc(M.tir)); ns('mb_eb5',fm(M.ebH[4]));
  ns('mb_rev5',fm(M.rt[4])); ns('mb_cap',fm(M.capTot));
  ns('mb_viv',M.totalViv.toLocaleString('es-ES')); ns('mb_caja',AAFF_SCHED.reduce((a,b)=>a+b,0).toLocaleString('es-ES'));
  ns('mb_ccpp5', M.CCPP_Y_dyn[4].toLocaleString('es-ES'));
  // Recalcular offset por si la altura del panel KPI móvil cambió
  if(typeof fixMobileOffset==='function') setTimeout(fixMobileOffset,50);

  // ── Mix table ──
  const verts=[{l:'Core AAFF',d:M.rc,c:'#C0392B'},{l:'Community',d:M.cr,c:'#AEAEB2'},{l:'Property',d:M.pr,c:'#C8A84B'}];
  let mH='';
  verts.forEach(v=>{
    const t5a=sm(v.d);
    mH+=`<tr><td><span class="mdot" style="background:${v.c}"></span>${v.l}</td>`;
    v.d.forEach((val,i)=>{mH+=`<td>${fm(val)}</td><td style="color:var(--muted)">${pc(M.rt[i]>0?val/M.rt[i]:0)}</td>`;});
    mH+=`<td class="coral">${fm(t5a)}</td></tr>`;
  });
  mH+=`<tr class="rtot"><td><strong>TOTAL</strong></td>`;
  M.rt.forEach(v=>{mH+=`<td>${fm(v)}</td><td>100%</td>`;});
  mH+=`<td>${fm(sm(M.rt))}</td></tr>`;
  document.getElementById('tMix').innerHTML=mH;

  // ── P&L PARTICIPADAS (hoja Operativo) ──
  const partR=[
    ['sec','A. INGRESOS 100% PARTICIPADAS'],
    ['','Facturación Core AAFF (€)',...M.rc.map(v=>fm(v)),fm(sm(M.rc))],
    ['','Community — comisiones (€)',...M.cr.map(v=>fm(v)),fm(sm(M.cr))],
    ['','Property — comisiones (€)',...M.pr.map(v=>fm(v)),fm(sm(M.pr))],
    ['tot','INGRESOS TOTALES PART. (€)',...M.rt.map(v=>fm(v)),fm(sm(M.rt))],
    ['sec','B. COSTES OPERATIVOS'],
    ['','Personal AAFF (€)',...M.cPers.map(v=>fm(-v)),fm(-sm(M.cPers))],
    ['','Otros Gastos Operativos (€)',...M.cOG.map(v=>fm(-v)),fm(-sm(M.cOG))],
    ['','Gastos Prest. Servicio (€)',...M.cPS.map(v=>fm(-v)),fm(-sm(M.cPS))],
    ['','TOTAL COSTES (€)',...M.cTot.map(v=>fm(-v)),fm(-sm(M.cTot))],
    ['sec','C. RESULTADO'],
    ['hl','EBITDA PART. (€)',...M.ebP.map(v=>fm(v)),fm(sm(M.ebP))],
    ['','Margen EBITDA (%)',...M.mebP.map(pc),'—'],
    ['','− Amortizaciones (€)',...M.amP.map(v=>fm(-v)),fm(-sm(M.amP))],
    ['','EBIT Part. (€)',...M.ebitP.map(v=>fm(v)),'—'],
    ['','− Impuesto Sociedades (€)',...M.isP.map(v=>fm(-v)),fm(-sm(M.isP))],
    ['tot','BENEFICIO NETO 100% PART. (€)',...M.bnP.map(v=>fm(v)),fm(sm(M.bnP))],
    ['','Margen Neto (%)',...M.bnP.map((b,i)=>pc(M.rt[i]>0?b/M.rt[i]:0)),'—'],
    ['sec','D. POLÍTICA DE DIVIDENDOS'],
    ['','Dividendo total 100% distribuido (€)',...M.bnP.map(v=>fm(v)),fm(sm(M.bnP))],
    ['','Dividendo recibido por Inmensia (€)',...M.divRecib.map(v=>fm(v)),fm(sm(M.divRecib))],
    ['','  (= BN × '+Math.round(P.stake*100)+'% stake)','','','','','',''],
  ];
  let partH='';
  partR.forEach(([t,...c])=>{
    if(t==='sec')partH+=`<tr class="rsec"><td colspan="7">${c[0]}</td></tr>`;
    else{const cl=t==='tot'?'rtot':t==='hl'?'rhl':'';partH+=`<tr class="${cl}"><td>${c[0]}</td>${c.slice(1).map(v=>`<td>${v}</td>`).join('')}</tr>`;}
  });
  document.getElementById('tPart').innerHTML=partH;

  // ── P&L HOLDCO (estructura exacta de la hoja) ──
  const hlR=[
    ['sec','A. INGRESOS DE INMENSIA'],
    ['','1. Dividendos recibidos de participadas (€)',...M.divRecib.map(v=>fm(v)),fm(sm(M.divRecib))],
    ['','  ↳ Tributación dividendos (5%×25%IS) (€)',...M.tribDiv.map(v=>fm(-v)),fm(-sm(M.tribDiv))],
    ['','Dividendos netos tras tributación (€)',...M.divNeto.map(v=>fm(v)),fm(sm(M.divNeto))],
    ['','2. Fee de gestión Inmensia (GPS%×RT) (€)',...M.fee.map(v=>fm(v)),fm(sm(M.fee))],
    ['tot','INGRESOS TOTALES INMENSIA (€)',...M.ingH.map(v=>fm(v)),fm(sm(M.ingH))],
    ['sec','B. COSTES CORPORATIVOS INMENSIA'],
    ['','Personal Inmensia (€)',...M.cPersH.map(v=>fm(-v)),fm(-sm(M.cPersH))],
    ['','Tecnología y plataforma (€)',...M.cTecnoH.map(v=>fm(-v)),fm(-sm(M.cTecnoH))],
    ['','Asesoría legal y due dil. (€)',...M.cAsesH.map(v=>fm(-v)),fm(-sm(M.cAsesH))],
    ['','Oficinas y gastos generales (€)',...M.cOficH.map(v=>fm(-v)),fm(-sm(M.cOficH))],
    ['','Marketing y desar. negocio (€)',...M.cMarkH.map(v=>fm(-v)),fm(-sm(M.cMarkH))],
    ['','TOTAL COSTES INMENSIA (€)',...M.cTotH.map(v=>fm(-v)),fm(-sm(M.cTotH))],
    ['hl','EBITDA INMENSIA (€)',...M.ebH.map(v=>fm(v)),fm(sm(M.ebH))],
    ['','Margen EBITDA Inmensia (%)',...M.mebH.map(pc),'—'],
    ['sec','C. RESULTADO INMENSIA'],
    ['','− Amortizaciones cartera (€)',...M.amH.map(v=>fm(-v)),fm(-sm(M.amH))],
    ['','EBIT Inmensia (€)',...M.ebitH.map(v=>fm(v)),'—'],
    ['','− Intereses préstamo socios (€)',...M.interest.map(v=>fm(-v)),fm(-sm(M.interest))],
    ['','EBT Inmensia (€)',...M.ebtH.map(v=>fm(v)),'—'],
    ['','− Impuesto Sociedades Inmensia (€)',...M.isH.map(v=>fm(-v)),fm(-sm(M.isH))],
    ['tot','BENEFICIO NETO INMENSIA (€)',...M.bnH.map(v=>fm(v)),fm(sm(M.bnH))],
    ['','Margen Neto (%)',...M.bnH.map((b,i)=>pc(M.ingH[i]>0?b/M.ingH[i]:0)),'—'],
  ];
  let hlH='';
  hlR.forEach(([t,...c])=>{
    if(t==='sec')hlH+=`<tr class="rsec"><td colspan="7">${c[0]}</td></tr>`;
    else{const cl=t==='tot'?'rtot':t==='hl'?'rhl':'';hlH+=`<tr class="${cl}"><td>${c[0]}</td>${c.slice(1).map(v=>`<td>${v}</td>`).join('')}</tr>`;}
  });
  document.getElementById('tHL').innerHTML=hlH;

  // ── CASH FLOW HOLDCO ──
  const cfR=[
    ['sec','A. CASH FLOW OPERATIVO'],
    ['','Beneficio Neto Inmensia (€)',...M.bnH.map(v=>fm(v)),'—'],
    ['','+ Amortizaciones (€)',...M.amH.map(v=>fm(v)),'—'],
    ['','− CAPEX (€)',...M.capexH.map(v=>fm(-v)),'—'],
    ['','− Var. Capital de Trabajo (€)',...M.nofV.map(v=>fm(-v)),'—'],
    ['tot','FCF OPERATIVO INMENSIA (€)',...M.fcf.map(v=>fm(v)),fm(sm(M.fcf))],
    ['sec','B. CF INVERSIÓN'],
    ['','Inversión en adquisiciones (€)',...M.INV_Y_dyn.map(v=>fm(-v)),fm(-sm(M.INV_Y_dyn))],
    ['sec','C. CF FINANCIACIÓN'],
    ['','Capital inyectado por socios (€)',...M.capSCalc.map(v=>fm(v)),'—'],
    ['','− Devolución capital socios (€)',...M.devKScaled.map(v=>fm(-v)),'—'],
    ['sec','D. CAJA'],
    ['tot','CAJA ACUMULADA INMENSIA (€)',...M.cajaY.map(v=>fm(v)),'—'],
  ];
  let cfH='';
  cfR.forEach(([t,...c])=>{
    if(t==='sec')cfH+=`<tr class="rsec"><td colspan="7">${c[0]}</td></tr>`;
    else cfH+=`<tr class="${t==='tot'?'rtot':''}"><td>${c[0]}</td>${c.slice(1).map(v=>`<td>${v}</td>`).join('')}</tr>`;
  });
  document.getElementById('tCF').innerHTML=cfH;

  // ── VALORACIÓN ──
  // DCF: ev0=EV año 0 (pvSum+pvVT), eq0=eqDCF0=ev0-deuda+caja, 
  //      ev5=vt (valor terminal=EV año 5), eq5=eqDCF5=vt-deuda+caja
  const vms=[
    {m:'DCF (FCFe + Valor Terminal)',ev5:M.vt,eq5:M.eqDCF5,ev0:M.ev0,eq0:M.eqDCF0,d:'WACC '+pc(P.wacc)+' · g '+pc(P.g)},
    {m:'Múltiplo EBITDA Inmensia',ev5:M.evEB5,eq5:M.eqEB5,ev0:M.evEB5/Math.pow(1+P.wacc,5),eq0:M.eqEB0,d:'EBITDA Inmensia A5 × '+P.meb+'×'},
    {m:'Múltiplo Facturación Part.',ev5:M.evR5,eq5:M.eqR5,ev0:M.evR5/Math.pow(1+P.wacc,5),eq0:M.eqR0,d:'Revenue × '+Math.round(P.stake*100)+'% × '+P.mrev+'×'},
  ];
  document.getElementById('tVC').innerHTML=vms.map(v=>`
    <div class="vc"><div class="vm">${v.m}</div><div class="vev">${fm(v.eq0)}</div>
    <div class="veq">EV A5: ${fm(v.ev5)} · Eq. A5: ${fm(v.eq5)}</div><div class="vd">${v.d}</div></div>`).join('');
  document.getElementById('tVal').innerHTML=vms.map(v=>`
    <tr><td>${v.m}</td><td>${fm(v.ev5)}</td><td>${fm(v.eq5)}</td><td>${fm(v.ev0)}</td>
    <td class="coral">${fm(v.eq0)}</td><td style="font-size:10px;color:var(--muted)">${v.d}</td></tr>`).join('');
  ns('vk_mom',xf(M.mom)); ns('vk_momi',xf(M.momI)); ns('vk_tir',pc(M.tir)); ns('vk_pend',fm(M.cpend));

  // ── ADQUISICIONES ──
  const totalCCPP = M.PLAN_dyn[M.PLAN_dyn.length-1].ca;
  const totalAAFF = AAFF_SCHED.reduce((a,b)=>a+b,0);
  const totalInv  = M.PLAN_dyn[M.PLAN_dyn.length-1].ia;
  const totalP100 = M.PLAN_dyn.reduce((s,r)=>s+r.p,0);
  const adqBadge = document.getElementById('adq_total_badge');
  if(adqBadge) adqBadge.textContent = totalAAFF + ' AAFF · 5 años';
  document.getElementById('tAdq').innerHTML=M.PLAN_dyn.map(r=>`<tr>
    <td style="text-align:left">${r.s}</td><td>${r.a}</td><td>${P.ccpp}</td>
    <td>${r.cn.toLocaleString('es-ES')}</td><td>${r.ca.toLocaleString('es-ES')}</td>
    <td>${fm(r.p)}</td><td>${fm(r.i)}</td><td>${fm(r.ia)}</td><td>${r.y}</td></tr>`).join('')+
    `<tr class="rtot"><td>TOTAL</td><td>${totalAAFF}</td><td>${P.ccpp}</td><td>${totalCCPP.toLocaleString('es-ES')}</td><td>${totalCCPP.toLocaleString('es-ES')}</td>
    <td>${fm(totalP100)}</td><td>${fm(totalInv)}</td><td>${fm(totalInv)}</td><td></td></tr>`;

  // ── COMMUNITY & PROPERTY ──
  const cpE=cpSvcEuros();
  const planForCP = computePlanData();
  const CCPP_Y5_comm = planForCP.CCPP_Y[4]; // CCPP totales año 5 para referencia
  const totalViv5 = Math.round(CCPP_Y5_comm * P.viv);
  // Actualizar badges de título
  const commBadge = document.getElementById('comm_ccpp_badge');
  if(commBadge) commBadge.textContent = CCPP_Y5_comm.toLocaleString('es-ES') + ' comunidades A5';
  const propBadge = document.getElementById('prop_viv_badge');
  if(propBadge) propBadge.textContent = totalViv5.toLocaleString('es-ES') + ' viviendas A5';
  let cH=''; const cT=[0,0,0,0,0];
  P.comm.forEach((r,i)=>{
    const v=cpE.comm[i]; v.forEach((x,yi)=>cT[yi]+=x);
    cH+=`<tr><td style="text-align:left">${r[0]}</td>`;
    // penet (idx 1)
    cH+=`<td><input type="number" min="0" max="300" step="1" value="${Math.round(r[1]*100)}" onchange="P.comm[${i}][1]=this.value/100;updateUI()"></td>`;
    // comunidades (CCPP año 5 × penet%) — informativo
    const numCom = Math.round(CCPP_Y5_comm * r[1]);
    cH+=`<td style="color:var(--blue);font-family:'DM Mono',monospace;font-size:11px">${numCom.toLocaleString('es-ES')}</td>`;
    // prima (idx 2) — editable €
    cH+=`<td><input type="number" min="0" max="999999" step="1" value="${Math.round(r[2])}" onchange="P.comm[${i}][2]=+this.value;updateUI()" style="width:70px"></td>`;
    // margen (idx 3) — editable %
    cH+=`<td><input type="number" min="0" max="100" step="1" value="${Math.round(r[3]*100)}" onchange="P.comm[${i}][3]=this.value/100;updateUI()"></td>`;
    // margen € = prima × margen — calculado, no editable
    const margenEur = r[2] * r[3];
    cH+=`<td style="color:var(--green);font-family:'DM Mono',monospace;font-size:11px">${margenEur>0?fm(margenEur):'—'}</td>`;
    // conv A1..A5 (idx 4..8)
    for(let j=4;j<=8;j++) cH+=`<td><input type="number" min="0" max="100" step="1" value="${Math.round(r[j]*100)}" onchange="P.comm[${i}][${j}]=this.value/100;updateUI()"></td>`;
    cH+=v.map(x=>`<td>${x>0?fm(x):'—'}</td>`).join('')+'</tr>';
  });
  document.getElementById('tComm').innerHTML=cH;
  cT.forEach((v,yi)=>ns('tc'+(yi+1),fm(v)));

  let pH=''; const pT=[0,0,0,0,0];
  P.prop.forEach((r,i)=>{
    const v=cpE.prop[i]; v.forEach((x,yi)=>pT[yi]+=x);
    pH+=`<tr><td style="text-align:left">${r[0]}</td>`;
    // penet (idx 1)
    pH+=`<td><input type="number" min="0" max="100" step="1" value="${Math.round(r[1]*100)}" onchange="P.prop[${i}][1]=this.value/100;updateUI()"></td>`;
    // viviendas (CCPP año 5 × viviendas/comunidad × penet%) — informativo
    const numViv = Math.round(CCPP_Y5_comm * P.viv * r[1]);
    pH+=`<td style="color:var(--blue);font-family:'DM Mono',monospace;font-size:11px">${numViv.toLocaleString('es-ES')}</td>`;
    // prima (idx 2) — editable €
    pH+=`<td><input type="number" min="0" max="999999" step="1" value="${Math.round(r[2])}" onchange="P.prop[${i}][2]=+this.value;updateUI()" style="width:70px"></td>`;
    // margen (idx 3) — editable %
    pH+=`<td><input type="number" min="0" max="100" step="1" value="${Math.round(r[3]*100)}" onchange="P.prop[${i}][3]=this.value/100;updateUI()"></td>`;
    // margen € = prima × margen — calculado, no editable
    const margenEurP = r[2] * r[3];
    pH+=`<td style="color:var(--green);font-family:'DM Mono',monospace;font-size:11px">${margenEurP>0?fm(margenEurP):'—'}</td>`;
    // conv A1..A5 (idx 4..8)
    for(let j=4;j<=8;j++) pH+=`<td><input type="number" min="0" max="100" step="1" value="${Math.round(r[j]*100)}" onchange="P.prop[${i}][${j}]=this.value/100;updateUI()"></td>`;
    pH+=v.map(x=>`<td>${x>0?fm(x):'—'}</td>`).join('')+'</tr>';
  });
  document.getElementById('tProp').innerHTML=pH;
  pT.forEach((v,yi)=>ns('tp'+(yi+1),fm(v)));

  const t5=M.rt[4];
  ns('kc_c5',fm(M.cr[4])); ns('kc_c5p',pc(t5>0?M.cr[4]/t5:0)+' del total A5');
  ns('kc_p5',fm(M.pr[4])); ns('kc_p5p',pc(t5>0?M.pr[4]/t5:0)+' del total A5');
  ns('kc_tot',fm(sm(M.cr)+sm(M.pr)));
  ns('kc_ratio',pc(t5>0?(M.cr[4]+M.pr[4])/t5:0));

  // ── PRÉSTAMO SOCIOS ──
  renderPrestamo(M);

  uch(M);
}

// ════════════ PRÉSTAMO SOCIOS ════════════
function renderPrestamo(M){
  // Reconstruct full amortization schedule using the same algorithm as compute()
  // Tramos: capital aportado cada año, tipo interés, g cuota, n años, carencia 1 año
  const G_CUOTA = 0.30, N_AMORT = 5, TIS = P.tis;
  const caps = M.capSCalc; // [cap_año1..cap_año5]
  const YEARS = ['Año 1 · 2025','Año 2 · 2026','Año 3 · 2027','Año 4 · 2028','Año 5 · 2029'];
  const TRAMO_LABELS = caps.map((_,i)=>`Tramo ${i+1} — Año ${i+1} (${2025+i})`);

  // For each tramo: cuota anual, amort capital, intereses, capital pendiente por año (5 cols)
  const tramos = caps.map((cap, t) => {
    const c1 = calcC1(cap, TIS, G_CUOTA, N_AMORT);
    let pend = cap;
    const cuota=[], amort=[], inter=[], pendFin=[];
    for(let y=0;y<5;y++){
      const yPost = y - t; // years after tramo start (0=year of injection, 1=first payment year)
      if(yPost < 0){
        // before tramo starts
        cuota.push(0); amort.push(0); inter.push(0); pendFin.push(0);
      } else if(yPost === 0){
        // year of injection: carencia — only interest
        const i_val = cap * TIS;
        cuota.push(i_val); amort.push(0); inter.push(i_val); pendFin.push(cap);
        pend = cap;
      } else {
        const yrAmort = yPost - 1; // 0-indexed year of repayment
        if(yrAmort < N_AMORT){
          const i_val = pend * TIS;
          const CT = c1 * Math.pow(1 + G_CUOTA, yrAmort);
          const a_val = CT - i_val;
          pend = Math.max(0, pend - a_val);
          cuota.push(CT); amort.push(a_val); inter.push(i_val); pendFin.push(pend);
        } else {
          cuota.push(0); amort.push(0); inter.push(0); pendFin.push(0);
        }
      }
    }
    return { cap, cuota, amort, inter, pendFin, label: TRAMO_LABELS[t] };
  });

  // Consolidated totals per year
  const totCuota   = [0,1,2,3,4].map(y => tramos.reduce((s,tr)=>s+tr.cuota[y],0));
  const totAmort   = [0,1,2,3,4].map(y => tramos.reduce((s,tr)=>s+tr.amort[y],0));
  const totInter   = [0,1,2,3,4].map(y => tramos.reduce((s,tr)=>s+tr.inter[y],0));
  const capAcum    = caps.map((_,i)=>caps.slice(0,i+1).reduce((a,b)=>a+b,0));
  // Capital pendiente total fin de año = capital inyectado acum. - amort. acum.
  const amortAcum  = totAmort.map((_,i)=>totAmort.slice(0,i+1).reduce((a,b)=>a+b,0));
  const capPend    = capAcum.map((c,i)=>Math.max(0,c-amortAcum[i]));
  const pctDevuelto= capAcum.map((c,i)=>c>0?amortAcum[i]/capAcum[i]:0);
  const totalCap   = capAcum[4];

  // KPIs
  ns('pk_total', fm(totalCap));
  ns('pk_pend',  fm(capPend[4]));
  ns('pk_cuota5',fm(totCuota[4]));
  ns('pk_devpct',pc(pctDevuelto[4]));

  // FCF operativo y cobertura de caja (from M)
  const fcfOp = M.fcf; // FCF operativo HoldCo por año

  // Cobertura de caja — datos del cuadro Excel completo
  const invAAFF    = M.INV_Y_dyn.map(v => -v);                          // salida caja adquisiciones
  const capApSocios= caps;                                               // capital aportado socios año a año
  const capIniSoc  = [100000, 0, 0, 0, 0];                              // aportación inicial solo año 1
  const cajaDisp   = fcfOp.map((f,i) => f + invAAFF[i] + capApSocios[i] + capIniSoc[i] + totCuota[i]);
  // cajaDisp = caja disponible ANTES de pagar cuota (FCF + inv + cap + ini)
  // Nota: cajaDisp ya incluye la cuota en el FCF, así que reconstruimos:
  // caja disponible antes = FCFop - inv_aaff + cap_socios + cap_ini
  const cajaAntes  = fcfOp.map((f,i) => f - invAAFF[i] + capApSocios[i] + capIniSoc[i]);
  // Wait — FCF operativo HoldCo from M is already net of everything in compute()
  // Let's use the Excel exact values from the sheet structure:
  // Caja disponible = FCFop + |inv_aaff| + cap_socios + cap_ini  (all positives)
  const cajaDantes = fcfOp.map((f,i) => f + Math.abs(M.INV_Y_dyn[i]) - M.INV_Y_dyn[i] - Math.abs(M.INV_Y_dyn[i]) + capApSocios[i] + capIniSoc[i]);
  // Simpler: reconstruct from cajaY
  // cajaY[i] = cajaY[i-1] + fcf[i] - invAdq[i] + capS[i] - devK[i]
  // caja disponible antes de cuota = cajaY[i-1] + fcf[i] - invAdq[i] + capS[i]  (devK = cuota amort)
  const cajaDisponible = fcfOp.map((f,i) => {
    const prevCaja = i===0 ? 100000 : M.cajaY[i-1];
    return prevCaja + f - M.invAdqScaled[i] + capApSocios[i];
  });
  const fcfNeto    = fcfOp.map((f,i) => f - totCuota[i]);
  // Caja acumulada fin de año (from M)
  const cajaAcum   = M.cajaY;

  let resH='';

  // A. APORTACIONES
  resH+=`<tr class="rsec"><td colspan="8">A. APORTACIONES DE SOCIOS</td></tr>`;
  resH+=`<tr class="rhl"><td>Capital inyectado (año)</td>${caps.map(v=>`<td>${fm(v)}</td>`).join('')}<td>${fm(totalCap)}</td><td style="font-size:10px;color:var(--muted)"></td></tr>`;
  resH+=`<tr><td>Capital acumulado inyectado</td>${capAcum.map(v=>`<td>${fm(v)}</td>`).join('')}<td>—</td><td style="font-size:10px;color:var(--muted)"></td></tr>`;

  // B. SERVICIO DE LA DEUDA
  resH+=`<tr class="rsec"><td colspan="8">B. SERVICIO DE LA DEUDA</td></tr>`;
  resH+=`<tr class="rhl"><td>Cuota total a pagar (K + I)</td>${totCuota.map(v=>`<td>${fm(v)}</td>`).join('')}<td>${fm(totCuota.reduce((a,b)=>a+b,0))}</td><td style="font-size:10px;color:var(--muted)"></td></tr>`;
  resH+=`<tr><td>  ↳ Amortización capital</td>${totAmort.map(v=>`<td>${fm(v)}</td>`).join('')}<td>${fm(totAmort.reduce((a,b)=>a+b,0))}</td><td style="font-size:10px;color:var(--muted)"></td></tr>`;
  resH+=`<tr><td>  ↳ Intereses pagados</td>${totInter.map(v=>`<td>${fm(v)}</td>`).join('')}<td>${fm(totInter.reduce((a,b)=>a+b,0))}</td><td style="font-size:10px;color:var(--muted)"></td></tr>`;
  // Capital amortizado acumulado — fila destacada en azul
  resH+=`<tr style="background:rgba(126,149,176,0.13)"><td style="color:var(--blue);font-weight:700">Capital amortizado acumulado</td>${amortAcum.map(v=>`<td style="color:var(--blue);font-weight:700">${fm(v)}</td>`).join('')}<td style="color:var(--blue);font-weight:700">${fm(amortAcum[4])}</td><td style="font-size:10px;color:var(--muted)"></td></tr>`;

  // C. POSICIÓN DEUDA
  resH+=`<tr class="rsec"><td colspan="8">C. POSICIÓN DEUDA</td></tr>`;
  resH+=`<tr class="rhl"><td>Capital pendiente (fin año)</td>${capPend.map(v=>`<td>${fm(v)}</td>`).join('')}<td>—</td><td style="font-size:10px;color:var(--muted)"></td></tr>`;
  resH+=`<tr><td>% Capital devuelto (acum.)</td>${pctDevuelto.map(v=>`<td>${pc(v)}</td>`).join('')}<td>—</td><td style="font-size:10px;color:var(--muted)"></td></tr>`;

  // D. COBERTURA DE CAJA — cuadro completo como Excel
  resH+=`<tr class="rsec"><td colspan="8">D. COBERTURA DE CAJA PARA PAGO DE CUOTA A SOCIOS</td></tr>`;
  resH+=`<tr><td>FCF operativo HoldCo (€)</td>${fcfOp.map(v=>`<td class="${v>=0?'pos':'neg'}">${fm(v)}</td>`).join('')}<td>—</td><td style="font-size:10px;color:var(--muted)">Beneficio neto + amortizaciones − CAPEX − variación NOF</td></tr>`;
  resH+=`<tr><td>− Inversión en AAFF (€)</td>${M.INV_Y_dyn.map(v=>`<td class="neg">${fm(-v)}</td>`).join('')}<td class="neg">${fm(-M.INV_Y_dyn.reduce((a,b)=>a+b,0))}</td><td style="font-size:10px;color:var(--muted)">Salida de caja por compras de AAFF del período</td></tr>`;
  resH+=`<tr><td>+ Capital aportado por socios (€)</td>${caps.map(v=>`<td class="pos">${fm(v)}</td>`).join('')}<td class="pos">${fm(totalCap)}</td><td style="font-size:10px;color:var(--muted)">Incluye la parte para cubrir devolución cuando el FCF no llega</td></tr>`;
  resH+=`<tr><td>+ Aportación inicial socios (€)</td>${capIniSoc.map(v=>`<td>${v>0?fm(v):'—'}</td>`).join('')}<td>—</td><td style="font-size:10px;color:var(--muted)">Solo año 1 · colchón de apertura</td></tr>`;
  resH+=`<tr class="rhl" style="background:rgba(94,165,122,0.12)"><td style="color:var(--green);font-weight:700">Caja disponible antes de pagar cuota</td>${cajaDisponible.map(v=>`<td style="color:var(--green);font-weight:700">${fm(v)}</td>`).join('')}<td>—</td><td style="font-size:10px;color:var(--muted)">Suma de los cuatro bloques anteriores</td></tr>`;
  resH+=`<tr><td style="color:var(--neg)">− Cuota total a pagar a socios (K + I)</td>${totCuota.map(v=>`<td class="neg">${fm(-v)}</td>`).join('')}<td class="neg">${fm(-totCuota.reduce((a,b)=>a+b,0))}</td><td style="font-size:10px;color:var(--muted)">Total cuotas de todos los tramos activos ese año</td></tr>`;
  // FCF neto = caja disponible antes de cuota − cuota (matches Excel row 67)
  const fcfNetoCaja = cajaDisponible.map((c,i) => c - totCuota[i]);
  resH+=`<tr><td>FCF neto del período tras pagar cuota (€)</td>${fcfNetoCaja.map(v=>`<td class="${v>=0?'pos':'neg'}">${fm(v)}</td>`).join('')}<td>—</td><td style="font-size:10px;color:var(--muted)">Negativo en años 1–3: absorbido por el colchón de apertura</td></tr>`;
  resH+=`<tr class="rtot" style="background:rgba(28,28,30,0.06)"><td style="font-weight:800">🏦 Caja acumulada fin de año (€)</td>${cajaAcum.map(v=>`<td style="color:var(--green);font-weight:800">${fm(v)}</td>`).join('')}<td style="color:var(--green);font-weight:800">${fm(cajaAcum[4])}</td><td style="font-size:10px;color:var(--muted)">Saldo en cuenta tras pagar cuota · positivo todos los años</td></tr>`;

  document.getElementById('tPrestResumen').innerHTML=resH;

  // Tablas por tramo
  let tramosH='';
  const tramoColors=[CO,BL,AM,GR,DK];
  tramos.forEach((tr,t)=>{
    const color=tramoColors[t];
    tramosH+=`
    <div style="margin-bottom:12px">
      <div class="shd" style="margin-bottom:6px">
        <span style="width:10px;height:10px;border-radius:50%;background:${color};display:inline-block;margin-right:6px"></span>
        <span class="stit" style="font-size:12px">${tr.label}</span>
        <div class="slin"></div>
        <span class="sbdg">Capital: ${fm(tr.cap)} · 1er pago: Año ${t+2}</span>
      </div>
      <div class="tw"><table>
        <thead><tr><th>Concepto</th><th>Año 1 · 2025</th><th>Año 2 · 2026</th><th>Año 3 · 2027</th><th>Año 4 · 2028</th><th>Año 5 · 2029</th></tr></thead>
        <tbody>
          <tr class="rhl"><td>Cuota anual (capital + intereses)</td>${tr.cuota.map(v=>`<td>${v>0?fm(v):'—'}</td>`).join('')}</tr>
          <tr><td>  ↳ Amortización capital</td>${tr.amort.map(v=>`<td>${v>0?fm(v):'—'}</td>`).join('')}</tr>
          <tr><td>  ↳ Intereses</td>${tr.inter.map(v=>`<td>${v>0?fm(v):'—'}</td>`).join('')}</tr>
          <tr class="rtot"><td>Capital pendiente (fin año)</td>${tr.pendFin.map((v,i)=>i>=t?`<td>${fm(v)}</td>`:'<td>—</td>').join('')}</tr>
        </tbody>
      </table></div>
    </div>`;
  });
  document.getElementById('tPrestTramos').innerHTML=tramosH;

  // Charts
  rc2('cPrestCap',{type:'bar',data:{labels:YR,datasets:[
    {label:'Capital inyectado acum.',data:capAcum,backgroundColor:BL+'77',stack:'a'},
    {label:'Capital pendiente',data:capPend,backgroundColor:CO+'88',stack:'b'},
  ]},options:{...gO,plugins:{...gO.plugins},scales:{x:gO.scales.x,y:{...gO.scales.y,ticks:{font:{size:10},callback:v=>fm(v)}}}}});

  rc2('cPrestCuota',{type:'bar',data:{labels:YR,datasets:[
    {label:'Amortización capital',data:totAmort,backgroundColor:BL+'99',stack:'a'},
    {label:'Intereses',data:totInter,backgroundColor:AM+'99',stack:'a'},
  ]},options:{...gO,scales:{x:{...gO.scales.x,stacked:true},y:{...gO.scales.y,stacked:true,ticks:{font:{size:10},callback:v=>fm(v)}}}}});

  rc2('cPrestCober',{type:'bar',data:{labels:YR,datasets:[
    {label:'FCF operativo HoldCo',data:fcfOp,backgroundColor:GR+'99',order:2},
    {label:'Cuota total socios',data:totCuota.map(v=>-v),backgroundColor:CO+'77',order:2},
    {label:'FCF neto tras cuota',data:fcfNeto,type:'line',borderColor:DK,tension:.4,pointRadius:4,fill:false,order:1},
    {label:'Caja acumulada',data:cajaAcum,type:'line',borderColor:BL,tension:.4,pointRadius:4,fill:false,order:1,borderDash:[4,3]},
  ]},options:{...gO,scales:{x:gO.scales.x,y:{...gO.scales.y,ticks:{font:{size:10},callback:v=>fm(v)}}}}});
}

// ════════════ PARAMS ════════════
const LBLS={
  ccpp:v=>Math.round(v), fact:v=>Math.round(v).toLocaleString('es-ES'),
  mult:v=>v.toFixed(2)+'×', stake:v=>Math.round(v*100)+'%', gcr:v=>(v*100).toFixed(1)+'%', viv:v=>Math.round(v), gps:v=>(v*100).toFixed(1)+'%',
  wacc:v=>(v*100).toFixed(1)+'%', g:v=>(v*100).toFixed(1)+'%',
  meb:v=>v.toFixed(1)+'×', mrev:v=>v.toFixed(1)+'×', tax:v=>Math.round(v*100)+'%',
  p1:v=>Math.round(v*100)+'%',p2:v=>Math.round(v*100)+'%',p3:v=>Math.round(v*100)+'%',
  p4:v=>Math.round(v*100)+'%',p5:v=>Math.round(v*100)+'%',
  og1:v=>Math.round(v*100)+'%',og2:v=>Math.round(v*100)+'%',og3:v=>Math.round(v*100)+'%',
  og4:v=>Math.round(v*100)+'%',og5:v=>Math.round(v*100)+'%',
  am:v=>(v*100).toFixed(2)+'%', amh:v=>(v*100).toFixed(2)+'%',
  cx:v=>(v*100).toFixed(2)+'%', nof:v=>(v*100).toFixed(1)+'%',
  hp1:v=>Math.round(v/1000)+'k',hp2:v=>Math.round(v/1000)+'k',hp3:v=>Math.round(v/1000)+'k',
  hp4:v=>Math.round(v/1000)+'k',hp5:v=>Math.round(v/1000)+'k',
  tecno:v=>Math.round(v/1000)+'k',
  as1:v=>Math.round(v/1000)+'k',as2:v=>Math.round(v/1000)+'k',as3:v=>Math.round(v/1000)+'k',
  as4:v=>Math.round(v/1000)+'k',as5:v=>Math.round(v/1000)+'k',
  of1:v=>Math.round(v/1000)+'k',of2:v=>Math.round(v/1000)+'k',
};
function syncPriceInputs(idx, val){
  // sync sidebar ↔ CP page inputs
  const ids = ['sb_pi','inp_pi'];
  ids.forEach(pfx=>{ const el=document.getElementById(pfx+idx); if(el && el!==event.target) el.value=val; });
}
function syncAllPriceInputs(){
  for(let i=0;i<4;i++){
    const v=(P.priceInc[i]*100).toFixed(1);
    const sb=document.getElementById('sb_pi'+i); if(sb) sb.value=v;
    const cp=document.getElementById('inp_pi'+i); if(cp) cp.value=v;
  }
}
function upd(k,v){
  P[k]=v; ns('v_'+k,LBLS[k]?LBLS[k](v):v);
  const s=document.getElementById('s_'+k);
  if(s){const pp=((v-parseFloat(s.min))/(parseFloat(s.max)-parseFloat(s.min)))*100;s.style.setProperty('--pct',pp+'%');}
  updateUI(); syncDrawer();
}
function updSched(idx, val){
  AAFF_SCHED[idx] = val;
  // Update display value
  ns('v_as'+(idx+1)+'a', val);
  // Update total counter
  const tot = AAFF_SCHED.reduce((a,b)=>a+b,0);
  ns('v_aafftot', tot);
  // Update slider fill
  const s = document.getElementById('s_as'+(idx+1)+'a');
  if(s){ const pp=((val-1)/(40-1))*100; s.style.setProperty('--pct',pp+'%'); }
  updateUI(); syncDrawer();
}
const BASE_AAFF_SCHED = [17,17,15,15,18,18,20,20,16,16];
function syncSl(){
  Object.keys(LBLS).forEach(k=>{
    const s=document.getElementById('s_'+k); if(!s)return;
    const v=P[k]; s.value=v;
    const pp=((v-parseFloat(s.min))/(parseFloat(s.max)-parseFloat(s.min)))*100;
    s.style.setProperty('--pct',pp+'%'); ns('v_'+k,LBLS[k]?LBLS[k](v):v);
  });
  // Sync acquisition schedule sliders
  BASE_AAFF_SCHED.forEach((val,idx)=>{
    const s=document.getElementById('s_as'+(idx+1)+'a'); if(!s)return;
    s.value=val; const pp=((val-1)/(40-1))*100; s.style.setProperty('--pct',pp+'%');
    ns('v_as'+(idx+1)+'a', val);
  });
  ns('v_aafftot', BASE_AAFF_SCHED.reduce((a,b)=>a+b,0));
  syncAllPriceInputs();
}
function resetAll(){
  P=JSON.parse(JSON.stringify(BASE_P));
  BASE_AAFF_SCHED.forEach((v,i)=>{ AAFF_SCHED[i]=v; });
  syncSl();updateUI();syncDrawer();
}
function showPage(id,btn){
  document.getElementById('inmensia-root').querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.getElementById('inmensia-root').querySelectorAll('.nt').forEach(t=>t.classList.remove('active'));
  document.getElementById('page-'+id).classList.add('active');
  if(btn)btn.classList.add('active');
  // Mostrar/ocultar KPI bar de Community
  const cpBar = document.getElementById('cp-kpi-bar');
  if(cpBar){ cpBar.style.display = (id==='community') ? 'block' : 'none'; }
  document.getElementById('inmensia-root').classList.toggle('cp-active', id==='community');
}
function tSb(el){el.classList.toggle('open');el.nextElementSibling.classList.toggle('open');}
var _logoEl_1 = document.getElementById('logo'); if (_logoEl_1) _logoEl_1.src='data:image/png;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCA+gD6ADASIAAhEBAxEB/8QAHAABAQEBAAMBAQAAAAAAAAAAAAgHBgMEBQEC/8QAVBABAAECAgUHBgcNBwMCBgMAAAECAwQFBggRN7IHEiExQXN0E1FhcYGxFCKDhJGhsxUWFyMyQlJVYoKUwdEzVnKSosLSJENTRPAlJ1Rjo+E0k8P/xAAbAQEAAwEBAQEAAAAAAAAAAAAABQYHBAMBAv/EAEERAQABAgIFCQUGBQQCAwEAAAABAgMEBQYRMzVxEiExQVFygbHBYYKRodETFCIyUrIVQlPh8CNikqIWQyQl4vH/2gAMAwEAAhEDEQA/AIyAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH//2Q==';
// ════════ MOBILE DRAWER ════════
function syncDrawer(){
  const body = document.getElementById('drawerBody');
  if(!body || !body.hasChildNodes()) return;
  body.querySelectorAll('input[type=range]').forEach(inp=>{
    const orig = document.getElementById(inp.id);
    if(orig && inp!==orig){
      inp.value=orig.value;
      inp.style.setProperty('--pct',orig.style.getPropertyValue('--pct'));
    }
  });
  body.querySelectorAll('[id^="v_"]').forEach(el=>{
    const orig=document.getElementById(el.id);
    if(orig && el!==orig) el.textContent=orig.textContent;
  });
}
function openDrawer(){
  const body=document.getElementById('drawerBody');
  if(!body.hasChildNodes()){
    const sb=document.querySelector('.sb');
    body.innerHTML=sb.innerHTML;
    body.querySelectorAll('input[type=range]').forEach(inp=>{
      const orig=document.getElementById(inp.id);
      if(orig){
        inp.value=orig.value;
        inp.style.setProperty('--pct',orig.style.getPropertyValue('--pct'));
        inp.oninput=function(){
          if(orig){orig.value=this.value;orig.dispatchEvent(new Event('input'));}
        };
      }
    });
    body.querySelectorAll('input[type=number]').forEach(inp=>{
      const orig=document.getElementById(inp.id);
      if(orig){
        inp.value=orig.value;
        inp.onchange=function(){
          if(orig){orig.value=this.value;orig.dispatchEvent(new Event('change'));}
        };
      }
    });
    body.querySelectorAll('.sbh').forEach(h=>{ h.onclick=function(){tSb(this);}; });
  }
  syncDrawer();
  document.getElementById('drawer').classList.add('open');
  document.getElementById('drawerOverlay').classList.add('open');
  document.body.style.overflow='hidden';
}
function closeDrawer(){
  document.getElementById('drawer').classList.remove('open');
  document.getElementById('drawerOverlay').classList.remove('open');
  document.body.style.overflow='';
}
var _logoEl_2 = document.getElementById('logo'); if (_logoEl_2) _logoEl_2.src='data:image/png;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCA+gD6ADASIAAhEBAxEB/8QAHAABAQEBAAMBAQAAAAAAAAAAAAgHBgMEBQEC/8QAVBABAAECAgUHBgcNBwMCBgMAAAECAwQFBggRN7IHEiExQXN0E1FhcYGxFCKDhJGhsxUWFyMyQlJVYoKUwdEzVnKSosLSJENTRPAlJ1Rjo+E0k8P/xAAbAQEAAwEBAQEAAAAAAAAAAAAABQYHBAMBAv/EAEERAQABAgIFCQUGBQQCAwEAAAABAgMEBQYRMzVxEiExQVFygbHBYYKRodETFCIyUrIVQlPh8CNikqIWQyQl4vH/2gAMAwEAAhEDEQA/AIyAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAU9q+7scF317jlMKntXzdjgu+vccuDMdlHFb9Cd4Vd2fOGggIRqwAAAAAAAAAAAAAAAA/JiJjZMRMel+gPDXhcLX+XhrNXroiXhryrK6/wAvLcHV67FM/wAnuD7rl+Jt0z0w+Pf0W0Yv7fLaO5Rc29tWCtz/ACfPv8n2hV78vRrL4/wW+Z7tjqB+ouVx0S8K8Fhq/wA1umfCHCY3kk0ExO2acorw9U9tnE3I+qapj6nw8byF6MXNs4XMs1w8z2VV0V0x/pifrauPSMTdjoqlx3ciy67+azT4Rq8tTC8w5BMRTEzl+kdq5PZTfw00/XFU+5zGZ8jWm+E2zYw2Dx0R/wDT4mI4+apse1OPvR0zrRt7Q/LLn5aZp4T9daPcz0O0qy3bON0fzK1TT11xh6qqI/ejbH1vhzExMxMTEx1xK3nzc2yLJc2iYzPKcDjNvbesU1THqmY2w6Kcyn+alDYjQWnps3vjHrH0RkKbzvkd0LzCJqw+GxOW3J/Ow16dm3/DXtj6Njhc95Cc2s86vJs4wuLp64oxFE2qvVtjnRP1OmjHWauvUgcVolmVjnppiuPZPpOqWPDpM90F0uyXnVY/IsXFunru2qfK0RHnmqjbEe1zbqpqpqjXE61evWLtirk3aZpn2xqAH6eQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB8HSLRDRrSCmfutk+Gv1z/AN2KeZc/z07J+t94fqmqaZ1xLzu2bd6nkXKYmOyY1sY0j5CcHc513R/OLlirrizi6efT/mp2TEeyWZ6T8neluj0VXMZlVy9h6eu/hvxtGzzzs6aY9cQrMdlvH3aOnnVnG6IZfiNc24mifZ0fCfTUiAVrpTyfaKaR8+vHZXbtYir/ANRhvxdzb55mOir96JZRpXyH5thKa7+j2Ot5jbjpixe2W7vqifyav9LvtY61XzTzSpuP0Rx+F11W45dPs6fh9NbIR7ea5bmGVYurCZlgr+Ev09du9RNM+vp649L1HZE6+eFYqpqomaao1SAPr8gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACntXzdlg+/vccphU9q+bssH397jlwZjso4rfoTvGruz5w0EBCNWAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAejnWT5XnWEnCZrgMPjLM/m3aInZ6YnrifTDJdMuQ7C3aa8TotjZsXOuMLiapqon0U19ce3b64bQPa1fuWvyyjcflOEx8ar9ETPb0T8UZ6Q5DnGj+NnCZxl97CXfzefHxa/TTVHRVHql8xama5bgM1wVeCzLB2MXh6+u3doiqPX6J9LH9N+RCzci5i9FMV5Krr+BYirbTPopr649VW31wlLOYUVc1fNKgZnobiLGuvCzy6ez+b6T/nMwse7nOVZlk2OrwOaYK9hMRR10XKdntjsmPTHQ9J3xMTzwptdFVFU01RqmAB9fkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAU9q+bssH397jlMKntXzdlg+/vccuDMdlHFb9Cd41d2fOGggIRqwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD5mkeQZPpDgZwWcYC1i7X5vOjZVRPnpqjppn1MN085GMzy2LmN0auV5lhY21Th6v7eiPR2V+zZPolQo6LOJuWfyzzIjM8kwmZU/6tP4u2On+/iiK5RXauVW7lFVFdMzTVTVGyYmOuJh/KrtP+TvIdLrVV2/a+B5js+JjLNMc6fNz46q49fT5phPGnOg2faI4nZmOH8phKqtlvF2ts2q/RM/mz6J9m1MWMXRe5uiWY5vo5istmatXKo7Y9Y6vL2uYAdSvgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACntXzdlg+/vccphU9q+bssH397jlwZjso4rfoTvGruz5w0EBCNWAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHhxmGw+MwtzC4uxbv2LtPNuW7lMVU1R5piet5h9fJiJjVLCOUrkbu4fyuZ6I01XrXTVXgKp21093M/lR+zPT5tvUxm7brtXKrd2iqiuiZpqpqjZMTHXEwt1wvKTyb5RpdZrxVqKMDm0R8TE009Fz0XIjrj09cfUksPj5j8Nz4qLneiFF3XewXNP6eqeHZw6OCWh9TSfIM10bzSvLs3wtVi9T00z103Kf0qZ7YfLS0TExrhnFy3XaqmiuNUx0xIA+vwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKe1fN2WD7+9xymFT2r5uywff3uOXBmOyjit+hO8au7PnDQQEI1YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB8fSvRvKNJ8rqy/N8LF6310Vx0V2qv0qZ7J9/btTVyk8n2a6G4ryle3F5Zcq2WcXRTsjb+jXH5tX1T2dsRVrwY/CYXH4O7g8bh7eIw96nm3LdynbTVHph1YfFVWZ9iBzrILGZ0a5/DXHRV6T2x5InGm8rHJditG6rubZLTcxOTzO2un8qvDevz0/tdnb55zJOW7lNynlUsjx2Bv4G9Nm/TqmPn7Y9gA9HIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKe1fN2WD7+9xymFT2r5uywff3uOXBmOyjit+hO8au7PnDQQEI1YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB+VU01UzTVEVUzGyYmOiYYLyx8lk4Hy2kGjOHmcJ014nB0R02vPXRH6Pnjs7Ojq3se1m/VZq10ozNMqsZlZ+yuxz9U9cT/AJ0wiAbhyy8lkTF/SLRjD7JjbXisFbjr89duPfT9HmYen7N6m9TyqWPZnll/Lb02r0cJ6pj2AD1RwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABhvLfyaczy+k+j2H+L0143C246vPcoj3x7fO3J+Pazeqs1cqlHZnllnMrE2bscJ64ntRCNg5ceTinLKrukuQ2NmCrq52Lw9EdFiZ/Ppj9Ge2Oz1dWPrBau03aeVSxnMcvvZffmzdjnjr6pjtgAejhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFPavm7LB9/e45TCp7V83ZYPv73HLgzHZRxW/QneNXdnzhoICEasAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/i7bt3bVdq7RTct10zTVTVG2KonriY8yaOWbk/r0VzKcyy23VVk2Jr+J2/B65/Mn0eafZ2dNNPVzbL8HmuW38ux9im/hsRRNFyirqmJ90+nsdGHxE2atfUhs7ye3mljkTzVR+WeyfpPWiodPyk6IYvQ7SGvA3edcwl3bXhL8x/aUeaf2o6p+nqmHMLBTVFcRVHQxnEYe5h7tVq5GqqOaQB+niAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKe1fN2WD7+9xymFT2r5uywff3uOXBmOyjit+hO8au7PnDQQEI1YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABz2n2i2C0u0eu5Zi4ii7Hx8Pe2bZtXOyfV2THbCT89yrG5Jm2IyvMbM2cTh6+bXT2eiY88THTE+aVos05dNB/viyX7sZdZ25pgaJnm0x037XXNPpmOuPbHa78Fifs6uRV0SqGlWRxjbX3mzH+pT84+sdXw7E1gJtlIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAE5cvehH3Dzb7v5bZ2Zbja/xtNMdFi9PTMeimrrj07Y8zLVoZ/lWDzvJsVlWPt8/D4m3NFcdseaY9MTsmPTCRNLcixmjekGKyfHU/jLFeymvZsi5RP5NUeiYTeBxH2lPIq6YZRpZk33O/94tR+Cv5T/fpjxfKAd6ogAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACntXzdlg+/vccphU9q+bssH397jlwZjso4rfoTvGruz5w0EBCNWAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGacvWhv3waP8A3YwNrnZll1M1bKY6btnrqp9Mx+VHtjtaW/HpbuTbqiqHJjsFbxuHqsXOifl2T4IhHdctOif3r6W3KsNa5uXY/bew2yOiidvxqPZM/RMOFWO3XFdMVR1sOxeFuYS/VYudNM6v84gD9uYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAU9q+bssH397jlMKntXzdlg+/vccuDMdlHFb9Cd41d2fOGggIRqwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADluVDRa3pZoniMBTTT8Mtx5XCVz2XIjojb5pjbE+vb2JMu27lm7Xau0VUXKKppqpqjZNMx1xK3E4aw+i/3J0opzvDW9mEzPbVXsjopvR+V/mjZV6+ck8vvap+znwUPTTK+XbjG0RzxzVcOqfCebx9jLwEuzYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAU9q+bssH397jlMKntXzdlg+/vccuDMdlHFb9Cd41d2fOGggIRqwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA53lG0ct6U6I4zKpiny80+Uw1U/m3aemn6eqfRMuiH6pqmmYmHlfs0X7dVquNcVRqlEd63cs3q7N2iqi5bqmmumqNk0zHRMS/hpesLo59yNMfurYt83C5pTNzojoi7GyK49vRV7ZZoslq5FyiKo62F4/B14LE12K+mmf/AOT4wAPRxgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACntXzdlg+/vccphU9q+bssH397jlwZjso4rfoTvGruz5w0EBCNWAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcfyv6N/fLoRi8Nao52Lw0fCcNsjpmumJ20+2NseuYSgt9J/K/kH3vae4/C27fMw1+r4Th4iOjmV9OyPRFXOj2JXLrvTbnizzTfL/AMmMpj/bPp6x8HIAJVnoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABkusrkHwzRvC59Zo23cvucy7Mf+KuYjb7Ktn+aWtPRz/LbGcZJjcrxEfisVYqtVT5tsbNvrjretm59ncipH5pgoxuEuWJ645uPTHzRcPNjcNewWNv4PEUcy9YuVWrlPmqpnZMfTDwrKwuYmJ1SAD4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKe1fN2WD7+9xymFT2r5uywff3uOXBmOyjit+hO8au7PnDQQEI1YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABMXL/kv3K5Qb+Jt0c2xmNuMTT5ud1Vx69sbf3meqJ1lcnjGaIYXN6KdtzL8REVT5rdz4s/6ooTssGDucu1Hs5mMaS4P7rmNyI6KvxR4/wB9YA6kCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKe1fN2WD7+9xymFT2r5uywff3uOXBmOyjit+hO8au7PnDQQEI1YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB8jTPKozvRTM8q2RNWJw1dNG3sr2baZ9lURKOJiYmYmJiY64lbyR+VTKYyXlAzjBU0823N+b1uI6opuRz4iPVztnsSmW189VHiz/TnC66bWIj20z5x6uYASzOgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABT2r5uywff3uOUwqe1fN2WD7+9xy4Mx2UcVv0J3jV3Z84aCAhGrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACfdZ3LfIaTZbmlNOynFYWbVU+eq3V/SuPoUEy/WTy34VoLZx9NPxsDi6apnzUVxNM/XNLqwdfJvQgNJ8N9vllyI6aef4dPy1pwAWBjIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABzfKhgfujye55hubzp+B13KY880fHj66YdI8eIs0YjD3LF2Ntu5RNFUeeJjZL9UVcmqJ7HjiLUXrVVuf5omPjCJB58fh68Hjr+EudFdi7Vbq9dM7J9zwLQwGYmJ1SAD4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKe1fN2WD7+9xymFT2r5uywff3uOXBmOyjit+hO8au7PnDQQEI1YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABI3KphfgfKLntnZs24yu5s/wAfx/8Ac5loWsJhfg/KZiruzZ8JsWbv+nmf7GerLYnlW6Z9jCs1tfZY69R2VT5gD1R4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAE+6z+HinSjKsVs6bmCm3P7tcz/ALmRNv1prPTo/iIj/wCoomf/AOuY/mxBYMHOuzSxjSejkZrejhPxiJAHUgQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABT2r5uywff3uOUwqe1fN2WD7+9xy4Mx2UcVv0J3jV3Z84aCAhGrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMf1obW3RzKL/wChjKqPpomf9rAFEaztO3QnL6/NmVMfTbuf0TunsBsYZDpfTqzSqe2I8gB2KwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKe1fN2WD7+9xymFT2r5uywff3uOXBmOyjit+hO8au7PnDQQEI1YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABl2svTztAMLP6OZW5/8Ax3I/mnFSWslu8t+PtcNabU7l+x8WS6ZR/wDZT3YAHaqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHLcp2ilzTHRynKbWNpwdVOIpveUqt8+OiKo2bNsedmP4A8X/eWx/CT/wAm7jot4m5bp5NM8yHxuQ4HHXftb9Guro6ZjylhH4A8X/eWx/CT/wAj8AeL/vLY/hJ/5N3H7+/X+3ycn/ieVf0/+1X1YR+APF/3lsfwk/8AI/AHi/7y2P4Sf+Tdw+/X+3yP/E8q/p/9qvqwj8AeL/vLY/hJ/wCR+APF/wB5bH8JP/Ju4ffr/b5H/ieVf0/+1X1YR+APF/3lsfwk/wDI/AHi/wC8tj+En/k3cPv1/t8j/wATyr+n/wBqvqwj8AeL/vLY/hJ/5H4A8X/eWx/CT/ybuH36/wBvkf8AieVf0/8AtV9WEfgDxf8AeWx/CT/yPwB4v+8tj+En/k3cPv1/t8j/AMTyr+n/ANqvqwj8AeL/ALy2P4Sf+R+APF/3lsfwk/8AJu4ffr/b5H/ieVf0/wDtV9WD1cgmN/N0kw8+vCzH+54q+QbNYj4mf4KZ9NmqG+j79+vdr8zollU/+uf+U/VOeJ5DNK7e2bOPyi9He3KZ+ujZ9b5WN5IdO8PEzRllnExHbZxNv3VTEqhH6jMLsdjnuaF5dV0cqOE/WJSDjtCNL8FtnEaN5nER11UYequI9tO2Hw8Th7+GueTxFi7Zr/RuUTTP0Stp479iziLc279m3donrprpiqPol7U5lPXSjrugtqdnemOMa/WESCuM35P9Dc12zi9HsFFU9ddijyNXr20bNri875C8hxEVVZTmmNwNc9VN2IvUfyn65e9GYWp6eZD4nQvH2ue3MV+OqfnzfNPY0jPeRjTDL+dXg6MJmduOryF3m17PTTXs+qZcJm+U5plF/wAhmmX4rBXOym/amjb6tvX7HXRdor/LOtXcVl2Kwm2tzTxjm+PQ9IB6OIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAU9q+bssH397jlMKntXzdlg+/vccuDMdlHFb9Cd41d2fOGggIRqwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADOdYXGYzA6B27+Cxd/C3fh1unn2bk0VbObX0bYT398mkX6/zX+Muf1b7rJbvLfj7XDWm1N4CmJtc8dbKtML1yjMdVNUx+GOvi+r98mkX6/zX+Muf1Pvk0i/X+a/xlz+r5Q7eRT2Kr95vfrn4y+r98mkX6/zX+Muf1Pvk0i/X+a/xlz+r5QcinsPvN79c/GX1fvk0i/X+a/xlz+p98mkX6/zX+Muf1fKDkU9h95vfrn4y+r98mkX6/wA1/jLn9T75NIv1/mv8Zc/q+UHIp7D7ze/XPxl9X75NIv1/mv8AGXP6n3yaRfr/ADX+Muf1fKDkU9h95vfrn4y+r98mkX6/zX+Muf1Pvk0i/X+a/wAZc/q+UHIp7D7ze/XPxl9X75NIv1/mv8Zc/qffJpF+v81/jLn9Xyg5FPYfeb365+MvrU6TaSU/k6QZtHqxlz+rzW9MNLLcxNGk+dRs7Ph1zZxPhhyKex9jFX46K5+MuswvKRpxh9nk9I8ZVs/8nNucUS+tg+WPTmxs8rjcLitn/lwtMbf8uxno/E2LU9NMfB0282x1v8t6r/lLXsv5eM9t1R8PyXLsRT2+RqrtTPtmanTZXy66P3tlOYZTmGEmeubc03aY9u2mfqT2PGrBWaupJWNKs0tf+zXxiJ/v81Z5PyjaFZpsjD6QYS1XP5mJmbM7fN8eIifY6ixes37UXbF2i7bq6qqKoqifbCJHu5Vm2aZTe8tlmYYrBXO2qxdqo2+vZPS568tj+WpN4bTq7HNftRPCdXynX5rSeDG4TC43D1YbGYazibNX5Vu7RFdM+uJ6E4ZByz6XZdNNGOqw2aWo64vW+ZXs9FVOz6ZiWkaN8tOi2YzTazO3icpvT1zcjylrb/ip6fpiHHXg71vn1a+Cy4TSjLcXHJmvkzPVVzfPo+bzaUcjmimbRVdy+i7lGInqmxPOtzPpon3UzDKdKuSLS3JYrvYXD0Zthqenn4XpriPTRPTt9W1SuXY7BZjhacVl+LsYuxV1XLNyK6Z9sPZLeMu2+aZ18XzG6MZdjY5VNPJmeunm+XQiK7brtXKrd2iqiumdlVNUbJifNMP5WBpVodo7pNamnN8ttXbuzZTfojmXafVVHT7J2x6GI6ccjWd5TNzFZDVObYONsxbiNl+iPV1V+zpnzJKzjrdzmnmlR8z0TxmDia7X+pT7Onxj6a2Wj+71u5Zu1Wr1uu3conm1UVRsmmfNMP4dqrTGoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAU9q+bssH397jlMKntXzdlg+/vccuDMdlHFb9Cd41d2fOGggIRqwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADMtZLd5b8fa4a02qS1kt3lvx9rhrTanMv2PiyXTPeXux6gDuVQAAAAAAAAAAAAAAAAAAAAAB7uT5tmmT4qMTlWPxODvdtVm5NO30Ts649EtS0R5cM0wnMsaSYKjMLUdE4ixEW7semafyav9LIB5XLFu5+aEhgc1xeBnXYrmPZ1fDoWBonpho9pRZ5+UZjbu3IjbXYr+Ldo9dM9PtjbHpffRJh717D36L+Hu3LN2idtFdFU01Uz54mOpqmg3LRm2W+TwmkdqrNMLHR5enZF+iPT2V+3ZPpRl7L6qee3zr5lmmlq7qoxlPJntjo8Y6Y+bY9MdCNHNKrU/dTA0/CNmynFWviXaf3u31Tthgmn/JZn2jPlMXhaZzPLKeny1qn49uP26OuPXG2PUofRjSXJNJcH8KybH2sTTEfHoidldv0VUz0w+w8LWJu2J1fKUxmGR4DNqPtI1RM9FVPr1T/AJzogFMcoHJNkekXlMZlkUZVmVW2Zqt0/irs/tUx1T6Y9u1P2lWjecaM5lVgM4wlVi50zRXHTRdj9Kmrtj3duxL2MTRe6OnsZrm2Q4rLJ13I109VUdHj2f5qfIAdCFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFPavm7LB9/e45TCp7V83ZYPv73HLgzHZRxW/QneNXdnzhoICEasAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAzLWS3eW/H2uGtNqktZLd5b8fa4a02pzL9j4sl0z3l7seoA7lUAAAAAAAAAAAAAAAAAAAAAAAAAAe1lWY47Ksdbx2XYu9hcTbnbTctVc2Y//AF6G38n3LTh8T5PAaW0U4e90U0463T+Lq/x0x+T646PRDBh43rFF6NVUJTLc4xWW18qzVzdcT0T4esc628Pes4mxRiMPdt3rNymKqLlFUVU1RPVMTHXD0tIMkyvP8try/N8HbxWHr6dlUdNM+emeuJ9MJh5PeUHO9D78W7FfwrLqqttzB3avi+maZ/Nn1dHniVIaFaXZLpbl3wvKsRtro2eWw9fRctT6Y83pjolDX8NXYnXHR2tPyrPsJm9H2VUaquumevh2wwPlP5L8x0VmvMMum5j8o65ubPxlj0VxHZ+1HR59nbna3qqaa6ZpqpiqmY2TExtiYYjys8kkc27neiWH2TG2u/l9EfTNqP8Ab9HmdmFx3K/Dc+KsZ9onNrXfwUa466euOHbw6WHj9qiaappqiYmJ2TE9j8SahgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACntXzdlg+/vccphU9q+bssH397jlwZjso4rfoTvGruz5w0EBCNWAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZlrJbvLfj7XDWm1SWslu8t+PtcNabU5l+x8WS6Z7y92PUAdyqAAAAAAAAAAAAAAAAAAAAAAAAAAAAD3sjzbMckzK1mOV4u5hcTan4tdE9ceaY6pifNPQ9EfJiJjVL9UV1UVRVTOqYU7yW8pmA0topy/HRbwWcU09Nrb8S/s65o29v7PX6+loSI7N25YvUXrNyu3coqiqiuidlVMx1TEx1SoHkf5U6M4m1kWkd2i3mPRTh8TPRTiP2avNX9U+vriMVguR+O30NL0e0pjEasPi51V9VXb7J9vnx6fNyw8mFrPbd3O8gs0Ws1jbVesx0U4n0+iv09vb508Xrdyzers3rdVu5RVNNdFUbJpmOuJjslbjMOWTk1taR4e5nWS2qbecW6dtdEdEYqmI6p/b809vVPZMMJjOT+CvofNJNGYvxOKwsfi647fbHt8+PTN4/q7buWbtdq7RVbuUVTTVTVGyaZjriY7JfymGZzzAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACntXzdlg+/vccphU9q+bssH397jlwZjso4rfoTvGruz5w0EBCNWAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZlrJbvLfj7XDWm1SWslu8t+PtcNabU5l+x8WS6Z7y92PUAdyqAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD9iZiYmJ2THVL8Ab3yK8p04+bOjmkeI/6voowmLrn+281Fc/peae3q6+vZEQxMxMTEzEx1TCheRDlHnO7dGjueX4nMrdP/TX656cRTHZP7cR9MemJ2xOMwmr/AFKPFpGi+kk3dWExU/i/lnt9k+3snr6Onp/OW/k5pzexd0jyPD//ABK3TzsTYoj/APkUx+dEfpx9cenZtnpb7BuXrk+jCV3dK8lsbLFdW3HWKI/Iqn/uRHmmevzT09s7PuCxX/rr8HnpXo9ExONw8d6PWPX49rGQEqzsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAU9q+bssH397jlMKntXzdlg+/vccuDMdlHFb9Cd41d2fOGggIRqwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADMtZLd5b8fa4a02qS1kt3lvx9rhrTanMv2PiyXTPeXux6gDuVQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeTD3ruHv279i5Xau26ororonZVTVE7YmJ7JeMH2J1TrhUXI7p3b0uyecNja6Kc4wlMRfpjo8rT1RciPfHZPrh3V61bv2a7N63TctXKZproqjbFUT0TEx2wjTRzOcfkGdYbNstu+TxFirbHmqjtpmO2JjolWehWkeC0p0dw+b4KebFyObdtTO2bVyPyqZ/99MTE9qDxmG+yq5VPRLWNGM8/iFr7C9P+pTHxjt49vxTryw6D16IZ75XCU1VZTjJmrDVT0+TnttzPo7PPHqlwqyNL8gwOk2QYnJ8fT+LvU/EriPjWq4/Jrj0xP09MdqSNJcmxuj+d4rKMwt8y/h6+bMx1VR2VR6JjZLvweI+1p5NXTCn6T5J/D7/2tqP9Or5T2fT+z5wDtVYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAU9q+bssH397jlMKntXzdlg+/vccuDMdlHFb9Cd41d2fOGggIRqwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADMtZLd5b8fa4a02qS1kt3lvx9rhrTanMv2PiyXTPeXux6gDuVQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAdxyPaaV6I6RRTia6pyrGTFGKp6+Z5rkemNvT542+hw4/FdEV0zTU6MJirmEvU3rU6qqVu0V03KKa6KoqoqjbTVE7YmPPDMeX7Q37uZF93cBa52YZdRM1xTHTds9cx66emY/e88PU1edMvullc6MY+7txeCo52FqqnpuWf0fXT7pjzS1qemNkoCYrw13g2OmrD57l/srj4T9YlEI7nlo0S+9bS25OGt83LsdtvYbZHRR0/Go/dmfomHDJ+3XFdMVR1scxeFuYS/VZuRz0zq/ziAP25wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABT2r5uywff3uOUwqe1fN2WD7+9xy4Mx2UcVv0J3jV3Z84aCAhGrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMy1kt3lvx9rhrTapLWS3eW/H2uGtNqcy/Y+LJdM95e7HqAO5VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH0NHc2xeRZ3hM3wNfNv4a5FdPmqjtpn0TG2J9Eq+0bzfCZ9keEzfA1bbGKtxXEdtM9tM+mJ2xPqRi2TVs0o+D5hiNFsXc/F4nbfwm2eq5EfGpj1xG392fO4MfZ5dHLjphcND81+7Yn7tXP4a/lV1fHo+DT+VbRenSvQ/E4K3RE42zHl8JV2+UiPyf3o2x7YnsSbVTVTVNNUTTVE7JiY6YlbyZ+X7RiMi0vnMcNb5uCzTbep2R0U3Y/tI+mYq/e9Dwy69qmbc+CX01yzlUU42iOeOarh1T6eMM4ASzOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABT2r5uywff3uOUwqe1fN2WD7+9xy4Mx2UcVv0J3jV3Z84aCAhGrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMy1kt3lvx9rhrTapLWS3eW/H2uGtNqcy/Y+LJdM95e7HqAO5VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB7OWY3E5bmOHzDB3Jt4jDXKbtuqOyqJ2w9YJjW+01TTMTHTCzdGM3w+faP4HOMNs8nirMV7Nu3mz+dT64nbHsc/yx6OffJoNi7Fq3zsXhY+E4bZHTNVMTtp9tO2PXscNqzaRc+xjtGMRX02/+qw22fzZ2RXT9PNn2y2tXrlM4e9zdTasDft5xlsTX/PGqePRPz54RAOr5Wsg+93TvMMFbo5mGu1/CMP0dHk6+nZHoidtP7rlE/RVFdMVR1saxNivD3qrVfTTMx8AB+niAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKe1fN2WD7+9xymFT2r5uywff3uOXBmOyjit+hO8au7PnDQQEI1YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmWslu8t+PtcNabVJayW7y34+1w1ptTmX7HxZLpnvL3Y9QB3KoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+5oFnlWjml2XZvEzFuzeiL0R226vi1x/lmfbsWDbrpuUU10VRVTVETTMTtiY86IlU8iWdfdrk7y+quvnX8HE4S709tGzm/6JpReZW+aK/BftB8dqruYWrr/FHlPp8HLazORxiMiwOf2qPxmDu+RvTEf9uvqmfVVER+8n9ZOmGUUZ9ovmOUVxG3FYeqiiZ6or66Z9lURPsRxcort3Krdymaa6ZmKonriY7Hrl9zlW+T2OLTTBfY4ym/Ec1cfOOby1P5Ad6nAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACntXzdlg+/vccphU9q+bssH397jlwZjso4rfoTvGruz5w0EBCNWAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZlrJbvLfj7XDWm1SWslu8t+PtcNabU5l+x8WS6Z7y92PUAdyqAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADYtWLN5s51meSXK/iYmzGItxP6VE7J2emYq/0sddJyYZrOTafZPjudzaIxNNq5PZzK/iVfRFW32PHEUcu1VSlMlxX3TH2rvVr1Twnmn5SrtJ3LDlP3H5Rc2sU0821eu/CbfmmLkc6dnqmZj2KxYTrQ5Zzcdk+cU0/2luvDXKv8MxVTxVfQicvr5N3V2tF0ywv22X/aR00TE+E83rDFgE4yYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAU9q+bssH397jlMKntXzdlg+/vccuDMdlHFb9Cd41d2fOGggIRqwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADMtZLd5b8fa4a02qS1kt3lvx9rhrTanMv2PiyXTPeXux6gDuVQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAftMzTVFVMzExO2JjsfgCzdF8xjN9G8tzSJiZxWFt3atnZM0xMx7J2w43WFy6MdycX8REba8DiLd+PPsmeZP1V7fY8vIDjvhnJngbc1basLdu2Kp/emqPqqh0unWB+6Whmc4GI21XcFdiiP2ubM0/XEK7H+lf4S2uv/wCwynXPTXR89X1R0AsTFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABT2r5uywff3uOUwqe1fN2WD7+9xy4Mx2UcVv0J3jV3Z84aCAhGrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMy1kt3lvx9rhrTapLWS3eW/H2uGtNqcy/Y+LJdM95e7HqAO5VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAG+aruLmvJM6wG3os4m3eiP8dMx//m2KYiYmJjbE9cMA1XsTNGkeb4Pb0XcJTd2f4K4j/eoBAY2NV6Wx6K3ftMrt6+rXHzn0RVm2GnBZri8HPRNi/Xa/y1TH8nquk5UcNGE5RM+tRGyJxty5/nnnfzc2naJ5VMSyPE2vsr1dvsmY+EgD9PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAU9q+bssH397jlMKntXzdlg+/vccuDMdlHFb9Cd41d2fOGggIRqwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADMtZLd5b8fa4a02qS1kt3lvx9rhrTanMv2PiyXTPeXux6gDuVQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABperfe8lyiVUbf7bA3aPrpq/2qUS/q/1c3lPwEfpWr0f/jqn+SoEJmEf6vg1fQurXl0x2VT5Qlfl0s+R5Us32R0V+Srj22qNv17XEND1hqebyl4mf0sPZn/Ts/kzxK4eddqnhDOs5p5OYX4/3VeYA9kaAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKe1fN2WD7+9xymFT2r5uywff3uOXBmOyjit+hO8au7PnDQQEI1YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmWslu8t+PtcNabVJayW7y34+1w1ptTmX7HxZLpnvL3Y9QB3KoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7nkHqmOVTKI88X4/8AwXFTJY5CN6uTfL/YXFToXMdrHD6tT0I3fX358qU06xsbOUeqfPg7U8TNmlax28b5la99TNUnhtlTwULPd5Xu9IA90SAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKe1fN2WD7+9xymFT2r5uywff3uOXBmOyjit+hO8au7PnDQQEI1YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmWslu8t+PtcNabVJayW7y34+1w1ptTmX7HxZLpnvL3Y9QB3KoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7jkI3q5N8v8AYXFTpY5CN6uTfL/YXFToXMdrHD6tT0H3fX35/bSmrWO3jfMrXvqZq0rWO3jfMrXvqZqk8NsqeChZ7vK93pAHuiQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABT2r5uywff3uOUwqe1fN2WD7+9xy4Mx2UcVv0J3jV3Z84aCAhGrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMy1kt3lvx9rhrTapLWS3eW/H2uGtNqcy/Y+LJdM95e7HqAO5VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHcchG9XJvl/sLip0schG9XJvl/sLip0LmO1jh9Wp6D7vr78/tpTVrHbxvmVr31M1aVrHbxvmVr31M1SeG2VPBQs93le70gD3RIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADuOQjerk3y/2FxU6WOQjerk3y/wBhcVOhcx2scPq1PQfd9ffn9tKatY7eN8yte+pmrStY7eN8yte+pmqTw2yp4KFnu8r3ekAe6JAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFPavm7LB9/e45TCp7V83ZYPv73HLgzHZRxW/QneNXdnzhoICEasAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAzLWS3eW/H2uGtNqktZLd5b8fa4a02pzL9j4sl0z3l7seoA7lUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAdxyEb1cm+X+wuKnSxyEb1cm+X+wuKnQuY7WOH1anoPu+vvz+2lNWsdvG+ZWvfUzVpWsdvG+ZWvfUzVJ4bZU8FCz3eV7vSAPdEgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACntXzdlg+/vccphU9q+bssH397jlwZjso4rfoTvGruz5w0EBCNWAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZlrJbvLfj7XDWm1SWslu8t+PtcNabU5l+x8WS6Z7y92PUAdyqAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAO45CN6uTfL/YXFTpY5CN6uTfL/YXFToXMdrHD6tT0H3fX35/bSmrWO3jfMrXvqZq0rWO3jfMrXvqZqk8NsqeChZ7vK93pAHuiQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABT2r5uywff3uOUwqe1fN2WD7+9xy4Mx2UcVv0J3jV3Z84aCAhGrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMy1kt3lvx9rhrTapLWS3eW/H2uGtNqcy/Y+LJdM95e7HqAO5VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHcchG9XJvl/sLip0schG9XJvl/sLip0LmO1jh9Wp6D7vr78/tpTVrHbxvmVr31M1aVrHbxvmVr31M1SeG2VPBQs93le70gD3RIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADuOQjerk3y/2FxU6WOQjerk3y/2FxU6FzHaxw+rU9B9319+f20pq1jt43zK176matK1jt43zK176mapPDbKngoWe7yvd6QB7okAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAU9q+bssH397jlMKntXzdlg+/vccuDMdlHFb9Cd41d2fOGggIRqwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADMtZLd5b8fa4a02qS1kt3lvx9rhrTanMv2PiyXTPeXux6gDuVQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB3HIRvVyb5f7C4qdLHIRvVyb5f7C4qdC5jtY4fVqeg+76+/P7aU1ax28b5la99TNWlax28b5la99TNUnhtlTwULPd5Xu9IA90SAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKe1fN2WD7+9xymFT2r5uywff3uOXBmOyjit+hO8au7PnDQQEI1YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmWslu8t+PtcNabVJayW7y34+1w1ptTmX7HxZLpnvL3Y9QB3KoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7jkI3q5N8v8AYXFTpY5CN6uTfL/YXFToXMdrHD6tT0H3fX35/bSmrWO3jfMrXvqZq0rWO3jfMrXvqZqk8NsqeChZ7vK93pAHuiQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABT2r5uywff3uOUwqe1fN2WD7+9xy4Mx2UcVv0J3jV3Z84aCAhGrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMy1kt3lvx9rhrTapLWS3eW/H2uGtNqcy/Y+LJdM95e7HqAO5VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHcchG9XJvl/sLip0schG9XJvl/sLip0LmO1jh9Wp6D7vr78/tpTVrHbxvmVr31M1aVrHbxvmVr31M1SeG2VPBQs93le70gD3RIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADuOQjerk3y/2FxU6WOQjerk3y/wBhcVOhcx2scPq1PQfd9ffn9tKatY7eN8yte+pmrStY7eN8yte+pmqTw2yp4KFnu8r3ekAe6JAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFPavm7LB9/e45TCp7V83ZYPv73HLgzHZRxW/QneNXdnzhoICEasAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAzLWS3eW/H2uGtNqktZLd5b8fa4a02pzL9j4sl0z3l7seoA7lUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAdxyEb1cm+X+wuKnSxyEb1cm+X+wuKnQuY7WOH1anoPu+vvz+2lNWsdvG+ZWvfUzVpWsdvG+ZWvfUzVJ4bZU8FCz3eV7vSAPdEgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACntXzdlg+/vccphU9q+bssH397jlwZjso4rfoTvGruz5w0EBCNWAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZlrJbvLfj7XDWm1SWslu8t+PtcNabU5l+x8WS6Z7y92PUAdyqAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAO45CN6uTfL/YXFTpY5CN6uTfL/YXFToXMdrHD6tT0H3fX35/bSmrWO3jfMrXvqZq0rWO3jfMrXvqZqk8NsqeChZ7vK93pAHuiQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABT2r5uywff3uOUwqe1fN2WD7+9xy4Mx2UcVv0J3jV3Z84aCAhGrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMy1kt3lvx9rhrTapLWS3eW/H2uGtNqcy/Y+LJdM95e7HqAO5VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHcchG9XJvl/sLip0schG9XJvl/sLip0LmO1jh9Wp6D7vr78/tpTVrHbxvmVr31M1aVrHbxvmVr31M1SeG2VPBQs93le70gD3RIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADuOQjerk3y/2FxU6WOQjerk3y/2FxU6FzHaxw+rU9B9319+f20pq1jt43zK176matK1jt43zK176mapPDbKngoWe7yvd6QB7okAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAU9q+bssH397jlMKntXzdlg+/vccuDMdlHFb9Cd41d2fOGggIRqwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADMtZLd5b8fa4a02qS1kt3lvx9rhrTanMv2PiyXTPeXux6gDuVQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB3HIRvVyb5f7C4qdLHIRvVyb5f7C4qdC5jtY4fVqeg+76+/P7aU1ax28b5la99TNWlax28b5la99TNUnhtlTwULPd5Xu9IA90SAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKe1fN2WD7+9xymFT2r5uywff3uOXBmOyjit+hO8au7PnDQQEI1YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmWslu8t+PtcNabVJayW7y34+1w1ptTmX7HxZLpnvL3Y9QB3KoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7jkI3q5N8v8AYXFTpY5CN6uTfL/YXFToXMdrHD6tT0H3fX35/bSmrWO3jfMrXvqZq0rWO3jfMrXvqZqk8NsqeChZ7vK93pAHuiQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABT2r5uywff3uOUwqe1fN2WD7+9xy4Mx2UcVv0J3jV3Z84aCAhGrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMy1kt3lvx9rhrTapLWS3eW/H2uGtNqcy/Y+LJdM95e7HqAO5VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHcchG9XJvl/sLip0schG9XJvl/sLip0LmO1jh9Wp6D7vr78/tpTVrHbxvmVr31M1aVrHbxvmVr31M1SeG2VPBQs93le70gD3RIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADuOQjerk3y/2FxU6WOQjerk3y/wBhcVOhcx2scPq1PQfd9ffn9tKatY7eN8yte+pmrStY7eN8yte+pmqTw2yp4KFnu8r3ekAe6JAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFPavm7LB9/e45TCp7V83ZYPv73HLgzHZRxW/QneNXdnzhoICEasAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAzLWS3eW/H2uGtNqktZLd5b8fa4a02pzL9j4sl0z3l7seoA7lUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAdxyEb1cm+X+wuKnSxyEb1cm+X+wuKnQuY7WOH1anoPu+vvz+2lNWsdvG+ZWvfUzVpWsdvG+ZWvfUzVJ4bZU8FCz3eV7vSAPdEgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACntXzdlg+/vccphU9q+bssH397jlwZjso4rfoTvGruz5w0EBCNWAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZlrJbvLfj7XDWm1SWslu8t+PtcNabU5l+x8WS6Z7y92PUAdyqAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAO45CN6uTfL/YXFTpY5CN6uTfL/YXFToXMdrHD6tT0H3fX35/bSmrWO3jfMrXvqZq0rWO3jfMrXvqZqk8NsqeChZ7vK93pAHuiQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABT2r5uywff3uOUwqe1fN2WD7+9xy4Mx2UcVv0J3jV3Z84aCAhGrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMy1kt3lvx9rhrTapLWS3eW/H2uGtNqcy/Y+LJdM95e7HqAO5VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHcchG9XJvl/sLip0schG9XJvl/sLip0LmO1jh9Wp6D7vr78/tpTVrHbxvmVr31M1aVrHbxvmVr31M1SeG2VPBQs93le70gD3RIAAAAAAAAAAAAAAAAAAAAAAPuZRojpPm+ycvyHH36Kuq55GaaP807I+t1WW8jGm2K2eXs4HAxP/nxMTs/yRU8qr1unpqh32MrxmI57VqqY4Tq+PQzkbXl/IJiKoicw0jtUT202MNNX1zVHufewPIXoxa2TisyzTETHZTXRRTP+mZ+t41Y6zHWlbWiWaXOmiI4zHprTsKjwvJHoHYiOdlFy/MdtzFXfdFUQ+rheT/QrDbPJ6NZdVs/8lrynFteU5jb6olIW9B8bP5q6Y+M+iRxYtOiWitP5OjOS0+rAWv+L+40Z0bjojR/KY9WDt/0fj+JU/pe8aC3+u9HwlG4serRbRir8rRzJ59eCt/0eC9oXohep2V6MZP66cHbpn6Yh9/iVP6XydBcR1XY+Eo/FXYrkw0ExG3n6PWKe7u3KOGqHx8byLaFYjb5GjMMJ3WJ27P88VP3GY2p6Yly3NCcwp/LVTPjP0TSN6x3ILl1e34FpDirPm8th6bnumlzuZchekdnbOBzPLcVTHZXNduqfZsmPretOMs1fzI69ovmlrnm1r4TE+utk47LNOTDTnL6ZquZDev0R+dhq6bu32UzNX1OUxuCxmBveRxuEv4a7H5l63NFX0S96blNf5Z1om/g8Rh9tRNPGJh4AH7cwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADuOQjerk3y/wBhcVOljkI3q5N8v9hcVOhcx2scPq1PQfd9ffn9tKatY7eN8yte+pmrStY7eN8yte+pmqTw2yp4KFnu8r3ekAe6JAAAAAAAAAAAAAAAf1aoru3KbduiquuqdlNNMbZmfNEA/kaHopyQ6WZ1FF7F2aMpw1XTz8V/aTHotx0/5tjVtFuR7RPKOZdx1u5m+Ijp52J6Le30UR0bPRVtct3GWrfXrn2LDgNGMwxmqeRyae2rm+XT8k65Nk2bZzf8hlWXYrG3O2LNqaop9cx0R7Wh6P8AIjpNjqabma4nCZVRPXTM+VuR7KZ5v+pRGFw+HwtimxhbFqxapjZTbt0RTTHqiHlcFzMa5/LGpb8HoThLfPiKprn4R9fmy/JORLRTB82vMb+NzKuOuKq/JUT7Ken/AFO5ybRjR7J4p+5mS4HC1U9VdFmOf/mnpn6X1xx13rlf5pWbC5Xg8LsbUR7dXP8AHpAHk7wAAAAAAAAAAAB4cVhsNi7M2cVh7V+3PXRcoiqmfZLzD6+TETGqXF53yX6E5rzqq8mt4S5P5+Eqm1s/dj4v1OFzzkGonnV5Jn1Ufo2sZa2/66f+Lbh70Yq7R0VIjFZBl2K/PajX2xzT8tSTtI+TfTHI+dXicou4ixT/AN7Cfjadnn6OmI9cQ5KYmJmJiYmOiYlbz4Okuh+jekVFUZtlOHvXJ/71NPMux+/Tsn2dTst5lP8APHwVfG6DUzrnC3NXsq+sfRHw2zSjkKuxVVd0bzamunb/AGGN6Jj1V0x0+2I9bK9JdGc90cxHkc5y2/hds7Ka5jbbr/w1R0T9KQt4i3d/LKnY7Jsbgee9bmI7emPjD44D2RYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADuOQjerk3y/wBhcVOljkI3q5N8v9hcVOhcx2scPq1PQfd9ffn9tKatY7eN8yte+pmrStY7eN8yte+pmqTw2yp4KFnu8r3ekAe6JAAAAAAAAAAAftNNVVUU0xNVUzsiIjpmQfjzYPC4nGYmjDYTD3cRfuTsot2qJqqqn0RHTLSNBOR7O868njM7mrKcDOyebVT+PuR6KZ/J9dX0S3XRTRTIdGML5HJ8vt2apjZXen4125/iqnp9nV6HFfx1Fvmp55WrKtE8XjdVd38FHt6Z4R9fmxfQvkTzXHxRitI8T9zbE9Pwe3sqvTHpn8mn659DZNFdDdHNGbcRlOWWrd7ZsqxFfx7tX709MeqNkeh0AiruJuXemeZoeXZDgsviJtUa6u2eef7eGoAc6YAAAAAAAAAAAAAAAAAAAAAAAAHixWHw+Lw9eHxVi1fs1xsrt3KIqpqj0xPRLyj6+TETGqWX6YcjGj2ac/EZLcryjFT082mOfZqn/DPTT7J2R5mKaY6EaR6K3J+6mBqnD7dlOKs/HtVfvdnqnZKu38Xbdu9aqtXbdNy3XGyqmqNsVR5ph2Wcdct8088KxmWieCxmuq3HIq7Y6PGPpqRGKL075GsnzaLmM0fqoyrGT0+S2f8AT1z6o6aPZ0ehhelGjWd6NY34LnOAu4aqZnmV7Ntu56aao6J/97UrZxNu9+WednWZ5Fi8tnXdp10/qjo/t4vkAOhDgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACntXzdlg+/vccphU9q+bssH397jlwZjso4rfoTvGruz5w0EBCNWAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZlrJbvLfj7XDWm1SWslu8t+PtcNabU5l+x8WS6Z7y92PUAdyqAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAO45CN6uTfL/YXFTpY5CN6uTfL/YXFToXMdrHD6tT0H3fX35/bSmrWO3jfMrXvqZq0rWO3jfMrXvqZqk8NsqeChZ7vK93pAHuiQAAAAAAAAftNM1VRTTEzVM7IiI6Za9ya8juKzDyeZ6VU3MJhJ2VUYOJ5t25H7f6Eejr9Tzu3qLUa6pd2X5biMwu/Z2KdfbPVHGXBaFaG57pbjPI5XhfxNM7LuJufFtW/XPbPojbKiOT7k3yLRK3Rfptxjsz2fGxd6mNtM/sR+bH1+l1uXYLCZdgrWCwGGtYbDWqebRbt082mmPU9hC4jGV3eaOaGpZPozhsv1XK/wAdztnojhHr08ABxrKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPVzXLsDmuBuYHMcJZxWGuRsqt3aedE+n0T6XtD7E6ueH5qpiqJpqjXEsB5ReRnFYLymY6Kc/F4eNtVWCqnbdoj9ifz49HX62QXbddq5Vbu0VUV0TNNVNUbJiY7JhbrieUXk4yXS+1ViObGCzSI+Ji7dP5Xorj86PT1x5+xJYfHzH4bnxUXOdD6Lmu7guaf09U8Ozh0cErD7emGiudaK5jODzfCzb2zPkr1PTbux56av5dcdsPiJamqKo1wzq7Zrs1zbuRqmOqQB9eYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVPavm7LB9/e45cGY7KOK36E7xq7s+cNBAQjVgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADuOQjerk3y/2FxU6WOQjerk3y/2FxU6FzHaxw+rU9B9319+f20pq1jt43zK176matK1jt43zK176mapPDbKngoWe7yvd6QB7okAAAAAAe9keUZjnmZW8uyrCXMVibk9FFEdUeeZ6oj0z0Po6EaJ5tpdm0YHLLWyinZN/EVx+Ls0+eZ8/mjrlT2gmh+U6IZVGEy63z71cROIxNcfHvVenzR5o7PXtlyYnFU2Y1RzyseRaO3szq5dX4bcdM9vsj69EfJznJhyX5dovTbzHMvJ4/ONm2K9m23YnzURPXP7U9Pm2duighLlyq5Vyqpaxg8FYwVqLVinVEf5z9oA83UAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA9DPcoy7PMtu5dmuEt4rDXI6aK46p88T1xMeeOlOfKfyYZjotXczDL/KY7J9u3ymzbcseiuI7P2o6PPsU2/KqaaqZpqpiqmY2TExtiYdFjE12Z5ujsQub5Hh80o1Vxqqjoqjp/vHs+CIRtXK3yS1WZvZ5opYmq10138BRHTT56rcdsfs9nZ5oxWeidkp21epu08qlkmZZZiMuvfZXo4T1TwAHqjwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABT2r5uywff3uOUwqe1fN2WD7+9xy4Mx2UcVv0J3jV3Z84aCAhGrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMy1kt3lvx9rhrTapLWS3eW/H2uGtNqcy/Y+LJdM95e7HqAO5VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHcchG9XJvl/sLip0schG9XJvl/sLip0LmO1jh9Wp6D7vr78/tpTVrHbxvmVr31M1aVrHbxvmVr31M1SeG2VPBQs93le70gD3RIAAAA6rk50JzLTLNfIYaJsYK1MTicVVTtptx5o89U9kP65NdCcfplnHkLXOs4CzMTisTs6KI/Rjz1T2R7VSZBk+X5FlVnLMrw9NjDWY2U0x1zPbVM9sz2y4cXi4tRyaenyWzR3RyrMKvt73Nbj/ALcPZ2z4R7PFoxkWWaOZRayvKsPFmxbjpn865V21VT2zP/vofUBCTMzOuWrW7dNumKKI1RHRAA+P2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMi5Y+S6nNYu5/o5Ypox8ba8RhaI2RiPPVT5q/R2+vr10etq7Vaq5VLhzDL7GYWZs3o1x84nthENdNVFdVFdM01UzsmJjZMT5n4ojln5M6M7tXc/yGxFGaURzr9iiNkYmPPH7fv9aeKqaqappqpmmqJ2TExsmJT9i/Tep1wx3NspvZZf8As7nPE9E9Ux9e2H4A9kUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKe1fN2WD7+9xymFT2r5uywff3uOXBmOyjit+hO8au7PnDQQEI1YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmWslu8t+PtcNabVJayW7y34+1w1ptTmX7HxZLpnvL3Y9QB3KoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7jkI3q5N8v9hcVOljkI3q5N8v9hcVOhcx2scPq1PQfd9ffn9tKatY7eN8yte+pmrStY7eN8yte+pmqTw2yp4KFnu8r3ekAe6JAAHScn2iOYaYZ5TgMJE27FGyrE4iY202qP5zPZHb6omXz9FshzHSTO7GU5Za59+7PTVP5NuntqqnsiP/AH0qu0I0Yy/RPIbWV4CnbMfGvXpjZVer7ap/lHZDjxeJizTqjplZdHchqzK7y7nNbp6fbPZHq9vRrJMu0eyezlWV2Is4e1H71dXbVVPbM+d9IEFMzM65a7bt026YoojVEdEAD4/YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAx7lv5NozC3e0myGxsxtEc/F4aiP7aO2umP0o7Y7fX17CPW1dqtVcqlwZjl1nMLE2b0c3VPXE9sIgGycu3J3GCru6U5HY2YaurnY2xRH9lM/wDcpj9Ge2Oyenq6sbWCzdpu08qljGZZdey+/Nm7HCe2O2AB6uAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAU9q+bssH397jlMKntXzdlg+/vccuDMdlHFb9Cd41d2fOGggIRqwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADMtZLd5b8fa4a02qS1kt3lvx9rhrTanMv2PiyXTPeXux6gDuVQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB3HIRvVyb5f7C4qdLHIRvVyb5f7C4qdC5jtY4fVqeg+76+/P7aU1ax28b5la99TNWlax28b5la99TNUnhtlTwULPd5Xu9IA90SPJhrF7E4i3hsParu3rtUUW6KI2zVVM7IiI87xt31etB/IWadLs0s/jbtMxgLdUfk0z0Tc9c9UejbPbDxv3os0cqUllOWXMyxMWaOjrnsjt/wA63ZckmhFnQ/Ivx9NFea4qIqxVyOnm+a3TPmj656fNs7YFerrmuqaqulteFwtrCWabNqNVMAD8OgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/F23bvWq7V2im5brpmmqmqNsVRPXEx5kwcsegtzRLOvhODoqqyjGVTNirr8lV1zbmfR2eePVKonzdJclwOkGSYnKcxt8+xfo2TPbRPZVHmmJ6XThsRNmvX1daEz3J6M0w/J6K4/LPpwn+6Mh9bS7Icbo1n+JyfH0/jLNXxa4jouUT+TXHomP6dj5KwRMVRrhjFy3XarmiuNUxzSAPr8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACntXzdlg+/vccphU9q+bssH397jlwZjso4rfoTvGruz5w0EBCNWAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZlrJbvLfj7XDWm1SWslu8t+PtcNabU5l+x8WS6Z7y92PUAdyqAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAO45CN6uTfL/YXFTpY5CN6uTfL/YXFToXMdrHD6tT0H3fX35/bSmrWO3jfMrXvqZq0rWO3jfMrXvqZqk8NsqeChZ7vK93pAebA4XEY7G2cHhLVV3EX64t26KeuqqZ2RD3RURNU6oddyRaHV6XaTU279NUZbhNl3F1R+dG3ooifPV7olVFq3RatUWrVFNFuimKaaaY2RTEdURDnuTnRexolovh8rt82rET+MxV2P+5dmOn2R1R6IdIr+Lv/AG1fN0Q2XR3KIy3CxFUfjq56vp4eesAcqfAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZ9y26FRpRo/ONwVqJzbA0zVZ2R03aOuq3/OPT65TDPROyVvpv5fdDfuHnv3dwNrZl+Y1zNcUx0Wr3XMeqrpmPb6Erl+I/wDXV4M/0yybXH361Hsq9J9J8GYAJVnQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAp7V83ZYPv73HKYVO6vc7eTLCei/e45cGY7LxW/QreNXdnzhoQCEasAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAzLWS3eW/H2uGtNqktZLd5b8fa4a02pzL9j4sl0z3l7seoA7lUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAdxyEb1cm+X+wuKnSxyEb1cm+X+wuKnQuY7WOH1anoPu+vvz+2lNWsdvG+ZWvfUzVpWsdvG+ZWvfUzVJ4bZU8FCz3eV7vSNq1btEvKX7uluNtfEt7bOCiqOurqrrj1fkx66vMynRPJcTpFpFgsmwnRcxNyKZq2bYop66qp9URM+xYGTZdhcpyrDZZgbcW8NhrcW7dPojtn0z1zPnc2Pv8inkR0z5JzQ/KvvOInFXI/DR0e2r+3Tx1PbAQrUwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB8rSzJMJpHo9jMnxkfi8Rb2RVs2zRV101R6YnZL6o+xMxOuH4uW6btE0VxrieaUWZ3luLyfN8VleOt8zEYa5NuuOzbHbHonrj0S9NuuslopFzDWdLMHb+Pa5tjG7I66Z6KK59U/F9tPmYUsdi7F2iKmIZxl1WXYuqxPR0x7Yno+nEAeyMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFMautXO5N7cfo4u7H1xP80zqS1baudyeVx+jj7sf6aJ/m4cw2Pituhk6sy92fRpoCDawAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAzLWS3eW/H2uGtNqktZLd5b8fa4a02pzL9j4sl0z3l7seoA7lUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAdxyEb1cm+X+wuKnSxyEb1cm+X+wuKnQuY7WOH1anoPu+vvz+2lNWsdvG+ZWvfUzVpWsdvG+ZWvfU4bRrKcRnuf4LKML/AGuKvRbidm3mx21eqI2z7Elh5iLNMz2KLnVFVzNLtFMa5mqYj4tq1bNF/g2XYjSjFW9l3FbbGF2x1W4n41XtqjZ+7PnbI9bK8Dh8ty3DZfhKOZYw1qm1bp81NMbIeygr12btc1S1zK8BTgMLRYp6un2z1gDySAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD1c2wGGzTK8TluMo5+HxNqq1cp9Exs+lHulOTYrR/SDG5Pi4/G4a7NPO2bOfT101R6JiYn2rMYprMaOc/D4LSfD2/jW5+DYqYj82ds0VT6p2x7Yd+AvcivkT0Sp+mOW/eMJ94pj8VHl1/Dp+LCwE2yoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUPqxXudoZmNjb00ZhVV7Jt0f0lPDd9Vu9zsuz3D/AKF6zX/miuP9rjx0a7MrNojXyc0ojtifLX6NoAQLXwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADuOQjerk3y/wBhcVOljkI3q5N8v9hcVOhcx2scPq1PQfd9ffn9tKatY7eN8yte+p0OrNo7Fy/jdJ8RRti3/wBNhdsfnTG2ur6Nke2XP6xdNVfKTFFFM1VVYO1FMRG2ZnbU3fQLI6dHNEcuyiIjylm1E3pjtuVfGrn6Zn2bHreu8jC00x1o/LMB94z+/eqjmtzM+M9HrPg+6AimhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD5+kmVYfPMhxuUYqPxWKs1W5nZt5sz1VR6YnZPsfQH2JmJ1w/FdFNymaKo1xPMinM8Ffy7MsTl+Ko5l/DXarVyPNVTOyfc9ZqOsdkP3O0vtZxZo2WMztbapjq8rRsir6Y5s+vay5ZbNz7SiKu1hWZYOrBYquxP8s/Lq+QA9HEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAANm1XL8U5rnmG29Nyxar2f4aqo/3MZadq2YnyPKBdszPRiMDcoiPTFVFXuplz4uNdmpN6OXPs8zsz7dXxiY9VIgK62oAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmWslu8t+PtcNabVJayW7y34+1w1ptTmX7HxZLpnvL3Y9QB3KoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7jkI3q5N8v9hcVOljkI3q5N8v8AYXFToXMdrHD6tT0H3fX35/bSyLPsk+7WsRgvKUc6xgsFbxd3bHR8SZ5v+qaWuvkYDKrdrSbM85qj8biLdnD0+iiiJn65r+p9dy3bnL5MdkLDl+D+7zdrnprqmfSPl5gDxSIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADhOXTJIznk9xldFHOv4CYxdvo6dlP5f+map9kJbW5ftW79muzdoiu3cpmmumeqYmNkwjbSvKbmR6SZhlFzbtwt+q3TM/nU7fiz7Y2T7UvltzXTNDNtOMFybtvExHTGqeMdHy8nzAEmoYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7LkVxfwPlOya5M7Kblyu1Pp59FVMfXMONfR0Yxv3O0kyzMOdzYw2LtXZn0U1xM+5+LlPKomHVgb32OJt3P01RPwlZwCsN7AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZlrJbvLfj7XDWm1SWslu8t+PtcNabU5l+x8WS6Z7y92PUAdyqAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAO45CN6uTfL/YXFTpY5CN6uTfL/YXFToXMdrHD6tT0H3fX35/bS/H6/H6j1yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAE66yuUxg9MMLmtFOyjMMNsqnZ13LfxZ/0zQopl+sllfwzQazmNNO2vAYqmqZ81FfxZ/wBU0OvBV8i9Ht5le0owv3jLLnbT+KPDp+WtOACfY2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsvRLHRmei2VZht2ziMHauT65pjb9e19RwPIHmEY7k0wNuaudXhLlzD1eyqao/wBNVLvlZu08muaW85ff+8YS3d7aYn5ADzdgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADMtZLd5b8fa4a02qS1kt3lvx9rhrTanMv2PiyXTPeXux6gDuVQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB3HIRvVyb5f7C4qdLHIRvVyb5f7C4qdC5jtY4fVqeg+76+/P7aX4/X4/UeuQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+Jp5l33X0MzfLop51V7CXIoj9uI20/XEPtj9UzyZiYed23F23Vbq6JiY+KIB9PSvA/czSfNMuiNlOGxd21THoiuYj6nzFnidca2A3KJt1zRPTHMAPr8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAANx1Xcy+JnWUVVdU28Tbp+mmqfqobcl/kCzL7n8pODt1Vc2jG2rmGqn1xzo/1UwqBBY+jk3tfa13RDE/bZbTT+mZj19QBxLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAzLWS3eW/H2uGtNqktZLd5b8fa4a02pzL9j4sl0z3l7seoA7lUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAdxyEb1cm+X+wuKnSxyEb1cm+X+wuKnQuY7WOH1anoPu+vvz+2l+P1+P1HrkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlrl3wPwLlNzKYjZRiabd+n20RE/6oqcK1rWewvk9LctxkRsi9geZ65prqn/dDJVjw1XKtUz7GIZ7Z+xzG9T/ALpn48/qAPdEgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPcyTH3cqznBZnZ2+Uwt+i9T6Zpqidn1LOwt+1icNaxNmqK7V2iK6Ko7aZjbEolVTyIZt91uTfLZqq513CRVhbno5k/F/0TSjMyo10xUvmg2K5N65h5641x4c0+fydsAiGkgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMy1kt3lvx9rhrTapLWS3eW/H2uGtNqcy/Y+LJdM95e7HqAO5VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHach96zh+VHJ7l+7btUbb1POrqimNs2a4iNs+eZiPaqpHmgNn4RpzkVnsqzGxt9XlKdqxEPmUfjifY07QauZwlyjVzRVr+MR9H4/QRq7gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMV1pcPtweQ4uI6aLl63M+uKJjhlhSh9Z21FWhmXX+2jMaafpt1z/tTwnsDOuzDINLqOTmlc9sRPyiPQAdisgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADatWDOIoxWbZFcr/tKacVZj0x8Wv30fQxV0fJpnX3v6cZXmVVfNs03ot357PJ1/Fqn2RO32PDEW/tLU0pXJMZ9zx9u7PRr1TwnmlXgCuNwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZlrJbvLfj7XDWm1SWslu8t+PtcNabU5l+x8WS6Z7y92PUAdyqAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOq5JKIr5ScipmNuzFRP0RM/yVqlDkYp53Kdkkf/eqn6LdUqvQ2ZbSODUNB4/+Hcn/AHekACOXUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABl2svG3QDDT5syt/Z3E4qQ1lY/+X1j0Zhb4Lib07l+x8WS6ZbynuwAO1VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFcclmdfd/QPK8fXXzr0Wos35menn0fFmZ9ezb7XTsI1Y8+8njMx0cvV7Kb1PwrDxM/nRsprj1zHNn92W7q7ibf2d2YbbkOO++4C3cmefVqnjHN8+nxAHOmAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADsORerm8p+ST/wDdrj6bdSr0l8kVUUcpWRTM7P8AqYj6YmFaIbMtpHBqGg8//CuR/u9IAEcuoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADMNZSf/l9Z9OYW+CtN6j9ZednJ/hvTmNv7O4nBO5fsfFkumW8p7sADtVQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB9bQ7Obmj+lGX5xb2/8ATX4qriOuqjqqj20zMe1Y1i7bv2Ld+zXFdu5TFdFUdUxMbYlEam+QHSCM50GtYG7c52Kyyr4PXEz0zb67c+rZ8X91GZja10xXHUvehGP5F2vC1T+bnjjHT8Y8miAIhpQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADMtZLd5b8fa4a02qS1kt3lvx9rhrTanMv2PiyXTPeXux6gDuVQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB93k8veQ08yG7M7IjMbETPom5ESsJFmR34wudYHFVTsizibdyZ9VUStNEZlH4qZaToLXrs3qeyY+cT9ABGL4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAynWcuRGhGAtdtWZU1eyLdz+sJ2bxrSX4pyzI8Lt6a7125s/w00x/uYOnsBGqzDINL6+VmlcdkR5a/UAdisgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADueRDSP739OsNTeuc3CY/8A6W9tnoiap+JV7KtnT5plwz9iZidsTsmH4uURXTNM9bpweJrwt+i9R00zrW8OU5KdI40n0KwWOuXOfi7UeQxXT0+Up6JmfXGyr2urVqumaKppnqbthr9GItU3aOiqNcAD8vYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmWslu8t+PtcNabVJayW7y34+1w1ptTmX7HxZLpnvL3Y9QB3KoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALR0fxXw7IMvxu3b8Iwtq7t8/Ooif5ouVlyPY34fya5Jd27Zt4fyE+jydU0e6mEbmVP4KZXrQW7qxF232xE/Cf7utAQ7SwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAE/a0GK5+k2U4Lb/ZYObuz/HXMf7GQtA1gMbGL5TMZbpnbGFs2rET+7zp+uqWfrHhaeTZphiWf3ftcyvVf7tXw5vQAe6HAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAaTyAaUfcPS37l4m5zcFmmy1O2eim7H5E+3bNPtjzKWRDRVVRVFVNU01RO2JidkxKtOSzSanSrQ7CZhXXE4u3HkMXHmuUxG2fbGyr2onMbOqYuQ0fQrM+VRVgq55456eHXHx5/GXVAItfgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAozVox3wjQjFYKqdtWFxtWyPNTVTTMfXzk5te1Ycy8jpHmeVVVbKcVhqbtP8Ait1bNn0Vz9DkxtPKsz7Fj0UxH2OZ0a+irXHxjm+epQICAbEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+VpdmP3I0WzTM9uyrDYW5co/xRTPNj6dj7Ea51Q/Fy5Fuia6uiI1pO05x33S0yzjHc7nU3sbdmif2edMU/VsfGJ6Z2yLRTHJiIYDduTduVVz0zOv4gD68wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABoHIbpb97ellOExV3m5dmMxZvbZ6KK/zK/pnZPon0M/H4uURcpmmet1YLF3MHfpv2+mmf8AI8VvjguRHS375tE6LGKu87McviLN/bPTXTs+JX7YjZPpiXeq3com3VNM9TcsHireLsU37fRVGv8AzgAPw6QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA6vkizOMp5RcnxNVXNt3L/kK9vVsuRNHT6pqifY5R/Vuuq3cpuUVTTXTMTTMdcTD8108qmaZ63vhr84e9Rdp6aZifhK3R8zRXNKc60by7Nadn/VYai5VEdlUx8aPZO2H01YmJidUt7t103KIrp6J5wB8fsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZxrE5nGB5PLmEirZcx+It2YiOvmxPPnhiPa0dPms1m3wnSXL8noq20YPDzcriP07k9U/u00/S6sHRy70eznQOk2K+7Zbcnrq/DHjzT8tbIwFgYwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA6Xk20ovaJaVYfM6edVhqvxWKtx+fanr9sdEx6YVpg8TYxmEs4vC3abti9RFy3XTO2KqZjbEx7ETNx1dNM9sTojmN3pjbcwFVU9nXVb99Ue30I7H2OVT9pHTC76H5x9hd+53Z/DV0eyezx8+LbgEM04AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmWslu8t+PtcNabVJayW7y34+1w1ptTmX7HxZLpnvL3Y9QB3KoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAozVtzqMdodfyi5Vtu5dfnmxt/7dzbVH+rntTTFyAZ19yuUCxhrlfNsZjbqw1W2ejnflUT69sbP3lOoHG2+Rdn287YdFcZ95y6iJ6aPw/Do+WoAcayAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPyqYppmqqYiIjbMz2I706zic/0vzPN+dM0YjEVTa2/+OPi0f6YhSvLJnX3D5Pcyv0V82/iKPgtnp2Tzq+idnpinnT7EoJbLbfNNfgznTnGa67eFjq/FPlHr8QBKKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPNgcViMFjLOMwl2qziLFcXLddPXTVE7Yl4QfYmYnXCuOTbSzDaX6NWswt82jFUfi8XZifyLkR7p64/wD1Lp0k8mWl2I0P0lt46OdXg7uy3i7Ufn0beuP2o649sdqsMFisPjcHZxmEvUXrF6iLlu5TO2KqZjbEwgMXh/sa+bolsWjmcxmWG1Vz/qU80+32+Pm8wDkWIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmWslu8t+PtcNabVJayW7y34+1w1ptTmX7HxZLpnvL3Y9QB3KoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8uEv3cLirWKw9c0XrNdNy3VHXTVE7Yn6Vj6LZtaz3RzAZvZ2RTirFNyYj82r86n2Ttj2IzbzqzaQ03suxujV+v8ZYq+E4eJnroq2RXEeqrZP70uDMLXKt8qOpcdDMf9hi5sVTzVx846Plr+TZgEI1QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB62Z43D5dl2Jx+Lr5ljDWqrtyrzU0xtl9iNb5VVFMTM9DB9ZjPvhWfYLR+zXtt4K35a9ET/3K+qJ9VOyf3mQvoaRZpfzvPcbm2J/tcVequzG3bzYmein1RGyPY+esli39nbilhea42cdjLl/qmebh0R8gB6o8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAbJq+6dRg8RTonmt/Zh71W3A3Kp6KK5npt+qqemPT62Nv2mZpmKqZmJjpiY7HletRdommXfluYXcvxFN+31dMdsdcLeGccienkaT5V9y8yux92MHRHOmZ6cRbjoiv1x0RPsnt6NHV65bqt1TTU2vBY21jbFN+1OuJ/zVPAAebrAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZlrJbvLfj7XDWm1SWslu8t+PtcNabU5l+x8WS6Z7y92PUAdyqAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD7egufXNGtK8BnFE1cyzdiL1MfnW56K4+iZ9ux8QfKqYqiYl6WbtVm5TconVMTrjwW3Yu279i3fs103LVymK6KqZ2xVExtiYeRlurtpR91dGa8ixNzbi8s2Rb2z01WZ/J/wAs7Y9XNakrV23NuuaZbpl+Nox2Gov0fzR8J648JAHm7QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABkmslpH8B0fw+j2HubL2Pq8pe2T0xapnoj21bP8stXxN+1hsNdxOIuU27Nqia7ldU9FNMRtmZ9iQ+UDSK7pTpXjM3r50Wq6uZh6J/MtU9FMfzn0zLuwNnl3OVPRCqaXZl91wX2NM/iuc3h1/TxfAATjJQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHuZJmeNybNcPmeX3ps4nD1xXRVHunzxMdEx2xKr+T3S3AaYZDRmGFmLeIo2UYrD7em1X/SeuJ7fXEpEfe0G0ozHRLPbeZ4CrnU/k37MzspvUdtM/wAp7JcmKw0XqdcdMLFo9nlWWXuTXz26umOz2x69seCwR8zRjPMv0iyWxm2WXfKWL0dMT+VRV201R2TD6aBmJidUtgt3KblMV0TrieiQB8fsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmWslu8t+PtcNabVJayW7y34+1w1ptTmX7HxZLpnvL3Y9QB3KoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA6Dk80ju6LaWYPN6edNmmrmYiin8+1V0VR6+2PTEK6wt+zisNaxOHuU3bN2iK7ddM7YqpmNsTHsRK37Vy0u+GZbc0WxtzbfwkTcwk1T+Va29NPrpmfon0I3MLHKp+0jqXjQzNfsbs4O5PNVzxx7PGPnHtbCAh2mgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPUzfMMLlWV4nMsbci3hsNbm5cq9ER2enzQ+xGvmh+aqopiaqp1RDM9YvSqMtyCjRzC3NmLzCOde2T00WIn/dMbPVFSd31tL89xWkmkeMznF7YrxFe2ijbti3RHRTTHqjY+SsWGs/ZW4p62KZ5mc5ljKrv8sc0cI+vSAPdDgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOx5LNOMVobnXPq597LcRMRirET9FdP7UfXHR6YqTKsfg80y6xmGX4ijEYW/RFdu5RPRMf19HYip3nJJygYnRDMfguLqrvZNiKvx1qOmbU/8Akpjz+eO2PTscGMwn2kcunp81w0Z0inA1Rh8RP+nPRP6Z+nb2dKox4cDisNjsHaxmDvUX8Peoiu3conbTVTPVMPMhWqRMTGuAB8fQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGZayW7y34+1w1ptUlrJbvLfj7XDWm1OZfsfFkume8vdj1AHcqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA97IM1xmSZzhc1wFzmYjDXIronsnzxPomNsT6JeiPkxExql+qK6qKoqpnVMLJ0Sz3B6SaP4XOMDV+Lv0baqNu2bdcflUz6Yl9ZNHIVprTo3ns5XmF3m5ZmFURNVU9Fm71U1+iJ6p9k9il1exNibNerq6m05Fm1OZ4WLn80c1Ue36T/nQAOdNAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADBdYrTL4Ti40Sy+7+JsTFeOqpnoqr66aPVHXPp2eZpnKppfZ0Q0ZuYmmqmrMMRE28Hbntr2dNUx5qeufZHalG/du379y/euVXLtyqa666p2zVVM7ZmZ86SwGH5U/aVdXQoumOcfZW/uVqfxVfm9kdnj5cX8AJhmgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADReSDlHvaJ4mMtzKa7+TXq9sxHTVh6p66qY7Y89Ptjp66UwWKw+NwlrF4S/bv4e9TFdu5RVtpqieqYlEzvuSflFxeiGLjBYybmJya7VtuWonbVZmfz6P5x2+tH4vB/afjo6fNdNG9JpwmrDYmfwdU/p/t5KhHrZZj8HmeAs4/AYi3iMNep51u5RO2Ko/wDfY9lDTGpqFNUVRExOuJAHx9AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZlrJbvLfj7XDWm1SWslu8t+PtcNabU5l+x8WS6Z7y92PUAdyqAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACjOQTTj7t5VGj+ZXtuY4Kj8TXVPTftR0R66qeqfRsnzpze1lOYYzKsyw+Y4C/VYxWHriu3XT2T/OOyY7XhiLEXqOT1pbJc1ryzExdjnpnmmO2PrHUtUczyc6XYPTDR63j7PNt4q3soxViJ6bdf/GeuJ/nEumV6qmaZmmeltNi/bxFum7bnXTPPAA/L2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHrZpjsJlmXYjMMdeps4bD25uXK6uyI/99T2E5cumn33fzCchyq9tyvC1/jblM9GIuR2+mmOzzz0+Z74exN6vVHQiM5za3lmHm7Vz1TzRHbP0jrcjyh6VYvS7SS9md/nUWI+JhbMz0WrcdUeueufTPqc4Cw00xTERDFr9+u/cqu3J11TzyAP08gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHZ8men+ZaG43mRzsVld2rbfwsz1ftUear6p7eyYprRvPMs0hyq1meU4mm/h7nm6KqKu2mqOyY8yMn39B9Lc30RzWMbll3bbq2Rfw9c/i71PmmPP5p64+lxYrBxd/FT0rXkGktzL5ize/Fb+dPD2ez4e2wBzugumGUaX5XGLy67zL1ER5fDVzHlLU+nzx5p6p9e2HRISqmaZ1T0tVsX7d+3Fy3OumeiYAH5eoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADMtZLd5b8fa4a02qS1kt3lvx9rhrTanMv2PiyXTPeXux6gDuVQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB0GgWlWP0Rz+3mWDnn25+JiLEzspvUdseie2J7J9qrtHM5y/P8nsZrll6LuHvU7Y89M9tNUdkx2wjF2vJRp1idDc3mLvPvZViaojE2Y66f26f2o+uOjzTHDjML9rHKp6Vr0Zz+cvufYXp/wBOr/rPbw7fjxqoevluNwmY4CzjsDfov4a/RFdu5RO2Kol7CEmNTWaaoqjXHQAPj6AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAzfll5RLei+CqyrK7lNec36OiY6Yw1M/nT+15o9s9Gzb6W7dVyrk0uTG42zgrM3r06oj5+yPa+Jy7cokYGze0WyS9/1dynm42/RP9lTP/bif0pjr80dHXPRgb+rty5du13btdVy5XVNVVVU7ZqmeuZnzv5WCxZps08mGMZtml3MsRN650dUdkf50gD2RgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD3skzbMckzK1mOV4u5hcTan4tdE9nmmOqYnzT0KM5L+VDLtKabeXZl5PA5xs2RRt2W7/pome39menzbeyZX7TVVTVFVNU01RO2JidkxLnv4ai9HP0pnKM8xGV166J10z00z0T9J9q3hg/Jnyx3MLTayrS2qu9ZjZTbx8Rtrpj/AO5H50ftR0+fb1tyweJw+NwtvFYS/bv2LtPOt3LdUVU1R54mEHesV2Z1VNZyzNsNmVvl2aufrjrj/O3oeYB4pMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmWslu8t+PtcNabVJayW7y34+1w1ptTmX7HxZLpnvL3Y9QB3KoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA0Hkg5Q7+iWPjAZhVXdyW/X+Mp65sVT+fTHm88dvr66ZwuIsYvDW8Thr1F6xdpiu3coq201Uz1TEolaFyS8o+K0SxVOX5hNzEZLdq+NR11WJn86j0eent6+vrj8ZhPtPx0dPmumjWkv3TVhsTP4Oqf0/28lOj18vxmFzDBWcbgcRbxGGvUxXbuUTtiqHsIaeZqFNUVRrjoAHx9AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZ/wArHKNhNEcLVgMDNvE5zdp+Jb66bET1VV/yp7fU/du3Vcq5NLlxmMs4OzN69OqmP81R7Xk5WeUDC6IZdOGwtVu/nF+n8Ta64tR/5K483mjtn0bUx4/F4nH4y9jMZfrv4i9XNdy5XO2apntl+5ljcXmWOvY7HYi5iMTfqmu5crnbNUvXT+Hw9NmnV1sfzvOruaXuVPNRHRHrPtAHQhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB1WgWneeaH4rbgrvl8FVVtu4O7M+Tq88x+jV6Y9u1yo/NVFNcaqo5nth8Rdw1yLlqqaao64VxoLpxkel+E5+X3/J4umnbdwl2Yi5R6f2o9MfV1OnRNg8TiMHibeKwl+7Yv26udRct1TTVTPniY6m0cnnLTNPk8v0upmY6Kacfap6flKY99P0dqJxGAqp57fPDSMn0wtX9VrGfhq7eqePZ5cG4jwYHF4XHYS3i8HiLWIw92OdRct1RVTVHomHnRy7RMVRrgAfH0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmWslu8t+PtcNabVJayW7y34+1w1ptTmX7HxZLpnvL3Y9QB3KoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7Pk05QMz0Nxvk452Kyu5VtvYWaur9qjzVfVPb2TFM6NZ7lekWVW8yynE037FfRPZVRV201R2THmRm+3odpTnGimZxjspxE0bdkXbNXTbux5qo/n1x2OLE4OLv4qeaVqyHSa5l8xZvfit/OOHs9nwWIOS5PNPcn0xwf/AE1XwbMKKdt7B11fGp9NM/nU+n6djrULXRVRPJqjnaph8TaxNuLtmrXTPWAPw9wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeLFYixhMNcxOKvW7Fi1TNVdy5VFNNMR2zM9TBOVPldv5j5XKNFrlzD4OdtN3GdNNy76KO2mn09c+jt97Niu9OqlF5pm+Hy21y708/VHXP8Ana6nlY5VrGSeWybR25bxGZxtpu4joqt4efNHZVX9Udu3qT5i8RfxeJuYnFXrl6/dqmq5crqmqqqZ65mZ63iE5YsU2adVLI82zjEZnd5d2dUR0R1R/f2gD3RQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADotDNM8+0TxXlcqxc+Rqnbcw1341q5647J9MbJb7oHyq6P6S+TwuKrjK8xq6PI3q/iVz+xX1T6p2T60wDmv4W3e555pTuVaQ4vLZimieVR+mejw7P85lviYdAuVXSDRvyeExdU5pltOyPI3qvj24/Yr649U7Y9TddDdPdGtKqaaMux0W8VMdOFv7KLseqOqr92ZRF7CXLXPPPDSsr0iweYxFNNXJr/TPT4dvn7HUgOVPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMy1kt3lvx9rhrTapLWS3eW/H2uGtNqcy/Y+LJdM95e7HqAO5VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHnwOLxWAxlrGYLEXMPiLVXOt3LdU01Uz6JhvHJnyw4bH+SyvSqq3hcXOymjGxHNtXJ/b/Qn09XqYAPG9YovRqqSmV5victucqzPNPTE9E/52repmKqYqpmJiY2xMdr9S7yecp+eaK+Twd6ZzHK4nZ8HuVfGtx+xV2eqdserrUJofpbkeleC+EZRjKa66Yibtiv4t21/ip/nG2PShL+Frs9PPHa1TKdIMLmUaqZ5Nf6Z6fDt/zmfeAcydAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfzcrotW6rlyumiimJmqqqdkREdsyD+nwdM9Lcl0Ty/wCF5tiebVVE+SsUdN27Pmpj+c9EOA5Q+WbA5f5TL9F6beOxUbaasXV02aJ/Z/Tn09XrYTnOaZhnOYXMwzTF3cXibk/GuXJ2z6o7Ij0R0JDD4Gqvnr5oU3OdLbOFibWF/HX29UfXw5vb1Ol5ROUHOtML8271XwTLaattvB26vi+ia5/On6o7IhxwJiiimiNVMczM8Tir2KuTdvVcqqesAfp4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD9oqqoriuiqaaqZ2xMTsmJfgDSdCuWDSLJOZhs0n7sYKno2Xqtl6mPRX2/vbfXDatEOULRbSbmW8FmFNjF1f+lxP4u5t80dlX7sykwcd7BW7nPHNKzZbpVjcFqpqnl09k9PhPT8da3xK+iHKhpXo7zLMYz7oYOno8hi5mvZH7NX5UfTs9DYtEuWDRbOaaLWYXJyfFT0TRiJ225n0XI6Nn+LYjLuCu2+fVrhe8u0pwGM1UzVyKuyr0no8p9jRh48Pes4izTesXaLtquNtNdFUVU1R54mOt5HKscTr54AHx9AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZlrJbvLfj7XDWm1SWslu8t+PtcNabU5l+x8WS6Z7y92PUAdyqAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2ctx2My3G28bl+KvYXEW520XLVU01R7YesExrfaappnXE6pbZoLy210+Tweltjn09UY3D0dPrrojr9dP0NnyjM8vzfA0Y3LMZZxeHr6rlqrbHqnzT6J6UWPo5Bnmb5BjYxmT4+/g73bNuroqjzVUz0VR6JhH3sBRXz0c0/Jccr0xxGH1UYqOXT2/zf38fis4YtoXy4WLkUYXSrBzZr6vheGpmaZ9NVHXHrjb6oa3k2b5XnOEjF5Vj8PjLM/nWq4q2eiY64n0Si7ti5an8UNBwGbYTH067Feuezon4f5D3gHikgAAAAAAAAAAAAAAAAAAAAAAAAAAcTphyn6K6ORXZqxkZhjKej4PhJiuYnzVVfk0/Tt9DE9NeVXSbSLn4eze+5eBq6PIYaqYqqj9qvrn2bI9Dqs4O5d59WqFfzLSXA4DXTyuVV2R6z0R5+xtenXKZo5otFeHm990Mxp6PguHqiebP7dXVT9c+hgunHKFpFpZVVaxmJ+DYGZ204Sxtpo9HO7ap9fR5ohyIlrGEt2ufplnWa6SYzMNdMzyaOyPWevy9gA6lfAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfW0e0kz7R+95XJ80xOE6ds0UVbaKp9NM/Fn2w1PRfl1xFvm2dJMqpvU9U4jBzzavbRM7Jn1THqYsPG5h7dz80JPA5xjcDsbkxHZ0x8JVvo5p/oln3NpwOc4em9V/2L8+SubfNEVbNvs2uoRA6LR3TbSnIObTlmc4m3ap6rNyrylv8Ay1bYj2OC5lv6J+K34PTmejFW/Gn6T9VejCMg5d8VRTTbz3JLd7z3sJc5k/5KtsTPth3+Rcq2hOa82n7qfALs/mYyjyez97pp+tx14W7R0wtOE0hy7Fc1F2Insnm8/R3A8OExOHxdim/hcRav2qvya7VcVUz7YeZzpmJiY1wAPj6AAAAAAAAAAAAAAAAAAAAAAAAzLWS3eW/H2uGtNqktZLd5b8fa4a02pzL9j4sm0z3l7seoA7lTAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHt5TmeYZTjKcZlmNv4S/T1V2a5pn1Ts649D1B8mNfNL9U1VUTFVM6pa/opy45rhYosaQ4C3mFuOib9jZbu+uY/Jq9nNatotyg6KaRcyjA5pbtYir/wBPiPxdzb5oieir92ZSUOO7gbVfPHMs+A0ux+G1U3J5dPt6fj9da3xI2jmnulmQc2nAZziJs09Vi9PlbezzRFW3Z7NjSdHeXfZFNvSDJdvnvYKr/ZVP+5wXMBdp/Lzrhg9McBf5ruuifbzx8Y9YhuA47IuUzQrN+bTazq1hrs/9vFxNmY9G2r4s+yZddZu271um7ZuUXLdUbaaqZ2xPqlyVUVUc1Ualkw+KsYmOVZriqPZOt/YD8OgAAAAAAAAAAAAAAHy870iyLJaZqzXNsHg52bebcuxFU+qnrn2Q4PPeW3RXBRVRltjG5ncj8maaPJW59tXT/petFm5X+WHBis0weE21yI9mvn+HS1B6uZ5jgMswtWKzHG4fCWKeu5euRRT9Mp00i5Z9LMy51vL/AINlNmeryNPPubPTVV74iGf5lmOYZniJxOY43EYy9P5965Nc/TLtt5dXP551KvjdN8Nb1xh6Jqntnmj6+SgdKeWzR7L4rs5LYvZrfjbEV7PJ2Yn1z8afZHT52RaX8oulWkvPtYvHzhsJV0ThsLtt25jzT07avbMuRHfawlq30RzqbmGkWPx2umuvVT2RzR9Z8ZAHSgwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHt5ZmWY5Ze8vl2PxWDu/p2LtVE/VLscn5W9N8v5tNeZWsdbj8zFWYq/wBUbKvrcGPxXaor/NGt14fHYnDbG5NPCZbdk/L1Pxac30fifPcwt7/bVH+52GV8sOg+NiPK47EYGufzcRh6vfRzo+tMI5a8BZq6OZO4fS/MrPNVVFXGPpqWNlulWjWZbIwOfZbfqnqopxNPO/y7dr7ETExtidsSiF72XZxm+WzE5dmmOwez/wAF+qj3S8Kst/TUmbGndXRds/CfSY9VoiTcFylac4TZ5LSPFVbP/LTTd44l9zBctWmtjZ5WrLsX3uG2bf8AJNLxnLrsdEwk7Wm2Aq/NTVHhH1UsMCwvLzm1MR8JyDBXZ7fJ3qqPftfRw/L5Zn+30YuU+mjGxV76IeU4G/HU7qNK8qq/9mrwq+jbBkeH5d9HqtnwjJs0t/4PJ1e+qHuW+XDQ+r8rC5xR/isUfyrl+Jwl6P5XTTpDllXRehqAzi3y0aE1flXcfR/iw39Jeenlh0EmNs5jiKfROFuf0fPu139MvaM7y6f/AH0/GGgDgPwwaCfrO/8Awlz+h+GDQT9Z3/4S5/R8+73f0z8H3+NZf/Xp/wCUO/HAfhg0E/Wd/wDhLn9D8MGgn6zv/wAJc/ofd7v6Z+B/Gsv/AK9P/KHfjgPwwaCfrO//AAlz+h+GDQT9Z3/4S5/Q+73f0z8D+NZf/Xp/5Q78cB+GDQT9Z3/4S5/Q/DBoJ+s7/wDCXP6H3e7+mfgfxrL/AOvT/wAod+OA/DBoJ+s7/wDCXP6H4YNBP1nf/hLn9D7vd/TPwP41l/8AXp/5Q78cB+GDQT9Z3/4S5/Q/DBoJ+s7/APCXP6H3e7+mfgfxrL/69P8Ayh344D8MGgn6zv8A8Jc/ofhg0E/Wd/8AhLn9D7vd/TPwP41l/wDXp/5Q9HWS3eW/H2uGtNraeWnT/RjSbQ+jLsoxt29iYxdFyaarFdEc2IqiemY9MMWTGBoqotaqo1My0sxFrEY/l2qoqjVHPE6+0AditAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD3crzbNcrueUy3MsZg6tu3bYvVUbfol6Q+TET0v1TXVRPKpnVLvsn5XdN8v2U3Mws4+iOqnFWYq/1U7Kp+l1mW8vWJp2U5lo7ZueerD4iaNn7tUT72KjwqwtmrppS+H0hzKxzUXp8efz1qOwHLholfiIxOGzPC1dvOtU1Ux7aatv1PvYHlS0ExeyKM/tWqp7L1m5b2e2adn1pTHhVl1qejWlrWmuYUfmimrwn0lYuG0s0XxMRNjSPKLm3sjGW9v0bX0cPj8DiNnwfG4a7t/Qu01e6UUjznLY6qndRp3dj81mJ8dXpK3xEVNddP5NdVPql5IxWJjojEXo9Vcvz/DP93y/u9408jrsf9v8A8rZfxcuW7VPOuXKaI89U7IRPVfvVflXrk+uqX8TMzO2Z2n8M/wB3y/u+Tp52WP8At/8AlZuIz3I8Pt+EZzl1rZ+niqKffL5WN0+0Lwe3y2kuW1bP/Fei7wbUjD9xltPXU5rmnWIn8lqI4zM/RTuO5Y9BsPt8ljcVi9n/AIcLVHFzXP5ly85VRtjLchxuI8037tNr3c5gQ9acBZjp50fe0xzK5+WYp4R9dbVc15ctJ8RE04DA5dgqZ6qppquVx7ZnZ9Tjs4070vzbbGN0gx00VddFqvyVE/u0bIc2Peixbo6KUPiM4x2J5rt2qY46o+Ecz9qqqqqmqqZqqmdszM9MvwHsjQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH//2Q==';
// Sync logo en panel móvil
const _logo2=document.getElementById('logo2');
if(_logo2) _logo2.src=document.getElementById('logo').src;
syncSl(); updateUI();

// ── MOBILE: ajustar padding-top del .app para quedar debajo del header fijo ──
function fixMobileOffset(){
  if(window.innerWidth>860){
    document.documentElement.style.removeProperty('--mob-offset');
    return;
  }
  const navrow=document.querySelector('.navrow');
  const mobKpi=document.querySelector('.mob-kpi');
  if(!navrow||!mobKpi) return;
  const offset=navrow.offsetHeight+mobKpi.offsetHeight;
  document.documentElement.style.setProperty('--mob-offset',offset+'px');
}
// Copiar logo al panel móvil
(function(){const l2=document.getElementById('logo2'),l=document.getElementById('logo');if(l2&&l)l2.src=l.src||'';})();
fixMobileOffset();
window.addEventListener('resize',fixMobileOffset);
// Re-check después de render por si la altura del mob-kpi cambia
setTimeout(fixMobileOffset,150);
