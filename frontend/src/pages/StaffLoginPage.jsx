import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Shield, Lock, KeyRound, MailCheck, AlertCircle, CheckCircle, Eye, EyeOff } from 'lucide-react';
import logotipoImg from '../assets/logotipo.png';
import { staffService } from '../services/staffService';
import '../styles/Login.css';
import '../styles/Register.css';

/**
 * Portal oculto de autenticación para personal de oficina (Analistas y Administradores).
 * - Solo accesible conociendo la ruta exacta (/acceso-staff).
 * - Sin opciones de registro ni recuperación de contraseña.
 * - Doble verificación (2FA) por correo + cambio obligatorio de contraseña temporal en primer acceso.
 */
export default function StaffLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Paso: 'credentials' | '2fa' | 'force-password'
  const [step, setStep] = useState('credentials');
  const [identificador, setIdentificador] = useState('');
  const [clave, setClave] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Estado 2FA
  const [challengeToken, setChallengeToken] = useState('');
  const [correoEnmascarado, setCorreoEnmascarado] = useState('');
  const [codigo2FA, setCodigo2FA] = useState('');
  const [devPreviewCode, setDevPreviewCode] = useState('');

  // Estado Cambio Obligatorio de Contraseña
  const [pendingUser, setPendingUser] = useState(null);
  const [pendingAuthMeta, setPendingAuthMeta] = useState(null);
  const [nuevaClave, setNuevaClave] = useState('');
  const [confirmarClave, setConfirmarClave] = useState('');

  const [error, setError] = useState(() =>
    searchParams.get('expired') === '1'
      ? 'Tu sesión interna fue cerrada. Inicia sesión nuevamente.'
      : ''
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    staffService.clearSession();
  }, []);

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    if (!identificador.trim() || !clave) {
      setError('Credenciales inválidas.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await staffService.login(identificador, clave);
      if (res.ok && res.requires2FA) {
        setChallengeToken(res.challengeToken);
        setCorreoEnmascarado(res.correoEnmascarado || '***@astrobank.com');
        setDevPreviewCode(res.devPreviewCode || '');
        setStep('2fa');
      } else {
        setError(res.mensaje || 'Credenciales inválidas.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handle2FASubmit = async (e) => {
    e.preventDefault();
    if (!codigo2FA.trim()) {
      setError('Ingresa el código de 6 dígitos enviado a tu correo.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await staffService.verify2FA(challengeToken, codigo2FA);
      if (res.ok && res.usuario) {
        if (res.requiereCambioClave) {
          setPendingUser({ ...res.usuario, debeCambiarClave: true });
          setPendingAuthMeta({ expiresAt: res.expiresAt });
          // Guardar sesión temporal para autenticar la petición de cambio de clave
          staffService.saveSession(res.usuario, res);
          setStep('force-password');
        } else {
          staffService.saveSession(res.usuario, res);
          navigate('/panel-staff');
        }
      } else {
        setError(res.mensaje || 'Código de verificación inválido o expirado.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForcePasswordSubmit = async (e) => {
    e.preventDefault();
    if (nuevaClave.length < 8 || nuevaClave.length > 16) {
      setError('La contraseña debe tener entre 8 y 16 caracteres.');
      return;
    }
    if (!/^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,16}$/.test(nuevaClave)) {
      setError('Debe incluir al menos 1 mayúscula, 1 número y 1 carácter especial.');
      return;
    }
    if (nuevaClave !== confirmarClave) {
      setError('Las contraseñas nuevas no coinciden.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await staffService.changePassword(clave, nuevaClave);
      if (res.ok) {
        const updatedUser = {
          ...(pendingUser || {}),
          estadoCuenta: 'activo',
          debeCambiarClave: false
        };
        staffService.saveSession(updatedUser, pendingAuthMeta || {});
        navigate('/panel-staff');
      } else {
        setError(res.mensaje || 'No se pudo actualizar la contraseña.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoStaff = async (rol) => {
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      const res = await staffService.demoLogin(rol);
      if (res.ok && res.usuario) {
        staffService.saveSession(res.usuario, res);
        navigate('/panel-staff');
      } else {
        setError(res.mensaje || 'No se pudo iniciar el acceso provisional de oficina. Verifica que el backend esté activo.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="staff-login-page">
      <video
        className="staff-login-bg-video"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        poster="https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1600&q=80"
        aria-hidden="true"
      >
        <source src="/videos/staff-bg.mp4" type="video/mp4" />
        <source
          src="https://assets.mixkit.co/videos/4809/4809-720.mp4"
          type="video/mp4"
        />
      </video>
      <div className="staff-login-bg-overlay" aria-hidden="true" />

      <div className="staff-login-card">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 22, textAlign: 'center' }}>
          <img
            src={logotipoImg}
            alt="Astro Bank"
            style={{ height: 42, width: 'auto', objectFit: 'contain', marginBottom: 14 }}
          />
          <span className="auth-portal-badge personas" style={{ marginBottom: 10 }}>
            <Shield size={13} />
            <span>Acceso Interno de Oficina</span>
          </span>
          <h1 className="auth-page-title" style={{ fontSize: 25, marginBottom: 6 }}>
            {step === 'credentials'
              ? 'Portal Analista y Administrador'
              : step === '2fa'
              ? 'Verificación en 2 Pasos (2FA)'
              : 'Cambio Obligatorio de Clave'}
          </h1>
          <p className="auth-page-subtitle" style={{ marginBottom: 0, fontSize: 13.5 }}>
            {step === 'credentials'
              ? 'Uso exclusivo para personal autorizado de Astro Bank.'
              : step === '2fa'
              ? `Ingresa el código de 6 dígitos enviado a ${correoEnmascarado}`
              : 'Primer ingreso detectado: establece tu contraseña definitiva para activar tu cuenta.'}
          </p>
        </div>

        {error && (
          <div className="register-alert-error" role="alert" style={{ marginBottom: 18 }}>
            <AlertCircle size={18} className="register-alert-icon" />
            <span className="register-alert-text">{error}</span>
          </div>
        )}

        {/* PASO 1: CREDENCIALES */}
        {step === 'credentials' && (
          <form onSubmit={handleCredentialsSubmit} className="bank-form" noValidate>
            <div className="bank-form-group">
              <label className="bank-label" htmlFor="staffIdentificador">
                Usuario, correo o cédula corporativa
              </label>
              <input
                type="text"
                id="staffIdentificador"
                value={identificador}
                onChange={(e) => {
                  setIdentificador(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Ingresa tu usuario o correo interno"
                className="bank-input"
                autoComplete="username"
                autoFocus
                required
              />
            </div>

            <div className="bank-form-group">
              <label className="bank-label" htmlFor="staffClave">
                Contraseña de acceso
              </label>
              <div className="password-input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="staffClave"
                  value={clave}
                  onChange={(e) => {
                    setClave(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="••••••••"
                  className="bank-input"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar clave' : 'Ver clave'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="bank-btn bank-btn-primary"
              style={{ width: '100%', marginTop: 6 }}
              disabled={loading}
            >
              <Lock size={16} style={{ marginRight: 8 }} />
              <span>{loading ? 'Validando acceso...' : 'Continuar a Verificación 2FA'}</span>
            </button>

            {import.meta.env.DEV && (
              <div className="demo-access-wrapper" style={{ gap: 10, marginTop: 12 }}>
                <button
                  type="button"
                  className="bank-btn-demo"
                  onClick={() => handleDemoStaff('analista')}
                  disabled={loading}
                >
                  <span className="demo-badge-pill">Provisional</span>
                  <span>Entrar como Analista (Demo)</span>
                </button>
                <button
                  type="button"
                  className="bank-btn-demo"
                  onClick={() => handleDemoStaff('admin')}
                  disabled={loading}
                >
                  <span className="demo-badge-pill">Provisional</span>
                  <span>Entrar como Administrador (Demo)</span>
                </button>
              </div>
            )}
          </form>
        )}

        {/* PASO 2: VERIFICACIÓN 2FA */}
        {step === '2fa' && (
          <form onSubmit={handle2FASubmit} className="bank-form" noValidate>
            {devPreviewCode && (
              <div
                style={{
                  backgroundColor: '#EEF4FF',
                  border: '1px solid #BFDBFE',
                  borderRadius: 12,
                  padding: '10px 14px',
                  fontSize: 12.5,
                  color: '#1E3A8A',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <MailCheck size={17} style={{ flexShrink: 0 }} />
                <span>
                  Vista previa de desarrollo (sin SMTP): tu código 2FA es <strong>{devPreviewCode}</strong>
                </span>
              </div>
            )}

            <div className="bank-form-group">
              <label className="bank-label" htmlFor="codigo2fa">
                Código de verificación (6 dígitos)
              </label>
              <input
                type="text"
                id="codigo2fa"
                value={codigo2FA}
                onChange={(e) => {
                  setCodigo2FA(e.target.value.replace(/\D/g, '').slice(0, 6));
                  if (error) setError('');
                }}
                placeholder="000000"
                className="bank-input"
                maxLength={6}
                inputMode="numeric"
                style={{ textAlign: 'center', fontSize: 22, letterSpacing: 6, fontWeight: 700 }}
                autoFocus
                required
              />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="bank-btn bank-btn-secondary"
                style={{ flex: 1 }}
                onClick={() => {
                  setStep('credentials');
                  setCodigo2FA('');
                  setError('');
                }}
              >
                Volver
              </button>
              <button
                type="submit"
                className="bank-btn bank-btn-primary"
                style={{ flex: 1.5 }}
                disabled={loading}
              >
                {loading ? 'Verificando...' : 'Verificar Código'}
              </button>
            </div>
          </form>
        )}

        {/* PASO 3: CAMBIO OBLIGATORIO DE CONTRASEÑA */}
        {step === 'force-password' && (
          <form onSubmit={handleForcePasswordSubmit} className="bank-form" noValidate>
            <div
              style={{
                backgroundColor: '#FEF3C7',
                border: '1px solid #FDE68A',
                borderRadius: 12,
                padding: '10px 14px',
                fontSize: 12.5,
                color: '#92400E',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}
            >
              <KeyRound size={17} style={{ flexShrink: 0 }} />
              <span>Debes reemplazar tu clave temporal para activar el acceso a oficina.</span>
            </div>

            <div className="bank-form-group">
              <label className="bank-label" htmlFor="nuevaClaveStaff">
                Nueva contraseña definitiva
              </label>
              <input
                type="password"
                id="nuevaClaveStaff"
                value={nuevaClave}
                onChange={(e) => setNuevaClave(e.target.value.slice(0, 16))}
                placeholder="8-16 caracteres (Mayús, número y símbolo)"
                className="bank-input"
                maxLength={16}
                autoFocus
                required
              />
            </div>

            <div className="bank-form-group">
              <label className="bank-label" htmlFor="confirmarClaveStaff">
                Confirmar nueva contraseña
              </label>
              <input
                type="password"
                id="confirmarClaveStaff"
                value={confirmarClave}
                onChange={(e) => setConfirmarClave(e.target.value.slice(0, 16))}
                placeholder="Repite la nueva contraseña"
                className="bank-input"
                maxLength={16}
                required
              />
            </div>

            <button
              type="submit"
              className="bank-btn bank-btn-primary"
              style={{ width: '100%' }}
              disabled={loading}
            >
              <CheckCircle size={16} style={{ marginRight: 8 }} />
              <span>{loading ? 'Guardando...' : 'Activar Cuenta y Entrar'}</span>
            </button>
          </form>
        )}

        <p style={{ marginTop: 20, marginBottom: 0, textAlign: 'center', fontSize: 11.5, color: '#94A3B8' }}>
          Sin registro público ni auto-recuperación de clave
        </p>
      </div>
    </div>
  );
}
