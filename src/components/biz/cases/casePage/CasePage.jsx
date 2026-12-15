import { useContext, useMemo, useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FolderOpen,
  Scale,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AuthenticationContext } from '../../../services/auth/authentication.context';
import { useDashboardData } from '../../../services/data/dashboardData.context';
import { usePreferences } from '../../../services/preferences/preferences.context';
import { casesApi } from '../../../services/api/casesApi';
import { useToast } from '../../../shared/toast/toast.context';
import { formatDate, formatDateTime, formatPhone } from '../../../services/utils/format';
import { ROLES } from '../../../services/consts/roles';
import {
  CASE_REQUIREMENT_TEMPLATES,
  SANTA_FE_MOVEMENT_TYPES,
  buildChecklistWhatsAppUrl,
  buildGoogleCalendarUrl,
  buildHearingReminderWhatsAppUrl,
  downloadIcsEvent,
} from '../../../services/demo/cantoriDemoStore';
import CaseDetails from '../caseDetails/CaseDetails';
import CaseDocuments from '../caseDocuments/CaseDocuments';
import {
  CASE_STATUS_OPTIONS,
  getDeadlineUrgency,
  getStatusClass,
  getStatusLabel,
} from '../Cases.data';
import '../cases.css';
import NotFound from '../../../routes/notFound/NotFound';

const isValidEntityId = (value) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value ?? '')) ||
  /^cantori-/i.test(String(value ?? ''));

const getArgentinaTodayIso = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return parts; // YYYY-MM-DD
};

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
        style={{ flex: '1 1 170px', minWidth: 0 }}
        aria-label="Seleccionar colega para agregar"
      >
        <option value="">Sumar colega en firma conjunta...</option>
        {available.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </Form.Select>
      <button
        type="button"
        className="app-button app-button--secondary"
        style={{ minHeight: 40, padding: '0 14px' }}
        disabled={!selectedId || loading}
        onClick={handleAdd}
      >
        {loading ? 'Agregando...' : 'Sumar'}
      </button>
    </div>
  );
};

const CasePage = () => {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthenticationContext);
  const { cases, appointments, clients, lawyers, loading, refreshCases } = useDashboardData();
  const { preferences } = usePreferences();
  const { showToast } = useToast();

  const todayAr = useMemo(() => getArgentinaTodayIso(), []);

  const [activeTab, setActiveTab] = useState('movements');
  const [editing, setEditing] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [typedCaseNumber, setTypedCaseNumber] = useState('');
  const [closingCase, setClosingCase] = useState(false);

  const [newMoveType, setNewMoveType] = useState(SANTA_FE_MOVEMENT_TYPES[0]);
  const [newMoveDate, setNewMoveDate] = useState(() => getArgentinaTodayIso());
  const [newMoveText, setNewMoveText] = useState('');
  const [newMoveVisible, setNewMoveVisible] = useState(true);
  const [translatingMove, setTranslatingMove] = useState(false);
  const [savingMeta, setSavingMeta] = useState(false);
  const [customChecklistItem, setCustomChecklistItem] = useState('');
  const [sendingChecklistMail, setSendingChecklistMail] = useState(false);

  const [editingHearing, setEditingHearing] = useState(false);
  const [hearingForm, setHearingForm] = useState({
    date: '',
    time: '',
    location: '',
    notes: '',
  });
  const [showCompleteHearing, setShowCompleteHearing] = useState(false);
  const [hearingOutcomeText, setHearingOutcomeText] = useState('');
  const [hearingOutcomeVisible, setHearingOutcomeVisible] = useState(true);

  const [editingDeadline, setEditingDeadline] = useState(false);
  const [deadlineForm, setDeadlineForm] = useState({ date: '', label: '' });

  const [showJudicialize, setShowJudicialize] = useState(false);
  const [judicializeForm, setJudicializeForm] = useState({ cuij: '', court: '' });

  const legalCase = cases.find((entry) => String(entry.id) === String(caseId));
  const canWrite = user?.role === ROLES.ADMIN || user?.role === ROLES.ABOGADO;
  const isClosed = legalCase?.status === 'cerrado';
  const clientRecord = clients.find((c) => c.id === legalCase?.clientId);

  const caseAppointments = useMemo(
    () =>
      (appointments ?? []).filter(
        (a) => String(a.caseId) === String(caseId) && a.status?.toLowerCase() !== 'cancelado',
      ),
    [appointments, caseId],
  );

  const timelineJson = legalCase?.timelineJson;
  const parsedTimeline = useMemo(() => {
    if (!timelineJson) return [];
    try {
      const list = JSON.parse(timelineJson);
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }, [timelineJson]);

  const visibleTimeline =
    user?.role === ROLES.CLIENTE
      ? parsedTimeline.filter((item) => item.clientVisible !== false)
      : parsedTimeline;

  const checklistJson = legalCase?.checklistJson;
  const parsedChecklist = useMemo(() => {
    if (!checklistJson) return null;
    try {
      return JSON.parse(checklistJson);
    } catch {
      return null;
    }
  }, [checklistJson]);

  const checklistTotal = parsedChecklist?.items?.length ?? 0;
  const checklistDone = (parsedChecklist?.items ?? []).filter((i) => i.checked).length;
  const checklistPct = checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : 0;

  const isHearingInPast = Boolean(
    legalCase?.nextHearingDate && legalCase.nextHearingDate < todayAr,
  );

  const agendaItemsCount =
    (legalCase?.nextHearingDate ? 1 : 0) +
    (canWrite && legalCase?.criticalDeadlineDate ? 1 : 0) +
    caseAppointments.length;

  const handleCopyCuij = async () => {
    if (!legalCase?.cuij) return;
    try {
      await navigator.clipboard.writeText(legalCase.cuij);
      showToast({ variant: 'success', message: `CUIJ ${legalCase.cuij} copiado.` });
    } catch {
      showToast({ variant: 'info', message: `CUIJ: ${legalCase.cuij}` });
    }
  };

  const handleTranslateMovement = async () => {
    const raw = newMoveText.trim();
    if (!raw) {
      showToast({
        variant: 'warning',
        message: 'Pegá primero el decreto o movimiento del SISFE para traducirlo.',
      });
      return;
    }
    try {
      setTranslatingMove(true);
      const res = await casesApi.translateMovement(legalCase.id, raw);
      if (res?.translatedText) {
        setNewMoveText(res.translatedText);
        setNewMoveVisible(true);
        showToast({
          variant: 'success',
          message: 'Texto traducido a lenguaje claro. Revisalo antes de registrar.',
        });
      }
    } catch (err) {
      showToast({
        variant: 'danger',
        message: err.message || 'No se pudo traducir el movimiento con IA.',
      });
    } finally {
      setTranslatingMove(false);
    }
  };

  const handleAddTimelineMove = async (e) => {
    e.preventDefault();
    const text = newMoveText.trim();
    if (!text) return;
    try {
      setSavingMeta(true);
      const nextEntry = {
        id: `tl-${Date.now()}`,
        date: newMoveDate || todayAr,
        type: newMoveType,
        text,
        author: user?.name || 'Abogado',
        clientVisible: newMoveVisible,
      };
      const sorted = [nextEntry, ...parsedTimeline].sort((a, b) =>
        String(b.date ?? '').localeCompare(String(a.date ?? '')),
      );
      await casesApi.updateCantoriMeta(legalCase.id, {
        timelineJson: JSON.stringify(sorted),
      });
      await refreshCases();
      setNewMoveText('');
      setNewMoveDate(todayAr);
      showToast({ variant: 'success', message: 'Actuación registrada en la causa.' });
    } catch (err) {
      showToast({
        variant: 'danger',
        message: err.message || 'No se pudo registrar el movimiento.',
      });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleToggleMoveVisibility = async (itemId) => {
    try {
      setSavingMeta(true);
      const updated = parsedTimeline.map((item) =>
        item.id === itemId ? { ...item, clientVisible: item.clientVisible === false } : item,
      );
      await casesApi.updateCantoriMeta(legalCase.id, {
        timelineJson: JSON.stringify(updated),
      });
      await refreshCases();
    } catch (err) {
      showToast({ variant: 'danger', message: err.message || 'No se pudo cambiar la visibilidad.' });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleDeleteMove = async (itemId) => {
    try {
      setSavingMeta(true);
      const updated = parsedTimeline.filter((item) => item.id !== itemId);
      await casesApi.updateCantoriMeta(legalCase.id, {
        timelineJson: JSON.stringify(updated),
      });
      await refreshCases();
      showToast({ variant: 'info', message: 'Actuación eliminada del historial.' });
    } catch (err) {
      showToast({ variant: 'danger', message: err.message || 'No se pudo eliminar la actuación.' });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleCompleteHearingSubmit = async (e) => {
    e.preventDefault();
    const summary =
      hearingOutcomeText.trim() ||
      `Audiencia celebrada en ${legalCase.nextHearingLocation || legalCase.court || 'Tribunales'}.`;
    try {
      setSavingMeta(true);
      const entry = {
        id: `tl-${Date.now()}`,
        date: legalCase.nextHearingDate || todayAr,
        type: 'Audiencia / Comparecencia',
        text: summary,
        author: user?.name || 'Abogado',
        clientVisible: hearingOutcomeVisible,
      };
      const sorted = [entry, ...parsedTimeline].sort((a, b) =>
        String(b.date ?? '').localeCompare(String(a.date ?? '')),
      );
      await casesApi.updateCantoriMeta(legalCase.id, {
        clearNextHearingDate: true,
        nextHearingTime: '',
        nextHearingLocation: '',
        nextHearingNotes: '',
        timelineJson: JSON.stringify(sorted),
      });
      await refreshCases();
      setShowCompleteHearing(false);
      setHearingOutcomeText('');
      showToast({
        variant: 'success',
        message: 'Resultado de audiencia asentado en los movimientos de la causa.',
      });
    } catch (err) {
      showToast({
        variant: 'danger',
        message: err.message || 'No se pudo cerrar la audiencia.',
      });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleJudicializeSubmit = async (e) => {
    e.preventDefault();
    if (!judicializeForm.cuij.trim()) {
      showToast({ variant: 'warning', message: 'Ingresá el CUIJ asignado por el SISFE.' });
      return;
    }
    try {
      setSavingMeta(true);
      const moveEntry = {
        id: `tl-${Date.now()}`,
        date: todayAr,
        type: 'Decreto / Resolución SISFE',
        text: `Causa judicializada en SISFE. CUIJ ${judicializeForm.cuij.trim()}${
          judicializeForm.court.trim() ? ` · ${judicializeForm.court.trim()}` : ''
        }.`,
        author: user?.name || 'Abogado',
        clientVisible: true,
      };
      await casesApi.updateCantoriMeta(legalCase.id, {
        isExtrajudicial: false,
        cuij: judicializeForm.cuij.trim(),
        court: judicializeForm.court.trim(),
        timelineJson: JSON.stringify([moveEntry, ...parsedTimeline]),
      });
      await refreshCases();
      setShowJudicialize(false);
      showToast({ variant: 'success', message: 'Causa pasada a instancia Judicial (SISFE).' });
    } catch (err) {
      showToast({ variant: 'danger', message: err.message || 'No se pudo judicializar la causa.' });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleOpenHearingEdit = () => {
    setHearingForm({
      date: legalCase?.nextHearingDate || '',
      time: legalCase?.nextHearingTime || '',
      location: legalCase?.nextHearingLocation || legalCase?.court || '',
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
      showToast({ variant: 'success', message: 'Audiencia actualizada.' });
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
      showToast({ variant: 'success', message: 'Plazo fatal actualizado.' });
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

  const handleAddCustomChecklistItem = async (e) => {
    e.preventDefault();
    const label = customChecklistItem.trim();
    if (!label) return;
    try {
      setSavingMeta(true);
      const base = parsedChecklist ?? { templateKey: 'custom', items: [] };
      const nextChecklist = {
        ...base,
        items: [...(base.items ?? []), { id: `chk-${Date.now()}`, label, checked: false }],
      };
      await casesApi.updateCantoriMeta(legalCase.id, {
        checklistJson: JSON.stringify(nextChecklist),
      });
      await refreshCases();
      setCustomChecklistItem('');
    } catch (err) {
      showToast({ variant: 'danger', message: err.message || 'No se pudo agregar el requisito.' });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleSendChecklistMail = async () => {
    try {
      setSendingChecklistMail(true);
      await casesApi.sendChecklistEmail(legalCase.id);
      showToast({ variant: 'success', message: 'Requisitos enviados por mail al cliente.' });
    } catch (err) {
      showToast({ variant: 'danger', message: err.message || 'No se pudo enviar el correo.' });
    } finally {
      setSendingChecklistMail(false);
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

  if (!isValidEntityId(caseId)) {
    return <NotFound />;
  }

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

  const deadlineUrgency =
    legalCase.criticalDeadlineDate && !isClosed
      ? getDeadlineUrgency(legalCase.criticalDeadlineDate)
      : null;

  const clientPhoneDigits = String(clientRecord?.phone ?? '').replace(/[^\d]/g, '');

  return (
    <section className="app-page">
      <div style={{ marginBottom: 12 }}>
        <button
          type="button"
          className="app-button app-button--ghost"
          style={{ minHeight: 34, padding: '0 10px', fontSize: '0.85rem' }}
          onClick={() => navigate('/dashboard/cases')}
        >
          <ArrowLeft size={15} /> Volver a expedientes
        </button>
      </div>

      {/* Encabezado de Causa (sin estado duplicado) */}
      <div className="app-page__header">
        <div className="app-identity">
          <span className="app-avatar">
            <FolderOpen size={24} />
          </span>
          <div>
            <p className="app-page__eyebrow">Carpeta {legalCase.caseNumber}</p>
            <h2 className="app-page__title">{legalCase.title}</h2>
            <div className="case-workspace__badges">
              <span
                className={`case-workspace__badge ${
                  legalCase.isExtrajudicial
                    ? 'case-workspace__badge--extrajudicial'
                    : 'case-workspace__badge--judicial'
                }`}
              >
                <Scale size={13} />
                {legalCase.isExtrajudicial ? 'Extrajudicial' : 'Judicial (SISFE)'}
              </span>
              {legalCase.area && (
                <span className="case-workspace__badge">{legalCase.area}</span>
              )}
              {!legalCase.isExtrajudicial && legalCase.court && (
                <span className="case-workspace__badge">
                  <Building2 size={13} />
                  {legalCase.court}
                </span>
              )}
              {legalCase.opposingParty && (
                <span className="case-workspace__badge">
                  c/ {legalCase.opposingParty}
                </span>
              )}
              {!legalCase.isExtrajudicial && legalCase.cuij && (
                <button
                  type="button"
                  onClick={handleCopyCuij}
                  className="case-workspace__badge"
                  style={{ cursor: 'pointer' }}
                  title="Copiar CUIJ"
                >
                  CUIJ {legalCase.cuij}
                  <Copy size={12} />
                </button>
              )}
              {!legalCase.isExtrajudicial && (
                <a
                  href="https://sisfe.justiciasantafe.gov.ar/"
                  target="_blank"
                  rel="noreferrer"
                  className="case-workspace__badge"
                  style={{ textDecoration: 'none' }}
                >
                  Abrir SISFE
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="app-page__toolbar">
          {canWrite && !isClosed && legalCase.isExtrajudicial && (
            <button
              type="button"
              className="app-button app-button--secondary"
              onClick={() => {
                setJudicializeForm({ cuij: '', court: '' });
                setShowJudicialize(true);
              }}
            >
              Judicializar (SISFE)
            </button>
          )}

          {canWrite && !isClosed ? (
            <Form.Select
              aria-label="Estado del expediente"
              value={legalCase.status}
              disabled={changingStatus}
              onChange={(e) => handleStatusSelect(e.target.value)}
              style={{
                width: 'auto',
                fontWeight: 700,
                borderRadius: 14,
                minHeight: 46,
                paddingLeft: 14,
                borderColor:
                  legalCase.status === 'entramite'
                    ? 'rgba(90, 173, 132, 0.55)'
                    : 'rgba(96, 165, 250, 0.55)',
              }}
            >
              {CASE_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Estado: {opt.label}
                </option>
              ))}
            </Form.Select>
          ) : (
            <span className={`cases-item__status ${getStatusClass(legalCase.status)}`}>
              {getStatusLabel(legalCase.status)}
            </span>
          )}

          {canWrite && !isClosed && (
            <button
              type="button"
              className="app-button app-button--primary"
              onClick={() => setEditing(true)}
            >
              Editar causa
            </button>
          )}
        </div>
      </div>

      {/* Franja de Resumen / Alertas */}
      <div className="case-workspace__kpis">
        {canWrite && (
          <div
            className="case-kpi"
            role="button"
            tabIndex={0}
            onClick={() => setActiveTab('hearings')}
            onKeyDown={(e) => e.key === 'Enter' && setActiveTab('hearings')}
            style={{ cursor: 'pointer' }}
          >
            <span className="case-kpi__eyebrow">Plazo fatal / Vencimiento</span>
            {legalCase.criticalDeadlineDate ? (
              <>
                <p
                  className="case-kpi__value"
                  style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}
                >
                  <span>{formatDate(legalCase.criticalDeadlineDate, preferences.dateFormat)}</span>
                  {deadlineUrgency && (
                    <span
                      style={{
                        color: deadlineUrgency.color,
                        background: deadlineUrgency.bg,
                        border: `1px solid ${deadlineUrgency.border}`,
                        borderRadius: 999,
                        padding: '1px 8px',
                        fontSize: '0.72rem',
                      }}
                    >
                      {deadlineUrgency.badge}
                    </span>
                  )}
                </p>
                <span className="case-kpi__meta">
                  {legalCase.criticalDeadlineLabel || 'Vencimiento procesal'}
                </span>
              </>
            ) : (
              <>
                <p className="case-kpi__value">Sin plazos cargados</p>
                <span className="case-kpi__meta">Clic para cargar vencimiento</span>
              </>
            )}
          </div>
        )}

        <div
          className="case-kpi"
          role="button"
          tabIndex={0}
          onClick={() => setActiveTab('hearings')}
          onKeyDown={(e) => e.key === 'Enter' && setActiveTab('hearings')}
          style={{
            cursor: 'pointer',
            borderColor: isHearingInPast ? 'rgba(245, 158, 11, 0.45)' : undefined,
          }}
        >
          <span className="case-kpi__eyebrow">
            {isHearingInPast
              ? 'Audiencia pasada · Pendiente de cierre'
              : 'Próxima audiencia / Comparecencia'}
          </span>
          {legalCase.nextHearingDate ? (
            <>
              <p
                className="case-kpi__value"
                style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}
              >
                <span>
                  {formatDate(legalCase.nextHearingDate, preferences.dateFormat)}
                  {legalCase.nextHearingTime ? ` · ${legalCase.nextHearingTime} hs` : ''}
                </span>
                {isHearingInPast && (
                  <span
                    style={{
                      color: '#fbbf24',
                      background: 'rgba(245, 158, 11, 0.16)',
                      border: '1px solid rgba(245, 158, 11, 0.4)',
                      borderRadius: 999,
                      padding: '1px 8px',
                      fontSize: '0.72rem',
                    }}
                  >
                    Fecha cumplida
                  </span>
                )}
              </p>
              <span className="case-kpi__meta">
                {isHearingInPast && canWrite
                  ? 'Clic para asentar el resultado en el historial'
                  : legalCase.nextHearingLocation || legalCase.court || 'Lugar a confirmar'}
              </span>
            </>
          ) : (
            <>
              <p className="case-kpi__value">Sin audiencia fijada</p>
              <span className="case-kpi__meta">
                {canWrite ? 'Clic para agendar comparecencia' : 'Te avisaremos cuando haya fecha'}
              </span>
            </>
          )}
        </div>

        <div
          className="case-kpi"
          role="button"
          tabIndex={0}
          onClick={() => setActiveTab('docs')}
          onKeyDown={(e) => e.key === 'Enter' && setActiveTab('docs')}
          style={{ cursor: 'pointer' }}
        >
          <span className="case-kpi__eyebrow">Documentación del cliente</span>
          {checklistTotal > 0 ? (
            <>
              <p className="case-kpi__value">
                {checklistDone} de {checklistTotal} entregados ({checklistPct}%)
              </p>
              <div className="case-checklist-progress" aria-hidden="true">
                <div
                  className="case-checklist-progress__fill"
                  style={{ width: `${checklistPct}%` }}
                />
              </div>
            </>
          ) : (
            <>
              <p className="case-kpi__value">Sin checklist asignado</p>
              <span className="case-kpi__meta">Ver archivos adjuntos</span>
            </>
          )}
        </div>
      </div>

      {/* Cuerpo en 2 Columnas */}
      <div className="case-workspace__grid">
        <div className="case-workspace__main">
          <div
            className="case-workspace__tabs"
            role="tablist"
            aria-label="Secciones del expediente"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'movements'}
              className={`case-workspace__tab${activeTab === 'movements' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('movements')}
            >
              Movimientos ({visibleTimeline.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'docs'}
              className={`case-workspace__tab${activeTab === 'docs' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('docs')}
            >
              Documentación{checklistTotal > 0 ? ` (${checklistDone}/${checklistTotal})` : ''}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'hearings'}
              className={`case-workspace__tab${activeTab === 'hearings' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('hearings')}
            >
              Audiencias y Plazos ({agendaItemsCount})
            </button>
          </div>

          {/* TAB 1: Movimientos procesales + Objeto / Notas */}
          {activeTab === 'movements' && (
            <>
              <div className="app-panel">
                <h3 className="app-panel__title">Movimientos procesales (SISFE)</h3>
                {canWrite && !isClosed && (
                  <Form
                    onSubmit={handleAddTimelineMove}
                    style={{
                      display: 'grid',
                      gap: 10,
                      paddingBottom: 16,
                      marginBottom: 16,
                      borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <Form.Select
                        aria-label="Tipo de movimiento procesal"
                        value={newMoveType}
                        onChange={(e) => setNewMoveType(e.target.value)}
                        style={{ flex: '2 1 220px' }}
                      >
                        {SANTA_FE_MOVEMENT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control
                        type="date"
                        aria-label="Fecha del movimiento o actuación"
                        title="Fecha real del movimiento o actuación"
                        value={newMoveDate}
                        onChange={(e) => setNewMoveDate(e.target.value)}
                        style={{ flex: '1 1 155px' }}
                      />
                    </div>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      placeholder="Pegá el decreto o movimiento del SISFE, o describí el avance (ej. 'Téngase presente. Córrase traslado por 5 días...')..."
                      value={newMoveText}
                      onChange={(e) => setNewMoveText(e.target.value)}
                    />
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 10,
                      }}
                    >
                      <Form.Check
                        type="checkbox"
                        id="timeline-visible-client"
                        label="Visible para el cliente"
                        checked={newMoveVisible}
                        onChange={(e) => setNewMoveVisible(e.target.checked)}
                      />
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="app-button app-button--secondary"
                          disabled={!newMoveText.trim() || translatingMove || savingMeta}
                          onClick={handleTranslateMovement}
                          title="Convierte la jerga del SISFE en lenguaje claro para el cliente"
                        >
                          <Sparkles size={14} />
                          {translatingMove ? 'Traduciendo...' : 'Traducir con IA para cliente'}
                        </button>
                        <button
                          type="submit"
                          className="app-button app-button--primary"
                          disabled={!newMoveText.trim() || savingMeta}
                        >
                          {savingMeta ? 'Guardando...' : 'Registrar actuación'}
                        </button>
                      </div>
                    </div>
                  </Form>
                )}

                {visibleTimeline.length === 0 ? (
                  <p className="app-text" style={{ margin: 0, opacity: 0.78 }}>
                    Todavía no hay actuaciones registradas en esta causa.
                  </p>
                ) : (
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
                    {visibleTimeline.map((item) => (
                      <li
                        key={item.id}
                        style={{
                          padding: '12px 14px',
                          borderRadius: 12,
                          border: '1px solid rgba(120, 160, 210, 0.2)',
                          background: 'rgba(255, 255, 255, 0.03)',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 8,
                            marginBottom: 6,
                          }}
                        >
                          <span style={{ fontSize: '0.78rem', color: '#9aa7b6', fontWeight: 700 }}>
                            {formatDate(item.date, preferences.dateFormat)} · {item.author}
                            {item.type ? ` · ${item.type}` : ''}
                          </span>
                          {canWrite && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span
                                className="case-docs__tag"
                                style={{
                                  background:
                                    item.clientVisible === false
                                      ? 'rgba(245, 158, 11, 0.16)'
                                      : 'rgba(52, 211, 153, 0.16)',
                                  borderColor:
                                    item.clientVisible === false
                                      ? 'rgba(245, 158, 11, 0.45)'
                                      : 'rgba(52, 211, 153, 0.45)',
                                }}
                              >
                                {item.clientVisible === false ? 'Solo interno' : 'Visible cliente'}
                              </span>
                              {!isClosed && (
                                <>
                                  <button
                                    type="button"
                                    className="cases-item__icon-btn"
                                    style={{ width: 28, height: 28 }}
                                    disabled={savingMeta}
                                    title={
                                      item.clientVisible === false
                                        ? 'Hacer visible al cliente'
                                        : 'Ocultar al cliente (solo interno)'
                                    }
                                    onClick={() => handleToggleMoveVisibility(item.id)}
                                  >
                                    {item.clientVisible === false ? (
                                      <Eye size={13} />
                                    ) : (
                                      <EyeOff size={13} />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    className="cases-item__icon-btn cases-item__icon-btn--danger"
                                    style={{ width: 28, height: 28 }}
                                    disabled={savingMeta}
                                    title="Eliminar actuación"
                                    onClick={() => handleDeleteMove(item.id)}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                        <p className="app-text" style={{ margin: 0 }}>
                          {item.text}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="app-panel">
                <h3 className="app-panel__title">Objeto y resumen del caso</h3>
                <p className="app-text">{legalCase.description || 'Sin descripción cargada.'}</p>
              </div>

              {canWrite && legalCase.notes && (
                <div className="app-panel">
                  <h3 className="app-panel__title">Notas internas del estudio</h3>
                  <p className="app-text">{legalCase.notes}</p>
                </div>
              )}
            </>
          )}

          {/* TAB 2: Checklist + Documentos */}
          {activeTab === 'docs' && (
            <>
              {(canWrite || checklistTotal > 0) && (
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
                      Documentación requerida ({checklistDone}/{checklistTotal})
                    </h3>

                    {canWrite && (
                      <div
                        style={{
                          display: 'flex',
                          gap: 8,
                          flexWrap: 'wrap',
                          alignItems: 'center',
                        }}
                      >
                        <Form.Select
                          aria-label="Seleccionar plantilla de requisitos"
                          value={parsedChecklist?.templateKey || ''}
                          disabled={savingMeta || isClosed}
                          onChange={(e) => handleSelectChecklistTemplate(e.target.value)}
                          style={{ width: 'auto', minWidth: 190 }}
                        >
                          <option value="">Elegir plantilla...</option>
                          {Object.entries(CASE_REQUIREMENT_TEMPLATES).map(([key, tpl]) => (
                            <option key={key} value={key}>
                              {tpl.label}
                            </option>
                          ))}
                        </Form.Select>
                        {checklistTotal > 0 && (
                          <>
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
                              Enviar por WhatsApp
                            </a>
                            <button
                              type="button"
                              className="app-button app-button--secondary"
                              disabled={sendingChecklistMail}
                              onClick={handleSendChecklistMail}
                            >
                              {sendingChecklistMail ? 'Enviando...' : 'Enviar por Mail'}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {checklistTotal > 0 && (
                    <div className="case-checklist-progress mb-3" aria-hidden="true">
                      <div
                        className="case-checklist-progress__fill"
                        style={{ width: `${checklistPct}%` }}
                      />
                    </div>
                  )}

                  {!parsedChecklist?.items?.length ? (
                    <p className="app-text">
                      {canWrite
                        ? 'Elegí una plantilla (Despidos, Tránsito, ART, Amparo, Sucesión o Usucapión) o agregá un requisito puntual.'
                        : 'El estudio todavía no cargó un listado de requisitos.'}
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
                            disabled={!canWrite || savingMeta || isClosed}
                            onChange={() => canWrite && handleToggleChecklistItem(item.id)}
                            style={{
                              textDecoration: item.checked ? 'line-through' : 'none',
                              opacity: item.checked ? 0.72 : 1,
                            }}
                          />
                        </li>
                      ))}
                    </ul>
                  )}

                  {canWrite && !isClosed && (
                    <Form
                      onSubmit={handleAddCustomChecklistItem}
                      style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}
                    >
                      <Form.Control
                        type="text"
                        placeholder="Agregar requisito puntual (ej. Certificado de defunción legalizado)..."
                        value={customChecklistItem}
                        onChange={(e) => setCustomChecklistItem(e.target.value)}
                        style={{ flex: '1 1 220px' }}
                      />
                      <button
                        type="submit"
                        className="app-button app-button--secondary"
                        disabled={!customChecklistItem.trim() || savingMeta}
                      >
                        Agregar ítem
                      </button>
                    </Form>
                  )}
                </div>
              )}

              <CaseDocuments legalCase={legalCase} currentUser={user} />
            </>
          )}

          {/* TAB 3: Audiencias, Plazos y Turnos */}
          {activeTab === 'hearings' && (
            <>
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
                      Plazo fatal / Vencimiento procesal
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
                          onChange={(e) =>
                            setDeadlineForm((p) => ({ ...p, date: e.target.value }))
                          }
                          style={{ flex: '1 1 160px' }}
                        />
                        <Form.Control
                          type="text"
                          placeholder="Ej. Traslado 5 días / Contestar TCL 48 hs"
                          value={deadlineForm.label}
                          onChange={(e) =>
                            setDeadlineForm((p) => ({ ...p, label: e.target.value }))
                          }
                          style={{ flex: '2 1 260px' }}
                        />
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="submit"
                          className="app-button app-button--primary"
                          disabled={savingMeta}
                        >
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
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                      <span style={{ fontWeight: 600 }}>
                        {formatDate(legalCase.criticalDeadlineDate, preferences.dateFormat)}
                      </span>
                      {deadlineUrgency && (
                        <span
                          style={{
                            color: deadlineUrgency.color,
                            background: deadlineUrgency.bg,
                            border: `1px solid ${deadlineUrgency.border}`,
                            borderRadius: 999,
                            padding: '2px 10px',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                          }}
                        >
                          {deadlineUrgency.badge}
                        </span>
                      )}
                      <span>
                        {legalCase.criticalDeadlineLabel || 'Vencimiento procesal / plazo fatal'}
                      </span>
                    </div>
                  ) : (
                    <p className="app-text" style={{ margin: 0, opacity: 0.78 }}>
                      Sin vencimientos fatales cargados.
                    </p>
                  )}
                </div>
              )}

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
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <h3 className="app-panel__title" style={{ margin: 0 }}>
                      {isHearingInPast
                        ? 'Audiencia cumplida (pendiente de cierre)'
                        : 'Próxima audiencia / Comparecencia'}
                    </h3>
                    {isHearingInPast && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          color: '#fbbf24',
                          background: 'rgba(245, 158, 11, 0.16)',
                          border: '1px solid rgba(245, 158, 11, 0.4)',
                          borderRadius: 999,
                          padding: '2px 10px',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                        }}
                      >
                        <ShieldAlert size={13} /> Fecha pasada
                      </span>
                    )}
                  </div>
                  {canWrite && !isClosed && !editingHearing && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {legalCase.nextHearingDate && (
                        <button
                          type="button"
                          className="app-button app-button--primary"
                          onClick={() => {
                            setHearingOutcomeText('');
                            setHearingOutcomeVisible(true);
                            setShowCompleteHearing(true);
                          }}
                        >
                          <CheckCircle2 size={15} /> Registrar resultado
                        </button>
                      )}
                      <button
                        type="button"
                        className="app-button app-button--secondary"
                        onClick={handleOpenHearingEdit}
                      >
                        {legalCase.nextHearingDate ? 'Reprogramar / Editar' : 'Cargar audiencia'}
                      </button>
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
                      placeholder="Lugar (ej. Tribunales Provinciales — Balcarce 1651, Rosario)"
                      value={hearingForm.location}
                      onChange={(e) =>
                        setHearingForm((p) => ({ ...p, location: e.target.value }))
                      }
                    />
                    <Form.Control
                      type="text"
                      placeholder="Indicaciones (ej. Llevar DNI original y estudios)"
                      value={hearingForm.notes}
                      onChange={(e) => setHearingForm((p) => ({ ...p, notes: e.target.value }))}
                    />
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="submit"
                        className="app-button app-button--primary"
                        disabled={savingMeta}
                      >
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
                  <>
                    <dl className="app-detail-grid">
                      <div>
                        <dt>Fecha y hora</dt>
                        <dd>
                          {formatDate(legalCase.nextHearingDate, preferences.dateFormat)}
                          {legalCase.nextHearingTime ? ` · ${legalCase.nextHearingTime} hs` : ''}
                        </dd>
                      </div>
                      <div>
                        <dt>Lugar / Juzgado</dt>
                        <dd>{legalCase.nextHearingLocation || legalCase.court || 'A confirmar'}</dd>
                      </div>
                      {legalCase.nextHearingNotes && (
                        <div>
                          <dt>Indicaciones</dt>
                          <dd>{legalCase.nextHearingNotes}</dd>
                        </div>
                      )}
                    </dl>
                    {!isHearingInPast && (
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
                        <a
                          className="app-button app-button--secondary"
                          href={buildGoogleCalendarUrl({
                            title: `Audiencia · ${legalCase.caseNumber}`,
                            date: legalCase.nextHearingDate,
                            time: legalCase.nextHearingTime || '09:00',
                            location: legalCase.nextHearingLocation || legalCase.court || '',
                            details: `${legalCase.title}\n${legalCase.nextHearingNotes || ''}`.trim(),
                          })}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Google Calendar
                        </a>
                        <button
                          type="button"
                          className="app-button app-button--secondary"
                          onClick={() =>
                            downloadIcsEvent({
                              uid: `hearing-${legalCase.id}`,
                              title: `Audiencia · ${legalCase.caseNumber}`,
                              date: legalCase.nextHearingDate,
                              time: legalCase.nextHearingTime || '09:00',
                              location: legalCase.nextHearingLocation || legalCase.court || '',
                              details: `${legalCase.title}\n${legalCase.nextHearingNotes || ''}`.trim(),
                              filename: `audiencia-${legalCase.caseNumber}.ics`,
                            })
                          }
                        >
                          Descargar .ics
                        </button>
                        {canWrite && !isClosed && (
                          <>
                            <a
                              className="app-button app-button--secondary"
                              href={buildHearingReminderWhatsAppUrl({
                                clientName: legalCase.clientName,
                                clientPhone: clientRecord?.phone,
                                lawyerName: legalCase.lawyerName,
                                date: formatDate(
                                  legalCase.nextHearingDate,
                                  preferences.dateFormat,
                                ),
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
                  </>
                ) : (
                  <p className="app-text" style={{ margin: 0 }}>
                    Sin audiencias próximas cargadas.
                  </p>
                )}
              </div>

              <div className="app-panel">
                <h3 className="app-panel__title">Turnos vinculados a esta causa</h3>
                {caseAppointments.length === 0 ? (
                  <p className="app-text" style={{ margin: 0 }}>
                    No hay turnos vinculados a este expediente.
                  </p>
                ) : (
                  <ul className="home-list">
                    {caseAppointments.map((app) => (
                      <li key={app.id}>
                        <Link to={`/dashboard/appointments/${app.id}`}>
                          <span className="home-list__date">
                            {formatDate(app.date, preferences.dateFormat)} · {app.time} hs (
                            {app.status})
                          </span>
                          <span className="home-list__main">
                            {app.title} · Abog. {app.lawyerName}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>

        {/* Columna Lateral: Ficha del Caso */}
        <aside className="case-workspace__sidebar">
          <div className="app-panel">
            <h3 className="app-panel__title">Cliente</h3>
            <dl className="app-detail-grid">
              <div>
                <dt>Nombre</dt>
                <dd>{legalCase.clientName}</dd>
              </div>
              {clientRecord?.dni && (
                <div>
                  <dt>DNI</dt>
                  <dd>{clientRecord.dni}</dd>
                </div>
              )}
              {clientRecord?.phone && (
                <div>
                  <dt>Teléfono</dt>
                  <dd style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span>{formatPhone(clientRecord.phone)}</span>
                    {clientPhoneDigits && (
                      <a
                        href={`https://wa.me/${clientPhoneDigits}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          fontSize: '0.8rem',
                          color: '#34d399',
                          textDecoration: 'underline',
                        }}
                      >
                        WhatsApp
                      </a>
                    )}
                  </dd>
                </div>
              )}
              {clientRecord?.email && (
                <div>
                  <dt>Email</dt>
                  <dd style={{ wordBreak: 'break-word' }}>{clientRecord.email}</dd>
                </div>
              )}
              {clientRecord?.address && (
                <div>
                  <dt>Domicilio</dt>
                  <dd>{clientRecord.address}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="app-panel">
            <h3 className="app-panel__title">Equipo (Firma conjunta)</h3>
            {(legalCase.lawyerIds ?? []).length === 0 ? (
              <p className="app-text">Sin abogados asignados.</p>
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
                        <strong>{lawyer?.name ?? lid}</strong>
                        {lawyer?.phone ? ` · ${formatPhone(lawyer.phone)}` : ''}
                      </span>
                      {canWrite && !isClosed && (legalCase.lawyerIds ?? []).length > 1 && (
                        <button
                          type="button"
                          className="app-button app-button--secondary"
                          style={{ minHeight: 30, padding: '2px 10px', fontSize: '0.76rem' }}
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
                  showToast({ variant: 'success', message: 'Colega agregado al expediente.' });
                }}
                onError={(err) =>
                  showToast({
                    variant: 'danger',
                    message: err.message || 'No se pudo agregar el abogado.',
                  })
                }
              />
            )}
            {legalCase.medicalExpert && (
              <div
                style={{
                  marginTop: 12,
                  paddingTop: 10,
                  borderTop: '1px solid rgba(148,163,184,0.2)',
                }}
              >
                <span className="case-kpi__eyebrow">Médico legista / Perito</span>
                <p className="app-text" style={{ margin: '4px 0 0' }}>
                  {legalCase.medicalExpert}
                </p>
              </div>
            )}
          </div>

          <div className="app-panel">
            <h3 className="app-panel__title">Datos procesales</h3>
            <dl className="app-detail-grid">
              <div>
                <dt>N° carpeta</dt>
                <dd>{legalCase.caseNumber}</dd>
              </div>
              <div>
                <dt>Instancia</dt>
                <dd>{legalCase.isExtrajudicial ? 'Extrajudicial' : 'Judicial (SISFE)'}</dd>
              </div>
              {legalCase.opposingParty && (
                <div>
                  <dt>Contraparte</dt>
                  <dd>{legalCase.opposingParty}</dd>
                </div>
              )}
              {!legalCase.isExtrajudicial && (
                <>
                  <div>
                    <dt>CUIJ (SISFE)</dt>
                    <dd>{legalCase.cuij || 'Sin CUIJ cargado'}</dd>
                  </div>
                  <div>
                    <dt>Juzgado / Tribunal</dt>
                    <dd>{legalCase.court || 'A designar'}</dd>
                  </div>
                </>
              )}
              <div>
                <dt>Inicio</dt>
                <dd>{formatDate(legalCase.startDate, preferences.dateFormat)}</dd>
              </div>
              <div>
                <dt>Última actualización</dt>
                <dd>{formatDateTime(legalCase.lastUpdate, preferences.dateFormat)}</dd>
              </div>
              {legalCase.closingDate && (
                <div>
                  <dt>Cierre</dt>
                  <dd>{formatDate(legalCase.closingDate, preferences.dateFormat)}</dd>
                </div>
              )}
            </dl>
          </div>
        </aside>
      </div>

      {editing && (
        <CaseDetails
          legalCase={legalCase}
          currentUser={user}
          clients={clients}
          lawyers={lawyers}
          onEditCase={handleEditCase}
          onFormClosed={() => setEditing(false)}
        />
      )}

      {/* Modal Registrar resultado de audiencia */}
      <Modal show={showCompleteHearing} onHide={() => setShowCompleteHearing(false)} centered>
        <Form onSubmit={handleCompleteHearingSubmit}>
          <Modal.Header closeButton>
            <Modal.Title>Registrar resultado de audiencia</Modal.Title>
          </Modal.Header>
          <Modal.Body style={{ display: 'grid', gap: 12 }}>
            <p style={{ fontSize: '0.9rem', margin: 0 }}>
              Se guardará el resultado en los <strong>Movimientos procesales</strong> con fecha{' '}
              {formatDate(legalCase.nextHearingDate, preferences.dateFormat)} y quedará libre el
              casillero para fijar una próxima audiencia si corresponde.
            </p>
            <Form.Group controlId="hearingOutcomeText">
              <Form.Label>Acta / Resumen de lo ocurrido</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                placeholder="Ej. Se celebró audiencia ante Comisión Médica. Dictamen en plazo de 15 días hábiles."
                value={hearingOutcomeText}
                onChange={(e) => setHearingOutcomeText(e.target.value)}
              />
            </Form.Group>
            <Form.Check
              type="checkbox"
              id="hearing-outcome-visible"
              label="Visible para el cliente"
              checked={hearingOutcomeVisible}
              onChange={(e) => setHearingOutcomeVisible(e.target.checked)}
            />
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowCompleteHearing(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={savingMeta}>
              {savingMeta ? 'Guardando...' : 'Guardar en historial'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Modal Judicializar causa */}
      <Modal show={showJudicialize} onHide={() => setShowJudicialize(false)} centered>
        <Form onSubmit={handleJudicializeSubmit}>
          <Modal.Header closeButton>
            <Modal.Title>Judicializar causa en SISFE</Modal.Title>
          </Modal.Header>
          <Modal.Body style={{ display: 'grid', gap: 12 }}>
            <p style={{ fontSize: '0.9rem', margin: 0 }}>
              Cargá el CUIJ y el Juzgado sorteado para pasar esta carpeta de{' '}
              <strong>Extrajudicial</strong> a <strong>Judicial (SISFE)</strong>.
            </p>
            <Form.Group controlId="judicializeCuij">
              <Form.Label>CUIJ (SISFE) *</Form.Label>
              <Form.Control
                type="text"
                required
                placeholder="Ej. 21-02948172-4"
                value={judicializeForm.cuij}
                onChange={(e) => setJudicializeForm((p) => ({ ...p, cuij: e.target.value }))}
              />
            </Form.Group>
            <Form.Group controlId="judicializeCourt">
              <Form.Label>Juzgado / Tribunal sorteado</Form.Label>
              <Form.Control
                type="text"
                placeholder="Ej. Juzg. Laboral 3ª Nom. — Rosario"
                value={judicializeForm.court}
                onChange={(e) => setJudicializeForm((p) => ({ ...p, court: e.target.value }))}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowJudicialize(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={savingMeta}>
              {savingMeta ? 'Guardando...' : 'Confirmar judicialización'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Modal Confirmar Cierre */}
      <Modal
        show={showCloseConfirm}
        centered
        backdrop="static"
        onHide={closingCase ? undefined : () => setShowCloseConfirm(false)}
        dialogClassName="delete-modal__dialog"
        contentClassName="delete-modal__content"
      >
        <Modal.Header
          className="delete-modal__header"
          closeButton={!closingCase}
          closeVariant="white"
        >
          <Modal.Title className="delete-modal__title">
            ¿Estás seguro de que querés cerrar el expediente?
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="delete-modal__body">
          <p style={{ marginBottom: 12 }}>
            Esta acción es definitiva ya que el expediente no puede ser abierto de vuelta.
          </p>
          <p style={{ marginBottom: 16 }}>
            Para confirmar, ingresá el número del expediente:{' '}
            <strong style={{ color: '#ffffff' }}>{legalCase.caseNumber}</strong>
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
