import { useMemo } from 'react';
import { Alert, Button, Spinner } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router';
import { Award, Briefcase, CalendarClock, FileText, Mail, Phone, UserRound } from 'lucide-react';
import { useDashboardData } from '../../../services/data/dashboardData.context';
import { ROLES } from '../../../services/consts/roles';
import { getStatusClass, getStatusLabel } from '../../cases/Cases.data';
import NotFound from '../../../routes/notFound/NotFound';
import '../../clients/clients.css';

const isValidEntityId = (value) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value ?? '')) ||
  /^cantori-/i.test(String(value ?? ''));

const SCHEDULE_DAY_LABELS = {
  0: 'Dom',
  1: 'Lun',
  2: 'Mar',
  3: 'Mié',
  4: 'Jue',
  5: 'Vie',
  6: 'Sáb',
};

const formatLawyerSchedule = (schedule) => {
  if (!schedule) return 'Sin horarios configurados';
  try {
    const parsed = typeof schedule === 'string' ? JSON.parse(schedule) : schedule;
    const days = Array.isArray(parsed?.days)
      ? parsed.days.map((d) => SCHEDULE_DAY_LABELS[Number(d)] ?? d).join(', ')
      : '';
    const slots = Array.isArray(parsed?.slots) ? parsed.slots.join(', ') : '';
    if (!days && !slots) return 'Sin horarios configurados';
    return `${days || 'Días sin definir'} · ${slots || 'Horarios sin definir'}`;
  } catch {
    return String(schedule);
  }
};

const LawyerPage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { users, lawyers, clients, cases, appointments, loading } = useDashboardData();

  const lawyer = useMemo(() => {
    const fromLawyers = (lawyers ?? []).find((entry) => String(entry.id) === String(userId));
    if (fromLawyers) return fromLawyers;
    return (users ?? []).find(
      (entry) => String(entry.id) === String(userId) && entry.role === ROLES.ABOGADO,
    );
  }, [lawyers, users, userId]);

  const lawyerCases = useMemo(
    () =>
      (cases ?? []).filter(
        (legalCase) =>
          String(legalCase.lawyerId) === String(userId) ||
          (legalCase.lawyerIds ?? []).map(String).includes(String(userId)),
      ),
    [cases, userId],
  );

  const lawyerClients = useMemo(() => {
    const linkedIds = new Set();
    lawyerCases.forEach((c) => {
      if (c.clientId) linkedIds.add(String(c.clientId));
    });
    (appointments ?? []).forEach((a) => {
      if (String(a.lawyerId) === String(userId) && a.clientId) {
        linkedIds.add(String(a.clientId));
      }
    });
    return (clients ?? []).filter((c) => linkedIds.has(String(c.id)));
  }, [lawyerCases, appointments, clients, userId]);

  if (!isValidEntityId(userId)) {
    return <NotFound />;
  }

  if (loading) {
    return (
      <section className="app-page">
        <p className="app-page__subtitle d-flex align-items-center gap-2">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          Cargando abogado...
        </p>
      </section>
    );
  }

  if (!lawyer) {
    return (
      <section className="app-page">
        <Alert variant="danger">No se encontró el abogado solicitado.</Alert>
        <Link className="app-button app-button--secondary" to="/dashboard/users">
          Volver a usuarios
        </Link>
      </section>
    );
  }

  const specialties = Array.isArray(lawyer.specialties) ? lawyer.specialties : [];

  return (
    <section className="app-page">
      <div className="app-page__header">
        <div className="client-page__identity">
          <span className="client-card__avatar">
            <Briefcase size={24} />
          </span>
          <div>
            <p className="app-page__eyebrow">Abogado</p>
            <h2 className="app-page__title">{lawyer.name}</h2>
            <p className="app-page__subtitle">
              DNI: {lawyer.dni || 'Sin DNI'} · Matrícula: {lawyer.barNumber || 'Sin matrícula'}
            </p>
          </div>
        </div>
        <Button
          type="button"
          className="app-button app-button--secondary"
          onClick={() => navigate('/dashboard/users')}
        >
          Volver
        </Button>
      </div>

      <div className="app-panel">
        <h3 className="app-panel__title">Datos profesionales y contacto</h3>
        <div className="client-page__contact-list">
          <p className="client-page__contact">
            <Mail size={16} /> {lawyer.email || 'Sin correo registrado'}
          </p>
          <p className="client-page__contact">
            <Phone size={16} /> {lawyer.phone || 'Sin teléfono registrado'}
          </p>
          <p className="client-page__contact">
            <Award size={16} />{' '}
            {specialties.length > 0 ? specialties.join(', ') : 'Sin especialidades asignadas'}
          </p>
          <p className="client-page__contact">
            <CalendarClock size={16} /> {formatLawyerSchedule(lawyer.schedule)}
          </p>
        </div>
      </div>

      <div className="app-panel">
        <h3 className="app-panel__title">Clientes vinculados ({lawyerClients.length})</h3>
        {lawyerClients.length > 0 ? (
          <div className="app-grid-cards">
            {lawyerClients.map((client) => (
              <Link
                key={client.id}
                to={`/dashboard/clients/${client.id}`}
                className="client-card"
              >
                <span className="client-card__avatar">
                  <UserRound size={20} />
                </span>
                <span className="client-card__name">{client.name}</span>
                <span className="client-card__meta">DNI: {client.dni || 'Sin DNI'}</span>
                <span className="client-card__meta">
                  <Mail size={14} /> {client.email || 'Sin correo'}
                </span>
                <span className="client-card__meta">
                  <Phone size={14} /> {client.phone || 'Sin teléfono'}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="app-page__subtitle">Este abogado no tiene clientes vinculados todavía.</p>
        )}
      </div>

      <div className="app-panel">
        <h3 className="app-panel__title">Expedientes asignados ({lawyerCases.length})</h3>
        {lawyerCases.length > 0 ? (
          <ul className="client-page__cases">
            {lawyerCases.map((legalCase) => (
              <li key={legalCase.id} className="client-page__case-folder">
                <Link to={`/dashboard/cases/${legalCase.id}`}>
                  <span className="client-page__case-tab">
                    <FileText size={12} aria-hidden="true" />
                    {legalCase.caseNumber}
                  </span>
                  <span className="client-page__case-main">
                    <span>{legalCase.title}</span>
                  </span>
                  <span className={`cases-item__status ${getStatusClass(legalCase.status)}`}>
                    {getStatusLabel(legalCase.status)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="app-page__subtitle">Este abogado no tiene expedientes asignados.</p>
        )}
      </div>
    </section>
  );
};

export default LawyerPage;
