import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';
import {
  CalendarDays,
  ChevronRight,
  Clock,
  FolderOpen,
  House,
  LayoutGrid,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { ROLES } from '../../../services/consts/roles';
import './MobileBottomNav.css';

const PRIMARY_ITEMS_BY_ROLE = {
  [ROLES.CLIENTE]: [
    { to: '/dashboard/home', label: 'Inicio', Icon: House },
    { to: '/dashboard/calendar', label: 'Agenda', Icon: CalendarDays },
    { to: '/dashboard/appointments', label: 'Turnos', Icon: Clock },
    { to: '/dashboard/cases', label: 'Casos', Icon: FolderOpen },
  ],
  [ROLES.ABOGADO]: [
    { to: '/dashboard/home', label: 'Inicio', Icon: House },
    { to: '/dashboard/calendar', label: 'Agenda', Icon: CalendarDays },
    { to: '/dashboard/appointments', label: 'Turnos', Icon: Clock },
    { to: '/dashboard/cases', label: 'Casos', Icon: FolderOpen },
    { to: '/dashboard/clients', label: 'Clientes', Icon: Users },
  ],
  [ROLES.ADMIN]: [
    { to: '/dashboard/home', label: 'Inicio', Icon: House },
    { to: '/dashboard/calendar', label: 'Agenda', Icon: CalendarDays },
    { to: '/dashboard/appointments', label: 'Turnos', Icon: Clock },
    { to: '/dashboard/cases', label: 'Casos', Icon: FolderOpen },
  ],
};

const ADMIN_MORE_ITEMS = [
  {
    to: '/dashboard/clients',
    label: 'Clientes',
    description: 'Directorio de clientes y expedientes asociados',
    Icon: Users,
  },
  {
    to: '/dashboard/users',
    label: 'Usuarios',
    description: 'Administración de abogados, clientes y administradores',
    Icon: UserCog,
  },
];

const MobileBottomNav = ({ role }) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isAdminRole = role === ROLES.ADMIN;
  const items = PRIMARY_ITEMS_BY_ROLE[role] ?? PRIMARY_ITEMS_BY_ROLE[ROLES.CLIENTE];
  const isMoreActive =
    isAdminRole &&
    ADMIN_MORE_ITEMS.some((entry) => location.pathname.startsWith(entry.to));

  const handleMoreNavigate = (to) => {
    setMoreOpen(false);
    navigate(to);
  };

  return (
    <>
      {moreOpen && (
        <div
          className="mobile-sheet-backdrop"
          role="presentation"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="mobile-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Más secciones"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mobile-sheet__handle" aria-hidden="true" />
            <div className="mobile-sheet__header">
              <strong>Gestión del estudio</strong>
              <button
                type="button"
                className="mobile-sheet__close"
                aria-label="Cerrar menú"
                onClick={() => setMoreOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="mobile-sheet__list">
              {ADMIN_MORE_ITEMS.map((entry) => {
                const active = location.pathname.startsWith(entry.to);
                const ItemIcon = entry.Icon;
                return (
                  <button
                    key={entry.to}
                    type="button"
                    className={`mobile-sheet__item${active ? ' is-active' : ''}`}
                    onClick={() => handleMoreNavigate(entry.to)}
                  >
                    <span className="mobile-sheet__item-icon">
                      <ItemIcon size={20} />
                    </span>
                    <span className="mobile-sheet__item-copy">
                      <strong>{entry.label}</strong>
                      <span>{entry.description}</span>
                    </span>
                    <ChevronRight size={18} className="mobile-sheet__item-arrow" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav className="mobile-bottom-nav" aria-label="Navegación móvil">
        {items.map((item) => {
          const NavIcon = item.Icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `mobile-bottom-nav__item${isActive ? ' is-active' : ''}`}
              onClick={() => setMoreOpen(false)}
            >
              <span className="mobile-bottom-nav__icon">
                <NavIcon size={20} strokeWidth={2.1} />
              </span>
              <span className="mobile-bottom-nav__label">{item.label}</span>
            </NavLink>
          );
        })}

        {isAdminRole && (
          <button
            type="button"
            className={`mobile-bottom-nav__item${isMoreActive || moreOpen ? ' is-active' : ''}`}
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((prev) => !prev)}
          >
            <span className="mobile-bottom-nav__icon">
              <LayoutGrid size={20} strokeWidth={2.1} />
            </span>
            <span className="mobile-bottom-nav__label">Más</span>
          </button>
        )}
      </nav>
    </>
  );
};

export default MobileBottomNav;
