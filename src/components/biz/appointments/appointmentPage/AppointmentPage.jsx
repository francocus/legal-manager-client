import { useContext, useState } from 'react';
import { Alert, Button, Form, Modal, Spinner } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router';
import {
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  Download,
  FolderOpen,
  Mail,
  MessageCircle,
  Pencil,
  Video,
} from 'lucide-react';
import { AuthenticationContext } from '../../../services/auth/authentication.context';
import { useDashboardData } from '../../../services/data/dashboardData.context';
import { usePreferences } from '../../../services/preferences/preferences.context';
import { appointmentsApi } from '../../../services/api/appointmentsApi';
import { useToast } from '../../../shared/toast/toast.context';
import { formatDate, formatPhone } from '../../../services/utils/format';
import { ROLES } from '../../../services/consts/roles';
import { getStatusClass } from '../Appointments.data';
import {
  buildGoogleCalendarUrl,
  buildHearingReminderWhatsAppUrl,
  downloadIcsEvent,
} from '../../../services/demo/cantoriDemoStore';
import NewAppointment from '../newAppointment/NewAppointment';
import NotFound from '../../../routes/notFound/NotFound';
import '../appointments.css';

const isValidEntityId = (value) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value ?? '')) ||
  /^cantori-/i.test(String(value ?? ''));

const AppointmentPage = () => {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthenticationContext);
  const { appointments, cases, clients, lawyers, loading, refreshAppointments } =
    useDashboardData();
  const { preferences } = usePreferences();
  const { showToast } = useToast();
  const [editing, setEditing] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(null);
  const [editingDetails, setEditingDetails] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsForm, setDetailsForm] = useState({
    title: '',
    reason: '',
    isVirtual: false,
    meetingUrl: '',
    location: '',
    notes: '',
  });

  const appointment = appointments.find((entry) => String(entry.id) === String(appointmentId));
  const canManage = user?.role === ROLES.ADMIN || user?.role === ROLES.ABOGADO;

  const handleStatus = async (status) => {
    const statusAction = { confirmado: 'confirm', cancelado: 'cancel' }[status];

    if (!statusAction) {
      showToast({
        variant: 'danger',
        message: 'Solo se puede confirmar o cancelar un turno.',
      });
      return;
    }

    setUpdatingStatus(status);
    try {
      await appointmentsApi[statusAction](appointment.id);
      await refreshAppointments();
      showToast({ variant: 'success', message: 'Turno actualizado correctamente.' });
    } catch (statusError) {
      showToast({
        variant: 'danger',
        message: statusError.message || 'No se pudo actualizar el turno.',
      });
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleEdit = async (currentAppointment, form) => {
    await appointmentsApi.reschedule(currentAppointment.id, form);
    await refreshAppointments();
    showToast({ variant: 'success', message: 'Horario del turno reprogramado.' });
    setEditing(false);
  };

  const openDetailsEditor = () => {
    setDetailsForm({
      title:
        appointment.title === 'Solicitud de turno' && appointment.status?.toLowerCase() === 'confirmado'
          ? appointment.reason || 'Consulta jurídica'
          : appointment.title || 'Consulta jurídica',
      reason: appointment.reason || '',
      isVirtual: Boolean(appointment.isVirtual),
      meetingUrl: appointment.meetingUrl || '',
      location: appointment.location || 'Cantori Abogados · Zona Rosario',
      notes: appointment.notes || '',
    });
    setEditingDetails(true);
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    if (!detailsForm.title.trim()) {
      showToast({ variant: 'warning', message: 'El título del turno es obligatorio.' });
      return;
    }
    try {
      setSavingDetails(true);
      await appointmentsApi.updateDetails(appointment.id, detailsForm);
      await refreshAppointments();
      setEditingDetails(false);
      showToast({ variant: 'success', message: 'Detalles del turno actualizados.' });
    } catch (err) {
      showToast({
        variant: 'danger',
        message: err.message || 'No se pudieron guardar los detalles.',
      });
    } finally {
      setSavingDetails(false);
    }
  };

  if (!isValidEntityId(appointmentId)) {
    return <NotFound />;
  }

  if (loading) {
    return (
      <section className="app-page">
        <p className="app-page__subtitle d-flex align-items-center gap-2">
          <Spinner as="span" animation="border" size="sm" aria-hidden="true" />
          Cargando turno...
        </p>
      </section>
    );
  }

  if (!appointment) {
    return (
      <section className="app-page">
        <Alert variant="danger">No se encontró el turno solicitado.</Alert>
        <Link className="app-button app-button--secondary" to="/dashboard/appointments">
          Volver a turnos
        </Link>
      </section>
    );
  }

  const status = appointment.status.toLowerCase();
  const clientRecord = clients.find((c) => c.id === appointment.clientId);
  const lawyerRecord = lawyers.find((l) => l.id === appointment.lawyerId);
  const linkedCase = cases.find((c) => String(c.id) === String(appointment.caseId));
  const clientPhoneDigits = String(clientRecord?.phone ?? '').replace(/[^\d]/g, '');

  const displayTitle =
    appointment.title === 'Solicitud de turno' && status !== 'solicitado'
      ? appointment.reason || 'Consulta jurídica'
      : appointment.title || appointment.clientName;

  const calendarTitle = `Turno Cantori Abogados: ${displayTitle}`;
  const calendarLocation = appointment.isVirtual
    ? appointment.meetingUrl || 'Videollamada'
    : appointment.location || 'Cantori Abogados · Zona Rosario';
  const calendarDetails = `${appointment.reason || ''}${
    appointment.notes ? `\nNotas: ${appointment.notes}` : ''
  }`.trim();

  return (
    <section className="app-page">
      <div style={{ marginBottom: 12 }}>
        <button
          type="button"
          className="app-button app-button--ghost"
          style={{ minHeight: 34, padding: '0 10px', fontSize: '0.85rem' }}
          onClick={() => navigate('/dashboard/appointments')}
        >
          <ArrowLeft size={15} /> Volver a turnos
        </button>
      </div>

      <div className="app-page__header">
        <div className="app-identity">
          <span className="app-avatar">
            <CalendarClock size={24} />
          </span>
          <div>
            <p className="app-page__eyebrow">Turno · {appointment.area || 'Consulta jurídica'}</p>
            <h2 className="app-page__title">{displayTitle}</h2>
            <p className="app-page__subtitle">
              {appointment.clientName} · Abog. {appointment.lawyerName}
            </p>
          </div>
        </div>
        <div className="app-page__toolbar">
          <span className={`appointment-details__status ${getStatusClass(appointment.status)}`}>
            {appointment.status}
          </span>
          {canManage && status === 'solicitado' && (
            <button
              type="button"
              className="app-button app-button--primary"
              disabled={Boolean(updatingStatus)}
              onClick={() => handleStatus('confirmado')}
            >
              {updatingStatus === 'confirmado' ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />
                  Confirmando...
                </>
              ) : (
                'Confirmar turno'
              )}
            </button>
          )}
          {canManage && status !== 'realizado' && (
            <>
              <button
                type="button"
                className="app-button app-button--secondary"
                onClick={openDetailsEditor}
              >
                <Pencil size={15} /> Editar detalles
              </button>
              <button
                type="button"
                className="app-button app-button--secondary"
                onClick={() => setEditing(true)}
              >
                Reprogramar horario
              </button>
            </>
          )}
          {canManage && status !== 'realizado' && status !== 'cancelado' && (
            <button
              type="button"
              className="app-button app-button--danger"
              disabled={Boolean(updatingStatus)}
              onClick={() => handleStatus('cancelado')}
            >
              {updatingStatus === 'cancelado' ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />
                  Cancelando...
                </>
              ) : (
                'Cancelar turno'
              )}
            </button>
          )}
        </div>
      </div>

      {/* Banner de Modalidad */}
      <div className="appt-modality-banner">
        <div>
          <span className="case-kpi__eyebrow">
            {appointment.isVirtual ? 'Modalidad a distancia' : 'Modalidad presencial'}
          </span>
          <p style={{ margin: '4px 0 0', fontWeight: 600 }}>
            {appointment.isVirtual
              ? appointment.meetingUrl
                ? 'Videollamada programada (enlace activo)'
                : 'Videollamada — falta cargar el enlace de reunión'
              : appointment.location || 'Cantori Abogados · Zona Rosario'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {appointment.isVirtual && appointment.meetingUrl && (
            <a
              href={appointment.meetingUrl}
              target="_blank"
              rel="noreferrer"
              className="app-button app-button--primary"
            >
              <Video size={16} />
              Unirse a videollamada
            </a>
          )}
          {canManage && appointment.isVirtual && !appointment.meetingUrl && status !== 'realizado' && (
            <button
              type="button"
              className="app-button app-button--secondary"
              onClick={openDetailsEditor}
            >
              Cargar link Meet / Zoom
            </button>
          )}
        </div>
      </div>

      {/* Cuerpo equilibrado en 2 Columnas */}
      <div className="appt-workspace__grid">
        <div className="appt-workspace__main">
          <div className="app-panel">
            <h3 className="app-panel__title">Agenda y motivo</h3>
            <dl className="app-detail-grid">
              <div>
                <dt>Fecha</dt>
                <dd>{formatDate(appointment.date, preferences.dateFormat)}</dd>
              </div>
              <div>
                <dt>Horario</dt>
                <dd>
                  {appointment.time} a {appointment.endTime} hs
                </dd>
              </div>
              <div>
                <dt>Fuero / Especialidad</dt>
                <dd>{appointment.area || '—'}</dd>
              </div>
              <div>
                <dt>Motivo de consulta</dt>
                <dd>{appointment.reason || 'Sin motivo especificado.'}</dd>
              </div>
            </dl>
            {appointment.notes && (
              <div
                style={{
                  marginTop: 14,
                  paddingTop: 12,
                  borderTop: '1px solid rgba(148,163,184,0.2)',
                }}
              >
                <span className="case-kpi__eyebrow">Notas de preparación</span>
                <p className="app-text" style={{ margin: '4px 0 0' }}>
                  {appointment.notes}
                </p>
              </div>
            )}
          </div>

          <div className="app-panel">
            <h3 className="app-panel__title">Calendario y recordatorios</h3>
            <div className="appt-sync-grid">
              <a
                className="app-button app-button--secondary"
                href={buildGoogleCalendarUrl({
                  title: calendarTitle,
                  date: appointment.date,
                  time: appointment.time,
                  endTime: appointment.endTime,
                  location: calendarLocation,
                  details: calendarDetails,
                })}
                target="_blank"
                rel="noreferrer"
              >
                <CalendarPlus size={15} /> Agregar a Google Calendar
              </a>
              <button
                type="button"
                className="app-button app-button--secondary"
                onClick={() =>
                  downloadIcsEvent({
                    uid: `app-${appointment.id}`,
                    title: calendarTitle,
                    date: appointment.date,
                    time: appointment.time,
                    endTime: appointment.endTime,
                    location: calendarLocation,
                    details: calendarDetails,
                    filename: `turno-${appointment.date}.ics`,
                  })
                }
              >
                <Download size={15} /> Descargar .ics (iPhone / Outlook)
              </button>
              {canManage && (
                <a
                  className="app-button app-button--secondary"
                  href={buildHearingReminderWhatsAppUrl({
                    clientName: appointment.clientName,
                    clientPhone: clientRecord?.phone,
                    lawyerName: appointment.lawyerName,
                    date: formatDate(appointment.date, preferences.dateFormat),
                    time: appointment.time,
                    location: appointment.location,
                    isVirtual: appointment.isVirtual,
                    meetingUrl: appointment.meetingUrl,
                    notes: appointment.notes || appointment.reason,
                  })}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle size={15} /> Recordatorio WhatsApp (24 hs)
                </a>
              )}
              {canManage && status !== 'cancelado' && status !== 'realizado' && (
                <button
                  type="button"
                  className="app-button app-button--secondary"
                  onClick={async () => {
                    try {
                      await appointmentsApi.sendReminderEmail(appointment.id);
                      showToast({
                        variant: 'success',
                        message: 'Recordatorio por correo enviado al cliente y al abogado.',
                      });
                    } catch (err) {
                      showToast({
                        variant: 'danger',
                        message: err.message || 'No se pudo enviar el recordatorio por correo.',
                      });
                    }
                  }}
                >
                  <Mail size={15} /> Enviar recordatorio por mail
                </button>
              )}
            </div>
          </div>
        </div>

        <aside className="appt-workspace__sidebar">
          <div className="app-panel">
            <h3 className="app-panel__title">Cliente</h3>
            <dl className="app-detail-grid">
              <div>
                <dt>Nombre</dt>
                <dd>{appointment.clientName}</dd>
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
            </dl>
          </div>

          <div className="app-panel">
            <h3 className="app-panel__title">Abogado asignado</h3>
            <dl className="app-detail-grid">
              <div>
                <dt>Profesional</dt>
                <dd>{appointment.lawyerName}</dd>
              </div>
              {lawyerRecord?.phone && (
                <div>
                  <dt>Teléfono</dt>
                  <dd>{formatPhone(lawyerRecord.phone)}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="app-panel">
            <h3 className="app-panel__title">Expediente vinculado</h3>
            {linkedCase ? (
              <Link
                to={`/dashboard/cases/${linkedCase.id}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  padding: '12px 14px',
                  borderRadius: 12,
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  background: 'rgba(255, 255, 255, 0.02)',
                  textDecoration: 'none',
                  color: 'inherit',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FolderOpen size={16} />
                  <strong>{linkedCase.caseNumber}</strong>
                </div>
                <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{linkedCase.title}</span>
                <span style={{ fontSize: '0.8rem', opacity: 0.78 }}>
                  {linkedCase.cuij ? `CUIJ ${linkedCase.cuij}` : 'Extrajudicial'}
                  {linkedCase.court ? ` · ${linkedCase.court}` : ''}
                </span>
              </Link>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                <p className="app-text" style={{ margin: 0 }}>
                  Primera consulta sin expediente asociado todavía.
                </p>
                {canManage && (
                  <Link to="/dashboard/cases" className="app-button app-button--secondary">
                    Ir a expedientes
                  </Link>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Modal Editar Detalles / Modalidad / Meet */}
      <Modal show={editingDetails} onHide={() => setEditingDetails(false)} centered>
        <Form onSubmit={handleSaveDetails}>
          <Modal.Header closeButton>
            <Modal.Title>Editar detalles y modalidad del turno</Modal.Title>
          </Modal.Header>
          <Modal.Body style={{ display: 'grid', gap: 12 }}>
            <Form.Group controlId="editApptTitle">
              <Form.Label>Título *</Form.Label>
              <Form.Control
                type="text"
                required
                value={detailsForm.title}
                onChange={(e) => setDetailsForm((p) => ({ ...p, title: e.target.value }))}
              />
            </Form.Group>
            <Form.Group controlId="editApptReason">
              <Form.Label>Motivo de consulta</Form.Label>
              <Form.Control
                type="text"
                value={detailsForm.reason}
                onChange={(e) => setDetailsForm((p) => ({ ...p, reason: e.target.value }))}
              />
            </Form.Group>
            <Form.Group controlId="editApptModality">
              <Form.Label>Modalidad</Form.Label>
              <Form.Select
                value={detailsForm.isVirtual ? 'virtual' : 'presencial'}
                onChange={(e) =>
                  setDetailsForm((p) => ({ ...p, isVirtual: e.target.value === 'virtual' }))
                }
              >
                <option value="presencial">Presencial en estudio</option>
                <option value="virtual">Videollamada (Google Meet / Zoom)</option>
              </Form.Select>
            </Form.Group>
            {detailsForm.isVirtual ? (
              <Form.Group controlId="editApptMeet">
                <Form.Label>Enlace de videollamada (Meet / Zoom)</Form.Label>
                <Form.Control
                  type="url"
                  placeholder="https://meet.google.com/..."
                  value={detailsForm.meetingUrl}
                  onChange={(e) => setDetailsForm((p) => ({ ...p, meetingUrl: e.target.value }))}
                />
              </Form.Group>
            ) : (
              <Form.Group controlId="editApptLocation">
                <Form.Label>Ubicación</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="Cantori Abogados · Zona Rosario"
                  value={detailsForm.location}
                  onChange={(e) => setDetailsForm((p) => ({ ...p, location: e.target.value }))}
                />
              </Form.Group>
            )}
            <Form.Group controlId="editApptNotes">
              <Form.Label>Notas de preparación</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={detailsForm.notes}
                onChange={(e) => setDetailsForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setEditingDetails(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={savingDetails}>
              {savingDetails ? 'Guardando...' : 'Guardar cambios'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <NewAppointment
        key={editing ? (appointment?.id ?? 'new') : 'closed'}
        show={editing}
        appointment={appointment}
        onHide={() => setEditing(false)}
        onSubmit={handleEdit}
        lawyers={lawyers}
        clients={clients}
        cases={cases}
        appointments={appointments}
        user={user}
      />
    </section>
  );
};

export default AppointmentPage;
