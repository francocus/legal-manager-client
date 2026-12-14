import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Briefcase,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  MapPin,
  UserRound,
  X,
} from 'lucide-react';
import { getStatusClass } from '../../appointments/Appointments.data';
import { addDays, getDateKey, getMonday, isSameDate, pad } from '../Calendar.data';
import { MONTH_NAMES } from '../../../services/consts/calendarConsts';
import './MobileCalendarView.css';

const SHORT_WEEK_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const FULL_DAY_NAMES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

const formatAgendaHeading = (date) =>
  `${FULL_DAY_NAMES[date.getDay()]} ${date.getDate()} de ${MONTH_NAMES[date.getMonth()].toLowerCase()}`;

const getMonthGridDays = (cursorDate) => {
  const firstOfMonth = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), 1);
  const lastOfMonth = new Date(cursorDate.getFullYear(), cursorDate.getMonth() + 1, 0);
  const gridStart = getMonday(firstOfMonth);
  const days = [];
  let current = gridStart;

  while (current <= lastOfMonth || days.length % 7 !== 0) {
    days.push(new Date(current));
    current = addDays(current, 1);
  }
  return days;
};

const MobileCalendarView = ({
  viewMode,
  onViewModeChange,
  cursorDate,
  selectedDate,
  today,
  appointmentsByDate,
  onDateChange,
  onMovePeriod,
  onGoToday,
  userRole,
}) => {
  const navigate = useNavigate();
  const [sheetAppointment, setSheetAppointment] = useState(null);

  const weekStart = useMemo(() => getMonday(cursorDate), [cursorDate]);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)),
    [weekStart],
  );
  const monthDays = useMemo(() => getMonthGridDays(cursorDate), [cursorDate]);

  const headerTitle = useMemo(() => {
    if (viewMode === 'month') {
      return `${MONTH_NAMES[cursorDate.getMonth()]} ${cursorDate.getFullYear()}`;
    }
    const end = weekDays[6];
    const startMonth = MONTH_NAMES[weekStart.getMonth()].slice(0, 3);
    const endMonth = MONTH_NAMES[end.getMonth()].slice(0, 3);
    if (weekStart.getMonth() === end.getMonth()) {
      return `${pad(weekStart.getDate())}–${pad(end.getDate())} ${MONTH_NAMES[end.getMonth()]} ${end.getFullYear()}`;
    }
    return `${pad(weekStart.getDate())} ${startMonth} – ${pad(end.getDate())} ${endMonth} ${end.getFullYear()}`;
  }, [viewMode, cursorDate, weekStart, weekDays]);

  const selectedDayAppointments = useMemo(() => {
    const list = appointmentsByDate[getDateKey(selectedDate)] ?? [];
    return [...list].sort((a, b) => String(a.time ?? '').localeCompare(String(b.time ?? '')));
  }, [appointmentsByDate, selectedDate]);

  const isSelectedToday = isSameDate(selectedDate, today);

  const renderDots = (date) => {
    const dayEvents = appointmentsByDate[getDateKey(date)] ?? [];
    if (dayEvents.length === 0) return <span className="mcal-dots" aria-hidden="true" />;
    return (
      <span className="mcal-dots" aria-hidden="true">
        {dayEvents.slice(0, 3).map((ev) => (
          <span key={ev.id} className={`mcal-dot ${getStatusClass(ev.status)}`} />
        ))}
      </span>
    );
  };

  return (
    <div className="mcal">
      {/* Compact Header */}
      <div className="mcal-top">
        <div className="mcal-top__row">
          <div className="mcal-nav">
            <button
              type="button"
              className="mcal-icon-btn"
              aria-label="Período anterior"
              onClick={() => onMovePeriod(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <h2 className="mcal-title">{headerTitle}</h2>
            <button
              type="button"
              className="mcal-icon-btn"
              aria-label="Período siguiente"
              onClick={() => onMovePeriod(1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <button
            type="button"
            className={`mcal-today-btn${isSelectedToday ? ' is-current' : ''}`}
            onClick={onGoToday}
          >
            Hoy
          </button>
        </div>

        <div className="mcal-segmented" role="tablist" aria-label="Vista de calendario">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'week'}
            className={viewMode === 'week' ? 'is-active' : ''}
            onClick={() => onViewModeChange('week')}
          >
            Semana
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'month'}
            className={viewMode === 'month' ? 'is-active' : ''}
            onClick={() => onViewModeChange('month')}
          >
            Mes
          </button>
        </div>
      </div>

      {/* Calendar Strip (Week) or Compact Grid (Month) */}
      <div className="mcal-calendar-card">
        <div className="mcal-weekdays" aria-hidden="true">
          {SHORT_WEEK_LETTERS.map((letter, idx) => (
            <span key={idx}>{letter}</span>
          ))}
        </div>

        {viewMode === 'week' ? (
          <div className="mcal-week-strip">
            {weekDays.map((day) => {
              const selected = isSameDate(day, selectedDate);
              const isToday = isSameDate(day, today);
              return (
                <button
                  key={getDateKey(day)}
                  type="button"
                  className={`mcal-day-cell${selected ? ' is-selected' : ''}${isToday ? ' is-today' : ''}`}
                  onClick={() => onDateChange(day)}
                >
                  <span className="mcal-day-num">{day.getDate()}</span>
                  {renderDots(day)}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mcal-month-grid">
            {monthDays.map((day) => {
              const selected = isSameDate(day, selectedDate);
              const isToday = isSameDate(day, today);
              const outside = day.getMonth() !== cursorDate.getMonth();
              return (
                <button
                  key={getDateKey(day)}
                  type="button"
                  className={`mcal-day-cell mcal-day-cell--month${selected ? ' is-selected' : ''}${isToday ? ' is-today' : ''}${outside ? ' is-outside' : ''}`}
                  onClick={() => onDateChange(day)}
                >
                  <span className="mcal-day-num">{day.getDate()}</span>
                  {renderDots(day)}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected Day Agenda */}
      <div className="mcal-agenda">
        <div className="mcal-agenda__header">
          <h3>{formatAgendaHeading(selectedDate)}</h3>
          <span className="mcal-agenda__count">
            {selectedDayAppointments.length === 0
              ? 'Libre'
              : selectedDayAppointments.length === 1
                ? '1 turno'
                : `${selectedDayAppointments.length} turnos`}
          </span>
        </div>

        {selectedDayAppointments.length === 0 ? (
          <div className="mcal-empty">
            <CalendarDays size={22} className="mcal-empty__icon" />
            <p>No hay turnos programados para este día.</p>
          </div>
        ) : (
          <ul className="mcal-agenda__list">
            {selectedDayAppointments.map((appointment) => {
              const titleText = appointment.reason || appointment.title || 'Consulta jurídica';
              const participantText =
                userRole === 'cliente'
                  ? `Abog. ${appointment.lawyerName}`
                  : appointment.clientName;
              return (
                <li key={appointment.id}>
                  <button
                    type="button"
                    className={`mcal-event ${getStatusClass(appointment.status)}`}
                    onClick={() => setSheetAppointment(appointment)}
                  >
                    <div className="mcal-event__time">
                      <Clock size={12} />
                      <span>{appointment.time || '--:--'}</span>
                    </div>
                    <div className="mcal-event__body">
                      <strong>{titleText}</strong>
                      <span>{participantText}</span>
                    </div>
                    <span
                      className={`appointment-details__status mcal-event__status ${getStatusClass(appointment.status)}`}
                    >
                      {appointment.status}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Turno Detail Bottom Sheet */}
      {sheetAppointment && (
        <div
          className="mobile-sheet-backdrop"
          role="presentation"
          onClick={() => setSheetAppointment(null)}
        >
          <div
            className="mobile-sheet mcal-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Detalle del turno"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mobile-sheet__handle" aria-hidden="true" />
            <div className="mobile-sheet__header">
              <div className="mcal-sheet__title-wrap">
                <strong>{sheetAppointment.reason || sheetAppointment.title || 'Turno'}</strong>
                <span
                  className={`appointment-details__status ${getStatusClass(sheetAppointment.status)}`}
                >
                  {sheetAppointment.status}
                </span>
              </div>
              <button
                type="button"
                className="mobile-sheet__close"
                aria-label="Cerrar detalle"
                onClick={() => setSheetAppointment(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="mcal-sheet__details">
              <div className="mcal-sheet__row">
                <Clock size={15} />
                <span>
                  {sheetAppointment.date} · {sheetAppointment.time}
                  {sheetAppointment.endTime ? ` - ${sheetAppointment.endTime}` : ''} hs
                </span>
              </div>
              <div className="mcal-sheet__row">
                <UserRound size={15} />
                <span>
                  Cliente: <strong>{sheetAppointment.clientName}</strong>
                </span>
              </div>
              <div className="mcal-sheet__row">
                <Briefcase size={15} />
                <span>
                  Abogado: <strong>{sheetAppointment.lawyerName}</strong>
                </span>
              </div>
              {sheetAppointment.caseNumber &&
                sheetAppointment.caseNumber !== 'Sin expediente' && (
                  <div className="mcal-sheet__row">
                    <FileText size={15} />
                    <span>Expediente: {sheetAppointment.caseNumber}</span>
                  </div>
                )}
              {sheetAppointment.location && (
                <div className="mcal-sheet__row">
                  <MapPin size={15} />
                  <span>{sheetAppointment.location}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              className="app-button app-button--primary mcal-sheet__cta"
              onClick={() => {
                const isCaseEv =
                  sheetAppointment.kind === 'hearing' || sheetAppointment.kind === 'deadline';
                const targetUrl = isCaseEv
                  ? `/dashboard/cases/${sheetAppointment.caseId}`
                  : `/dashboard/appointments/${sheetAppointment.id}`;
                setSheetAppointment(null);
                navigate(targetUrl);
              }}
            >
              {sheetAppointment.kind === 'hearing' || sheetAppointment.kind === 'deadline'
                ? 'Ir al expediente'
                : 'Ver detalle completo'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MobileCalendarView;
