import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardCheck,
  History,
  CreditCard,
  AlertTriangle,
  Users,
  ShieldAlert,
  LogOut,
  Menu,
  X,
  PanelLeft,
  Sun,
  Moon,
  Bell,
  Plus,
  Check,
  AlertCircle,
  Copy,
  CheckCircle,
  Lock,
  Unlock,
  User,
  Mail,
  KeyRound,
  PiggyBank,
  Sliders,
  FileText,
  UserCheck,
  DollarSign
} from 'lucide-react';
import logotipoImg from '../assets/logotipo.png';
import logoPhotoroomImg from '../assets/logo-Photoroom.png';
import AnalystWorkspace from '../components/AnalystWorkspace';
import AdminWorkspace from '../components/AdminWorkspace';
import { staffService } from '../services/staffService';
import { getInitialCurrency, saveCurrencyPreference } from '../utils/currencyFormat';
import '../styles/Dashboard.css';

export default function StaffPanelPage() {
  const navigate = useNavigate();
  const [staffUser] = useState(() => staffService.getActiveSession());
  const isAdmin = staffUser?.rol === 'admin';

  const [activeNav, setActiveNav] = useState('resumen');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('astro_theme') || 'light';
    } catch {
      return 'light';
    }
  });
  const [currency, setCurrency] = useState(getInitialCurrency);

  const toggleCurrency = () => {
    setCurrency((prev) => {
      const next = prev === 'USD' ? 'BS' : 'USD';
      saveCurrencyPreference(next);
      return next;
    });
  };

  // Workspace del analista en vivo desde MongoDB
  const [workspace, setWorkspace] = useState({
    resumen: {
      pendientesRevision: 0,
      esperandoDemasiado: 0,
      asignadosAMi: 0,
      resueltasHoy: 0,
      aprobadasHoy: 0,
      rechazadasHoy: 0,
      creditosEnMora: 0
    },
    solicitudes: [],
    decisiones: [],
    cartera: [],
    gestiones: []
  });

  // Datos exclusivos de Admin
  const [adminData, setAdminData] = useState(null);
  const [adminLoading, setAdminLoading] = useState(false);
  const [blacklist, setBlacklist] = useState([]);
  const [statusFeedback, setStatusFeedback] = useState('');

  // Notificaciones (#11)
  const [notifOpen, setNotifOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState(new Set());

  // Perfil y Configuración + Cambio de contraseña (#12)
  const [profileOpen, setProfileOpen] = useState(false);
  const [pwdCurrent, setPwdCurrent] = useState('');
  const [pwdNext, setPwdNext] = useState('');
  const [pwdConfirm, setPwdConfirm] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');

  // Modal: Nuevo Analista por invitación (solo Admin)
  const [newAnalystOpen, setNewAnalystOpen] = useState(false);
  const [analystForm, setAnalystForm] = useState({
    nombres: '',
    apellidos: '',
    tipo_documento: 'V',
    cedula: '',
    correo: '',
    operadora: '0412',
    numero_telefono: ''
  });
  const [analystError, setAnalystError] = useState('');
  const [analystSubmitting, setAnalystSubmitting] = useState(false);
  const [createdInvitation, setCreatedInvitation] = useState(null);
  const [copiedTemp, setCopiedTemp] = useState(false);

  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('astro_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const loadData = useCallback(async () => {
    if (isAdmin) {
      setAdminLoading(true);
      try {
        const [govRes, blRes] = await Promise.all([
          staffService.getAdminGovernanceOverview(),
          staffService.getBlacklist()
        ]);
        if (govRes.ok) setAdminData(govRes);
        if (blRes.ok) setBlacklist(blRes.bloqueadas || []);
      } finally {
        setAdminLoading(false);
      }
      return;
    }

    const ws = await staffService.getAnalystWorkspace();
    if (ws.ok) {
      setWorkspace({
        resumen: ws.resumen,
        solicitudes: ws.solicitudes || [],
        decisiones: ws.decisiones || [],
        cartera: ws.cartera || [],
        gestiones: ws.gestiones || []
      });
    }
  }, [isAdmin]);

  // Verificación de sesión y rol en el servidor
  useEffect(() => {
    if (!staffUser || (staffUser.debeCambiarClave && staffUser.estadoCuenta === 'pendiente')) {
      navigate('/acceso-staff', { replace: true });
      return undefined;
    }

    const expireSession = () => {
      staffService.clearSession();
      navigate('/acceso-staff?expired=1', { replace: true });
    };

    const verifyServerSession = async () => {
      const res = await staffService.verifySession();
      if (!res.ok) {
        expireSession();
      }
    };

    verifyServerSession().then(() => {
      loadData();
    });

    const intervalId = setInterval(verifyServerSession, 30000);

    return () => {
      clearInterval(intervalId);
    };
  }, [staffUser, navigate, loadData]);

  const handleLogout = async () => {
    await staffService.logout();
    navigate('/acceso-staff');
  };

  const handleCreateAnalyst = async (e) => {
    e.preventDefault();
    setAnalystError('');
    setAnalystSubmitting(true);
    try {
      const res = await staffService.createAnalyst(analystForm);
      if (res.ok && res.invitacion) {
        setCreatedInvitation(res.invitacion);
        setAnalystForm({
          nombres: '',
          apellidos: '',
          tipo_documento: 'V',
          cedula: '',
          correo: '',
          operadora: '0412',
          numero_telefono: ''
        });
        await loadData();
      } else {
        setAnalystError(res.mensaje || 'No se pudo crear la invitación.');
      }
    } finally {
      setAnalystSubmitting(false);
    }
  };

  const handleToggleAnalystStatus = async (usuario, currentStatus) => {
    const nextStatus = currentStatus === 'bloqueado' ? 'activo' : 'bloqueado';
    const res = await staffService.updateAnalystStatus(usuario, nextStatus);
      if (!res.ok) {
        throw new Error(res.mensaje || 'No se pudo actualizar el estado del analista.');
      }
      setStatusFeedback(res.mensaje);
      await loadData();
      setTimeout(() => setStatusFeedback(''), 3000);
    };

    const handleUnblockIp = async (ip) => {
      const res = await staffService.unblockIp(ip);
      if (res.ok) {
        setStatusFeedback(res.mensaje);
        await loadData();
        setTimeout(() => setStatusFeedback(''), 3000);
      }
    };

    const handleCopyCredentials = () => {
      if (!createdInvitation) return;
      const text = `Astro Bank (Acceso Oficina)\nLink: ${window.location.origin}/acceso-staff\nUsuario: ${createdInvitation.usuario}\nClave temporal (48h): ${createdInvitation.claveTemporal}`;
      navigator.clipboard?.writeText(text);
      setCopiedTemp(true);
      setTimeout(() => setCopiedTemp(false), 2000);
    };

    const handleChangeStaffPassword = async (e) => {
      e.preventDefault();
      setPwdError('');
      setPwdSuccess('');
      if (!/^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,16}$/.test(pwdNext)) {
        setPwdError('La nueva contraseña debe tener 8-16 caracteres, 1 mayúscula, 1 número y 1 carácter especial.');
        return;
      }
      if (pwdNext !== pwdConfirm) {
        setPwdError('Las contraseñas nuevas no coinciden.');
        return;
      }
      const res = await staffService.changePassword(pwdCurrent, pwdNext);
      if (res.ok) {
        setPwdSuccess('Contraseña actualizada correctamente.');
        setPwdCurrent('');
        setPwdNext('');
        setPwdConfirm('');
      } else {
        setPwdError(res.mensaje || 'No se pudo cambiar la contraseña.');
      }
    };

    if (!staffUser) return null;

    const displayName = staffUser.nombre || staffUser.usuario;
    const userInitial = displayName.charAt(0).toUpperCase();

    // Notificaciones dinámicas del sistema (#11 / #16)
    const adminAlertsPending = (adminData?.alerts || []).filter((a) => !a.atendida);
    const adminWithdrawalsPending = (adminData?.withdrawals || []).filter((w) => w.estado === 'Solicitado');

    const systemNotifications = isAdmin
      ? [
        ...adminAlertsPending.slice(0, 4).map((a) => ({
          id: `adm-alt-${a.alertaId}`,
          titulo: a.tipo,
          mensaje: a.mensaje,
          tiempo: a.gravedad
        })),
        ...(adminWithdrawalsPending.length > 0
          ? [{
            id: 'adm-retiros',
            titulo: 'Retiros pendientes de aprobación',
            mensaje: `Hay ${adminWithdrawalsPending.length} solicitud(es) de retiro esperando aprobación administrativa.`,
            tiempo: 'Fondos'
          }]
          : []),
        {
          id: 'notif-session',
          titulo: 'Sesión administrativa con 2FA activo',
          mensaje: 'Sesión activa sin límite de expiración por tiempo.',
          tiempo: 'Seguridad'
        }
      ]
      : [
        ...(workspace.resumen.esperandoDemasiado > 0
          ? [{
            id: 'notif-48h',
            titulo: 'Solicitudes con espera mayor a 48h',
            mensaje: `Tienes ${workspace.resumen.esperandoDemasiado} caso(s) pendientes que superaron el SLA de 48 horas.`,
            tiempo: 'Prioridad Alta'
          }]
          : []),
        ...(workspace.resumen.creditosEnMora > 0
          ? [{
            id: 'notif-mora',
            titulo: 'Casos de mora activos',
            mensaje: `Existen ${workspace.resumen.creditosEnMora} créditos vencidos pendientes de gestión de cobranza.`,
            tiempo: 'Cobranza'
          }]
          : []),
        {
          id: 'notif-session',
          titulo: 'Política de sesión segura activa',
          mensaje: 'Tu sesión de oficina permanece activa mientras no cierres sesión.',
          tiempo: 'Seguridad'
        }
      ];

    const unreadCount = systemNotifications.filter((n) => !readNotifIds.has(n.id)).length;

    const pageTitle = isAdmin
      ? activeNav === 'analistas'
        ? 'Gestión de Analistas'
        : activeNav === 'usuarios'
          ? 'Gestión de Usuarios'
          : activeNav === 'supervision'
            ? 'Supervisión y Cartera de Créditos'
            : activeNav === 'fondos'
              ? 'Fondos, Inversiones y Retiros'
              : activeNav === 'configuracion'
                ? 'Tasas, Productos y Parámetros'
                : activeNav === 'auditoria'
                  ? 'Reportes, Alertas y Bitácora'
                  : 'Dashboard General — Administrador'
      : activeNav === 'bandeja'
        ? 'Bandeja de Solicitudes'
        : activeNav === 'decisiones'
          ? 'Mis Decisiones'
          : activeNav === 'cartera'
            ? 'Cartera de Créditos'
            : activeNav === 'mora'
              ? 'Seguimiento de Mora'
    : 'Dashboard — Analista';

  return (
    <div className={`dashboard-layout ${theme === 'dark' ? 'dark-theme' : ''}`}>
      {/* SIDEBAR DE OFICINA */}
      <aside className={`dashboard-sidebar ${mobileSidebarOpen ? 'mobile-open' : ''} ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="dashboard-sidebar-header">
          {!sidebarCollapsed ? (
            <>
              <div className="dashboard-logo-display" aria-label="Astro Bank Oficina">
                <img src={logotipoImg} alt="Astro Bank" className="dashboard-logo-img" />
              </div>
              <button
                type="button"
                className="dashboard-sidebar-toggle-btn"
                onClick={() => setSidebarCollapsed(true)}
                title="Contraer barra lateral"
              >
                <PanelLeft size={19} />
              </button>
            </>
          ) : (
            <button
              type="button"
              className="dashboard-sidebar-star-btn"
              onClick={() => setSidebarCollapsed(false)}
              title="Expandir barra lateral"
            >
              <img src={logoPhotoroomImg} alt="Astro Bank" className="dashboard-sidebar-star-img" />
            </button>
          )}
        </div>

        <div className="dashboard-sidebar-nav-container">
          <div className="dashboard-sidebar-group">
            <nav aria-label="Navegación interna de oficina">
              <ul className="dashboard-nav-list">
                {isAdmin ? (
                  <>
                    <li>
                      <button
                        type="button"
                        className={`dashboard-nav-item ${activeNav === 'resumen' ? 'active' : ''}`}
                        onClick={() => { setActiveNav('resumen'); setMobileSidebarOpen(false); }}
                      >
                        <LayoutDashboard size={19} className="dashboard-nav-icon" />
                        <span>Dashboard General</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        className={`dashboard-nav-item ${activeNav === 'analistas' ? 'active' : ''}`}
                        onClick={() => { setActiveNav('analistas'); setMobileSidebarOpen(false); }}
                      >
                        <Users size={19} className="dashboard-nav-icon" />
                        <span>Analistas</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        className={`dashboard-nav-item ${activeNav === 'usuarios' ? 'active' : ''}`}
                        onClick={() => { setActiveNav('usuarios'); setMobileSidebarOpen(false); }}
                      >
                        <UserCheck size={19} className="dashboard-nav-icon" />
                        <span>Usuarios</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        className={`dashboard-nav-item ${activeNav === 'supervision' ? 'active' : ''}`}
                        onClick={() => { setActiveNav('supervision'); setMobileSidebarOpen(false); }}
                      >
                        <ClipboardCheck size={19} className="dashboard-nav-icon" />
                        <span>Solicitudes y Créditos</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        className={`dashboard-nav-item ${activeNav === 'fondos' ? 'active' : ''}`}
                        onClick={() => { setActiveNav('fondos'); setMobileSidebarOpen(false); }}
                      >
                        <PiggyBank size={19} className="dashboard-nav-icon" />
                        <span>Fondos y Retiros</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        className={`dashboard-nav-item ${activeNav === 'configuracion' ? 'active' : ''}`}
                        onClick={() => { setActiveNav('configuracion'); setMobileSidebarOpen(false); }}
                      >
                        <Sliders size={19} className="dashboard-nav-icon" />
                        <span>Tasas y Parámetros</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        className={`dashboard-nav-item ${activeNav === 'auditoria' ? 'active' : ''}`}
                        onClick={() => { setActiveNav('auditoria'); setMobileSidebarOpen(false); }}
                      >
                        <FileText size={19} className="dashboard-nav-icon" />
                        <span>Reportes y Bitácora</span>
                      </button>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <button
                        type="button"
                        className={`dashboard-nav-item ${activeNav === 'resumen' ? 'active' : ''}`}
                        onClick={() => {
                          setActiveNav('resumen');
                          setMobileSidebarOpen(false);
                        }}
                      >
                        <LayoutDashboard size={19} className="dashboard-nav-icon" />
                        <span>Dashboard</span>
                      </button>
                    </li>

                    <li>
                      <button
                        type="button"
                        className={`dashboard-nav-item ${activeNav === 'bandeja' ? 'active' : ''}`}
                        onClick={() => {
                          setActiveNav('bandeja');
                          setMobileSidebarOpen(false);
                        }}
                      >
                        <ClipboardCheck size={19} className="dashboard-nav-icon" />
                        <span>Bandeja de Solicitudes</span>
                      </button>
                    </li>

                    <li>
                      <button
                        type="button"
                        className={`dashboard-nav-item ${activeNav === 'decisiones' ? 'active' : ''}`}
                        onClick={() => {
                          setActiveNav('decisiones');
                          setMobileSidebarOpen(false);
                        }}
                      >
                        <History size={19} className="dashboard-nav-icon" />
                        <span>Mis Decisiones</span>
                      </button>
                    </li>

                        <li>
                          <button
                            type="button"
                            className={`dashboard-nav-item ${activeNav === 'cartera' ? 'active' : ''}`}
                            onClick={() => {
                              setActiveNav('cartera');
                              setMobileSidebarOpen(false);
                            }}
                          >
                            <CreditCard size={19} className="dashboard-nav-icon" />
                            <span>Cartera de Créditos</span>
                          </button>
                        </li>

                        <li>
                          <button
                            type="button"
                            className={`dashboard-nav-item ${activeNav === 'mora' ? 'active' : ''}`}
                            onClick={() => {
                              setActiveNav('mora');
                              setMobileSidebarOpen(false);
                            }}
                          >
                            <AlertTriangle size={19} className="dashboard-nav-icon" />
                            <span>Seguimiento de Mora</span>
                          </button>
                        </li>
                      </>
                    )}
                  </ul>
            </nav>
          </div>

          <div className="dashboard-sidebar-bottom">
            <div className={`dashboard-sidebar-user-card ${sidebarCollapsed ? 'collapsed' : ''}`}>
              <button
                type="button"
                className={`dashboard-user-profile-trigger ${profileOpen ? 'active' : ''}`}
                onClick={() => {
                  setPwdError('');
                  setPwdSuccess('');
                  setProfileOpen(true);
                  setMobileSidebarOpen(false);
                }}
                title="Perfil y Configuración"
              >
                <div className="dashboard-user-avatar-bubble">{userInitial}</div>
                {!sidebarCollapsed && (
                  <div className="dashboard-user-details">
                    <span className="dashboard-user-name-text">{displayName}</span>
                    <span className="dashboard-user-type-tag">
                      {isAdmin ? 'Administrador' : 'Analista'}
                    </span>
                  </div>
                )}
              </button>

              {!sidebarCollapsed && (
                <button
                  type="button"
                  className="dashboard-sidebar-logout-btn"
                  onClick={handleLogout}
                  title="Cerrar Sesión"
                  aria-label="Cerrar Sesión"
                >
                  <LogOut size={17} />
                </button>
              )}
            </div>
          </div>
        </div>
      </aside>

      {mobileSidebarOpen && (
        <div
          className="dashboard-sidebar-backdrop"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ÁREA PRINCIPAL */}
      <div className="dashboard-main">
        <header className="dashboard-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileSidebarOpen((prev) => !prev)}
              aria-label="Abrir menú"
            >
              {mobileSidebarOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            <h1 className="dashboard-greeting-title">{pageTitle}</h1>
          </div>

          <div className="dashboard-header-right">
            <button
              type="button"
              className="dashboard-theme-toggle-btn"
              onClick={toggleCurrency}
              title={
                currency === 'USD'
                  ? 'Mostrando en Dólares (USD) • Cambiar a Bolívares (Bs)'
                  : 'Mostrando en Bolívares (Bs) • Cambiar a Dólares (USD)'
              }
              aria-label={currency === 'USD' ? 'Cambiar moneda a Bolívares' : 'Cambiar moneda a Dólares'}
            >
              {currency === 'USD' ? (
                <DollarSign size={19} />
              ) : (
                <span style={{ fontSize: 12.5, fontWeight: 800, letterSpacing: '-0.3px' }}>Bs</span>
              )}
            </button>

            <button
              type="button"
              className="dashboard-theme-toggle-btn"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            <button
              type="button"
              className="dashboard-notif-btn"
              onClick={() => setNotifOpen(true)}
              title="Notificaciones"
              aria-label="Notificaciones"
            >
              <Bell size={20} />
              {unreadCount > 0 && <span className="dashboard-notif-badge" />}
            </button>
          </div>
        </header>

        <main className="dashboard-body">
          {statusFeedback && (
            <div className="analyst-success-banner" style={{ marginBottom: 16 }}>
              <CheckCircle size={17} />
              <span>{statusFeedback}</span>
            </div>
          )}

            {/* MÓDULO COMPLETO DE ADMINISTRADOR (#2 - #15) */ }
          {isAdmin ? (
            <AdminWorkspace
              activeNav={activeNav}
              setActiveNav={setActiveNav}
              currency={currency === 'BS' ? 'Bs' : 'USD'}
              adminData={adminData}
              blacklist={blacklist}
              loading={adminLoading}
              onRefresh={loadData}
              onOpenNewAnalyst={() => {
                setAnalystError('');
                setCreatedInvitation(null);
                setNewAnalystOpen(true);
              }}
              onToggleAnalystStatus={handleToggleAnalystStatus}
              onUnblockIp={handleUnblockIp}
            />
          ) : (
            <AnalystWorkspace
              activeNav={activeNav}
              setActiveNav={setActiveNav}
              currentUser={staffUser}
              workspace={workspace}
              onReloadWorkspace={loadData}
            />
          )}

          <footer className="dashboard-footer">
            <span>Astro Bank • Portal Interno de Oficina</span>
            <span>Sesión protegida (2FA)</span>
          </footer>
        </main>
      </div>

      {/* MODAL #11: NOTIFICACIONES */}
      {notifOpen && (
        <div className="dashboard-modal-overlay">
          <div className="dashboard-modal-card credit-solicitar-modal-card">
            <div className="dashboard-modal-header">
              <div>
                <h3 className="dashboard-modal-title">Avisos del Sistema</h3>
                <p style={{ fontSize: 12.5, color: '#64748B', margin: '3px 0 0' }}>
                  {unreadCount > 0 ? `${unreadCount} alerta(s) sin leer` : 'Todo revisado'}
                </p>
              </div>
              <button type="button" className="dashboard-modal-close" onClick={() => setNotifOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="investor-notif-list">
              {systemNotifications.map((n) => {
                const unread = !readNotifIds.has(n.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    className={`investor-notif-item ${unread ? 'unread' : ''}`}
                    onClick={() => setReadNotifIds((prev) => new Set([...prev, n.id]))}
                  >
                    <div className="investor-notif-top">
                      <strong>{n.titulo}</strong>
                      <span>{n.tiempo}</span>
                    </div>
                    <p>{n.mensaje}</p>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="bank-btn bank-btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setReadNotifIds(new Set(systemNotifications.map((n) => n.id)))}
                >
                  Marcar como leídas
                </button>
              )}
              <button type="button" className="bank-btn bank-btn-primary" style={{ flex: 1 }} onClick={() => setNotifOpen(false)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL #12: PERFIL Y CONFIGURACIÓN (Datos y Contraseña) */}
      {profileOpen && (
        <div className="dashboard-modal-overlay">
          <div className="dashboard-modal-card profile-info-modal-card">
            <div className="profile-info-modal-header">
              <h3 className="profile-info-modal-title">Perfil y Configuración</h3>
              <button type="button" className="dashboard-modal-close" onClick={() => setProfileOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="profile-info-fields-list">
              <div className="profile-info-field-row">
                <div className="profile-info-field-iconbox"><User size={19} /></div>
                <div className="profile-info-field-text">
                  <span className="profile-info-field-label">Nombre y Rol</span>
                  <strong className="profile-info-field-value">
                    {displayName} ({isAdmin ? 'Administrador' : 'Analista'})
                  </strong>
                </div>
              </div>

              <div className="profile-info-field-row">
                <div className="profile-info-field-iconbox"><Mail size={19} /></div>
                <div className="profile-info-field-text">
                  <span className="profile-info-field-label">Usuario y Correo Corporativo</span>
                  <strong className="profile-info-field-value">
                    @{staffUser.usuario} • {staffUser.correo}
                  </strong>
                </div>
              </div>
            </div>

            <form onSubmit={handleChangeStaffPassword} style={{ borderTop: '1px solid #E2E8F0', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span style={{ fontSize: 13.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <KeyRound size={15} /> Cambiar Contraseña
              </span>
              {pwdError && <div className="credit-field-error"><AlertCircle size={14} /><span>{pwdError}</span></div>}
              {pwdSuccess && <div className="analyst-success-banner"><CheckCircle size={14} /><span>{pwdSuccess}</span></div>}
              <input
                type="password"
                className="bank-input"
                placeholder="Contraseña actual"
                required
                value={pwdCurrent}
                onChange={(e) => setPwdCurrent(e.target.value)}
              />
              <input
                type="password"
                className="bank-input"
                placeholder="Nueva contraseña (8-16 chars, Mayús, núm, símbolo)"
                required
                value={pwdNext}
                onChange={(e) => setPwdNext(e.target.value.slice(0, 16))}
              />
              <input
                type="password"
                className="bank-input"
                placeholder="Confirmar nueva contraseña"
                required
                value={pwdConfirm}
                onChange={(e) => setPwdConfirm(e.target.value.slice(0, 16))}
              />
              <button type="submit" className="bank-btn bank-btn-primary">
                Actualizar Contraseña
              </button>
            </form>

            <div className="profile-theme-toggle-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {theme === 'dark' ? <Moon size={20} color="#60A5FA" /> : <Sun size={20} color="#F59E0B" />}
                <div>
                  <span className="profile-theme-label" style={{ display: 'block', fontSize: 13 }}>Tema visual:</span>
                  <strong className="profile-theme-current" style={{ fontSize: 14 }}>
                    {theme === 'dark' ? 'Modo Oscuro' : 'Modo Claro'}
                  </strong>
                </div>
              </div>
              <button
                type="button"
                className="profile-theme-switch-btn"
                onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              >
                Cambiar a {theme === 'dark' ? 'Modo Claro' : 'Modo Oscuro'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NUEVO ANALISTA POR INVITACIÓN (SOLO ADMIN) */}
      {newAnalystOpen && (
        <div className="dashboard-modal-overlay">
          <div className="dashboard-modal-card credit-solicitar-modal-card">
            <div className="dashboard-modal-header">
              <div>
                <h3 className="dashboard-modal-title">Invitar Nuevo Analista</h3>
                <p style={{ fontSize: 12.5, color: '#64748B', margin: '3px 0 0' }}>
                  Cuenta en estado pendiente con contraseña temporal de 48h
                </p>
              </div>
              <button
                type="button"
                className="dashboard-modal-close"
                onClick={() => setNewAnalystOpen(false)}
                aria-label="Cerrar"
              >
                <X size={20} />
              </button>
            </div>

            {createdInvitation ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="investor-success-circle" style={{ margin: '4px auto 0' }}>
                  <Check size={28} strokeWidth={2.5} />
                </div>
                <div style={{ textAlign: 'center' }}>
                  <h4 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 800 }}>
                    Invitación Generada Exitosamente
                  </h4>
                  <p style={{ margin: 0, fontSize: 13, color: '#64748B' }}>
                    Entrega estas credenciales al analista. Al ingresar deberá cambiar la clave obligatoriamente.
                  </p>
                </div>

                <div className="credit-calc-summary-card">
                  <div className="credit-calc-summary-grid">
                    <div className="credit-calc-item">
                      <span className="credit-calc-lbl">Usuario</span>
                      <span className="credit-calc-val" style={{ fontFamily: 'monospace' }}>
                        {createdInvitation.usuario}
                      </span>
                    </div>
                    <div className="credit-calc-item">
                      <span className="credit-calc-lbl">Estado Inicial</span>
                      <span className="credit-calc-val">Pendiente (48h)</span>
                    </div>
                    <div className="credit-calc-item" style={{ gridColumn: 'span 2' }}>
                      <span className="credit-calc-lbl">Contraseña Temporal (mostrar una sola vez)</span>
                      <span className="credit-calc-val-highlight" style={{ fontFamily: 'monospace' }}>
                        {createdInvitation.claveTemporal}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="bank-btn bank-btn-secondary"
                    style={{ flex: 1 }}
                    onClick={handleCopyCredentials}
                  >
                    <Copy size={15} />
                    <span>{copiedTemp ? '¡Copiado!' : 'Copiar Credenciales'}</span>
                  </button>
                  <button
                    type="button"
                    className="bank-btn bank-btn-primary"
                    style={{ flex: 1 }}
                    onClick={() => setNewAnalystOpen(false)}
                  >
                    Listo
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateAnalyst} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {analystError && (
                  <div className="credit-field-error">
                    <AlertCircle size={15} style={{ flexShrink: 0 }} />
                    <span>{analystError}</span>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="bank-label" htmlFor="anNombres">Nombres</label>
                    <input
                      id="anNombres"
                      type="text"
                      className="bank-input"
                      placeholder="Ej: Laura Elena"
                      required
                      value={analystForm.nombres}
                      onChange={(e) => setAnalystForm((p) => ({ ...p, nombres: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="bank-label" htmlFor="anApellidos">Apellidos</label>
                    <input
                      id="anApellidos"
                      type="text"
                      className="bank-input"
                      placeholder="Ej: Gómez Pérez"
                      required
                      value={analystForm.apellidos}
                      onChange={(e) => setAnalystForm((p) => ({ ...p, apellidos: e.target.value }))}
                    />
                  </div>
                </div>

                <div>
                  <label className="bank-label" htmlFor="anCedula">Cédula de identidad</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <select
                      className="bank-select"
                      style={{ width: 78 }}
                      value={analystForm.tipo_documento}
                      onChange={(e) => setAnalystForm((p) => ({ ...p, tipo_documento: e.target.value }))}
                    >
                      <option value="V">V</option>
                      <option value="E">E</option>
                    </select>
                    <input
                      id="anCedula"
                      type="text"
                      className="bank-input"
                      placeholder="Ej: 25410987"
                      maxLength={9}
                      required
                      value={analystForm.cedula}
                      onChange={(e) => setAnalystForm((p) => ({ ...p, cedula: e.target.value.replace(/\D/g, '') }))}
                    />
                  </div>
                </div>

                <div>
                  <label className="bank-label" htmlFor="anCorreo">Correo corporativo / 2FA</label>
                  <input
                    id="anCorreo"
                    type="email"
                    className="bank-input"
                    placeholder="analista@astrobank.com"
                    required
                    value={analystForm.correo}
                    onChange={(e) => setAnalystForm((p) => ({ ...p, correo: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="bank-label" htmlFor="anTelefono">Teléfono</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <select
                      className="bank-select"
                      style={{ width: 96 }}
                      value={analystForm.operadora}
                      onChange={(e) => setAnalystForm((p) => ({ ...p, operadora: e.target.value }))}
                    >
                      <option value="0412">0412</option>
                      <option value="0414">0414</option>
                      <option value="0424">0424</option>
                      <option value="0416">0416</option>
                      <option value="0426">0426</option>
                    </select>
                    <input
                      id="anTelefono"
                      type="tel"
                      className="bank-input"
                      placeholder="7 dígitos"
                      maxLength={7}
                      required
                      value={analystForm.numero_telefono}
                      onChange={(e) => setAnalystForm((p) => ({ ...p, numero_telefono: e.target.value.replace(/\D/g, '') }))}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                  <button
                    type="button"
                    className="bank-btn bank-btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => setNewAnalystOpen(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="bank-btn bank-btn-primary"
                    style={{ flex: 1.5 }}
                    disabled={analystSubmitting}
                  >
                    {analystSubmitting ? 'Creando...' : 'Generar Invitación'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
