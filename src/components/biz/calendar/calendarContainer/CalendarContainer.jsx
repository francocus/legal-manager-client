import { useContext, useMemo, useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router';
import { Video } from 'lucide-react';
import { AuthenticationContext } from '../../../services/auth/authentication.context';
import { useDashboardData } from '../../../services/data/dashboardData.context';
import { usePreferences } from '../../../services/preferences/preferences.context';
import { calendarApi } from '../../../services/api/calendarApi';
import { formatDate } from '../../../services/utils/format';
import { getStatusClass } from '../../appointments/Appointments.data';
import { useToast } from '../../../shared/toast/toast.context';
import MonthView from '../monthView/MonthView';
import WeekView from '../weekView/WeekView';
import MobileCalendarView from '../mobileCalendarView/MobileCalendarView';
import { useIsMobile } from '../../../services/hooks/useIsMobile';
import {
  addDays,
  addMonths,
  formatMonthTitle,
  getDateKey,
  getMonday,
  isSameDate,
  pad,
  parseDate,
} from '../Calendar.data';
import { MONTH_NAMES } from '../../../services/consts/calendarConsts';
import '../../appointments/appointments.css';
import '../../dashboard/dashboard.css';

const CalendarContainer = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthenticationContext);
  const { appointments, cases, loading, error } = useDashboardData();
  const { preferences } = usePreferences();
  const { showToast } = useToast();
  const isMobile = useIsMobile(768);
  const [today] = useState(() => new Date());
  const [viewMode, setViewMode] = useState('week');
  const [cursorDate, setCursorDate] = useState(today);
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [feedUrl, setFeedUrl] = useState('');
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [typeFilters, setTypeFilters] = useState({
    appointment: true,
    hearing: true,
    deadline: true,
  });

  const isStaff = user?.role === 'admin' || user?.role === 'abogado';

  const toggleTypeFilter = (kind) => {
    setTypeFilters((prev) => ({ ...prev, [kind]: !prev[kind] }));
  };

  const visibleEvents = useMemo(() => {
    const appEvents = typeFilters.appointment
      ? appointments
          .filter((appointment) => {
            if (user?.role === 'cliente') return appointment.clientId === user.id;
            return true;
          })
          .map((a) => ({ ...a, kind: 'appointment' }))
      : [];

    const hearingEvents = typeFilters.hearing
      ? (cases ?? [])
          .filter(
            (c) =>
              c.nextHearingDate &&
              !['cerrado', 'archivado'].includes(String(c.status ?? '').toLowerCase()),
          )
          .map((c) => ({
            id: `hearing-${c.id}`,
            caseId: c.id,
            kind: 'hearing',
            date: c.nextHearingDate,
            dateObject: parseDate(c.nextHearingDate),
            time: `${c.nextHearingTime || '09:00'} · Aud.`,
            rawTime: c.nextHearingTime || '09:00',
            endTime: '',
            clientName: c.caseNumber,
            lawyerName: c.lawyerName,
            caseNumber: c.caseNumber,
            title: c.title,
            location: c.nextHearingLocation || c.court || 'Tribunales',
            reason: c.nextHearingNotes || c.title,
            notes: '',
            status: 'audiencia',
          }))
      : [];

    const deadlineEvents =
      isStaff && typeFilters.deadline
        ? (cases ?? [])
            .filter(
              (c) =>
                c.criticalDeadlineDate &&
                !['cerrado', 'archivado'].includes(String(c.status ?? '').toLowerCase()),
            )
            .map((c) => ({
              id: `deadline-${c.id}`,
              caseId: c.id,
              kind: 'deadline',
              date: c.criticalDeadlineDate,
              dateObject: parseDate(c.criticalDeadlineDate),
              time: 'Plazo fatal',
              rawTime: '',
              endTime: '',
              clientName: c.caseNumber,
              lawyerName: c.lawyerName,
              caseNumber: c.caseNumber,
              title: c.criticalDeadlineLabel || 'Vencimiento procesal',
              location: c.court || '',
              reason: c.title,
              notes: '',
              status: 'vencimiento',
            }))
        : [];

    return [...appEvents, ...hearingEvents, ...deadlineEvents];
  }, [appointments, cases, user, isStaff, typeFilters]);

  const appointmentsByDate = useMemo(
    () =>
      visibleEvents.reduce(
        (grouped, eventItem) => ({
          ...grouped,
          [eventItem.date]: [...(grouped[eventItem.date] ?? []), eventItem],
        }),
        {},
      ),
    [visibleEvents],
  );

  const handleOpenSync = async () => {
    setSyncModalOpen(true);
    if (feedUrl) return;
    try {
      setLoadingFeed(true);
      const res = await calendarApi.getFeedUrl();
      setFeedUrl(res?.url || '');
    } catch (err) {
      showToast({
        variant: 'danger',
        message: err.message || 'No se pudo generar el enlace de sincronización.',
      });
    } finally {
      setLoadingFeed(false);
    }
  };

  const handleCopyFeed = async () => {
    if (!feedUrl) return;
    try {
      await navigator.clipboard.writeText(feedUrl);
      showToast({ variant: 'success', message: 'Enlace iCal copiado al portapapeles.' });
    } catch {
      showToast({ variant: 'info', message: 'Copiá el enlace manualmente desde el campo.' });
    }
  };

  const selectedDayAppointments = appointmentsByDate[getDateKey(selectedDate)] ?? [];
  const weekStart = getMonday(cursorDate);
  const weekEnd = addDays(weekStart, 6);
  const visibleTitle =
    viewMode === 'month'
      ? formatMonthTitle(cursorDate)
      : `${pad(weekStart.getDate())} - ${pad(weekEnd.getDate())} ${MONTH_NAMES[weekEnd.getMonth()]} ${weekEnd.getFullYear()}`;

  const selectDate = (date) => {
    setSelectedDate(date);
    setCursorDate(date);
    setSelectedAppointment(null);
  };

  const selectAppointment = (appointment) => {
    setSelectedAppointment(appointment);
    setSelectedDate(appointment.dateObject);
    setCursorDate(appointment.dateObject);
  };

  const movePeriod = (amount) => {
    setCursorDate((prev) =>
      viewMode === 'month' ? addMonths(prev, amount) : addDays(prev, amount * 7),
    );
  };

  const isCurrentPeriod =
    viewMode === 'month'
      ? cursorDate.getMonth() === today.getMonth() &&
        cursorDate.getFullYear() === today.getFullYear()
      : isSameDate(getMonday(cursorDate), getMonday(today));
  const periodButtonLabel = isCurrentPeriod
    ? viewMode === 'month'
      ? 'Este mes'
      : 'Esta semana'
    : 'Volver a hoy';

  if (isMobile) {
    return (
      <section className="dashboard-content">
        {error && (
          <Alert className="dashboard-message dashboard-message--error" variant="danger">
            {error}
          </Alert>
        )}
        {loading ? (
          <p className="appointments-calendar__empty">Cargando agenda...</p>
        ) : (
          <MobileCalendarView
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            cursorDate={cursorDate}
            selectedDate={selectedDate}
            today={today}
            appointmentsByDate={appointmentsByDate}
            onDateChange={selectDate}
            onMovePeriod={movePeriod}
            onGoToday={() => selectDate(today)}
            userRole={user?.role}
          />
        )}
      </section>
    );
  }

  return (
    <section className="dashboard-content">
      <div className="dashboard-calendar">
        <div className="dashboard-calendar__hero">
          <div>
            <p className="dashboard-overview__eyebrow">Agenda integral del estudio</p>
            <h2 className="dashboard-calendar__title">{visibleTitle}</h2>
          </div>

          <div className="appointments-calendar-controls appointments-calendar-controls--inline">
            <div className="appointments-period-controls">
              <button type="button" onClick={() => movePeriod(-1)} aria-label="Período anterior">
                {'<'}
              </button>
              <button type="button" onClick={() => selectDate(today)}>
                {periodButtonLabel}
              </button>
              <button type="button" onClick={() => movePeriod(1)} aria-label="Período siguiente">
                {'>'}
              </button>
            </div>

            <div className="appointments-view-toggle">
              {['week', 'month'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={viewMode === mode ? 'is-active' : ''}
                  onClick={() => setViewMode(mode)}
                >
                  {mode === 'week' ? 'Semana' : 'Mes'}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="app-button app-button--secondary calendar-sync-btn"
              onClick={handleOpenSync}
            >
              Sincronizar Google / iPhone
            </button>
          </div>
        </div>

        <div className="calendar-legend-bar" aria-label="Filtros y referencias de color">
          <button
            type="button"
            className={`calendar-legend-chip ${typeFilters.appointment ? 'is-on' : 'is-off'}`}
            onClick={() => toggleTypeFilter('appointment')}
          >
            <span className="calendar-legend-dot calendar-legend-dot--confirmed" />
            Turnos confirmados
          </button>
          <span className="calendar-legend-static">
            <span className="calendar-legend-dot calendar-legend-dot--pending" />
            Turnos solicitados
          </span>
          <button
            type="button"
            className={`calendar-legend-chip ${typeFilters.hearing ? 'is-on' : 'is-off'}`}
            onClick={() => toggleTypeFilter('hearing')}
          >
            <span className="calendar-legend-dot calendar-legend-dot--hearing" />
            Audiencias / Comparecencias
          </button>
          {isStaff && (
            <button
              type="button"
              className={`calendar-legend-chip ${typeFilters.deadline ? 'is-on' : 'is-off'}`}
              onClick={() => toggleTypeFilter('deadline')}
            >
              <span className="calendar-legend-dot calendar-legend-dot--deadline" />
              Plazos fatales
            </button>
          )}
        </div>

        {error && (
          <Alert className="dashboard-message dashboard-message--error" variant="danger">
            {error}
          </Alert>
        )}

        {loading ? (
          <p className="appointments-calendar__empty">Cargando agenda...</p>
        ) : (
          <div className="dashboard-calendar__layout">
            <div className="dashboard-calendar__board">
              {viewMode === 'month' ? (
                <MonthView
                  cursorDate={cursorDate}
                  selectedDate={selectedDate}
                  today={today}
                  appointmentsByDate={appointmentsByDate}
                  onDateChange={selectDate}
                  onSelectAppointment={selectAppointment}
                />
              ) : (
                <WeekView
                  cursorDate={cursorDate}
                  selectedDate={selectedDate}
                  selectedAppointment={selectedAppointment}
                  appointmentsByDate={appointmentsByDate}
                  onDateChange={selectDate}
                  onSelectAppointment={selectAppointment}
                />
              )}
            </div>

            <aside className="dashboard-calendar__details">
              <span className="appointment-details__eyebrow">
                {(() => {
                  const ev = selectedAppointment ?? selectedDayAppointments[0];
                  if (!ev) return 'Detalle de agenda';
                  if (ev.kind === 'hearing') return 'Audiencia / Comparecencia';
                  if (ev.kind === 'deadline') return 'Vencimiento / Plazo fatal';
                  return 'Detalle del turno';
                })()}
              </span>
              {(selectedAppointment ?? selectedDayAppointments[0]) ? (
                (() => {
                  const appointment = selectedAppointment ?? selectedDayAppointments[0];
                  const isCaseEvent =
                    appointment.kind === 'hearing' || appointment.kind === 'deadline';
                  const hasCaseLink =
                    Boolean(appointment.caseId) &&
                    appointment.caseNumber &&
                    appointment.caseNumber !== 'Sin expediente';
                  return (
                    <>
                      <h3>{isCaseEvent ? appointment.title : appointment.clientName}</h3>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                        <span
                          className={`appointment-details__status ${getStatusClass(appointment.status)}`}
                        >
                          {appointment.status}
                        </span>
                        {!isCaseEvent && appointment.isVirtual && (
                          <span className="appointment-details__status is-hearing">
                            Videollamada
                          </span>
                        )}
                      </div>

                      <dl className="appointment-details__grid">
                        <div>
                          <dt>Fecha</dt>
                          <dd>{formatDate(appointment.date, preferences.dateFormat)}</dd>
                        </div>
                        {(appointment.rawTime || (!isCaseEvent && appointment.time)) && (
                          <div>
                            <dt>Horario</dt>
                            <dd>
                              {appointment.endTime
                                ? `${appointment.time} a ${appointment.endTime} hs`
                                : `${appointment.rawTime || appointment.time} hs`}
                            </dd>
                          </div>
                        )}
                        <div>
                          <dt>Abogado/s</dt>
                          <dd>{appointment.lawyerName}</dd>
                        </div>
                        <div>
                          <dt>Expediente</dt>
                          <dd>
                            {hasCaseLink ? (
                              <Link
                                to={`/dashboard/cases/${appointment.caseId}`}
                                style={{ color: '#7dd3fc', textDecoration: 'underline' }}
                              >
                                {appointment.caseNumber}
                              </Link>
                            ) : (
                              appointment.caseNumber
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt>{!isCaseEvent && appointment.isVirtual ? 'Modalidad' : 'Lugar'}</dt>
                          <dd>
                            {!isCaseEvent && appointment.isVirtual ? (
                              appointment.meetingUrl ? (
                                <a
                                  href={appointment.meetingUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    color: '#7dd3fc',
                                    textDecoration: 'underline',
                                  }}
                                >
                                  <Video size={14} /> Unirse a videollamada
                                </a>
                              ) : (
                                'Videollamada (enlace a confirmar)'
                              )
                            ) : (
                              appointment.location || 'Cantori Abogados · Rosario'
                            )}
                          </dd>
                        </div>
                        {appointment.reason && (
                          <div>
                            <dt>{isCaseEvent ? 'Carátula / Detalle' : 'Motivo'}</dt>
                            <dd>{appointment.reason}</dd>
                          </div>
                        )}
                      </dl>

                      {appointment.notes && (
                        <p className="appointment-details__notes">{appointment.notes}</p>
                      )}

                      <div style={{ marginTop: 6 }}>
                        {isCaseEvent ? (
                          <button
                            type="button"
                            className="app-button app-button--primary"
                            style={{ width: '100%' }}
                            onClick={() => navigate(`/dashboard/cases/${appointment.caseId}`)}
                          >
                            Abrir expediente
                          </button>
                        ) : (
                          <Link
                            className="app-button app-button--secondary"
                            style={{ width: '100%' }}
                            to={`/dashboard/appointments/${appointment.id}`}
                          >
                            Ver turno completo
                          </Link>
                        )}
                      </div>
                    </>
                  );
                })()
              ) : (
                <p>Seleccioná un evento del calendario para ver su ficha y accesos rápidos.</p>
              )}
            </aside>
          </div>
        )}
      </div>

      <Modal show={syncModalOpen} onHide={() => setSyncModalOpen(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Sincronizar con Google Calendar / iPhone</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p style={{ fontSize: '0.92rem' }}>
            Pegá este enlace privado una sola vez en tu calendario para ver automáticamente tus
            turnos y audiencias{isStaff ? ' (y plazos fatales)' : ''}:
          </p>
          {loadingFeed ? (
            <p>Generando enlace...</p>
          ) : (
            <Form.Control
              type="text"
              readOnly
              value={feedUrl}
              onClick={(e) => e.target.select()}
              className="mb-3"
            />
          )}
          <ul style={{ fontSize: '0.86rem', paddingLeft: 18, marginBottom: 0 }}>
            <li>
              <strong>Google Calendar:</strong> Otros calendarios (+) → <em>Desde URL</em> → pegá el
              enlace.
            </li>
            <li>
              <strong>iPhone / Apple Calendar:</strong> Calendarios → Agregar calendario →{' '}
              <em>Agregar suscripción</em>.
            </li>
          </ul>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setSyncModalOpen(false)}>
            Cerrar
          </Button>
          <Button variant="primary" disabled={!feedUrl} onClick={handleCopyFeed}>
            Copiar enlace iCal
          </Button>
        </Modal.Footer>
      </Modal>
    </section>
  );
};

export default CalendarContainer;
