import { useContext, useState } from 'react';
import { Alert, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router';
import { AuthenticationContext } from '../../../services/auth/authentication.context';
import { useDashboardData } from '../../../services/data/dashboardData.context';
import { appointmentsApi } from '../../../services/api/appointmentsApi';
import { useToast } from '../../../shared/toast/toast.context';
import { normalizeText } from '../../calendar/Calendar.data.js';
import AppointmentDetails from '../appointmentDetails/AppointmentDetails';
import AppointmentItem from '../appointmentItem/AppointmentItem';
import AppointmentsSearch from '../appointmentsSearch/AppointmentsSearch';
import NewAppointment from '../newAppointment/NewAppointment';
import ConfirmDialog from '../../../shared/confirmDialog/ConfirmDialog';
import { SkeletonRows } from '../../../shared/skeleton/Skeleton';
import EmptyState from '../../../shared/emptyState/EmptyState';
import { ROLES, isAdmin, isLawyer } from '../../../services/consts/roles';
import '../appointments.css';
import '../../trash/trash.css';

const STATUS_OPTIONS = [
  { value: 'all', label: 'Todos los estados' },
  { value: 'solicitado', label: 'Solicitado' },
  { value: 'confirmado', label: 'Confirmado' },
  { value: 'realizado', label: 'Realizado' },
  { value: 'cancelado', label: 'Cancelado' },
];

const AppointmentsContainer = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthenticationContext);
  const { appointments, cases, clients, lawyers, loading, error, refreshAppointments } =
    useDashboardData();
  const { showToast } = useToast();

  const [searchAppointment, setSearchAppointment] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalityFilter, setModalityFilter] = useState('all');
  const [showRequest, setShowRequest] = useState(false);
  const [appointmentToEdit, setAppointmentToEdit] = useState(null);
  const [appointmentToDelete, setAppointmentToDelete] = useState(null);
  const [appointmentToCancel, setAppointmentToCancel] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);

  const userIsAdmin = isAdmin(user?.role);

  // Appointment lifecycle: confirm/cancel are dedicated PATCH endpoints, and
  // 'pendiente'/'finalizado' have no update endpoint (the backend computes
  // 'Finalizado' itself), so any other status value is rejected here.
  const handleStatus = async (appointment, status) => {
    const statusAction = { confirmado: 'confirm', cancelado: 'cancel' }[status];

    if (!statusAction) {
      showToast({
        variant: 'danger',
        message: 'Solo se puede confirmar o cancelar un turno.',
      });
      return;
    }

    setConfirmingId(appointment.id);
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
      setConfirmingId(null);
    }
  };

  const handleRequest = async (form) => {
    await appointmentsApi.create(form);
    await refreshAppointments();
  };

  // The edit modal emits a reschedule payload: { date, time, endTime }.
  const handleEdit = async (appointment, form) => {
    await appointmentsApi.reschedule(appointment.id, form);
    await refreshAppointments();
    setAppointmentToEdit(null);
  };

  const handleDeleteAppointment = async (id) => {
    try {
      await appointmentsApi.remove(id);
      await refreshAppointments();
      setAppointmentToDelete(null);
      showToast({ variant: 'success', message: 'Turno eliminado correctamente.' });
    } catch (deleteError) {
      showToast({
        variant: 'danger',
        message: deleteError.message || 'No se pudo eliminar el turno.',
      });
      throw deleteError;
    }
  };

  const searchValue = normalizeText(searchAppointment.trim());

  const roleFilteredAppointments = appointments.filter((appointment) => {
    if (statusFilter !== 'all' && appointment.status.toLowerCase() !== statusFilter.toLowerCase()) {
      return false;
    }
    if (modalityFilter === 'virtual' && !appointment.isVirtual) return false;
    if (modalityFilter === 'presencial' && appointment.isVirtual) return false;
    if (user?.role === ROLES.CLIENTE) return appointment.clientId === user.id;
    return true;
  });

  const filteredAppointments = searchValue
    ? roleFilteredAppointments.filter((appointment) =>
        normalizeText(
          [
            appointment.clientName,
            appointment.lawyerName,
            appointment.reason,
            appointment.status,
            appointment.caseNumber,
          ].join(' '),
        ).includes(searchValue),
      )
    : roleFilteredAppointments;

  return (
    <section
      className={`appointments-panel ${userIsAdmin ? 'appointments-panel--admin' : ''}${filteredAppointments.length > 0 ? ' has-scroll-content' : ''}`}
    >
      <div className="appointments-toolbar">
        <div>
          <p className="appointments-toolbar__eyebrow">
            {userIsAdmin ? 'Gestión de turnos' : 'Consultas presenciales y por videollamada'}
          </p>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
            <h2>{userIsAdmin ? 'Gestión de turnos' : 'Turnos programados'}</h2>
            {!loading && (
              <span className="cases-count-pill">
                {filteredAppointments.length}{' '}
                {filteredAppointments.length === 1 ? 'turno' : 'turnos'}
              </span>
            )}
          </div>
        </div>

        <div className="appointments-toolbar__actions">
          {userIsAdmin || isLawyer(user?.role) ? (
            <button
              type="button"
              className="trash-entry-button"
              title="Papelera de turnos"
              aria-label="Papelera de turnos"
              onClick={() => navigate('/dashboard/appointments/papelera')}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M9 3.75h6l1 1.5H20v1.5H4v-1.5h4l1-1.5Zm1.5 5.25h1.5v7.5h-1.5v-7.5Zm4.5 0h1.5v7.5H15v-7.5Zm-8.25 0h1.5v7.5h-1.5v-7.5Zm1.5 11.25h9A1.75 1.75 0 0 0 19 18v-8.25H5V18c0 .97.78 1.75 1.75 1.75Z" />
              </svg>
            </button>
          ) : null}

          <Button
            type="button"
            className="appointments-create"
            onClick={() => setShowRequest(true)}
          >
            {user?.role === ROLES.CLIENTE ? 'Solicitar turno' : 'Agendar turno'}
          </Button>
        </div>
      </div>

      <div className="cases-filter-bar" style={{ marginBottom: 18 }}>
        <div className="cases-filter-bar__search">
          <AppointmentsSearch value={searchAppointment} onSearch={setSearchAppointment} />
        </div>
        <div className="cases-filter-bar__selects">
          <select
            className="appointments-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filtrar por estado"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            className="appointments-filter"
            value={modalityFilter}
            onChange={(event) => setModalityFilter(event.target.value)}
            aria-label="Filtrar por modalidad"
          >
            <option value="all">Todas las modalidades</option>
            <option value="presencial">Presencial</option>
            <option value="virtual">Videollamada</option>
          </select>

          {(searchAppointment.trim() || statusFilter !== 'all' || modalityFilter !== 'all') && (
            <button
              type="button"
              className="app-button app-button--secondary cases-filter-bar__clear"
              onClick={() => {
                setSearchAppointment('');
                setStatusFilter('all');
                setModalityFilter('all');
              }}
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      {error ? (
        <Alert className="users-alert" variant="danger">
          {error}
        </Alert>
      ) : null}

      {loading ? (
        <SkeletonRows rows={4} />
      ) : filteredAppointments.length === 0 ? (
        <EmptyState
          title="No se encontraron turnos"
          message="Probá con otro término de búsqueda o cambiá el filtro de estado."
        />
      ) : (
        <>
          {!userIsAdmin && (
            <div className="appointments-cards-grid">
              {filteredAppointments.map((appointment) => (
                <AppointmentDetails
                  key={appointment.id}
                  appointment={appointment}
                  user={user}
                  confirming={confirmingId === appointment.id}
                  onStatus={handleStatus}
                  onCancel={setAppointmentToCancel}
                  onEdit={setAppointmentToEdit}
                  onDelete={setAppointmentToDelete}
                />
              ))}
            </div>
          )}

          {userIsAdmin && (
            <div className="appointments-table-wrap">
              <table className="appointments-table">
                <thead>
                  <tr>
                    <th>Cliente / Abogado</th>
                    <th>Fecha</th>
                    <th>Motivo</th>
                    <th>Estado</th>
                    <th>Acciones Admin</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAppointments.map((appointment) => (
                    <AppointmentItem
                      key={appointment.id}
                      appointment={appointment}
                      confirming={confirmingId === appointment.id}
                      onStatus={handleStatus}
                      onCancel={setAppointmentToCancel}
                      onEdit={setAppointmentToEdit}
                      onDelete={setAppointmentToDelete}
                      onSelect={() => navigate(`/dashboard/appointments/${appointment.id}`)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        show={Boolean(appointmentToDelete)}
        onHide={() => setAppointmentToDelete(null)}
        onConfirm={() => handleDeleteAppointment(appointmentToDelete?.id)}
        title="Dar de baja"
        message="El registro queda desactivado y no se elimina físicamente. ¿Estás seguro que deseas dar de baja el turno de"
        itemName={appointmentToDelete?.clientName}
        confirmLabel="Sí, dar de baja"
      />

      <ConfirmDialog
        show={Boolean(appointmentToCancel)}
        onHide={() => setAppointmentToCancel(null)}
        onConfirm={() => handleStatus(appointmentToCancel, 'cancelado')}
        title="Cancelar turno"
        message="¿Estás seguro que deseas cancelar el turno de"
        itemName={appointmentToCancel?.clientName}
        confirmLabel="Sí, deseo cancelarlo"
      />

      <NewAppointment
        key={
          showRequest || Boolean(appointmentToEdit) ? (appointmentToEdit?.id ?? 'new') : 'closed'
        }
        show={showRequest || Boolean(appointmentToEdit)}
        appointment={appointmentToEdit}
        onHide={() => {
          setShowRequest(false);
          setAppointmentToEdit(null);
        }}
        onSubmit={appointmentToEdit ? handleEdit : handleRequest}
        lawyers={lawyers}
        clients={clients}
        cases={cases}
        appointments={appointments}
        user={user}
      />
    </section>
  );
};

export default AppointmentsContainer;
