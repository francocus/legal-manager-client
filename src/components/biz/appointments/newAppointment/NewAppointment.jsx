import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Form, Modal, Spinner } from 'react-bootstrap';
import { MapPin, Video } from 'lucide-react';
import { ROLES } from '../../../services/consts/roles';
import {
  addDays,
  addHour,
  addMonths,
  formatMonthTitle,
  getDateKey,
  getMonday,
  pad,
  parseDate,
} from '../../calendar/Calendar.data';
import { DAY_NAMES, WEEK_DAY_NAMES, SLOTS, MONTH_NAMES } from '../../../services/consts/calendarConsts';
import {
  LEGAL_SPECIALTIES,
  normalizeSpecialties,
  normalizeSpecialty,
} from '../../../services/consts/specialties';

const formatCaseArea = (area) => {
  const normalized = normalizeSpecialties(area);
  return normalized.length ? normalized.join(', ') : String(area ?? '').trim();
};
import { appointmentsApi } from '../../../services/api/appointmentsApi';
import { useToast } from '../../../shared/toast/toast.context';

const emptyForm = {
  lawyerId: '',
  date: '',
  time: '',
  reason: '',
  caseId: '',
  area: '',
  isVirtual: false,
  meetingUrl: '',
};
const todayKey = getDateKey(addDays(new Date(), 1));

const parseLawyerWorkingDays = (lawyer) => {
  if (!lawyer?.schedule) return new Set([1, 2, 3, 4, 5]);
  try {
    const parsed =
      typeof lawyer.schedule === 'string' ? JSON.parse(lawyer.schedule) : lawyer.schedule;
    if (Array.isArray(parsed?.days) && parsed.days.length > 0) {
      return new Set(parsed.days.map(Number));
    }
  } catch {
    // Fallback to Mon-Fri
  }
  return new Set([1, 2, 3, 4, 5]);
};

// Initial form for every open cycle: editing reschedules only (date/time)
// while creation starts empty, with the abogado's own lawyerId prefilled.
const buildInitialForm = (appointment, user) => {
  if (appointment) {
    return {
      date: appointment.date,
      time: appointment.time,
      reason: appointment.reason,
      caseId: appointment.caseId || '',
      area: normalizeSpecialty(appointment.area) || '',
    };
  }
  if (user?.role === 'abogado') {
    return { ...emptyForm, lawyerId: user.id };
  }
  return { ...emptyForm };
};
const NewAppointment = ({
  show,
  onHide,
  onSubmit,
  lawyers,
  clients,
  cases = [],
  user,
  appointments = [],
  appointment,
}) => {
  const { showToast } = useToast();
  // Every open cycle remounts this modal (callers key it), so state starts
  // from lazy initializers instead of on-show reset effects.
  const [isEdit] = useState(() => Boolean(appointment));
  const [form, setForm] = useState(() => buildInitialForm(appointment, user));
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });

  useEffect(() => {
    let active = true;
    const loadSlots = async () => {
      setSlots([]);
      if (isEdit || !form.lawyerId || !form.date) {
        setLoadingSlots(false);
        return;
      }
      setLoadingSlots(true);
      try {
        const availableSlots = await appointmentsApi.getAvailability(form.lawyerId, form.date);
        if (active) setSlots(availableSlots);
      } catch (_error) {
        if (active) setSlots([]);
      } finally {
        if (active) setLoadingSlots(false);
      }
    };

    loadSlots();
    return () => {
      active = false;
    };
  }, [form.date, form.lawyerId, isEdit]);

  const monthStart = calendarMonth;
  const monthGridStart = getMonday(monthStart);
  const totalCells =
    addDays(monthGridStart, 35).getMonth() === monthStart.getMonth() ? 42 : 35;
  const monthDays = Array.from({ length: totalCells }, (_, index) =>
    addDays(monthGridStart, index),
  );
  const busyDates = appointments
    .filter(({ lawyerId, status }) => String(lawyerId) === form.lawyerId && status !== 'cancelado')
    .reduce((dates, { date }) => ({ ...dates, [date]: true }), {});

  const selectedLawyer = useMemo(
    () => (lawyers ?? []).find((l) => String(l.id) === String(form.lawyerId)),
    [lawyers, form.lawyerId],
  );
  const workingDays = useMemo(() => parseLawyerWorkingDays(selectedLawyer), [selectedLawyer]);

  const selectableClients = useMemo(() => {
    if (user?.role !== 'abogado') return clients ?? [];
    const linkedIds = new Set();
    (cases ?? []).forEach((c) => {
      const matchLawyer =
        String(c.lawyerId) === String(user.id) ||
        (c.lawyerIds ?? []).map(String).includes(String(user.id));
      if (matchLawyer && c.clientId) linkedIds.add(String(c.clientId));
    });
    (appointments ?? []).forEach((a) => {
      if (String(a.lawyerId) === String(user.id) && a.clientId) {
        linkedIds.add(String(a.clientId));
      }
    });
    return (clients ?? []).filter((c) => linkedIds.has(String(c.id)));
  }, [user, clients, cases, appointments]);

  const selectedClientId = form.clientId || (user?.role === 'cliente' ? user?.id : undefined);

  const availableCases = cases.filter((c) => {
    if (c.status === 'cerrado') return false;
    if (selectedClientId && String(c.clientId) !== String(selectedClientId)) return false;
    if (user?.role === 'abogado') {
      const matchLawyer =
        String(c.lawyerId) === String(user.id) ||
        (c.lawyerIds ?? []).map(String).includes(String(user.id));
      if (!matchLawyer) return false;
    }
    return true;
  });

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    if (!form.date || !form.time || !form.reason.trim() || (!isEdit && !form.lawyerId))
      return setMessage(
        isEdit ? 'Completa fecha, horario y motivo.' : 'Completa abogado, fecha, horario y motivo.',
      );

    // clientId is required by the contract: the cliente role always requests
    // for itself (Guid from the claims), the other roles must select a client.
    const clientId = form.clientId || (user?.role === 'cliente' ? user?.id : undefined);
    if (!isEdit && user?.role !== 'cliente' && !clientId)
      return setMessage('Selecciona un cliente para el turno.');
    if (!isEdit && form.date < todayKey)
      return setMessage('La fecha no puede ser anterior al día de hoy.');
    try {
      setLoading(true);
      const selectedCase = availableCases.find((c) => c.id === form.caseId);
      const resolvedArea = form.caseId
        ? formatCaseArea(selectedCase?.area) || undefined
        : normalizeSpecialty(form.area) || undefined;

      // Creating posts the contract body (no status: the backend computes
      // 'Pendiente') with Guid string ids; editing reschedules only
      // date/time/endTime.
      await onSubmit(
        isEdit
          ? appointment
          : {
              ...form,
              clientId,
              lawyerId: form.lawyerId,
              caseId: form.caseId || undefined,
              area: resolvedArea,
              title: 'Solicitud de turno',
              endTime: addHour(form.time),
            },
        isEdit
          ? {
              date: form.date,
              time: form.time,
              endTime: addHour(form.time),
            }
          : undefined,
      );
      showToast({
        variant: 'success',
        message: isEdit
          ? 'Turno actualizado correctamente.'
          : user?.role === 'cliente'
            ? 'Turno solicitado correctamente.'
            : 'Turno agendado y confirmado.',
      });
      onHide();
    } catch (error) {
      setMessage(error.message || `No se pudo ${isEdit ? 'modificar' : 'solicitar'} el turno.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      show={show}
      centered
      backdrop="static"
      onHide={onHide}
      dialogClassName={`cases-modal__dialog ${isEdit ? '' : 'appointment-request-modal__dialog'}`}
      contentClassName="cases-modal__content"
      backdropClassName="cases-modal__backdrop"
    >
      <Modal.Header className="cases-modal__header" closeButton closeVariant="white">
        <div>
          <p className="cases-modal__eyebrow">Agenda</p>
          <Modal.Title>
            {isEdit
              ? 'Modificar turno'
              : user?.role === 'cliente'
                ? 'Solicitar turno'
                : 'Agendar turno'}
          </Modal.Title>
        </div>
      </Modal.Header>
      <Form className="cases-form text-white" onSubmit={submit}>
        <Modal.Body className={`cases-modal__body ${isEdit ? '' : 'appointment-request-modal'}`}>
          {message && <Alert variant="danger">{message}</Alert>}

          {!isEdit && user?.role !== 'cliente' && (
            <Form.Group className="mb-3">
              <Form.Label>Cliente <span className="text-danger">*</span></Form.Label>
              <Form.Select
                value={form.clientId || ''}
                onChange={(event) =>
                  setForm({ ...form, clientId: event.target.value, caseId: '' })
                }
              >
                <option value="">Seleccionar cliente</option>
                {selectableClients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          )}

          {/* The lawyer is schedule-locked at creation; reschedule does not
              accept lawyerId. */}
          {user?.role !== 'abogado' && !isEdit && (
            <Form.Group className="mb-3">
              <Form.Label>Abogado <span className="text-danger">*</span></Form.Label>
              <Form.Select
                value={form.lawyerId || ''}
                onChange={(event) =>
                  setForm({ ...form, lawyerId: event.target.value, date: '', time: '' })
                }
              >
                <option value="">Seleccionar abogado</option>
                {lawyers?.map((lawyer) => (
                  <option key={lawyer.id} value={lawyer.id}>
                    {lawyer.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          )}

          {!isEdit && (
            <>
              <Form.Group className="mb-3">
                <Form.Label>Expediente asociado (opcional)</Form.Label>
                <Form.Select
                  value={form.caseId || ''}
                  onChange={(event) => setForm({ ...form, caseId: event.target.value })}
                >
                  <option value="">Sin expediente asociado</option>
                  {availableCases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.caseNumber ? `${c.caseNumber} — ` : ''}
                      {c.title}
                    </option>
                  ))}
                </Form.Select>
                {form.caseId && (
                  <Form.Text className="text-info" style={{ display: 'block', marginTop: 4 }}>
                    Área legal heredada del expediente:{' '}
                    {formatCaseArea(availableCases.find((c) => c.id === form.caseId)?.area) ||
                      'General'}
                  </Form.Text>
                )}
              </Form.Group>

              {!form.caseId && (
                <Form.Group className="mb-3">
                  <Form.Label>Área legal (opcional)</Form.Label>
                  <Form.Select
                    value={form.area || ''}
                    onChange={(event) =>
                      setForm({ ...form, area: normalizeSpecialty(event.target.value) || '' })
                    }
                  >
                    <option value="">Sin especificar</option>
                    {LEGAL_SPECIALTIES.map((specialty) => (
                      <option key={specialty} value={specialty}>
                        {specialty}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              )}
            </>
          )}

          {isEdit ? (
            <>
              <Form.Group className="mb-3">
                <Form.Label>Fecha <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  type="date"
                  value={form.date}
                  onChange={(event) => setForm({ ...form, date: event.target.value })}
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Horario <span className="text-danger">*</span></Form.Label>
                <Form.Select
                  value={form.time}
                  onChange={(event) => setForm({ ...form, time: event.target.value })}
                >
                  {SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </>
          ) : (
            <div className="appointment-request-modal__grid">
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                  }}
                >
                  <button
                    type="button"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#9fb8cc',
                      cursor: 'pointer',
                      fontSize: '1.1rem',
                      padding: '0 6px',
                    }}
                    onClick={() => setCalendarMonth((m) => addMonths(m, -1))}
                  >
                    {'<'}
                  </button>
                  <span className="appointment-request-modal__month" style={{ margin: 0 }}>
                    {formatMonthTitle(monthStart)}
                  </span>
                  <button
                    type="button"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#9fb8cc',
                      cursor: 'pointer',
                      fontSize: '1.1rem',
                      padding: '0 6px',
                    }}
                    onClick={() => setCalendarMonth((m) => addMonths(m, 1))}
                  >
                    {'>'}
                  </button>
                </div>
                <div className="appointment-request-modal__calendar">
                  {WEEK_DAY_NAMES.map((dayName) => (
                    <span key={dayName}>{dayName}</span>
                  ))}
                  {monthDays.map((date) => {
                    const dateKey = getDateKey(date);
                    const dayOfWeek = date.getDay();
                    const isSunday = dayOfWeek === 0;
                    const isLawyerAvailable = form.lawyerId ? workingDays.has(dayOfWeek) : false;
                    const isDisabled = dateKey < todayKey || isSunday || !isLawyerAvailable;
                    const isOutOfMonth = date.getMonth() !== monthStart.getMonth();
                    return (
                      <button
                        key={dateKey}
                        type="button"
                        disabled={isDisabled}
                        className={`${form.date === dateKey ? 'is-selected' : ''} ${busyDates[dateKey] ? 'has-appointments' : ''} ${isOutOfMonth || isDisabled ? 'is-muted' : ''}`}
                        onClick={() => setForm({ ...form, date: dateKey, time: '' })}
                      >
                        {date.getDate()}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="appointment-request-modal__slots">
                <strong>Horarios <span className="text-danger">*</span></strong>
                {form.date ? (
                  <span>
                    {DAY_NAMES[parseDate(form.date).getDay()]} {pad(parseDate(form.date).getDate())}{' '}
                    de {MONTH_NAMES[parseDate(form.date).getMonth()]}
                  </span>
                ) : (
                  <span>Selecciona una fecha</span>
                )}
                {loadingSlots ? (
                  <p className="d-flex align-items-center gap-2">
                    <Spinner as="span" animation="border" size="sm" aria-hidden="true" />
                    Cargando horarios...
                  </p>
                ) : slots.length ? (
                  slots.map((slot) => (
                    <label key={slot} className={form.time === slot ? 'is-selected' : ''}>
                      <span>{slot}</span>
                      <input
                        type="radio"
                        name="slot"
                        checked={form.time === slot}
                        onChange={() => setForm({ ...form, time: slot })}
                      />
                    </label>
                  ))
                ) : (
                  <p>No hay horarios disponibles.</p>
                )}
              </div>
            </div>
          )}
          {/* Editing cannot change the reason: reschedule accepts only
              date/time/endTime. */}
          {!isEdit && (
            <div className="mt-3" style={{ display: 'grid', gap: 10 }}>
              <Form.Group>
                <Form.Label>Modalidad de atención</Form.Label>
                <div className="appt-modality-toggle" role="group" aria-label="Modalidad de atención">
                  <button
                    type="button"
                    className={`appt-modality-option${!form.isVirtual ? ' is-active' : ''}`}
                    onClick={() => setForm({ ...form, isVirtual: false, meetingUrl: '' })}
                  >
                    <MapPin size={15} />
                    Presencial
                  </button>
                  <button
                    type="button"
                    className={`appt-modality-option${form.isVirtual ? ' is-active' : ''}`}
                    onClick={() => setForm({ ...form, isVirtual: true })}
                  >
                    <Video size={15} />
                    A distancia (Videollamada)
                  </button>
                </div>
              </Form.Group>
              {form.isVirtual &&
                (user?.role === ROLES.CLIENTE ? (
                  <p className="appt-modality-note">
                    El enlace de la videollamada se generará automáticamente cuando el estudio
                    confirme tu turno.
                  </p>
                ) : (
                  <Form.Group>
                    <Form.Label>Enlace de videollamada (opcional)</Form.Label>
                    <Form.Control
                      type="url"
                      placeholder="https://meet.google.com/... (si se deja vacío, se genera al confirmar)"
                      value={form.meetingUrl}
                      onChange={(event) => setForm({ ...form, meetingUrl: event.target.value })}
                    />
                  </Form.Group>
                ))}
            </div>
          )}
          <Form.Group className={isEdit ? '' : 'mt-3'}>
            <Form.Label>{isEdit ? 'Motivo' : 'Motivo breve'} <span className="text-danger">*</span></Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={form.reason}
              readOnly={isEdit}
              placeholder={isEdit ? undefined : 'Motivo breve de la consulta...'}
              onChange={(event) => setForm({ ...form, reason: event.target.value })}
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer className="cases-modal__footer">
          <Button
            type="button"
            variant="secondary"
            className="cases-form__button cases-form__button--secondary appointment-cancel-button"
            onClick={onHide}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            className="cases-form__button cases-form__button--primary appointment-submit-button"
            disabled={loading}
          >
            {loading
              ? isEdit
                ? 'Guardando...'
                : user?.role === 'cliente'
                  ? 'Solicitando...'
                  : 'Agendando...'
              : isEdit
                ? 'Guardar cambios'
                : 'Confirmar cita'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default NewAppointment;
