import { Outlet } from 'react-router';
import ToggleTheme from '../shared/toggleTheme/ToggleTheme.jsx';
import './auth.css';

const AuthLayout = () => (
  <main className="auth-page">
    <div className="auth-theme-toggle">
      <ToggleTheme />
    </div>
    <div className="auth-grid">
      <aside className="auth-aside">
        <div className="auth-brand">
          <span className="auth-mark auth-mark--cantori" aria-hidden="true">
            <span>C</span>
          </span>
          <div className="auth-brand__wordmark">
            <strong>Cantori</strong>
            <span>Abogados</span>
          </div>
          <p className="auth-brand__tagline">Estudio jurídico integral · Zona Rosario</p>
        </div>
      </aside>

      <section className="auth-panel">
        <Outlet />
      </section>
    </div>
  </main>
);

export default AuthLayout;
