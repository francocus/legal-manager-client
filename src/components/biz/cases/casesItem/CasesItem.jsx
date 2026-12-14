import { Link } from 'react-router';
import { AlertTriangle, ArrowUpRight, FileText, Pencil, Trash2 } from 'lucide-react';
import { getDeadlineUrgency, getStatusClass, getStatusLabel } from '../../cases/Cases.data';
import { isAdmin } from '../../../services/consts/roles';

const CasesItem = ({
  currentUser,
  id,
  caseNumber,
  title,
  clientName,
  opposingParty,
  lawyerName,
  area,
  status,
  isExtrajudicial,
  cuij,
  court,
  criticalDeadlineDate,
  criticalDeadlineLabel,
  onEdit,
  onDelete,
}) => {
  const canEdit = isAdmin(currentUser?.role) || currentUser?.role === 'abogado';
  const canDelete = isAdmin(currentUser?.role);
  const deadlineUrgency =
    status !== 'cerrado' ? getDeadlineUrgency(criticalDeadlineDate) : null;

  return (
    <article className="cases-item cases-item--folder">
      <div className="cases-item__folder">
        <Link to={`/dashboard/cases/${id}`} className="cases-item__link">
          <div className="cases-item__top-bar">
            <div className="cases-item__identifiers">
              <span className="cases-item__number">
                <FileText size={13} aria-hidden="true" />
                {caseNumber}
              </span>
              <span
                className={`cases-item__instance-chip ${
                  isExtrajudicial ? 'is-extrajudicial' : 'is-judicial'
                }`}
              >
                {isExtrajudicial ? 'Extrajudicial' : cuij ? `CUIJ ${cuij}` : 'Judicial'}
              </span>
            </div>
            <span className={`cases-item__status ${getStatusClass(status)}`}>
              {getStatusLabel(status)}
            </span>
          </div>

          <h2 className="cases-item__title">{title}</h2>

          <dl className="cases-item__meta-grid">
            <div>
              <dt>Cliente</dt>
              <dd>{clientName}</dd>
            </div>
            {opposingParty ? (
              <div>
                <dt>Contraparte</dt>
                <dd>{opposingParty}</dd>
              </div>
            ) : (
              <div>
                <dt>Fuero</dt>
                <dd>{area || '—'}</dd>
              </div>
            )}
            <div>
              <dt>Abogado/s</dt>
              <dd>{lawyerName}</dd>
            </div>
            {opposingParty && (
              <div>
                <dt>Fuero</dt>
                <dd>{area || '—'}</dd>
              </div>
            )}
            {court && !isExtrajudicial && (
              <div className="cases-item__meta-full">
                <dt>Radicación / Juzgado</dt>
                <dd>{court}</dd>
              </div>
            )}
          </dl>

          {deadlineUrgency && deadlineUrgency.level !== 'normal' && (
            <div
              className="cases-item__deadline-banner"
              style={{
                color: deadlineUrgency.color,
                background: deadlineUrgency.bg,
                borderColor: deadlineUrgency.border,
              }}
            >
              <AlertTriangle size={14} style={{ flexShrink: 0 }} />
              <span>
                <strong>{deadlineUrgency.badge}</strong>
                {criticalDeadlineLabel ? ` · ${criticalDeadlineLabel}` : ''}
              </span>
            </div>
          )}
        </Link>

        <div className="cases-item__card-footer">
          <Link to={`/dashboard/cases/${id}`} className="cases-item__open-link">
            Abrir expediente <ArrowUpRight size={14} />
          </Link>

          {canEdit && (
            <div className="cases-item__card-actions">
              <button
                className="cases-item__icon-btn"
                type="button"
                title="Editar datos de la causa"
                aria-label="Editar expediente"
                onClick={() => onEdit?.(id)}
              >
                <Pencil size={14} />
              </button>
              {canDelete && (
                <button
                  className="cases-item__icon-btn cases-item__icon-btn--danger"
                  type="button"
                  title="Enviar a papelera"
                  aria-label="Eliminar expediente"
                  onClick={() => onDelete?.(id)}
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

export default CasesItem;
