import { apiRequest } from '../http/httpClient';
import { mapCase } from '../../biz/cases/Cases.data';

// The .NET contract fixes which fields each write endpoint accepts: POST /case
// and PUT /case/{id} receive a specific field set (ids travel as Guid strings,
// status and lastUpdate are computed by the backend), while status changes and
// lawyer changes are dedicated PATCH endpoints.
export const casesApi = {
  // Raw dto array for bulk loaders (DashboardDataProvider) that resolve names
  // and case numbers after every list is fetched.
  getAllRaw: async () => (await apiRequest('/case')) ?? [],

  getAll: async (userNames = {}) =>
    ((await apiRequest('/case')) ?? []).map((dto) => mapCase(dto, userNames)),

  create: (payload) =>
    apiRequest('/case', {
      method: 'POST',
      body: {
        caseNumber: payload?.caseNumber,
        title: payload?.title,
        area: payload?.area,
        startDate: payload?.startDate,
        description: payload?.description,
        notes: payload?.notes,
        clientId: payload?.clientId,
        lawyerId: payload?.lawyerId,
        isExtrajudicial: Boolean(payload?.isExtrajudicial),
        cuij: payload?.isExtrajudicial ? null : payload?.cuij || null,
        court: payload?.isExtrajudicial ? null : payload?.court || null,
        opposingParty: payload?.opposingParty || null,
        medicalExpert: payload?.medicalExpert || null,
        checklistJson: payload?.checklistJson || null,
      },
    }),

  // PUT /case/{id} accepts only display fields.
  update: (id, payload) =>
    apiRequest(`/case/${id}`, {
      method: 'PUT',
      body: {
        title: payload?.title,
        area: payload?.area,
        description: payload?.description,
        notes: payload?.notes,
        isExtrajudicial: payload?.isExtrajudicial,
        cuij: payload?.isExtrajudicial ? '' : payload?.cuij ?? '',
        court: payload?.isExtrajudicial ? '' : payload?.court ?? '',
        opposingParty: payload?.opposingParty ?? '',
        medicalExpert: payload?.medicalExpert ?? '',
      },
    }),

  updateCantoriMeta: (id, payload) =>
    apiRequest(`/case/${id}/cantori-meta`, {
      method: 'PATCH',
      body: payload,
    }),

  sendReminderEmail: (id, kind = 'hearing') =>
    apiRequest(`/case/${id}/send-reminder-email?kind=${encodeURIComponent(kind)}`, {
      method: 'POST',
    }),

  sendChecklistEmail: (id) =>
    apiRequest(`/case/${id}/send-checklist-email`, {
      method: 'POST',
    }),

  translateMovement: (id, text) =>
    apiRequest(`/case/${id}/translate-movement`, {
      method: 'POST',
      body: { text },
    }),

  setStatus: (id, status) =>
    apiRequest(`/case/${id}/status`, {
      method: 'PATCH',
      body: {
        status:
          {
            entramite: 'EnTramite',
            iniciado: 'Iniciado',
            cerrado: 'Cerrado',
            activo: 'EnTramite',
            pendiente: 'Iniciado',
          }[status] ?? status,
      },
    }),

  addLawyer: (id, lawyerId) =>
    apiRequest(`/case/${id}/lawyers/add`, { method: 'PATCH', body: { lawyerId } }),

  removeLawyer: (id, lawyerId) =>
    apiRequest(`/case/${id}/lawyers/remove`, { method: 'PATCH', body: { lawyerId } }),

  remove: (id) => apiRequest(`/case/${id}`, { method: 'DELETE' }),
};
