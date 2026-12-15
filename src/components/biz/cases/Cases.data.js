export const CASE_STATUS_OPTIONS = [
  { value: 'entramite', label: 'En trámite' },
  { value: 'iniciado', label: 'Iniciado' },
  { value: 'cerrado', label: 'Cerrado' },
];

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
