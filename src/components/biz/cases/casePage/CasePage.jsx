import { useContext, useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router';
import { AuthenticationContext } from '../../../services/auth/authentication.context';
import { useDashboardData } from '../../../services/data/dashboardData.context';
import { usePreferences } from '../../../services/preferences/preferences.context';
import { casesApi } from '../../../services/api/casesApi';
import { useToast } from '../../../shared/toast/toast.context';
import { FolderOpen } from 'lucide-react';
import { formatDate, formatDateTime } from '../../../services/utils/format';
import { ROLES } from '../../../services/consts/roles';
import {
  CASE_REQUIREMENT_TEMPLATES,
  buildChecklistWhatsAppUrl,
  buildHearingReminderWhatsAppUrl,
} from '../../../services/demo/cantoriDemoStore';
import CaseDetails from '../caseDetails/CaseDetails';
import CaseDocuments from '../caseDocuments/CaseDocuments';
import {
  getDeadlineUrgency,
  getStatusClass,
  getStatusLabel,
  CASE_STATUS_OPTIONS,
} from '../Cases.data';
import '../cases.css';

// Sub-component: dropdown + button to add a lawyer to the case.
const AddLawyerRow = ({ caseId, assignedIds, lawyers, onAdded, onError }) => {
  const available = lawyers.filter((l) => !assignedIds.includes(l.id));
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(false);

  if (available.length === 0) return null;

  const handleAdd = async () => {
    if (!selectedId) return;
    try {
      setLoading(true);
      await casesApi.addLawyer(caseId, selectedId);
      setSelectedId('');
      await onAdded?.();
    } catch (err) {
      onError?.(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <Form.Select
        value={selectedId}
        onChange={(e) => setSelectedId(e.target.value)}
        style={{ flex: '1 1 200px', minWidth: 0 }}
        aria-label="Seleccionar abogado para agregar"
      >
        <option value="">Seleccionar abogado...</option>
        {available.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </Form.Select>
      <button
        type="button"
        className="app-button app-button--primary"
        disabled={!selectedId || loading}
        onClick={handleAdd}
      >
        {loading ? 'Agregando...' : 'Agregar'}
      </button>
    </div>
  );
};

const CasePage = () => {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthenticationContext);
  const { cases, clients, lawyers, loading, refreshCases } = useDashboardData();
  const { preferences } = usePreferences();
  const { showToast } = useToast();
  const [editing, setEditing] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [typedCaseNumber, setTypedCaseNumber] = useState('');
  const [closingCase, setClosingCase] = useState(false);

  const [newMoveText, setNewMoveText] = useState('');
  const [newMoveVisible, setNewMoveVisible] = useState(true);
  const [savingMeta, setSavingMeta] = useState(false);

  const [editingHearing, setEditingHearing] = useState(false);
  const [hearingForm, setHearingForm] = useState({
    date: '',
    time: '',
    location: '',
    notes: '',
  });
  const [editingDeadline, setEditingDeadline] = useState(false);
  const [deadlineForm, setDeadlineForm] = useState({
    date: '',
    label: '',
  });

  const legalCase = cases.find((entry) => String(entry.id) === String(caseId));
  const canWrite = user?.role === ROLES.ADMIN || user?.role === ROLES.ABOGADO;
  const isClosed = legalCase?.status === 'cerrado';
  const clientRecord = clients.find((c) => c.id === legalCase?.clientId);

  const parsedTimeline = (() => {
    if (!legalCase?.timelineJson) return [];
    try {
      const list = JSON.parse(legalCase.timelineJson);
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  })();

  const visibleTimeline =
    user?.role === ROLES.CLIENTE
      ? parsedTimeline.filter((item) => item.clientVisible !== false)
      : parsedTimeline;

  const parsedChecklist = (() => {
    if (!legalCase?.checklistJson) return null;
    try {
      return JSON.parse(legalCase.checklistJson);
    } catch {
      return null;
    }
  })();

  const handleAddTimelineMove = async (e) => {
    e.preventDefault();
    const text = newMoveText.trim();
    if (!text) return;
    try {
      setSavingMeta(true);
      const nextEntry = {
        id: `tl-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        text,
        author: user?.name || 'Abogado',
        clientVisible: newMoveVisible,
      };
      await casesApi.updateCantoriMeta(legalCase.id, {
        timelineJson: JSON.stringify([nextEntry, ...parsedTimeline]),
      });
      await refreshCases();
      setNewMoveText('');
      showToast({ variant: 'success', message: 'Movimiento registrado en la bitácora.' });
    } catch (err) {
      showToast({ variant: 'danger', message: err.message || 'No se pudo registrar el movimiento.' });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleOpenHearingEdit = () => {
    setHearingForm({
      date: legalCase?.nextHearingDate || '',
      time: legalCase?.nextHearingTime || '',
      location: legalCase?.nextHearingLocation || '',
      notes: legalCase?.nextHearingNotes || '',
    });
    setEditingHearing(true);
  };

  const handleSaveHearing = async (e) => {
    e.preventDefault();
    try {
      setSavingMeta(true);
      await casesApi.updateCantoriMeta(legalCase.id, {
        nextHearingDate: hearingForm.date || null,
        clearNextHearingDate: !hearingForm.date,
        nextHearingTime: hearingForm.time || '',
        nextHearingLocation: hearingForm.location || '',
        nextHearingNotes: hearingForm.notes || '',
      });
      await refreshCases();
      setEditingHearing(false);
      showToast({ variant: 'success', message: 'Próxima audiencia actualizada.' });
    } catch (err) {
      showToast({ variant: 'danger', message: err.message || 'No se pudo guardar la audiencia.' });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleOpenDeadlineEdit = () => {
    setDeadlineForm({
      date: legalCase?.criticalDeadlineDate || '',
      label: legalCase?.criticalDeadlineLabel || '',
    });
    setEditingDeadline(true);
  };

  const handleSaveDeadline = async (e) => {
    e.preventDefault();
    try {
      setSavingMeta(true);
      await casesApi.updateCantoriMeta(legalCase.id, {
        criticalDeadlineDate: deadlineForm.date || null,
        clearCriticalDeadlineDate: !deadlineForm.date,
        criticalDeadlineLabel: deadlineForm.label || '',
      });
      await refreshCases();
      setEditingDeadline(false);
      showToast({ variant: 'success', message: 'Plazo crítico actualizado.' });
    } catch (err) {
      showToast({ variant: 'danger', message: err.message || 'No se pudo guardar el plazo.' });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleSelectChecklistTemplate = async (templateKey) => {
    if (!templateKey || !CASE_REQUIREMENT_TEMPLATES[templateKey]) return;
    try {
      setSavingMeta(true);
      const nextChecklist = {
        templateKey,
        items: CASE_REQUIREMENT_TEMPLATES[templateKey].items.map((label, idx) => ({
          id: `chk-${Date.now()}-${idx}`,
          label,
          checked: false,
        })),
      };
      await casesApi.updateCantoriMeta(legalCase.id, {
        checklistJson: JSON.stringify(nextChecklist),
      });
      await refreshCases();
      showToast({ variant: 'success', message: 'Plantilla de documentación aplicada.' });
    } catch (err) {
      showToast({ variant: 'danger', message: err.message || 'No se pudo aplicar la plantilla.' });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleToggleChecklistItem = async (itemId) => {
    if (!parsedChecklist) return;
    try {
      setSavingMeta(true);
      const nextChecklist = {
        ...parsedChecklist,
        items: parsedChecklist.items.map((it) =>
          it.id === itemId ? { ...it, checked: !it.checked } : it,
        ),
      };
      await casesApi.updateCantoriMeta(legalCase.id, {
        checklistJson: JSON.stringify(nextChecklist),
      });
      await refreshCases();
    } catch (err) {
      showToast({ variant: 'danger', message: err.message || 'No se pudo actualizar el requisito.' });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleEditCase = async (payload) => {
    await casesApi.update(payload.id, payload);
    await refreshCases();
    showToast({ variant: 'success', message: 'Expediente actualizado correctamente.' });
    setEditing(false);
  };

  const handleStatusSelect = (newStatus) => {
    if (!newStatus || newStatus === legalCase.status) return;
    if (newStatus === 'cerrado') {
      setTypedCaseNumber('');
      setShowCloseConfirm(true);
      return;
    }
    handleChangeStatus(newStatus);
  };

  const handleConfirmCloseCase = async () => {
    if (typedCaseNumber.trim() !== legalCase.caseNumber) return;
    try {
      setClosingCase(true);
      await casesApi.setStatus(legalCase.id, 'cerrado');
      await refreshCases();
      setShowCloseConfirm(false);
      showToast({ variant: 'success', message: 'Expediente cerrado definitivamente.' });
    } catch (err) {
      showToast({ variant: 'danger', message: err.message || 'No se pudo cerrar el expediente.' });
    } finally {
      setClosingCase(false);
    }
  };

  const handleChangeStatus = async (newStatus) => {
    if (!newStatus || newStatus === legalCase.status) return;
    try {
      setChangingStatus(true);
      await casesApi.setStatus(legalCase.id, newStatus);
      await refreshCases();
      showToast({ variant: 'success', message: 'Estado del expediente actualizado.' });
    } catch (err) {
      showToast({ variant: 'danger', message: err.message || 'No se pudo cambiar el estado.' });
    } finally {
      setChangingStatus(false);
    }
  };

  if (loading) {
    return (
      <section className="app-page">
        <p className="app-page__subtitle">Cargando expediente...</p>
      </section>
    );
  }

  if (!legalCase) {
    return (
      <section className="app-page">
        <Alert variant="danger">No se encontró el expediente solicitado.</Alert>
        <Link className="app-button app-button--secondary" to="/dashboard/cases">
          Volver a expedientes
        </Link>
      </section>
    );
  }

  return (
    <section className="app-page">
      <div className="app-page__header">
        <div className="app-identity">
          <span className="app-avatar">
            <FolderOpen size={24} />
          </span>
          <div>
            <p className="app-page__eyebrow">Expediente</p>
            <h2 className="app-page__title">{legalCase.caseNumber}</h2>
            <p className="app-page__subtitle">{legalCase.title}</p>
          </div>
        </div>
        <div className="app-page__toolbar">
          <span className={`cases-item__status ${getStatusClass(legalCase.status)}`}>
            {getStatusLabel(legalCase.status)}
          </span>
          <button
            type="button"
            className="app-button app-button--secondary"
            onClick={() => navigate('/dashboard/cases')}
          >
            Volver
          </button>
          {canWrite ? (
            <Form.Select
              aria-label="Cambiar estado del expediente"
              value={legalCase.status}
              disabled={changingStatus || isClosed}
              title={isClosed ? 'Un expediente cerrado no puede reabrirse' : 'Cambiar estado'}
              onChange={(e) => handleStatusSelect(e.target.value)}
              style={{ width: 'auto' }}
            >
              {CASE_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Form.Select>
          ) : null}
          {canWrite && !isClosed ? (
            <button
              type="button"
              className="app-button app-button--primary"
              onClick={() => setEditing(true)}
            >
              Editar expediente
            </button>
          ) : null}
        </div>
      </div>

      <div className="app-panel">
        <h3 className="app-panel__title">Datos generales</h3>
        <dl className="app-detail-grid">
          <div>
            <dt>Cliente</dt>
            <dd>{legalCase.clientName}</dd>
          </div>
          <div>
            <dt>Área</dt>
            <dd>{legalCase.area || '—'}</dd>
          </div>
          <div>
            <dt>Tipo de gestión</dt>
            <dd>{legalCase.isExtrajudicial ? 'Extrajudicial' : 'Judicial'}</dd>
          </div>
          {!legalCase.isExtrajudicial ? (
            <div>
              <dt>CUIJ / SISFE</dt>
              <dd style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span>{legalCase.cuij || 'Sin CUIJ cargado'}</span>
                <a
                  href="https://sisfe.justiciasantafe.gov.ar/"
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontSize: '0.8rem', color: '#7dd3fc', textDecoration: 'underline' }}
                >
                  Consultar SISFE
                </a>
              </dd>
            </div>
          ) : null}
          {legalCase.medicalExpert ? (
            <div>
              <dt>Médico legista / Perito</dt>
              <dd>{legalCase.medicalExpert}</dd>
            </div>
          ) : null}
          <div>
            <dt>Fecha de inicio</dt>
            <dd>{formatDate(legalCase.startDate, preferences.dateFormat)}</dd>
          </div>
          <div>
            <dt>Última actualización</dt>
            <dd>{formatDateTime(legalCase.lastUpdate, preferences.dateFormat)}</dd>
          </div>
          {legalCase.closingDate ? (
            <div>
              <dt>Fecha de cierre</dt>
              <dd>{formatDate(legalCase.closingDate, preferences.dateFormat)}</dd>
            </div>
          ) : null}
        </dl>
      </div>

      <div className="app-panel">
        <h3 className="app-panel__title">Abogados asignados</h3>
        {(legalCase.lawyerIds ?? []).length === 0 ? (
          <p style={{ color: 'var(--app-text-muted, #9fb8cc)', margin: '0 0 12px' }}>
            Sin abogados asignados.
          </p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 12px' }}>
            {(legalCase.lawyerIds ?? []).map((lid) => {
              const lawyer = lawyers.find((l) => l.id === lid);
              return (
                <li
                  key={lid}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <span>
                    {lawyer?.name ?? lid}
                    {lawyer?.phone ? ` • Tel: ${lawyer.phone}` : ''}
                  </span>
                  {canWrite && !isClosed && (
                    <button
                      type="button"
                      className="app-button app-button--secondary"
                      style={{ padding: '2px 10px', fontSize: '0.8rem' }}
                      disabled={(legalCase.lawyerIds ?? []).length <= 1}
                      title={
                        (legalCase.lawyerIds ?? []).length <= 1
                          ? 'No se puede quitar el único abogado responsable del expediente'
                          : 'Quitar abogado'
                      }
                      onClick={async () => {
                        try {
                          await casesApi.removeLawyer(legalCase.id, lid);
                          await refreshCases();
                          showToast({
                            variant: 'success',
                            message: 'Abogado quitado del expediente.',
                          });
                        } catch (err) {
                          showToast({
                            variant: 'danger',
                            message: err.message || 'No se pudo quitar el abogado.',
                          });
                        }
                      }}
                    >
                      Quitar
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {canWrite && !isClosed && (
          <AddLawyerRow
            caseId={legalCase.id}
            assignedIds={legalCase.lawyerIds ?? []}
            lawyers={lawyers}
            onAdded={async () => {
              await refreshCases();
              showToast({ variant: 'success', message: 'Abogado agregado al expediente.' });
            }}
            onError={(err) =>
              showToast({
                variant: 'danger',
                message: err.message || 'No se pudo agregar el abogado.',
              })
            }
          />
        )}
      </div>

      <div className="app-panel">
        <h3 className="app-panel__title">Descripción</h3>
        <p className="app-text">{legalCase.description || 'Sin descripción.'}</p>
      </div>

      {legalCase.notes ? (
        <div className="app-panel">
          <h3 className="app-panel__title">Notas</h3>
          <p className="app-text">{legalCase.notes}</p>
        </div>
      ) : null}

      {/* Plazo crítico / Vencimiento */}
      {canWrite && (
        <div className="app-panel">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              marginBottom: 12,
            }}
          >
            <h3 className="app-panel__title" style={{ margin: 0 }}>
              Plazo crítico / Vencimiento
            </h3>
            {!isClosed && !editingDeadline && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="app-button app-button--secondary"
                  onClick={handleOpenDeadlineEdit}
                >
                  {legalCase.criticalDeadlineDate ? 'Editar plazo' : 'Cargar vencimiento'}
                </button>
                {legalCase.criticalDeadlineDate && (
                  <button
                    type="button"
                    className="app-button app-button--primary"
                    onClick={async () => {
                      try {
                        await casesApi.sendReminderEmail(legalCase.id, 'deadline');
                        showToast({
                          variant: 'success',
                          message: 'Alerta de vencimiento enviada por mail al equipo.',
                        });
                      } catch (err) {
                        showToast({
                          variant: 'danger',
                          message: err.message || 'No se pudo enviar el correo.',
                        });
                      }
                    }}
                  >
                    Enviar alerta por mail
                  </button>
                )}
              </div>
            )}
          </div>

          {editingDeadline ? (
            <Form onSubmit={handleSaveDeadline} style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Form.Control
                  type="date"
                  value={deadlineForm.date}
                  onChange={(e) => setDeadlineForm((p) => ({ ...p, date: e.target.value }))}
                  style={{ flex: '1 1 160px' }}
                />
                <Form.Control
                  type="text"
                  placeholder="Descripción (ej. Vence plazo 48 hs para contestar TCL)"
                  value={deadlineForm.label}
                  onChange={(e) => setDeadlineForm((p) => ({ ...p, label: e.target.value }))}
                  style={{ flex: '2 1 260px' }}
                />
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="submit" className="app-button app-button--primary" disabled={savingMeta}>
                  {savingMeta ? 'Guardando...' : 'Guardar vencimiento'}
                </button>
                <button
                  type="button"
                  className="app-button app-button--secondary"
                  onClick={() => setEditingDeadline(false)}
                >
                  Cancelar
                </button>
              </div>
            </Form>
          ) : legalCase.criticalDeadlineDate ? (
            (() => {
              const urgency = getDeadlineUrgency(legalCase.criticalDeadlineDate);
              return (
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <span style={{ fontWeight: 600 }}>
                    {formatDate(legalCase.criticalDeadlineDate, preferences.dateFormat)}
                  </span>
                  {urgency && (
                    <span
                      style={{
                        color: urgency.color,
                        background: urgency.bg,
                        border: `1px solid ${urgency.border}`,
                        borderRadius: 999,
                        padding: '2px 10px',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                      }}
                    >
                      {urgency.badge}
                    </span>
                  )}
                  <span>
                    {legalCase.criticalDeadlineLabel || 'Vencimiento procesal / plazo crítico'}
                  </span>
                </div>
              );
            })()
          ) : (
            <p className="app-text" style={{ margin: 0, opacity: 0.78 }}>
              Sin vencimientos críticos cargados.
            </p>
          )}
        </div>
      )}

      {/* Próxima Audiencia / Hito clave */}
      {(legalCase.nextHearingDate || canWrite) && (
        <div className="app-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <h3 className="app-panel__title" style={{ margin: 0 }}>Próxima audiencia / Hito clave</h3>
            {canWrite && !isClosed && !editingHearing && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="app-button app-button--secondary"
                  onClick={handleOpenHearingEdit}
                >
                  {legalCase.nextHearingDate ? 'Editar audiencia' : 'Cargar audiencia'}
                </button>
                {legalCase.nextHearingDate && (
                  <>
                    <a
                      className="app-button app-button--primary"
                      href={buildHearingReminderWhatsAppUrl({
                        clientName: legalCase.clientName,
                        clientPhone: clientRecord?.phone,
                        lawyerName: legalCase.lawyerName,
                        date: formatDate(legalCase.nextHearingDate, preferences.dateFormat),
                        time: legalCase.nextHearingTime || '—',
                        location: legalCase.nextHearingLocation,
                        notes: legalCase.nextHearingNotes,
                      })}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Recordatorio WhatsApp
                    </a>
                    <button
                      type="button"
                      className="app-button app-button--secondary"
                      onClick={async () => {
                        try {
                          await casesApi.sendReminderEmail(legalCase.id, 'hearing');
                          showToast({
                            variant: 'success',
                            message: 'Recordatorio de audiencia enviado por mail.',
                          });
                        } catch (err) {
                          showToast({
                            variant: 'danger',
                            message: err.message || 'No se pudo enviar el correo.',
                          });
                        }
                      }}
                    >
                      Enviar por mail
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {editingHearing ? (
            <Form onSubmit={handleSaveHearing} style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Form.Control
                  type="date"
                  value={hearingForm.date}
                  onChange={(e) => setHearingForm((p) => ({ ...p, date: e.target.value }))}
                  style={{ flex: '1 1 160px' }}
                />
                <Form.Control
                  type="time"
                  value={hearingForm.time}
                  onChange={(e) => setHearingForm((p) => ({ ...p, time: e.target.value }))}
                  style={{ flex: '1 1 130px' }}
                />
              </div>
              <Form.Control
                type="text"
                placeholder="Lugar (ej. Tribunales Provinciales — Balcarce 1651)"
                value={hearingForm.location}
                onChange={(e) => setHearingForm((p) => ({ ...p, location: e.target.value }))}
              />
              <Form.Control
                type="text"
                placeholder="Indicaciones (ej. Llevar DNI original y estudios)"
                value={hearingForm.notes}
                onChange={(e) => setHearingForm((p) => ({ ...p, notes: e.target.value }))}
              />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="submit" className="app-button app-button--primary" disabled={savingMeta}>
                  {savingMeta ? 'Guardando...' : 'Guardar audiencia'}
                </button>
                <button
                  type="button"
                  className="app-button app-button--secondary"
                  onClick={() => setEditingHearing(false)}
                >
                  Cancelar
                </button>
              </div>
            </Form>
          ) : legalCase.nextHearingDate ? (
            <dl className="app-detail-grid">
              <div>
                <dt>Fecha y hora</dt>
                <dd>
                  {formatDate(legalCase.nextHearingDate, preferences.dateFormat)}
                  {legalCase.nextHearingTime ? ` · ${legalCase.nextHearingTime} hs` : ''}
                </dd>
              </div>
              <div>
                <dt>Lugar</dt>
                <dd>{legalCase.nextHearingLocation || 'A confirmar'}</dd>
              </div>
              {legalCase.nextHearingNotes && (
                <div>
                  <dt>Indicaciones</dt>
                  <dd>{legalCase.nextHearingNotes}</dd>
                </div>
              )}
            </dl>
          ) : (
            <p className="app-text">Sin audiencias próximas cargadas.</p>
          )}
        </div>
      )}

      {/* Bitácora / Historial de movimientos */}
      <div className="app-panel">
        <h3 className="app-panel__title">Bitácora de actuaciones (Historial)</h3>
        {canWrite && !isClosed && (
          <Form onSubmit={handleAddTimelineMove} style={{ display: 'grid', gap: 10, marginBottom: 16 }}>
            <Form.Control
              as="textarea"
              rows={2}
              placeholder="Registrar movimiento o próximo paso (ej. Oficio diligenciado / Prueba informativa enviada)..."
              value={newMoveText}
              onChange={(e) => setNewMoveText(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <Form.Check
                type="checkbox"
                id="timeline-visible-client"
                label="Visible para el cliente"
                checked={newMoveVisible}
                onChange={(e) => setNewMoveVisible(e.target.checked)}
              />
              <button
                type="submit"
                className="app-button app-button--primary"
                disabled={!newMoveText.trim() || savingMeta}
              >
                {savingMeta ? 'Guardando...' : 'Registrar movimiento'}
              </button>
            </div>
          </Form>
        )}
        {visibleTimeline.length === 0 ? (
          <p className="app-text">Todavía no hay actuaciones registradas en este expediente.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
            {visibleTimeline.map((item) => (
              <li
                key={item.id}
                style={{
                  padding: '10px 14px',
                  borderRadius: 12,
                  border: '1px solid rgba(120, 160, 210, 0.2)',
                  background: 'rgba(255, 255, 255, 0.03)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: '0.78rem', color: '#9aa7b6', fontWeight: 700 }}>
                    {formatDate(item.date, preferences.dateFormat)} · {item.author}
                  </span>
                  {canWrite && (
                    <span
                      className="case-docs__tag"
                      style={{
                        background: item.clientVisible === false ? 'rgba(245, 158, 11, 0.16)' : 'rgba(52, 211, 153, 0.16)',
                        borderColor: item.clientVisible === false ? 'rgba(245, 158, 11, 0.45)' : 'rgba(52, 211, 153, 0.45)',
                      }}
                    >
                      {item.clientVisible === false ? 'Solo interno' : 'Visible cliente'}
                    </span>
                  )}
                </div>
                <p className="app-text" style={{ margin: 0 }}>{item.text}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Checklist de documentación requerida por tipo de caso */}
      {canWrite && (
        <div className="app-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <h3 className="app-panel__title" style={{ margin: 0 }}>Checklist de documentación requerida</h3>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <Form.Select
                aria-label="Seleccionar plantilla de requisitos"
                value={parsedChecklist?.templateKey || ''}
                disabled={savingMeta || isClosed}
                onChange={(e) => handleSelectChecklistTemplate(e.target.value)}
                style={{ width: 'auto', minWidth: 200 }}
              >
                <option value="">Elegir plantilla de caso...</option>
                {Object.entries(CASE_REQUIREMENT_TEMPLATES).map(([key, tpl]) => (
                  <option key={key} value={key}>
                    {tpl.label}
                  </option>
                ))}
              </Form.Select>
              {parsedChecklist?.items?.length > 0 && (
                <a
                  className="app-button app-button--primary"
                  href={buildChecklistWhatsAppUrl({
                    clientName: legalCase.clientName,
                    clientPhone: clientRecord?.phone,
                    caseTitle: legalCase.title,
                    checklist: parsedChecklist,
                  })}
                  target="_blank"
                  rel="noreferrer"
                >
                  Enviar requisitos por WhatsApp
                </a>
              )}
            </div>
          </div>

          {!parsedChecklist?.items?.length ? (
            <p className="app-text">
              Elegí una plantilla (Tránsito, ART, Amparo, Sucesión o Usucapión) para tildar los requisitos que ya entregó el cliente.
            </p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
              {parsedChecklist.items.map((item) => (
                <li key={item.id}>
                  <Form.Check
                    type="checkbox"
                    id={`chk-${item.id}`}
                    label={item.label}
                    checked={Boolean(item.checked)}
                    disabled={savingMeta || isClosed}
                    onChange={() => handleToggleChecklistItem(item.id)}
                    style={{
                      textDecoration: item.checked ? 'line-through' : 'none',
                      opacity: item.checked ? 0.7 : 1,
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <CaseDocuments legalCase={legalCase} currentUser={user} />

      {editing ? (
        <CaseDetails
          legalCase={legalCase}
          currentUser={user}
          clients={clients}
          lawyers={lawyers}
          onEditCase={handleEditCase}
          onFormClosed={() => setEditing(false)}
        />
      ) : null}

      <Modal
        show={showCloseConfirm}
        centered
        backdrop="static"
        onHide={closingCase ? undefined : () => setShowCloseConfirm(false)}
        dialogClassName="delete-modal__dialog"
        contentClassName="delete-modal__content"
      >
        <Modal.Header className="delete-modal__header" closeButton={!closingCase} closeVariant="white">
          <Modal.Title className="delete-modal__title">¿Estás seguro de que querés cerrar el expediente?</Modal.Title>
        </Modal.Header>
        <Modal.Body className="delete-modal__body">
          <p style={{ marginBottom: 12 }}>
            Esta acción es definitiva ya que el expediente no puede ser abierto de vuelta.
          </p>
          <p style={{ marginBottom: 16 }}>
            Para confirmar, ingresá el número del expediente: <strong style={{ color: '#ffffff' }}>{legalCase.caseNumber}</strong>
          </p>
          <Form.Group controlId="confirmCloseCaseNumber">
            <Form.Control
              type="text"
              autoFocus
              value={typedCaseNumber}
              placeholder={`Ingresá ${legalCase.caseNumber}`}
              onChange={(e) => setTypedCaseNumber(e.target.value)}
              disabled={closingCase}
              className="users-search"
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer className="delete-modal__footer">
          <Button
            variant="secondary"
            className="btn btn-secondary"
            onClick={() => setShowCloseConfirm(false)}
            disabled={closingCase}
          >
            Cancelar
          </Button>
          <Button
            variant="danger"
            className="btn delete-modal__danger"
            onClick={handleConfirmCloseCase}
            disabled={typedCaseNumber.trim() !== legalCase.caseNumber || closingCase}
          >
            {closingCase ? 'Cerrando...' : 'Cerrar expediente definitivamente'}
          </Button>
        </Modal.Footer>
      </Modal>
    </section>
  );
};

export default CasePage;
