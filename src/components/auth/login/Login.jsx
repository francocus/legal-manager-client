import { useContext, useEffect, useState } from 'react';
import { Button } from 'react-bootstrap';
import { useNavigate } from 'react-router';
import { ArrowRight, Briefcase, ShieldCheck, UserCheck, UserRound } from 'lucide-react';
import { AuthenticationContext } from '../../services/auth/authentication.context.jsx';
import { SESSION_EXPIRED_KEY } from '../../services/consts/storageKeys';
import { useToast } from '../../shared/toast/toast.context';

const DEMO_ACCOUNTS = [
  {
    label: 'Pablo Cantori',
    roleTag: 'Titular / Administrador',
    subtitle: 'Gestión integral del estudio, equipo, usuarios y papelera',
    email: 'admin.cantori@estudiocantori.com.ar',
    password: 'Pablo123!',
    Icon: ShieldCheck,
  },
  {
    label: 'Dr. Pablo Cantori',
    roleTag: 'Abogado',
    subtitle: 'Expedientes, movimientos SISFE, audiencias, plazos y agenda',
    email: 'pablo@estudiocantori.com.ar',
    password: 'Pablo123!',
    Icon: Briefcase,
  },
  {
    label: 'Dr. Joaquín Méndez',
    roleTag: 'Colega Asociado',
    subtitle: 'Causas compartidas en firma conjunta y seguimiento',
    email: 'joaquin@estudiocantori.com.ar',
    password: 'Joaquin123!',
    Icon: UserCheck,
  },
  {
    label: 'Laura Gómez',
    roleTag: 'Cliente',
    subtitle: 'Portal de transparencia 24/7, documentación y solicitud de turnos',
    email: 'laura.gomez@gmail.com',
    password: 'Laura123!',
    Icon: UserRound,
  },
];

const Login = () => {
  const { handleUserLogin } = useContext(AuthenticationContext);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [loadingEmail, setLoadingEmail] = useState(null);

  useEffect(() => {
    if (sessionStorage.getItem(SESSION_EXPIRED_KEY)) {
      sessionStorage.removeItem(SESSION_EXPIRED_KEY);
      showToast({
        variant: 'warning',
        message: 'Tu sesión expiró. Elegí un perfil para ingresar de nuevo.',
      });
    }
  }, [showToast]);

  const handleQuickLogin = async (demoAccount) => {
    try {
      setLoadingEmail(demoAccount.email);
      await handleUserLogin({
        email: demoAccount.email,
        password: demoAccount.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      showToast({
        variant: 'danger',
        message:
          err?.message ||
          'No se pudo iniciar sesión con la cuenta demo. Verificá que la API esté disponible.',
      });
    } finally {
      setLoadingEmail(null);
    }
  };

  return (
    <div className="auth-box auth-box--login">
      <div className="auth-box__head">
        <span className="auth-eyebrow">Cantori Abogados · Demo interactiva</span>
        <h1>Elegí un perfil</h1>
        <p>Ingresá con un clic para explorar el sistema según cada rol del estudio.</p>
      </div>

      <div className="d-grid gap-2 mt-2">
        {DEMO_ACCOUNTS.map((demoAccount) => {
          const { Icon } = demoAccount;
          const isLoading = loadingEmail === demoAccount.email;
          return (
            <Button
              key={demoAccount.email}
              type="button"
              variant="outline-secondary"
              disabled={Boolean(loadingEmail)}
              onClick={() => handleQuickLogin(demoAccount)}
              className="text-start d-flex justify-content-between align-items-center"
              style={{
                padding: '12px 14px',
                borderRadius: 14,
                borderColor: 'rgba(148, 163, 184, 0.28)',
                background: 'rgba(255, 255, 255, 0.04)',
                color: 'inherit',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <span
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 11,
                    display: 'grid',
                    placeItems: 'center',
                    background: 'rgba(56, 189, 248, 0.14)',
                    color: '#7dd3fc',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={18} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '0.94rem' }}>{demoAccount.label}</strong>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: 'rgba(148, 163, 184, 0.16)',
                      }}
                    >
                      {demoAccount.roleTag}
                    </span>
                  </div>
                  <span style={{ display: 'block', fontSize: '0.78rem', opacity: 0.72 }}>
                    {demoAccount.subtitle}
                  </span>
                </div>
              </div>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, flexShrink: 0, opacity: 0.85 }}>
                {isLoading ? 'Ingresando…' : <ArrowRight size={16} />}
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
};

export default Login;
