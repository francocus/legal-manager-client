import { getAppointmentAccent } from '../../appointments/Appointments.data';

const AppointmentChip = ({ appointment, compact = false, selected, onSelect }) => {
  const accentClass = getAppointmentAccent(appointment);
  return (
    <button
      type="button"
      className={`appointment-chip ${accentClass} ${selected ? 'is-selected' : ''} ${compact ? 'is-compact' : ''}`}
      onClick={() => onSelect(appointment)}
    >
      <span className="appointment-chip__time">
        {appointment.endTime ? `${appointment.time} - ${appointment.endTime}` : appointment.time}
      </span>
      <span className={`appointment-chip__client ${accentClass}`}>{appointment.clientName}</span>
    </button>
  );
};

export default AppointmentChip;
