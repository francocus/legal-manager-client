export const CASE_STATUS_OPTIONS = [
  { value: 'entramite', label: 'En trámite' },
  { value: 'iniciado', label: 'Iniciado' },
  { value: 'cerrado', label: 'Cerrado' },
];

export const getDeadlineUrgency = (dateStr) => {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = String(dateStr).split('-').map(Number);
  if (!y || !m || !d) return null;
  const target = new Date(y, m - 1, d);
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);

  if (diffDays < 0) {
    return {
      level: 'critical',
      badge: `Vencido hace ${Math.abs(diffDays)} d`,
      color: '#f87171',
      bg: 'rgba(239, 68, 68, 0.16)',
      border: 'rgba(239, 68, 68, 0.4)',
    };
  }
  if (diffDays <= 2) {
    return {
      level: 'critical',
      badge: diffDays === 0 ? 'Vence hoy' : `Vence en ${diffDays} d`,
      color: '#f87171',
      bg: 'rgba(239, 68, 68, 0.16)',
      border: 'rgba(239, 68, 68, 0.4)',
    };
  }
  if (diffDays <= 7) {
    return {
      level: 'warning',
      badge: `En ${diffDays} días`,
      color: '#fbbf24',
      bg: 'rgba(245, 158, 11, 0.15)',
      border: 'rgba(245, 158, 11, 0.35)',
    };
  }
  return {
    level: 'normal',
    badge: `En ${diffDays} días`,
    color: '#93c5fd',
    bg: 'rgba(59, 130, 246, 0.12)',
    border: 'rgba(59, 130, 246, 0.28)',
  };
};

// The backend sends flat dto rows with ids only (no nested client/lawyer
// objects), so display names come from the userNames resolver map.
export const mapCase = (legalCase = {}, userNames = {}) => {
  const clientId = legalCase.clientId ?? legalCase.client?.id ?? '';
  const lawyerIds = legalCase.lawyerIds ?? (legalCase.lawyerId ? [legalCase.lawyerId] : []);
  const lawyerId = lawyerIds[0] ?? legalCase.lawyer?.id ?? '';

  return {
    id: legalCase.id,
    caseNumber: legalCase.caseNumber ?? '',
    title: legalCase.title ?? '',
    area: legalCase.area ?? '',
    // The backend serializes enums as their member name ("Cerrado"), while
    // the UI speaks lowercase everywhere (guards, selects, filters).
    status: String(legalCase.status ?? 'entramite').toLowerCase(),
    startDate: legalCase.startDate ?? '',
    lastUpdate: legalCase.lastUpdate ?? '',
    closingDate: legalCase.closingDate ?? '',
    description: legalCase.description ?? '',
    notes: legalCase.notes ?? '',
    isExtrajudicial: Boolean(legalCase.isExtrajudicial),
    cuij: legalCase.cuij ?? '',
    court: legalCase.court ?? '',
    opposingParty: legalCase.opposingParty ?? '',
    medicalExpert: legalCase.medicalExpert ?? '',
    nextHearingDate: legalCase.nextHearingDate ?? '',
    nextHearingTime: legalCase.nextHearingTime ?? '',
    nextHearingLocation: legalCase.nextHearingLocation ?? '',
    nextHearingNotes: legalCase.nextHearingNotes ?? '',
    timelineJson: legalCase.timelineJson ?? null,
    checklistJson: legalCase.checklistJson ?? null,
    criticalDeadlineDate: legalCase.criticalDeadlineDate ?? '',
    criticalDeadlineLabel: legalCase.criticalDeadlineLabel ?? '',
    clientId,
    lawyerId,
    lawyerIds,
    clientName: userNames[clientId] ?? legalCase.client?.name ?? 'Sin cliente',
    lawyerName:
      lawyerIds
        .map((id) => userNames[id])
        .filter(Boolean)
        .join(', ') ||
      legalCase.lawyer?.name ||
      'Sin abogado',
  };
};

export const getStatusClass = (status = '') => {
  const normalizedStatus = status
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '-');

  switch (normalizedStatus) {
    case 'entramite':
    case 'en-tramite':
    case 'activo':
    case 'abierto':
      return 'is-active';
    case 'iniciado':
    case 'pendiente':
      return 'is-pending';
    case 'cerrado':
    case 'realizado':
    case 'finalizado':
    case 'archivado':
      return 'is-closed';
    case 'cancelado':
    case 'canceled':
      return 'is-cancelled';
    default:
      return '';
  }
};

export const getStatusLabel = (status = '') => {
  const normalizedStatus = status
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '-');

  switch (normalizedStatus) {
    case 'entramite':
    case 'en-tramite':
    case 'activo':
    case 'abierto':
      return 'En trámite';
    case 'iniciado':
    case 'pendiente':
      return 'Iniciado';
    case 'cerrado':
      return 'Cerrado';
    case 'realizado':
    case 'finalizado':
      return 'Realizado';
    case 'archivado':
      return 'Archivado';
    case 'cancelado':
    case 'canceled':
      return 'Cancelado';
    default:
      return status;
  }
};
