import { ROLES } from '../consts/roles';

const DEMO_DATA_KEY = 'lm_cantori_demo_dataset_v1';
const CASE_META_KEY = 'lm_cantori_case_meta_v1';
const DOC_VISIBILITY_KEY = 'lm_cantori_doc_visibility_v1';
export const CANTORI_DEMO_TOKEN_PREFIX = 'cantori-demo-token-';

export const isCantoriDemoToken = (token) =>
  typeof token === 'string' && token.startsWith(CANTORI_DEMO_TOKEN_PREFIX);

export const CASE_REQUIREMENT_TEMPLATES = {
  despidos: {
    label: 'Despidos / Reclamo Laboral',
    items: [
      'DNI (anverso y reverso)',
      'Recibos de sueldo (últimos 12 meses)',
      'Telegramas laborales enviados y recibidos',
      'Mensajes, mails o comunicaciones del empleador',
      'Liquidación final (si fue entregada)',
    ],
  },
  transito: {
    label: 'Accidente de Tránsito',
    items: [
      'DNI (anverso y reverso)',
      'Licencia de conducir vigente',
      'Denuncia administrativa en tu seguro',
      'Póliza de seguro del vehículo',
      'Constancia de atención médica / historia clínica',
      'Presupuesto de reparación del vehículo',
      'Datos y DNI de acompañantes / testigos',
    ],
  },
  art: {
    label: 'Accidente Laboral / ART',
    items: [
      'DNI (anverso y reverso)',
      'Últimos 12 recibos de sueldo',
      'CUIT del empleador y nombre de la ART',
      'Constancia de denuncia ante la ART',
      'Descripción detallada de las tareas habituales',
      'Estudios médicos e informes de Junta Médica',
    ],
  },
  amparo: {
    label: 'Amparo de Salud',
    items: [
      'DNI del titular / beneficiario',
      'Credencial de obra social o prepaga',
      'Orden médica actualizada con diagnóstico',
      'Negativa por escrito o intimación previa',
      'Resumen de historia clínica',
    ],
  },
  sucesion: {
    label: 'Sucesión',
    items: [
      'DNI de todos los herederos',
      'Partida de defunción del causante',
      'Partidas de nacimiento / matrimonio',
      'Escrituras de inmuebles o títulos de automotores',
    ],
  },
  usucapion: {
    label: 'Prescripción Adquisitiva',
    items: [
      'DNI del poseedor',
      'Plano de mensura visado',
      'Boletas de impuestos y servicios históricos',
      'Comprobantes de mejoras en el inmueble',
      'Listado de testigos de posesión',
    ],
  },
};

const safeReadJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const safeWriteJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors in private browsing.
  }
};

const todayPlus = (daysOffset) => {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const buildSeedMeta = () => ({
  'cantori-case-1': {
    isExtrajudicial: false,
    cuij: '21-02948172-4',
    medicalExpert: '',
    nextHearing: {
      date: todayPlus(5),
      time: '10:30',
      location: 'Juzgado Federal N° 2 — Rosario',
      notes: 'Control de cumplimiento de medida cautelar.',
    },
    timeline: [
      {
        id: 'tl-101',
        date: todayPlus(-12),
        text: 'Se presentó escrito de Amparo de Salud con medida cautelar urgente.',
        author: 'Pablo Cantori',
        clientVisible: true,
      },
      {
        id: 'tl-102',
        date: todayPlus(-5),
        text: 'Medida cautelar concedida. Oficio diligenciado a la obra social.',
        author: 'Joaquín Méndez',
        clientVisible: true,
      },
      {
        id: 'tl-103',
        date: todayPlus(-1),
        text: 'Nota interna: coordinar con Joaquín seguimiento telefónico si no entregan medicación el viernes.',
        author: 'Pablo Cantori',
        clientVisible: false,
      },
    ],
    checklist: {
      templateKey: 'amparo',
      items: CASE_REQUIREMENT_TEMPLATES.amparo.items.map((label, i) => ({
        id: `chk-1-${i}`,
        label,
        checked: i < 4,
      })),
    },
  },
  'cantori-case-2': {
    isExtrajudicial: false,
    cuij: '21-04118290-1',
    medicalExpert: '',
    nextHearing: {
      date: todayPlus(14),
      time: '09:00',
      location: 'Juzgado Civil y Comercial — Cañada de Gómez',
      notes: 'Audiencia de inspección ocular del inmueble.',
    },
    timeline: [
      {
        id: 'tl-201',
        date: todayPlus(-20),
        text: 'Derivado en firma conjunta con Gonzalo Pereyra.',
        author: 'Pablo Cantori',
        clientVisible: false,
      },
      {
        id: 'tl-202',
        date: todayPlus(-7),
        text: 'Plano de mensura agregado al expediente y cédulas libradas.',
        author: 'Gonzalo Pereyra',
        clientVisible: true,
      },
    ],
    checklist: {
      templateKey: 'usucapion',
      items: CASE_REQUIREMENT_TEMPLATES.usucapion.items.map((label, i) => ({
        id: `chk-2-${i}`,
        label,
        checked: i < 3,
      })),
    },
  },
  'cantori-case-3': {
    isExtrajudicial: true,
    cuij: '',
    medicalExpert: '',
    nextHearing: {
      date: '',
      time: '',
      location: '',
      notes: '',
    },
    timeline: [
      {
        id: 'tl-301',
        date: todayPlus(-4),
        text: 'Reclamo extrajudicial ingresado ante la compañía aseguradora. Esperando oferta.',
        author: 'Pablo Cantori',
        clientVisible: true,
      },
    ],
    checklist: {
      templateKey: 'transito',
      items: CASE_REQUIREMENT_TEMPLATES.transito.items.map((label, i) => ({
        id: `chk-3-${i}`,
        label,
        checked: i < 4,
      })),
    },
  },
  'cantori-case-4': {
    isExtrajudicial: false,
    cuij: '21-05519033-8',
    medicalExpert: 'Dr. Ricardo Martínez (Médico Legista — Junta Médica)',
    nextHearing: {
      date: todayPlus(1),
      time: '11:00',
      location: 'Comisión Médica N° 7 — Rosario (Bv. Oroño 1200)',
      notes: 'Asistir con DNI original y estudios médicos impresos.',
    },
    timeline: [
      {
        id: 'tl-401',
        date: todayPlus(-15),
        text: 'Inicio de trámite ante Comisión Médica por accidente in itinere.',
        author: 'Pablo Cantori',
        clientVisible: true,
      },
      {
        id: 'tl-402',
        date: todayPlus(-3),
        text: 'Designado Dr. Ricardo Martínez como médico legista de parte para la Junta Médica.',
        author: 'Pablo Cantori',
        clientVisible: false,
      },
    ],
    checklist: {
      templateKey: 'art',
      items: CASE_REQUIREMENT_TEMPLATES.art.items.map((label, i) => ({
        id: `chk-4-${i}`,
        label,
        checked: i < 5,
      })),
    },
  },
  'cantori-case-5': {
    isExtrajudicial: false,
    cuij: '21-01839201-7',
    medicalExpert: '',
    nextHearing: {
      date: todayPlus(9),
      time: '09:30',
      location: 'Tribunales Provinciales — Balcarce 1651, Puerta Principal',
      notes: 'Declaración de testigos y ratificación de herederos. Llevar DNI.',
    },
    timeline: [
      {
        id: 'tl-501',
        date: todayPlus(-28),
        text: 'Demanda sucesoria presentada y publicada en edictos.',
        author: 'Pablo Cantori',
        clientVisible: true,
      },
      {
        id: 'tl-502',
        date: todayPlus(-10),
        text: 'Prueba informativa diligenciada al Registro de la Propiedad.',
        author: 'Pablo Cantori',
        clientVisible: true,
      },
      {
        id: 'tl-503',
        date: todayPlus(-2),
        text: 'Oficio respondido. Fijada audiencia de testigos para la próxima semana.',
        author: 'Pablo Cantori',
        clientVisible: true,
      },
    ],
    checklist: {
      templateKey: 'sucesion',
      items: CASE_REQUIREMENT_TEMPLATES.sucesion.items.map((label) => ({
        id: `chk-5-${label.slice(0, 6)}`,
        label,
        checked: true,
      })),
    },
  },
});

const buildSeedVisibility = () => ({
  'cantori-doc-1': true,
  'cantori-doc-2': false, // Solo interno del estudio
  'cantori-doc-3': true,
  'cantori-doc-4': true,
  'cantori-doc-5': false, // Solo interno del estudio
});

const buildSeedDataset = () => {
  const pabloSchedule = JSON.stringify({
    days: [1, 2, 3, 4],
    slots: ['14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'],
  });
  const joaquinSchedule = JSON.stringify({
    days: [1, 3, 5],
    slots: ['09:00', '10:00', '11:00', '12:00'],
  });
  const gonzaloSchedule = JSON.stringify({
    days: [2, 4],
    slots: ['10:00', '11:30', '14:00', '15:30'],
  });

  const users = [
    {
      id: 'cantori-admin-1',
      name: 'Pablo Cantori',
      dni: '31456789',
      email: 'pablo@estudiocantori.com.ar',
      role: ROLES.ADMIN,
      phone: '5493415551100',
      address: 'Córdoba 1450, Piso 4, Rosario',
      barNumber: 'T° 48 F° 215',
      specialties: ['Civil', 'Laboral', 'Comercial', 'Seguridad Social'],
      schedule: pabloSchedule,
      active: true,
    },
    {
      id: 'cantori-law-1',
      name: 'Joaquín Méndez',
      dni: '34222111',
      email: 'joaquin@estudiocantori.com.ar',
      role: ROLES.ABOGADO,
      phone: '5493415552200',
      barNumber: 'T° 52 F° 104',
      specialties: ['Civil', 'Consumidor'],
      schedule: joaquinSchedule,
      active: true,
    },
    {
      id: 'cantori-law-2',
      name: 'Gonzalo Pereyra',
      dni: '33888777',
      email: 'gonzalo@estudiocantori.com.ar',
      role: ROLES.ABOGADO,
      phone: '5493415553300',
      barNumber: 'T° 51 F° 88',
      specialties: ['Civil', 'Contractual', 'Societario'],
      schedule: gonzaloSchedule,
      active: true,
    },
    {
      id: 'cantori-cli-1',
      name: 'Laura Gómez',
      dni: '29555444',
      email: 'laura.gomez@gmail.com',
      role: ROLES.CLIENTE,
      phone: '5493415552481',
      address: 'Bv. Oroño 845, Piso 3, Rosario',
      active: true,
    },
    {
      id: 'cantori-cli-2',
      name: 'Carlos Ramírez',
      dni: '27111222',
      email: 'carlos.ramirez@gmail.com',
      role: ROLES.CLIENTE,
      phone: '5493415558910',
      address: 'Av. Pellegrini 1420, Rosario',
      active: true,
    },
  ];

  const cases = [
    {
      id: 'cantori-case-1',
      caseNumber: 'EXP-2026-C01',
      title: 'Amparo de Salud — Cobertura medicación',
      area: 'Civil, Consumidor',
      status: 'EnTramite',
      startDate: todayPlus(-15),
      lastUpdate: `${todayPlus(-1)}T16:30:00`,
      description: 'Acción de amparo con medida cautelar por cobertura integral de medicación.',
      notes: 'Caso compartido en firma conjunta con Joaquín Méndez.',
      clientId: 'cantori-cli-2',
      lawyerIds: ['cantori-admin-1', 'cantori-law-1'],
    },
    {
      id: 'cantori-case-2',
      caseNumber: 'EXP-2026-C02',
      title: 'Prescripción Adquisitiva — Cañada de Gómez',
      area: 'Civil, Contractual',
      status: 'EnTramite',
      startDate: todayPlus(-25),
      lastUpdate: `${todayPlus(-7)}T11:20:00`,
      description: 'Juicio de usucapión veinteañal de inmueble urbano.',
      notes: 'Trabajado junto a Gonzalo Pereyra.',
      clientId: 'cantori-cli-2',
      lawyerIds: ['cantori-admin-1', 'cantori-law-2'],
    },
    {
      id: 'cantori-case-3',
      caseNumber: 'EXT-2026-003',
      title: 'Accidente de Tránsito — Reclamo aseguradora',
      area: 'Civil',
      status: 'Iniciado',
      startDate: todayPlus(-6),
      lastUpdate: `${todayPlus(-4)}T18:00:00`,
      description: 'Reclamo extrajudicial por choque en Av. Pellegrini y Balcarce.',
      notes: 'Falta recibir presupuesto final del taller para cerrar acuerdo.',
      clientId: 'cantori-cli-1',
      lawyerIds: ['cantori-admin-1'],
    },
    {
      id: 'cantori-case-4',
      caseNumber: 'EXP-2026-C04',
      title: 'Accidente In Itinere c/ Prevención ART',
      area: 'Laboral, Seguridad Social',
      status: 'EnTramite',
      startDate: todayPlus(-18),
      lastUpdate: `${todayPlus(-3)}T14:45:00`,
      description: 'Determinación de incapacidad laboral ante Comisión Médica.',
      notes: 'Coordinado con el Dr. Ricardo Martínez (médico legista).',
      clientId: 'cantori-cli-2',
      lawyerIds: ['cantori-admin-1', 'cantori-law-1'],
    },
    {
      id: 'cantori-case-5',
      caseNumber: 'EXP-2026-C05',
      title: 'Sucesión — Gómez, Alberto',
      area: 'Familia, Civil',
      status: 'EnTramite',
      startDate: todayPlus(-30),
      lastUpdate: `${todayPlus(-2)}T15:10:00`,
      description: 'Sucesión ab intestato con dos bienes registrables.',
      notes: 'Próxima audiencia de testigos confirmada.',
      clientId: 'cantori-cli-1',
      lawyerIds: ['cantori-admin-1'],
    },
  ];

  const appointments = [
    {
      id: 'cantori-app-1',
      title: 'Audiencia presencial — Junta Médica',
      reason: 'Junta Médica ART (llevar DNI y estudios)',
      date: todayPlus(1),
      time: '11:00',
      endTime: '12:00',
      status: 'Confirmado',
      area: 'Laboral',
      location: 'Comisión Médica N° 7 — Bv. Oroño 1200',
      notes: 'Asiste el Dr. Ricardo Martínez.',
      clientId: 'cantori-cli-2',
      lawyerId: 'cantori-admin-1',
      caseId: 'cantori-case-4',
    },
    {
      id: 'cantori-app-2',
      title: 'Solicitud de turno',
      reason: 'Traer presupuesto del taller por choque',
      date: todayPlus(2),
      time: '15:00',
      endTime: '15:30',
      status: 'Iniciado',
      area: 'Civil',
      location: 'Estudio Cantori — Córdoba 1450',
      notes: '',
      clientId: 'cantori-cli-1',
      lawyerId: 'cantori-admin-1',
      caseId: 'cantori-case-3',
    },
    {
      id: 'cantori-app-3',
      title: 'Audiencia de testigos — Sucesión',
      reason: 'Declaración de testigos en Tribunales',
      date: todayPlus(9),
      time: '09:30',
      endTime: '10:30',
      status: 'Confirmado',
      area: 'Familia',
      location: 'Tribunales Provinciales — Balcarce 1651',
      notes: 'Nos encontramos 09:15 en la puerta principal.',
      clientId: 'cantori-cli-1',
      lawyerId: 'cantori-admin-1',
      caseId: 'cantori-case-5',
    },
  ];

  const documentsByCase = {
    'cantori-case-1': [
      {
        id: 'cantori-doc-1',
        caseId: 'cantori-case-1',
        fileName: 'Resolucion_Medida_Cautelar.pdf',
        type: 'Expediente',
        uploadDate: todayPlus(-5),
        sizeBytes: 342100,
        generatedByAi: false,
        approved: true,
      },
      {
        id: 'cantori-doc-2',
        caseId: 'cantori-case-1',
        fileName: 'Estrategia_Interna_Amparo.pdf',
        type: 'Escrito',
        uploadDate: todayPlus(-11),
        sizeBytes: 189400,
        generatedByAi: false,
        approved: true,
      },
    ],
    'cantori-case-3': [
      {
        id: 'cantori-doc-3',
        caseId: 'cantori-case-3',
        fileName: 'Denuncia_Administrativa_Seguro.pdf',
        type: 'Prueba',
        uploadDate: todayPlus(-4),
        sizeBytes: 512000,
        generatedByAi: false,
        approved: true,
      },
    ],
    'cantori-case-5': [
      {
        id: 'cantori-doc-4',
        caseId: 'cantori-case-5',
        fileName: 'Resumen_IA_Sucesion_Gomez.pdf',
        type: 'Generado',
        uploadDate: todayPlus(-2),
        sizeBytes: 128000,
        generatedByAi: true,
        approved: true,
      },
      {
        id: 'cantori-doc-5',
        caseId: 'cantori-case-5',
        fileName: 'Poder_General_Para_Juicios_Interno.pdf',
        type: 'Contrato',
        uploadDate: todayPlus(-25),
        sizeBytes: 245000,
        generatedByAi: false,
        approved: true,
      },
    ],
  };

  return { users, cases, appointments, documentsByCase };
};

export const ensureCantoriDemoSeeded = () => {
  if (!localStorage.getItem(DEMO_DATA_KEY)) {
    safeWriteJson(DEMO_DATA_KEY, buildSeedDataset());
  }
  if (!localStorage.getItem(CASE_META_KEY)) {
    safeWriteJson(CASE_META_KEY, buildSeedMeta());
  }
  if (!localStorage.getItem(DOC_VISIBILITY_KEY)) {
    safeWriteJson(DOC_VISIBILITY_KEY, buildSeedVisibility());
  }
};

export const resetCantoriDemoData = () => {
  safeWriteJson(DEMO_DATA_KEY, buildSeedDataset());
  safeWriteJson(CASE_META_KEY, buildSeedMeta());
  safeWriteJson(DOC_VISIBILITY_KEY, buildSeedVisibility());
};

export const getDemoDataset = () => {
  ensureCantoriDemoSeeded();
  return safeReadJson(DEMO_DATA_KEY, buildSeedDataset());
};

export const saveDemoDataset = (dataset) => {
  safeWriteJson(DEMO_DATA_KEY, dataset);
};

export const getDemoPersonas = () => {
  const { users } = getDemoDataset();
  return [
    {
      key: 'admin',
      label: 'Pablo Cantori',
      badge: 'Titular / Admin',
      description: 'Ve los 5 casos, asigna colegas y gestiona todo.',
      user: users.find((u) => u.id === 'cantori-admin-1'),
    },
    {
      key: 'lawyer',
      label: 'Joaquín Méndez',
      badge: 'Colega Asociado',
      description: 'Ve solo los casos compartidos con él.',
      user: users.find((u) => u.id === 'cantori-law-1'),
    },
    {
      key: 'client',
      label: 'Laura Gómez',
      badge: 'Cliente (Asado del domingo)',
      description: 'Ve sus casos en tiempo real y solo PDFs autorizados.',
      user: users.find((u) => u.id === 'cantori-cli-1'),
    },
  ];
};

// --- Extended Case Metadata (Extrajudicial, CUIJ, Legista, Próxima audiencia, Bitácora, Checklist) ---

const DEFAULT_CASE_META = {
  isExtrajudicial: false,
  cuij: '',
  medicalExpert: '',
  nextHearing: { date: '', time: '', location: '', notes: '' },
  timeline: [],
  checklist: null,
};

export const getAllCaseMeta = () => {
  ensureCantoriDemoSeeded();
  return safeReadJson(CASE_META_KEY, {});
};

export const getCaseMeta = (caseId) => {
  if (!caseId) return { ...DEFAULT_CASE_META };
  const all = getAllCaseMeta();
  return { ...DEFAULT_CASE_META, ...(all[String(caseId)] ?? {}) };
};

export const saveCaseMeta = (caseId, patch) => {
  if (!caseId) return null;
  const all = getAllCaseMeta();
  const current = { ...DEFAULT_CASE_META, ...(all[String(caseId)] ?? {}) };
  const updated = { ...current, ...patch };
  all[String(caseId)] = updated;
  safeWriteJson(CASE_META_KEY, all);
  return updated;
};

export const addCaseTimelineEntry = (caseId, { text, author, clientVisible = true }) => {
  const meta = getCaseMeta(caseId);
  const entry = {
    id: `tl-${Date.now()}`,
    date: todayPlus(0),
    text: String(text ?? '').trim(),
    author: author || 'Abogado',
    clientVisible: Boolean(clientVisible),
  };
  return saveCaseMeta(caseId, {
    timeline: [entry, ...(meta.timeline ?? [])],
  });
};

export const applyChecklistTemplate = (caseId, templateKey) => {
  const tpl = CASE_REQUIREMENT_TEMPLATES[templateKey];
  if (!tpl) return getCaseMeta(caseId);
  const checklist = {
    templateKey,
    items: tpl.items.map((label, idx) => ({
      id: `chk-${Date.now()}-${idx}`,
      label,
      checked: false,
    })),
  };
  return saveCaseMeta(caseId, { checklist });
};

export const toggleChecklistItem = (caseId, itemId) => {
  const meta = getCaseMeta(caseId);
  if (!meta.checklist) return meta;
  const nextItems = meta.checklist.items.map((item) =>
    item.id === itemId ? { ...item, checked: !item.checked } : item,
  );
  return saveCaseMeta(caseId, {
    checklist: { ...meta.checklist, items: nextItems },
  });
};

// --- Document Visibility (Visible para cliente vs Solo interno) ---

export const getDocVisibility = (docId) => {
  if (!docId) return true;
  ensureCantoriDemoSeeded();
  const map = safeReadJson(DOC_VISIBILITY_KEY, {});
  return map[String(docId)] !== false;
};

export const setDocVisibility = (docId, visibleToClient) => {
  if (!docId) return;
  const map = safeReadJson(DOC_VISIBILITY_KEY, {});
  map[String(docId)] = Boolean(visibleToClient);
  safeWriteJson(DOC_VISIBILITY_KEY, map);
};

// --- WhatsApp Helpers ---

const cleanPhone = (phone = '') => String(phone).replace(/[^\d]/g, '');

export const buildChecklistWhatsAppUrl = ({ clientName, clientPhone, caseTitle, checklist }) => {
  const pending = (checklist?.items ?? []).filter((item) => !item.checked);
  const itemsToSend = pending.length > 0 ? pending : checklist?.items ?? [];
  const tplLabel = CASE_REQUIREMENT_TEMPLATES[checklist?.templateKey]?.label ?? caseTitle;
  const lines = itemsToSend.map((item) => `• ${item.label}`).join('\n');
  const message =
    `Hola ${clientName || ''}, te escribimos de Cantori Abogados.\n` +
    `Para avanzar con tu trámite (${tplLabel}), necesitamos la siguiente documentación:\n\n` +
    `${lines}\n\nPodés enviarla por acá o traerla en tu próximo turno. ¡Muchas gracias!`;

  const phone = cleanPhone(clientPhone);
  const base = phone ? `https://wa.me/${phone}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(message)}`;
};

export const buildHearingReminderWhatsAppUrl = ({
  clientName,
  clientPhone,
  lawyerName,
  date,
  time,
  location,
  isVirtual,
  meetingUrl,
  notes,
}) => {
  const placeLine = isVirtual
    ? meetingUrl
      ? `💻 Modalidad: A distancia — Link: ${meetingUrl}\n`
      : `💻 Modalidad: A distancia (Videollamada)\n`
    : location
      ? `📍 Lugar: ${location}\n`
      : '';

  const message =
    `Hola ${clientName || ''}, te recordamos tu próxima audiencia/turno con el Dr. ${lawyerName || 'Pablo Cantori'}:\n` +
    `📅 Fecha: ${date}\n` +
    `🕒 Horario: ${time} hs\n` +
    placeLine +
    (notes ? `📝 Indicaciones: ${notes}\n` : '') +
    `\n${isVirtual ? 'Por favor conectate unos minutos antes.' : 'Por favor recordá asistir con tu DNI original.'} ¡Te esperamos!`;

  const phone = cleanPhone(clientPhone);
  const base = phone ? `https://wa.me/${phone}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(message)}`;
};

export const SANTA_FE_MOVEMENT_TYPES = [
  'Decreto / Resolución SISFE',
  'Cédula electrónica',
  'Escrito presentado',
  'Oficio / Prueba informativa',
  'Pericia / Junta Médica',
  'Audiencia / Comparecencia',
  'Autos para sentencia',
  'Gestión extrajudicial',
];

const toCalendarUtcStamp = (dateStr, timeStr = '09:00') => {
  if (!dateStr) return '';
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const [hh, mm] = String(timeStr || '09:00').split(':').map((v) => Number(v) || 0);
  // Argentina is UTC-3 -> add 3 hours to get UTC
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, hh + 3, mm, 0));
  const pad2 = (n) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}${pad2(dt.getUTCMonth() + 1)}${pad2(dt.getUTCDate())}T${pad2(dt.getUTCHours())}${pad2(dt.getUTCMinutes())}00Z`;
};

export const buildGoogleCalendarUrl = ({ title, date, time = '09:00', endTime, location = '', details = '' }) => {
  if (!date) return '#';
  const start = toCalendarUtcStamp(date, time);
  let end = endTime ? toCalendarUtcStamp(date, endTime) : '';
  if (!end) {
    const [hh, mm] = String(time || '09:00').split(':').map((v) => Number(v) || 0);
    const nextHour = `${String((hh + 1) % 24).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    end = toCalendarUtcStamp(date, nextHour);
  }
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title || 'Cantori Abogados',
    dates: `${start}/${end}`,
    details: details || '',
    location: location || 'Cantori Abogados · Rosario',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

export const downloadIcsEvent = ({ uid, title, date, time = '09:00', endTime, location = '', details = '', filename = 'evento-cantori.ics' }) => {
  if (!date) return;
  const start = toCalendarUtcStamp(date, time);
  let end = endTime ? toCalendarUtcStamp(date, endTime) : '';
  if (!end) {
    const [hh, mm] = String(time || '09:00').split(':').map((v) => Number(v) || 0);
    const nextHour = `${String((hh + 1) % 24).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    end = toCalendarUtcStamp(date, nextHour);
  }
  const esc = (s) =>
    String(s ?? '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Cantori Abogados//LegalManager//ES',
    'BEGIN:VEVENT',
    `UID:${uid || Date.now()}@cantoriabogados.com.ar`,
    `DTSTAMP:${toCalendarUtcStamp(new Date().toISOString().slice(0, 10), '12:00')}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${esc(title)}`,
    `LOCATION:${esc(location)}`,
    `DESCRIPTION:${esc(details)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
