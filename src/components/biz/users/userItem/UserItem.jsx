import { Spinner } from 'react-bootstrap';
import {
  getRoleClass,
  getActiveClass,
  getAccountStatusLabel,
  getRoleLabel,
} from '../../users/User.data.js';

const UserItem = ({
  id,
  name,
  dni,
  email,
  role,
  active,
  emailConfirmed = true,
  verifying = false,
  onVerify,
  onEdit,
  onDelete,
  onSelect,
  isCurrentUser,
}) => {
  const handleRowClick = onSelect
    ? () => onSelect({ id, name, dni, email, role, active, emailConfirmed })
    : undefined;

  return (
    <tr className={`user-row${onSelect ? ' is-clickable' : ''}`} onClick={handleRowClick}>
      <td className="user-cell user-cell--main">
        <div className="user-main">
          <span className="user-main__name">{name}</span>
          <span className="user-main__dni">DNI: {dni}</span>
        </div>
      </td>

      <td className="user-cell">
        <span className={`user-chip user-chip--role ${getRoleClass(role)}`}>
          {getRoleLabel(role)}
        </span>
      </td>

      <td className="user-cell user-cell--muted">{email}</td>

      <td className="user-cell">
        <span
          className={`user-chip user-chip--status ${getActiveClass(active, emailConfirmed)}`}
        >
          {getAccountStatusLabel(active, emailConfirmed)}
        </span>
      </td>

      <td className="user-cell user-cell--actions">
        <div className="user-actions">
          {active && !emailConfirmed && onVerify ? (
            <button
              className="user-action user-action--verify"
              type="button"
              title="Verificar cuenta manualmente"
              aria-label="Verificar cuenta manualmente"
              disabled={verifying}
              onClick={(event) => {
                event.stopPropagation();
                onVerify(id);
              }}
            >
              {verifying ? (
                <Spinner animation="border" size="sm" aria-hidden="true" />
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor">
                  <path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" />
                </svg>
              )}
            </button>
          ) : null}
          <button
            className="user-action user-action--edit"
            type="button"
            title="Editar usuario"
            aria-label="Editar usuario"
            onClick={(event) => {
              event.stopPropagation();
              onEdit?.({ id, name, dni, email, role, active, emailConfirmed });
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M4 17.25V20h2.75L18.81 7.94l-2.75-2.75L4 17.25Zm14.71-9.54a.996.996 0 0 0 0-1.41l-1.01-1.01a.996.996 0 1 0-1.41 1.41l1.01 1.01c.39.39 1.03.39 1.41 0Z" />
            </svg>
          </button>
          <button
            className="user-action user-action--delete"
            type="button"
            title={isCurrentUser ? 'No puedes eliminar tu propio usuario' : 'Eliminar usuario'}
            aria-label="Eliminar usuario"
            onClick={(event) => {
              event.stopPropagation();
              onDelete?.(id);
            }}
            disabled={isCurrentUser}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M9 3.75h6l1 1.5H20v1.5H4v-1.5h4l1-1.5Zm1.5 5.25h1.5v7.5h-1.5v-7.5Zm4.5 0h1.5v7.5H15v-7.5Zm-8.25 0h1.5v7.5h-1.5v-7.5Zm1.5 11.25h9A1.75 1.75 0 0 0 19 18v-8.25H5V18c0 .97.78 1.75 1.75 1.75Z" />
            </svg>
          </button>
        </div>
      </td>
    </tr>
  );
};

export default UserItem;
