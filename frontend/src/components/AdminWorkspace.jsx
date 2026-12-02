import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  Award,
  Ban,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  DollarSign,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Lock,
  PiggyBank,
  Plus,
  Printer,
  RefreshCw,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Unlock,
  UserCheck,
  Users,
  Wallet
} from 'lucide-react';
import { staffService } from '../services/staffService';

function fmtCurrency(amount, currency = 'USD') {
  const num = Number(amount || 0);
  const formatted = num.toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return currency === 'USD' ? `$${formatted}` : `Bs ${formatted}`;
}

function fmtDate(val, withTime = false) {
  if (!val) return 'Sin registro';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return withTime
    ? d.toLocaleString('es-VE', { dateStyle: 'short', timeStyle: 'short' })
    : d.toLocaleDateString('es-VE', { dateStyle: 'medium' });
}

function downloadCsv(filename, headers, rows) {
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))];
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function MiniSparkline({ points = [], currency = 'USD' }) {
  if (!points.length) return null;
  const width = 420;
  const height = 110;
  const padX = 18;
  const padY = 16;
  const values = points.map((p) => Number(p.valor || 0));
  const minVal = Math.min(...values) * 0.92;
  const maxVal = Math.max(...values, minVal + 1) * 1.04;
  const coords = points.map((p, i) => {
    const x = padX + (i / Math.max(1, points.length - 1)) * (width - padX * 2);
    const y = height - padY - ((Number(p.valor || 0) - minVal) / Math.max(1, maxVal - minVal)) * (height - padY * 2);
    return { x, y, label: p.mes, valor: p.valor };
  });
  const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaD = `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${height - padY} L ${coords[0].x.toFixed(1)} ${height - padY} Z`;

  return (
    <div className="admin-sparkline-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} className="admin-sparkline-svg" role="img" aria-label={`Evolución cartera ${currency}`}>
        <defs>
          <linearGradient id={`grad-${currency}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0038ff" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0038ff" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaD} fill={`url(#grad-${currency})`} />
        <path d={pathD} fill="none" stroke="#0038ff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        {coords.map((c) => (
          <g key={c.label}>
            <circle cx={c.x} cy={c.y} r="3.6" fill="#0038ff" />
            <text x={c.x} y={height - 2} textAnchor="middle" className="admin-spark-label">
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function AdminWorkspace({
  activeNav,
  setActiveNav,
  currency,
  adminData,
  blacklist,
  loading,
  onRefresh,
  onOpenNewAnalyst,
  onToggleAnalystStatus,
  onUnblockIp
}) {
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [busyKey, setBusyKey] = useState('');

  // #2 Dashboard moneda
  const [dashCurrency, setDashCurrency] = useState(currency || 'USD');

  useEffect(() => {
    if (currency) setDashCurrency(currency);
  }, [currency]);

  // #3 Analistas modales
  const [editingAnalyst, setEditingAnalyst] = useState(null);
  const [analystActivityModal, setAnalystActivityModal] = useState(null);
  const [resetPwdBanner, setResetPwdBanner] = useState(null);

  // #4 Usuarios filtros y detalle
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('todos');
  const [userStateFilter, setUserStateFilter] = useState('todos');
  const [userDocFilter, setUserDocFilter] = useState('todos');
  const [selectedUserDetail, setSelectedUserDetail] = useState(null);
  const [blockReason, setBlockReason] = useState('');
  const [docObs, setDocObs] = useState('');

  // #5 y #6 Supervisión tabs y modales
  const [supTab, setSupTab] = useState('solicitudes');
  const [solStatusFilter, setSolStatusFilter] = useState('todas');
  const [solCurrencyFilter, setSolCurrencyFilter] = useState('todas');
  const [solOver48Only, setSolOver48Only] = useState(false);
  const [reassignTarget, setReassignTarget] = useState(null);
  const [reassignAnalystUser, setReassignAnalystUser] = useState('');
  const [reassignReason, setReassignReason] = useState('');

  const [credStatusFilter, setCredStatusFilter] = useState('todos');
  const [credCurrencyFilter, setCredCurrencyFilter] = useState('todas');
  const [credSearch, setCredSearch] = useState('');
  const [creditDetailModal, setCreditDetailModal] = useState(null);
  const [creditActionModal, setCreditActionModal] = useState(null);
  const [creditActionObs, setCreditActionObs] = useState('');
  const [creditNewTerm, setCreditNewTerm] = useState(12);

  // #7 y #8 Fondos e Inversiones tabs
  const [fondosTab, setFondosTab] = useState('fondos');
  const [retiroModal, setRetiroModal] = useState(null);
  const [retiroObs, setRetiroObs] = useState('');

  // #9, #10, #11, #12 Configuración tabs
  const [configTab, setConfigTab] = useState('tasas');
  const [newRateVal, setNewRateVal] = useState('');
  const [newRateObs, setNewRateObs] = useState('');
  const [productForm, setProductForm] = useState({
    codigo: '',
    nombre: '',
    moneda: 'USD',
    montoMinimo: 250,
    montoMaximo: 5000,
    plazosPermitidos: '3, 6, 12',
    tasaPuntajeAlto: 11.5,
    tasaPuntajeMedio: 14.5,
    tasaMoraAnual: 24.0,
    activo: true
  });
  const [scoringDraft, setScoringDraft] = useState(null);
  const [sampleCase, setSampleCase] = useState({
    ingresosScore: 82,
    antiguedadScore: 70,
    historialScore: 90,
    cuotaIngresoRatio: 28,
    referenciasScore: 75
  });
  const [systemDraft, setSystemDraft] = useState(null);

  // #13, #14, #15 Auditoría tabs
  const [auditTab, setAuditTab] = useState('reportes');
  const [reportCurrencyMode, setReportCurrencyMode] = useState('consolidado');
  const [reportDesde, setReportDesde] = useState('');
  const [reportHasta, setReportHasta] = useState('');
  const [alertNotes, setAlertNotes] = useState({});
  const [auditSearch, setAuditSearch] = useState('');
  const [auditModuloFilter, setAuditModuloFilter] = useState('todos');

  const notify = (type, text) => {
    setFeedback({ type, text });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const runApi = async (promise) => {
    const res = await promise;
    if (!res?.ok) {
      throw new Error(res?.mensaje || 'No se pudo completar la operación.');
    }
    return res;
  };

  const dashboard = adminData?.dashboard || {};
  const monedaInfo = dashboard?.porMoneda?.[dashCurrency] || {};
  const tasaVigente = Number(dashboard?.tasaVigente || 46.85);
  const analysts = adminData?.analystsPerformance || [];
  const activeAnalysts = analysts.filter((a) => a.estado_cuenta !== 'bloqueado');
  const usersList = adminData?.usersList || [];
  const solicitudes = adminData?.solicitudes || [];
  const decisiones = adminData?.decisiones || [];
  const creditos = adminData?.creditos || [];
  const funds = adminData?.funds || [];
  const withdrawals = adminData?.withdrawals || [];
  const exchangeRates = adminData?.exchangeRates || [];
  const products = adminData?.products || [];
  const alerts = adminData?.alerts || [];
  const auditLogs = adminData?.auditLogs || [];
  const configScoring = scoringDraft || adminData?.config?.scoring || {
    pesoIngresos: 30,
    pesoAntiguedad: 20,
    pesoHistorial: 20,
    pesoCuotaIngreso: 20,
    pesoReferencias: 10,
    umbralAprobacionDirecta: 75,
    umbralRevisionMin: 45,
    maxRelacionCuotaIngresoPct: 40,
    version: 1
  };
  const configSystem = systemDraft || adminData?.config?.sistema || {
    umbralMorosidadAlertaPct: 12,
    fondosMinimosAlertaUsd: 15000,
    diasMoraTempranaMax: 15,
    diasMoraMediaMax: 45,
    sesionExpiracionMin: 30,
    maxIntentosLogin: 5,
    montoRetiroAprobacionAdminUsd: 1500
  };

  const weightSum =
    Number(configScoring.pesoIngresos || 0) +
    Number(configScoring.pesoAntiguedad || 0) +
    Number(configScoring.pesoHistorial || 0) +
    Number(configScoring.pesoCuotaIngreso || 0) +
    Number(configScoring.pesoReferencias || 0);

  const previewScore = useMemo(() => {
    const cuotaScore =
      sampleCase.cuotaIngresoRatio <= Number(configScoring.maxRelacionCuotaIngresoPct || 40)
        ? Math.max(40, 100 - sampleCase.cuotaIngresoRatio * 1.4)
        : 20;
    const raw =
      (Number(sampleCase.ingresosScore) * Number(configScoring.pesoIngresos) +
        Number(sampleCase.antiguedadScore) * Number(configScoring.pesoAntiguedad) +
        Number(sampleCase.historialScore) * Number(configScoring.pesoHistorial) +
        cuotaScore * Number(configScoring.pesoCuotaIngreso) +
        Number(sampleCase.referenciasScore) * Number(configScoring.pesoReferencias)) /
      100;
    const score = Math.round(raw);
    let dictamen = 'Rechazo automático';
    if (score >= Number(configScoring.umbralAprobacionDirecta)) dictamen = 'Aprobación directa';
    else if (score >= Number(configScoring.umbralRevisionMin)) dictamen = 'Revisión manual por analista';
    return { score, dictamen, excedeCuota: sampleCase.cuotaIngresoRatio > Number(configScoring.maxRelacionCuotaIngresoPct) };
  }, [sampleCase, configScoring]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return usersList.filter((u) => {
      if (userRoleFilter !== 'todos' && u.rol !== userRoleFilter) return false;
      if (userStateFilter !== 'todos' && u.estado_cuenta !== userStateFilter) return false;
      if (userDocFilter !== 'todos' && u.estado_documentacion !== userDocFilter) return false;
      if (q && !`${u.nombreCompleto} ${u.usuario} ${u.cedula} ${u.correo}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [usersList, userSearch, userRoleFilter, userStateFilter, userDocFilter]);

  const filteredSolicitudes = useMemo(() => {
    return solicitudes.filter((s) => {
      if (solStatusFilter !== 'todas' && s.estado !== solStatusFilter) return false;
      if (solCurrencyFilter !== 'todas' && s.moneda !== solCurrencyFilter) return false;
      if (solOver48Only && Number(s.horasEnCola || 0) <= 48) return false;
      return true;
    });
  }, [solicitudes, solStatusFilter, solCurrencyFilter, solOver48Only]);

  const filteredCreditos = useMemo(() => {
    const q = credSearch.trim().toLowerCase();
    return creditos.filter((c) => {
      if (credStatusFilter !== 'todos' && c.estado !== credStatusFilter) return false;
      if (credCurrencyFilter !== 'todas' && c.moneda !== credCurrencyFilter) return false;
      if (q && !`${c.creditoId} ${c.clienteNombre} ${c.clienteCedula}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [creditos, credStatusFilter, credCurrencyFilter, credSearch]);

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (auditModuloFilter !== 'todos' && l.modulo !== auditModuloFilter) return false;
      if (q && !`${l.usuario} ${l.accion} ${l.modulo} ${l.detalle}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [auditLogs, auditSearch, auditModuloFilter]);

  const auditModules = useMemo(() => Array.from(new Set(auditLogs.map((l) => l.modulo))), [auditLogs]);

  // Handlers
  const handleSaveAnalystEdit = async (e) => {
    e.preventDefault();
    if (!editingAnalyst) return;
    setBusyKey('edit-analyst');
    try {
      const res = await runApi(staffService.editAnalystContact(editingAnalyst.usuario, editingAnalyst));
      setEditingAnalyst(null);
      notify('success', res.mensaje);
      await onRefresh();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleResetAnalystPassword = async (usuario) => {
    setBusyKey(`reset-${usuario}`);
    try {
      const res = await runApi(staffService.resetAnalystPassword(usuario));
      setResetPwdBanner({ usuario, claveTemporal: res.claveTemporal, expiracion: res.expiracionTemporal });
      notify('success', res.mensaje);
      await onRefresh();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleViewAnalystActivity = async (usuario) => {
    setBusyKey(`act-${usuario}`);
    try {
      const res = await runApi(staffService.getAnalystActivity(usuario));
      setAnalystActivityModal(res.actividad);
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleInspectUser = async (usuario) => {
    setBusyKey(`inspect-${usuario}`);
    try {
      const res = await runApi(staffService.inspectUserDetail(usuario));
      setSelectedUserDetail(res.detalle);
      setBlockReason('');
      setDocObs('');
      await onRefresh(); // refresca bitácora con lectura registrada
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleUserBlockToggle = async (usuario, nextState) => {
    setBusyKey('user-block');
    try {
      const res = await runApi(staffService.toggleUserBlock(usuario, {
        estado_cuenta: nextState,
        motivo: blockReason || 'Reactivación administrativa'
      }));
      notify('success', res.mensaje);
      const refreshed = await runApi(staffService.inspectUserDetail(usuario));
      setSelectedUserDetail(refreshed.detalle);
      await onRefresh();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleUserDocDecision = async (usuario, estado_documentacion) => {
    setBusyKey('user-doc');
    try {
      const res = await runApi(staffService.updateUserDocStatus(usuario, {
        estado_documentacion,
        observacion: docObs
      }));
      notify('success', res.mensaje);
      const refreshed = await runApi(staffService.inspectUserDetail(usuario));
      setSelectedUserDetail(refreshed.detalle);
      await onRefresh();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleReassignSubmit = async (e) => {
    e.preventDefault();
    if (!reassignTarget) return;
    setBusyKey('reassign');
    try {
      const res = await runApi(staffService.reassignSolicitud(reassignTarget.solicitudId, {
        nuevoAnalista: reassignAnalystUser || null,
        motivo: reassignReason
      }));
      setReassignTarget(null);
      setReassignReason('');
      notify('success', res.mensaje);
      await onRefresh();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleOpenCreditDetail = async (creditoId) => {
    setBusyKey(`cred-${creditoId}`);
    try {
      const res = await runApi(staffService.getCreditoAmortizacionDetalle(creditoId));
      setCreditDetailModal(res);
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleCreditRestrictedAction = async (e) => {
    e.preventDefault();
    if (!creditActionModal) return;
    setBusyKey('credit-action');
    try {
      const res = await runApi(staffService.applyCreditAdminAction(creditActionModal.credito.creditoId, {
        accion: creditActionModal.accion,
        observacion: creditActionObs,
        nuevoPlazoMeses: creditNewTerm
      }));
      setCreditActionModal(null);
      setCreditActionObs('');
      notify('success', res.mensaje);
      await onRefresh();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleToggleFund = async (fund) => {
    setBusyKey(`fund-${fund.codigo}`);
    try {
      const res = await runApi(staffService.toggleFundStatus(fund.codigo, { abierto: !fund.abierto }));
      notify('success', res.mensaje);
      await onRefresh();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleWithdrawalTransition = async (retiroId, estado, obs = '') => {
    setBusyKey(`ret-${retiroId}`);
    try {
      const res = await runApi(staffService.updateWithdrawalStatus(retiroId, {
        estado,
        observacionAdmin: obs
      }));
      setRetiroModal(null);
      setRetiroObs('');
      notify('success', res.mensaje);
      await onRefresh();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleCreateRate = async (e) => {
    e.preventDefault();
    setBusyKey('fx');
    try {
      const res = await runApi(staffService.createExchangeRate({
        tasaVesUsd: newRateVal,
        observacion: newRateObs
      }));
      setNewRateVal('');
      setNewRateObs('');
      notify('success', res.mensaje);
      await onRefresh();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setBusyKey('product');
    try {
      const res = await runApi(staffService.saveCreditProduct(productForm));
      notify('success', res.mensaje);
      setProductForm({
        codigo: '',
        nombre: '',
        moneda: productForm.moneda,
        montoMinimo: productForm.moneda === 'USD' ? 250 : 15000,
        montoMaximo: productForm.moneda === 'USD' ? 5000 : 250000,
        plazosPermitidos: '3, 6, 12',
        tasaPuntajeAlto: 11.5,
        tasaPuntajeMedio: 14.5,
        tasaMoraAnual: 24.0,
        activo: true
      });
      await onRefresh();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleSaveScoring = async (e) => {
    e.preventDefault();
    setBusyKey('scoring');
    try {
      const res = await runApi(staffService.updateScoringParams(configScoring));
      setScoringDraft(null);
      notify('success', res.mensaje);
      await onRefresh();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleSaveSystem = async (e) => {
    e.preventDefault();
    setBusyKey('sys');
    try {
      const res = await runApi(staffService.updateSystemParams(configSystem));
      setSystemDraft(null);
      notify('success', res.mensaje);
      await onRefresh();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleAttendAlert = async (alertaId) => {
    const nota = alertNotes[alertaId] || '';
    setBusyKey(`alt-${alertaId}`);
    try {
      const res = await runApi(staffService.attendSystemAlert(alertaId, { notaAtencion: nota }));
      notify('success', res.mensaje);
      await onRefresh();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const renderFeedback = () => {
    if (!feedback.text) return null;
    const isErr = feedback.type === 'error';
    return (
      <div className={isErr ? 'staff-alert-error' : 'staff-alert-success'} style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{feedback.text}</span>
        <button type="button" className="admin-inline-close" onClick={() => setFeedback({ type: '', text: '' })}>
          ×
        </button>
      </div>
    );
  };

  // ==================== #2 DASHBOARD GENERAL ====================
  if (activeNav === 'resumen') {
    const usd = dashboard?.porMoneda?.USD || {};
    const bs = dashboard?.porMoneda?.Bs || {};
    const usuariosSummary = dashboard?.resumenUsuarios || {};

    return (
      <div className="admin-workspace">
        {renderFeedback()}

        <div className="admin-top-bar-card">
          <div>
            <h3>Salud Operativa de Astro Bank</h3>
            <p className="credito-subtitle">
              Indicadores separados por moneda operativa (USD y Bolívares). Tasa BCV vigente: <strong>{tasaVigente} Bs/USD</strong>
            </p>
          </div>
          <div className="admin-currency-toggle">
            <button
              type="button"
              className={`credit-plazo-pill ${dashCurrency === 'USD' ? 'active' : ''}`}
              onClick={() => setDashCurrency('USD')}
            >
              Dólares (USD)
            </button>
            <button
              type="button"
              className={`credit-plazo-pill ${dashCurrency === 'Bs' ? 'active' : ''}`}
              onClick={() => setDashCurrency('Bs')}
            >
              Bolívares (VES)
            </button>
            <button type="button" className="btn-secondary-sm" onClick={onRefresh} disabled={loading}>
              <RefreshCw size={14} /> Actualizar
            </button>
          </div>
        </div>

        <div className="admin-kpi-grid">
          <div className="credito-main-card admin-kpi-card">
            <span className="admin-kpi-label">Cartera Total Colocada ({dashCurrency})</span>
            <strong className="admin-kpi-value">{fmtCurrency(monedaInfo.carteraColocada, dashCurrency)}</strong>
            <span className="admin-kpi-sub">Original desembolsado: {fmtCurrency(monedaInfo.montoOriginalTotal, dashCurrency)}</span>
          </div>
          <div className="credito-main-card admin-kpi-card">
            <span className="admin-kpi-label">Índice de Morosidad ({dashCurrency})</span>
            <strong className={`admin-kpi-value ${Number(monedaInfo.morosidadPct) > configSystem.umbralMorosidadAlertaPct ? 'text-danger' : ''}`}>
              {monedaInfo.morosidadPct || 0}%
            </strong>
            <span className="admin-kpi-sub">Saldo en mora: {fmtCurrency(monedaInfo.saldoEnMora, dashCurrency)}</span>
          </div>
          <div className="credito-main-card admin-kpi-card">
            <span className="admin-kpi-label">Fondos Disponibles ({dashCurrency})</span>
            <strong className="admin-kpi-value">{fmtCurrency(monedaInfo.fondos?.disponible, dashCurrency)}</strong>
            <span className="admin-kpi-sub">
              Aportado: {fmtCurrency(monedaInfo.fondos?.aportado, dashCurrency)} · Colocado: {fmtCurrency(monedaInfo.fondos?.colocado, dashCurrency)}
            </span>
          </div>
          <div className="credito-main-card admin-kpi-card">
            <span className="admin-kpi-label">Ganancia Neta Mensual Est. ({dashCurrency})</span>
            <strong className="admin-kpi-value text-success">{fmtCurrency(monedaInfo.financieroMensual?.gananciaNeta, dashCurrency)}</strong>
            <span className="admin-kpi-sub">
              Intereses {fmtCurrency(monedaInfo.financieroMensual?.ingresosIntereses, dashCurrency)} − Rend. {fmtCurrency(monedaInfo.financieroMensual?.costoRendimientos, dashCurrency)}
            </span>
          </div>
        </div>

        <div className="admin-two-col-grid">
          <div className="credito-main-card">
            <div className="admin-section-head">
              <div>
                <h4>Evolución de Cartera ({dashCurrency})</h4>
                <p className="credito-subtitle">Comportamiento de los últimos 6 períodos</p>
              </div>
              <span className="estado-badge enviado">Tasa: {tasaVigente} Bs/USD</span>
            </div>
            <MiniSparkline points={monedaInfo.evolucion || []} currency={dashCurrency} />
            <div className="admin-mini-compare">
              <div>
                <span>Cartera USD:</span> <strong>{fmtCurrency(usd.carteraColocada, 'USD')}</strong>
              </div>
              <div>
                <span>Cartera VES:</span> <strong>{fmtCurrency(bs.carteraColocada, 'Bs')}</strong>
              </div>
            </div>
          </div>

          <div className="credito-main-card">
            <div className="admin-section-head">
              <div>
                <h4>Créditos por Estado y Comunidad</h4>
                <p className="credito-subtitle">Distribución actual de operaciones ({dashCurrency}) y usuarios activos</p>
              </div>
            </div>
            <div className="admin-state-pills">
              <div className="admin-state-box">
                <span>En evaluación</span>
                <strong>{monedaInfo.creditosPorEstado?.enEvaluacion || 0}</strong>
              </div>
              <div className="admin-state-box">
                <span>Activos</span>
                <strong>{monedaInfo.creditosPorEstado?.activos || 0}</strong>
              </div>
              <div className="admin-state-box">
                <span>En mora</span>
                <strong className="text-danger">{monedaInfo.creditosPorEstado?.enMora || 0}</strong>
              </div>
              <div className="admin-state-box">
                <span>Cerrados / Castig.</span>
                <strong>{(monedaInfo.creditosPorEstado?.cerrados || 0) + (monedaInfo.creditosPorEstado?.castigados || 0)}</strong>
              </div>
            </div>
            <div className="admin-users-strip">
              <span><strong>{usuariosSummary.clientesActivos || 0}</strong> Clientes activos</span>
              <span><strong>{usuariosSummary.inversionistasActivos || 0}</strong> Inversionistas</span>
              <span><strong>{usuariosSummary.analistasActivos || 0}</strong> Analistas activos</span>
              <span><strong>{usuariosSummary.docsPendientes || 0}</strong> Docs por verificar</span>
            </div>
          </div>
        </div>

        <div className="dashboard-table-card">
          <div className="admin-section-head" style={{ marginBottom: '12px' }}>
            <div>
              <h4>Alertas Recientes del Sistema</h4>
              <p className="credito-subtitle">{dashboard?.alertasPendientes || 0} pendientes de atención y {dashboard?.retirosPendientes || 0} retiros solicitados</p>
            </div>
            <button type="button" className="btn-secondary-sm" onClick={() => { setActiveNav('auditoria'); setAuditTab('alertas'); }}>
              Ver todas las alertas
            </button>
          </div>
          <div className="admin-alerts-list">
            {alerts.slice(0, 4).map((al) => (
              <div key={al.alertaId} className={`admin-alert-row ${al.atendida ? 'resolved' : ''}`}>
                <span className={`estado-badge ${al.gravedad === 'Crítica' ? 'rechazado' : al.gravedad === 'Media' ? 'enviado' : 'aprobado'}`}>
                  {al.gravedad}
                </span>
                <div style={{ flex: 1 }}>
                  <strong>{al.tipo}</strong>
                  <p style={{ margin: '2px 0 0', fontSize: '13px', opacity: 0.85 }}>{al.mensaje}</p>
                </div>
                <span style={{ fontSize: '12px', opacity: 0.7 }}>{fmtDate(al.fecha, true)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==================== #3 GESTIÓN DE ANALISTAS ====================
  if (activeNav === 'analistas') {
    return (
      <div className="admin-workspace">
        {renderFeedback()}

        {resetPwdBanner && (
          <div className="staff-temp-banner" style={{ marginBottom: '16px' }}>
            <div>
              <strong>Nueva contraseña temporal para @{resetPwdBanner.usuario}</strong>
              <p style={{ margin: '4px 0 0' }}>
                Clave: <code className="staff-code-pill">{resetPwdBanner.claveTemporal}</code> (válida 48h, cambio obligatorio al iniciar sesión).
              </p>
            </div>
            <button type="button" className="btn-secondary-sm" onClick={() => setResetPwdBanner(null)}>Cerrar</button>
          </div>
        )}

        <div className="dashboard-table-card">
          <div className="admin-section-head" style={{ marginBottom: '16px' }}>
            <div>
              <h3>Gestión de Analistas</h3>
              <p className="credito-subtitle">
                Los analistas no se eliminan para preservar su historial. Regla: no se puede desactivar un analista con casos tomados sin reasignarlos primero.
              </p>
            </div>
            <button type="button" className="btn-primary" style={{ padding: '10px 18px' }} onClick={onOpenNewAnalyst}>
              <Plus size={16} /> Nuevo analista
            </button>
          </div>

          <div className="table-scroll">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Analista</th>
                  <th>Correo</th>
                  <th>Estado</th>
                  <th>Creación / Último acceso</th>
                  <th>Casos tomados</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {analysts.map((item) => (
                  <tr key={item.usuario}>
                    <td>
                      <strong>{item.nombreCompleto}</strong>
                      <div className="table-sub">@{item.usuario} · C.I. {item.cedula}</div>
                    </td>
                    <td>
                      <div>{item.correo || 'N/A'}</div>
                      <div className="table-sub">{item.operadora}-{item.telefono}</div>
                    </td>
                    <td>
                      <span className={`estado-badge ${item.estado_cuenta === 'activo' ? 'aprobado' : item.estado_cuenta === 'pendiente' ? 'enviado' : 'rechazado'}`}>
                        {item.estado_cuenta === 'bloqueado' ? 'Desactivado' : item.estado_cuenta}
                      </span>
                    </td>
                    <td>
                      <div>Creado: {fmtDate(item.fecha_registro)}</div>
                      <div className="table-sub">Últ. acceso: {fmtDate(item.ultimo_acceso, true)}</div>
                    </td>
                    <td>
                      <strong>{item.casosTomados}</strong> en revisión
                      <div className="table-sub">{item.totalDecisiones} decisiones</div>
                    </td>
                    <td>
                      <div className="admin-actions-wrap">
                        <button
                          type="button"
                          className="btn-secondary-sm"
                          title="Editar datos de contacto"
                          onClick={() => setEditingAnalyst({
                            usuario: item.usuario,
                            nombres: item.nombres,
                            apellidos: item.apellidos,
                            correo: item.correo,
                            operadora: item.operadora,
                            numero_telefono: item.telefono
                          })}
                        >
                          <Edit3 size={14} /> Editar
                        </button>
                        <button
                          type="button"
                          className="btn-secondary-sm"
                          title="Ver actividad del analista"
                          onClick={() => handleViewAnalystActivity(item.usuario)}
                          disabled={busyKey === `act-${item.usuario}`}
                        >
                          <Activity size={14} /> Actividad
                        </button>
                        <button
                          type="button"
                          className="btn-secondary-sm"
                          title="Restablecer contraseña temporal"
                          onClick={() => handleResetAnalystPassword(item.usuario)}
                          disabled={busyKey === `reset-${item.usuario}`}
                        >
                          <KeyRound size={14} /> Clave
                        </button>
                        <button
                          type="button"
                          className={item.estado_cuenta === 'bloqueado' ? 'btn-secondary-sm' : 'btn-danger-sm'}
                          onClick={async () => {
                            try {
                              await onToggleAnalystStatus(item.usuario, item.estado_cuenta);
                            } catch (err) {
                              notify('error', err.message);
                            }
                          }}
                        >
                          {item.estado_cuenta === 'bloqueado' ? <><Unlock size={14} /> Reactivar</> : <><Ban size={14} /> Desactivar</>}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Editar Contacto Analista */}
        {editingAnalyst && (
          <div className="modal-overlay" onClick={() => setEditingAnalyst(null)}>
            <div className="modal-content admin-modal-md" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Editar contacto de @{editingAnalyst.usuario}</h3>
                <button type="button" className="btn-close-modal" onClick={() => setEditingAnalyst(null)}>×</button>
              </div>
              <form onSubmit={handleSaveAnalystEdit} className="admin-form-grid">
                <label>
                  Nombres
                  <input value={editingAnalyst.nombres} onChange={(e) => setEditingAnalyst({ ...editingAnalyst, nombres: e.target.value })} required />
                </label>
                <label>
                  Apellidos
                  <input value={editingAnalyst.apellidos} onChange={(e) => setEditingAnalyst({ ...editingAnalyst, apellidos: e.target.value })} required />
                </label>
                <label>
                  Correo corporativo
                  <input type="email" value={editingAnalyst.correo} onChange={(e) => setEditingAnalyst({ ...editingAnalyst, correo: e.target.value })} required />
                </label>
                <div className="admin-two-fields">
                  <label>
                    Operadora
                    <select value={editingAnalyst.operadora} onChange={(e) => setEditingAnalyst({ ...editingAnalyst, operadora: e.target.value })}>
                      {['0412', '0414', '0424', '0416', '0426'].map((op) => <option key={op} value={op}>{op}</option>)}
                    </select>
                  </label>
                  <label>
                    Teléfono (7 dígitos)
                    <input value={editingAnalyst.numero_telefono} maxLength={7} onChange={(e) => setEditingAnalyst({ ...editingAnalyst, numero_telefono: e.target.value.replace(/\D/g, '') })} required />
                  </label>
                </div>
                <div className="modal-actions-end">
                  <button type="button" className="btn-secondary-sm" onClick={() => setEditingAnalyst(null)}>Cancelar</button>
                  <button type="submit" className="btn-primary" style={{ padding: '10px 18px' }} disabled={busyKey === 'edit-analyst'}>Guardar cambios</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Actividad del Analista */}
        {analystActivityModal && (
          <div className="modal-overlay" onClick={() => setAnalystActivityModal(null)}>
            <div className="modal-content admin-modal-lg" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Actividad de {analystActivityModal.nombreCompleto} (@{analystActivityModal.usuario})</h3>
                <button type="button" className="btn-close-modal" onClick={() => setAnalystActivityModal(null)}>×</button>
              </div>
              <p className="credito-subtitle" style={{ marginBottom: '12px' }}>
                Último acceso: <strong>{fmtDate(analystActivityModal.ultimo_acceso, true)}</strong> · Casos actualmente tomados: <strong>{analystActivityModal.casosAsignados?.length || 0}</strong>
              </p>
              <div className="admin-activity-cols">
                <div>
                  <h4>Casos asignados</h4>
                  {analystActivityModal.casosAsignados?.length ? (
                    <ul className="admin-simple-list">
                      {analystActivityModal.casosAsignados.map((c) => (
                        <li key={c.solicitudId}>
                          <strong>{c.solicitudId}</strong> — {c.solicitanteNombre} ({fmtCurrency(c.monto, c.moneda)}) · <em>{c.estado}</em>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="table-sub">Sin casos asignados actualmente.</p>}
                </div>
                <div>
                  <h4>Decisiones recientes ({analystActivityModal.decisiones?.length || 0})</h4>
                  {analystActivityModal.decisiones?.length ? (
                    <ul className="admin-simple-list">
                      {analystActivityModal.decisiones.map((d) => (
                        <li key={d.decisionId}>
                          <strong>{d.solicitudId}</strong>: {d.tipoDecision} ({fmtDate(d.fechaDecision)})
                        </li>
                      ))}
                    </ul>
                  ) : <p className="table-sub">Sin decisiones registradas.</p>}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== #4 GESTIÓN DE USUARIOS ====================
  if (activeNav === 'usuarios') {
    return (
      <div className="admin-workspace">
        {renderFeedback()}
        <div className="dashboard-table-card">
          <div className="admin-section-head" style={{ marginBottom: '14px' }}>
            <div>
              <h3>Gestión de Usuarios (Clientes e Inversionistas)</h3>
              <p className="credito-subtitle">
                Cada consulta de expediente personal queda registrada automáticamente en la bitácora de auditoría.
              </p>
            </div>
          </div>

          <div className="admin-filters-bar">
            <div className="admin-search-box">
              <Search size={15} />
              <input placeholder="Buscar por nombre, usuario, cédula o correo..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} />
            </div>
            <select value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)}>
              <option value="todos">Todos los tipos</option>
              <option value="cliente">Clientes de crédito</option>
              <option value="inversionista">Inversionistas</option>
            </select>
            <select value={userStateFilter} onChange={(e) => setUserStateFilter(e.target.value)}>
              <option value="todos">Todos los estados</option>
              <option value="activo">Activos</option>
              <option value="bloqueado">Bloqueados</option>
            </select>
            <select value={userDocFilter} onChange={(e) => setUserDocFilter(e.target.value)}>
              <option value="todos">Toda documentación</option>
              <option value="Pendiente">Doc. Pendiente</option>
              <option value="Verificada">Doc. Verificada</option>
              <option value="Rechazada">Doc. Rechazada</option>
            </select>
          </div>

          <div className="table-scroll">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Rol</th>
                  <th>Contacto</th>
                  <th>Documentación</th>
                  <th>Estado cuenta</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u.usuario}>
                    <td>
                      <strong>{u.nombreCompleto}</strong>
                      <div className="table-sub">@{u.usuario} · C.I. {u.cedula}</div>
                    </td>
                    <td>
                      <span className={`estado-badge ${u.rol === 'inversionista' ? 'enviado' : 'aprobado'}`}>
                        {u.rol === 'inversionista' ? 'Inversionista' : 'Cliente'}
                      </span>
                    </td>
                    <td>
                      <div>{u.correo}</div>
                      <div className="table-sub">{u.telefono} · Reg: {fmtDate(u.fecha_registro)}</div>
                    </td>
                    <td>
                      <span className={`estado-badge ${u.estado_documentacion === 'Verificada' ? 'aprobado' : u.estado_documentacion === 'Rechazada' ? 'rechazado' : 'enviado'}`}>
                        {u.estado_documentacion}
                      </span>
                    </td>
                    <td>
                      <span className={`estado-badge ${u.estado_cuenta === 'activo' ? 'aprobado' : 'rechazado'}`}>
                        {u.estado_cuenta}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-secondary-sm"
                        onClick={() => handleInspectUser(u.usuario)}
                        disabled={busyKey === `inspect-${u.usuario}`}
                      >
                        <Eye size={14} /> Ver expediente
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '24px' }}>
                      No se encontraron usuarios con esos filtros.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Expediente de Usuario */}
        {selectedUserDetail && (
          <div className="modal-overlay" onClick={() => setSelectedUserDetail(null)}>
            <div className="modal-content admin-modal-lg" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Expediente de {selectedUserDetail.perfil?.nombre_completo || selectedUserDetail.usuario.usuario}</h3>
                <button type="button" className="btn-close-modal" onClick={() => setSelectedUserDetail(null)}>×</button>
              </div>
              <div className="admin-audit-notice">
                <ShieldCheck size={15} /> Consulta registrada en la bitácora de auditoría administrativa.
              </div>
              <div className="admin-detail-grid">
                <div>
                  <strong>Identificación y Contacto</strong>
                  <p>Usuario: @{selectedUserDetail.usuario.usuario} ({selectedUserDetail.usuario.rol})</p>
                  <p>Documento: {selectedUserDetail.perfil?.tipo_documento || 'V'}-{selectedUserDetail.usuario.cedula} {selectedUserDetail.perfil?.rif ? `· RIF ${selectedUserDetail.perfil.rif}` : ''}</p>
                  <p>Correo: {selectedUserDetail.perfil?.correo_electronico}</p>
                  <p>Teléfono: {selectedUserDetail.perfil?.operadora}-{selectedUserDetail.perfil?.numero_telefono}</p>
                  <p>Ocupación: {selectedUserDetail.perfil?.ocupacion}</p>
                </div>
                <div>
                  <strong>Historial Financiero y KYC</strong>
                  {selectedUserDetail.perfil?.datos_inversionista ? (
                    <>
                      <p>Origen fondos: {selectedUserDetail.perfil.datos_inversionista.origen_fondos}</p>
                      <p>Capital estimado: {selectedUserDetail.perfil.datos_inversionista.capital_estimado}</p>
                      <p>Perfil riesgo: {selectedUserDetail.perfil.datos_inversionista.tolerancia_riesgo} · PEP: {selectedUserDetail.perfil.datos_inversionista.es_pep ? 'Sí' : 'No'}</p>
                    </>
                  ) : (
                    <p>Rango de ingresos: {selectedUserDetail.perfil?.rango_ingresos || 'No declarado'}</p>
                  )}
                  <p>Créditos vinculados: {selectedUserDetail.creditos?.length || 0} · Retiros: {selectedUserDetail.retiros?.length || 0}</p>
                </div>
              </div>

              <div className="admin-modal-panels">
                <div className="admin-subpanel">
                  <h4>Verificación Documental ({selectedUserDetail.perfil?.estado_documentacion || 'Pendiente'})</h4>
                  <input placeholder="Observación opcional..." value={docObs} onChange={(e) => setDocObs(e.target.value)} />
                  <div className="admin-actions-wrap" style={{ marginTop: '8px' }}>
                    <button type="button" className="btn-secondary-sm" disabled={busyKey === 'user-doc'} onClick={() => handleUserDocDecision(selectedUserDetail.usuario.usuario, 'Verificada')}>
                      <CheckCircle2 size={14} /> Aprobar documentación
                    </button>
                    <button type="button" className="btn-danger-sm" disabled={busyKey === 'user-doc'} onClick={() => handleUserDocDecision(selectedUserDetail.usuario.usuario, 'Rechazada')}>
                      <Ban size={14} /> Rechazar documentación
                    </button>
                  </div>
                </div>

                <div className="admin-subpanel">
                  <h4>Estado de Cuenta ({selectedUserDetail.usuario.estado_cuenta})</h4>
                  {selectedUserDetail.usuario.estado_cuenta === 'activo' ? (
                    <>
                      <input placeholder="Motivo obligatorio para bloquear..." value={blockReason} onChange={(e) => setBlockReason(e.target.value)} />
                      <button type="button" className="btn-danger-sm" style={{ marginTop: '8px' }} disabled={busyKey === 'user-block'} onClick={() => handleUserBlockToggle(selectedUserDetail.usuario.usuario, 'bloqueado')}>
                        <Lock size={14} /> Bloquear cuenta
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn-primary" style={{ padding: '8px 14px', marginTop: '8px' }} disabled={busyKey === 'user-block'} onClick={() => handleUserBlockToggle(selectedUserDetail.usuario.usuario, 'activo')}>
                      <Unlock size={14} /> Desbloquear cuenta
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== #5 SUPERVISIÓN SOLICITUDES + #6 GESTIÓN CRÉDITOS ====================
  if (activeNav === 'supervision') {
    return (
      <div className="admin-workspace">
        {renderFeedback()}
        <div className="admin-subtabs">
          <button type="button" className={`credit-plazo-pill ${supTab === 'solicitudes' ? 'active' : ''}`} onClick={() => setSupTab('solicitudes')}>
            <ClipboardCheck size={15} /> Supervisión de Solicitudes ({solicitudes.length})
          </button>
          <button type="button" className={`credit-plazo-pill ${supTab === 'creditos' ? 'active' : ''}`} onClick={() => setSupTab('creditos')}>
            <Wallet size={15} /> Gestión de Créditos ({creditos.length})
          </button>
        </div>

        {supTab === 'solicitudes' && (
          <div className="dashboard-table-card">
            <div className="admin-section-head" style={{ marginBottom: '12px' }}>
              <div>
                <h3>Supervisión y Reasignación de Solicitudes</h3>
                <p className="credito-subtitle">
                  El administrador controla tiempos y balanceo de carga reasignando casos. La decisión crediticia es exclusiva del analista.
                </p>
              </div>
            </div>

            <div className="admin-filters-bar">
              <select value={solStatusFilter} onChange={(e) => setSolStatusFilter(e.target.value)}>
                <option value="todas">Todos los estados</option>
                <option value="En revisión">En revisión</option>
                <option value="Información solicitada">Información solicitada</option>
                <option value="Aprobado">Aprobado</option>
                <option value="Aprobado con ajustes">Aprobado con ajustes</option>
                <option value="Rechazado">Rechazado</option>
              </select>
              <select value={solCurrencyFilter} onChange={(e) => setSolCurrencyFilter(e.target.value)}>
                <option value="todas">USD y Bs</option>
                <option value="USD">Solo USD</option>
                <option value="Bs">Solo Bolívares</option>
              </select>
              <label className="admin-check-inline">
                <input type="checkbox" checked={solOver48Only} onChange={(e) => setSolOver48Only(e.target.checked)} />
                Solo con más de 48h en espera
              </label>
            </div>

            <div className="table-scroll">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Solicitud / Solicitante</th>
                    <th>Monto / Scoring</th>
                    <th>Espera en cola</th>
                    <th>Analista asignado</th>
                    <th>Estado</th>
                    <th>Acción admin</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSolicitudes.map((s) => {
                    const demorada = Number(s.horasEnCola || 0) > 48 && s.estado === 'En revisión';
                    const dec = decisiones.find((d) => d.solicitudId === s.solicitudId);
                    return (
                      <tr key={s.solicitudId} className={demorada ? 'admin-row-warning' : ''}>
                        <td>
                          <strong>{s.solicitudId}</strong>
                          <div className="table-sub">{s.solicitanteNombre} · {s.solicitanteCedula}</div>
                        </td>
                        <td>
                          <strong>{fmtCurrency(s.monto, s.moneda)}</strong> ({s.plazoMeses}m)
                          <div className="table-sub">Score: {s.puntajeScoring}/100</div>
                        </td>
                        <td>
                          <span className={demorada ? 'text-danger' : ''}>
                            <strong>{s.horasEnCola}h</strong>
                          </span>
                          {demorada && <div className="table-sub text-danger">&gt;48h sin resolver</div>}
                        </td>
                        <td>{s.asignadoA ? `@${s.asignadoA}` : <span className="table-sub">Sin asignar</span>}</td>
                        <td>
                          <span className={`estado-badge ${s.estado.startsWith('Aprobado') ? 'aprobado' : s.estado === 'Rechazado' ? 'rechazado' : 'enviado'}`}>
                            {s.estado}
                          </span>
                          {dec && <div className="table-sub">Por @{dec.analistaUsuario}</div>}
                        </td>
                        <td>
                          {['En revisión', 'Información solicitada'].includes(s.estado) ? (
                            <button
                              type="button"
                              className="btn-secondary-sm"
                              onClick={() => {
                                setReassignTarget(s);
                                setReassignAnalystUser(s.asignadoA || (activeAnalysts[0]?.usuario || ''));
                              }}
                            >
                              <ArrowRightLeft size={14} /> Reasignar
                            </button>
                          ) : (
                            <span className="table-sub">Cerrada por analista</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {supTab === 'creditos' && (
          <div className="dashboard-table-card">
            <div className="admin-section-head" style={{ marginBottom: '12px' }}>
              <div>
                <h3>Gestión de Cartera de Créditos</h3>
                <p className="credito-subtitle">
                  Los créditos otorgados no se editan ni eliminan. Solo acciones excepcionales (Castigado / Reestructurado) con observación obligatoria y registro nuevo.
                </p>
              </div>
            </div>

            <div className="admin-filters-bar">
              <div className="admin-search-box">
                <Search size={15} />
                <input placeholder="Buscar por ID, cliente o cédula..." value={credSearch} onChange={(e) => setCredSearch(e.target.value)} />
              </div>
              <select value={credStatusFilter} onChange={(e) => setCredStatusFilter(e.target.value)}>
                <option value="todos">Todos los estados</option>
                <option value="Al día">Al día</option>
                <option value="En mora">En mora</option>
                <option value="Reestructurado">Reestructurado</option>
                <option value="Castigado">Castigado</option>
                <option value="Cerrado">Cerrado</option>
              </select>
              <select value={credCurrencyFilter} onChange={(e) => setCredCurrencyFilter(e.target.value)}>
                <option value="todas">USD y Bs</option>
                <option value="USD">USD</option>
                <option value="Bs">Bs</option>
              </select>
            </div>

            <div className="table-scroll">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Crédito / Cliente</th>
                    <th>Original / Saldo</th>
                    <th>Cuotas / Mora</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCreditos.map((c) => (
                    <tr key={c.creditoId}>
                      <td>
                        <strong>{c.creditoId}</strong>
                        <div className="table-sub">{c.clienteNombre} · {c.clienteCedula}</div>
                      </td>
                      <td>
                        <div>Orig: {fmtCurrency(c.montoOriginal, c.moneda)}</div>
                        <div className="table-sub">Saldo: <strong>{fmtCurrency(c.saldoPendiente, c.moneda)}</strong></div>
                      </td>
                      <td>
                        <div>{c.cuotasPagadas}/{c.cuotasTotales} cuotas</div>
                        <div className="table-sub">
                          {c.diasAtraso > 0 ? <span className="text-danger">{c.diasAtraso} días atraso</span> : 'Sin atraso'}
                        </div>
                      </td>
                      <td>
                        <span className={`estado-badge ${c.estado === 'Al día' ? 'aprobado' : c.estado === 'En mora' || c.estado === 'Castigado' ? 'rechazado' : 'enviado'}`}>
                          {c.estado}
                        </span>
                      </td>
                      <td>
                        <div className="admin-actions-wrap">
                          <button type="button" className="btn-secondary-sm" onClick={() => handleOpenCreditDetail(c.creditoId)}>
                            <Eye size={14} /> Cuotas
                          </button>
                          {['Al día', 'En mora'].includes(c.estado) && (
                            <>
                              <button
                                type="button"
                                className="btn-secondary-sm"
                                onClick={() => {
                                  setCreditActionModal({ credito: c, accion: 'Reestructurado' });
                                  setCreditNewTerm(c.cuotasTotales);
                                  setCreditActionObs('');
                                }}
                              >
                                Reestructurar
                              </button>
                              <button
                                type="button"
                                className="btn-danger-sm"
                                onClick={() => {
                                  setCreditActionModal({ credito: c, accion: 'Castigado' });
                                  setCreditActionObs('');
                                }}
                              >
                                Castigar
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal Reasignar Solicitud */}
        {reassignTarget && (
          <div className="modal-overlay" onClick={() => setReassignTarget(null)}>
            <div className="modal-content admin-modal-md" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Reasignar {reassignTarget.solicitudId}</h3>
                <button type="button" className="btn-close-modal" onClick={() => setReassignTarget(null)}>×</button>
              </div>
              <form onSubmit={handleReassignSubmit} className="admin-form-grid">
                <label>
                  Analista asignado
                  <select value={reassignAnalystUser} onChange={(e) => setReassignAnalystUser(e.target.value)}>
                    <option value="">-- Devolver a cola sin asignar --</option>
                    {activeAnalysts.map((a) => (
                      <option key={a.usuario} value={a.usuario}>
                        {a.nombreCompleto} (@{a.usuario}) — {a.casosTomados} casos
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Motivo de reasignación
                  <textarea rows={3} value={reassignReason} onChange={(e) => setReassignReason(e.target.value)} placeholder="Balanceo de carga / ausencia temporal..." />
                </label>
                <div className="modal-actions-end">
                  <button type="button" className="btn-secondary-sm" onClick={() => setReassignTarget(null)}>Cancelar</button>
                  <button type="submit" className="btn-primary" style={{ padding: '10px 18px' }} disabled={busyKey === 'reassign'}>Confirmar reasignación</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Tabla de Amortización y Cobranza */}
        {creditDetailModal && (
          <div className="modal-overlay" onClick={() => setCreditDetailModal(null)}>
            <div className="modal-content admin-modal-lg" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Detalle de Crédito {creditDetailModal.credito.creditoId}</h3>
                <button type="button" className="btn-close-modal" onClick={() => setCreditDetailModal(null)}>×</button>
              </div>
              <p className="credito-subtitle" style={{ marginBottom: '10px' }}>
                {creditDetailModal.credito.clienteNombre} · Original: {fmtCurrency(creditDetailModal.credito.montoOriginal, creditDetailModal.credito.moneda)} · Saldo: {fmtCurrency(creditDetailModal.credito.saldoPendiente, creditDetailModal.credito.moneda)}
              </p>
              {creditDetailModal.credito.observacionAdmin && (
                <div className="admin-audit-notice" style={{ marginBottom: '12px' }}>
                  Observación administrativa: {creditDetailModal.credito.observacionAdmin}
                </div>
              )}
              <div className="table-scroll" style={{ maxHeight: '240px', overflowY: 'auto' }}>
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Cuota</th>
                      <th>Capital</th>
                      <th>Interés</th>
                      <th>Total</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {creditDetailModal.cuotas.map((q) => (
                      <tr key={q.numero}>
                        <td>#{q.numero}</td>
                        <td>{fmtCurrency(q.capital, creditDetailModal.credito.moneda)}</td>
                        <td>{fmtCurrency(q.interes, creditDetailModal.credito.moneda)}</td>
                        <td><strong>{fmtCurrency(q.totalCuota, creditDetailModal.credito.moneda)}</strong></td>
                        <td>
                          <span className={`estado-badge ${q.estado === 'Pagada' ? 'aprobado' : q.estado === 'Vencida' || q.estado === 'Castigada' ? 'rechazado' : 'enviado'}`}>
                            {q.estado}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h4 style={{ marginTop: '14px' }}>Gestiones de cobranza ({creditDetailModal.gestiones?.length || 0})</h4>
              {creditDetailModal.gestiones?.length ? (
                <ul className="admin-simple-list">
                  {creditDetailModal.gestiones.map((g) => (
                    <li key={g.gestionId}>
                      <strong>{g.canal}</strong> ({g.resultado}) por @{g.analistaUsuario}: {g.notas}
                    </li>
                  ))}
                </ul>
              ) : <p className="table-sub">Sin gestiones de cobranza registradas.</p>}
            </div>
          </div>
        )}

        {/* Modal Acción Restringida (Castigado / Reestructurado) */}
        {creditActionModal && (
          <div className="modal-overlay" onClick={() => setCreditActionModal(null)}>
            <div className="modal-content admin-modal-md" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>
                  {creditActionModal.accion === 'Castigado' ? 'Marcar crédito como Castigado' : 'Reestructurar crédito'} ({creditActionModal.credito.creditoId})
                </h3>
                <button type="button" className="btn-close-modal" onClick={() => setCreditActionModal(null)}>×</button>
              </div>
              <form onSubmit={handleCreditRestrictedAction} className="admin-form-grid">
                <p className="credito-subtitle">
                  {creditActionModal.accion === 'Reestructurado'
                    ? 'Se cerrará el estado operativo previo como Reestructurado y se creará un nuevo registro de crédito preservando el historial.'
                    : 'El historial financiero original permanecerá intacto en solo lectura.'}
                </p>
                {creditActionModal.accion === 'Reestructurado' && (
                  <label>
                    Nuevo plazo en cuotas mensuales (3 - 36)
                    <input type="number" min={3} max={36} value={creditNewTerm} onChange={(e) => setCreditNewTerm(e.target.value)} required />
                  </label>
                )}
                <label>
                  Observación justificativa obligatoria (mín. 10 caracteres)
                  <textarea rows={3} value={creditActionObs} onChange={(e) => setCreditActionObs(e.target.value)} required minLength={10} placeholder="Motivo formal aprobado por comité..." />
                </label>
                <div className="modal-actions-end">
                  <button type="button" className="btn-secondary-sm" onClick={() => setCreditActionModal(null)}>Cancelar</button>
                  <button type="submit" className="btn-danger-sm" style={{ padding: '10px 18px' }} disabled={busyKey === 'credit-action'}>
                    Confirmar {creditActionModal.accion}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== #7 FONDOS + #8 INVERSIONES Y RETIROS ====================
  if (activeNav === 'fondos') {
    return (
      <div className="admin-workspace">
        {renderFeedback()}
        <div className="admin-subtabs">
          <button type="button" className={`credit-plazo-pill ${fondosTab === 'fondos' ? 'active' : ''}`} onClick={() => setFondosTab('fondos')}>
            <PiggyBank size={15} /> Gestión de Fondos ({funds.length})
          </button>
          <button type="button" className={`credit-plazo-pill ${fondosTab === 'retiros' ? 'active' : ''}`} onClick={() => setFondosTab('retiros')}>
            <DollarSign size={15} /> Inversiones y Retiros ({withdrawals.length})
          </button>
        </div>

        {fondosTab === 'fondos' && (
          <div className="admin-funds-grid">
            {funds.map((f) => {
              const disponible = Math.max(0, Number(f.capitalAportado) - Number(f.capitalColocado));
              const colocacionPct = f.capitalAportado > 0 ? Math.round((f.capitalColocado / f.capitalAportado) * 100) : 0;
              return (
                <div key={f.codigo} className="credito-main-card">
                  <div className="admin-section-head">
                    <div>
                      <span className="estado-badge enviado">{f.moneda}</span>
                      <h4 style={{ marginTop: '6px' }}>{f.nombre}</h4>
                      <span className="table-sub">{f.codigo}</span>
                    </div>
                    <span className={`estado-badge ${f.abierto ? 'aprobado' : 'rechazado'}`}>
                      {f.abierto ? 'Abierto a aportes' : 'Cerrado a aportes'}
                    </span>
                  </div>

                  <div className="admin-fund-metrics">
                    <div><span>Aportado</span><strong>{fmtCurrency(f.capitalAportado, f.moneda)}</strong></div>
                    <div><span>Colocado ({colocacionPct}%)</span><strong>{fmtCurrency(f.capitalColocado, f.moneda)}</strong></div>
                    <div><span>Disponible</span><strong className="text-success">{fmtCurrency(disponible, f.moneda)}</strong></div>
                    <div><span>Cupo máximo</span><strong>{fmtCurrency(f.cupoMaximo, f.moneda)}</strong></div>
                    <div><span>Mínimo entrada</span><strong>{fmtCurrency(f.montoMinimo, f.moneda)}</strong></div>
                    <div><span>Rendimiento / Mora</span><strong>{f.rendimientoOfrecido}% / {f.morosidadPct}%</strong></div>
                  </div>

                  <div className="admin-progress-track">
                    <div className="admin-progress-fill" style={{ width: `${Math.min(100, colocacionPct)}%` }} />
                  </div>

                  <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className={f.abierto ? 'btn-danger-sm' : 'btn-primary'}
                      style={{ padding: '8px 16px' }}
                      disabled={busyKey === `fund-${f.codigo}`}
                      onClick={() => handleToggleFund(f)}
                    >
                      {f.abierto ? 'Cerrar a nuevos aportes' : 'Abrir a nuevos aportes'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {fondosTab === 'retiros' && (
          <div className="dashboard-table-card">
            <div className="admin-section-head" style={{ marginBottom: '12px' }}>
              <div>
                <h3>Inversiones y Aprobación de Retiros</h3>
                <p className="credito-subtitle">
                  Retiros por capital anticipado o montos desde {fmtCurrency(configSystem.montoRetiroAprobacionAdminUsd, 'USD')} requieren aprobación del administrador: Solicitado → Aprobado → Pagado.
                </p>
              </div>
            </div>

            <div className="table-scroll">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Retiro / Inversionista</th>
                    <th>Tipo / Destino</th>
                    <th>Monto</th>
                    <th>Estado</th>
                    <th>Gestión</th>
                  </tr>
                </thead>
                <tbody>
                  {withdrawals.map((w) => (
                    <tr key={w.retiroId}>
                      <td>
                        <strong>{w.retiroId}</strong>
                        <div className="table-sub">{w.inversionistaNombre} (@{w.inversionistaUsuario})</div>
                      </td>
                      <td>
                        <div>{w.tipoRetiro}</div>
                        <div className="table-sub">{w.cuentaDestino}</div>
                      </td>
                      <td>
                        <strong>{fmtCurrency(w.monto, w.moneda)}</strong>
                        {w.requiereAprobacionAdmin && <div className="table-sub text-danger">Requiere aprobación admin</div>}
                      </td>
                      <td>
                        <span className={`estado-badge ${w.estado === 'Pagado' ? 'aprobado' : w.estado === 'Rechazado' ? 'rechazado' : 'enviado'}`}>
                          {w.estado}
                        </span>
                        {w.observacionAdmin && <div className="table-sub">{w.observacionAdmin}</div>}
                      </td>
                      <td>
                        <div className="admin-actions-wrap">
                          {w.estado === 'Solicitado' && (
                            <>
                              <button type="button" className="btn-secondary-sm" disabled={busyKey === `ret-${w.retiroId}`} onClick={() => handleWithdrawalTransition(w.retiroId, 'Aprobado', 'Aprobado por administración')}>
                                <CheckCircle2 size={14} /> Aprobar
                              </button>
                              <button type="button" className="btn-danger-sm" onClick={() => { setRetiroModal(w); setRetiroObs(''); }}>
                                Rechazar
                              </button>
                            </>
                          )}
                          {w.estado === 'Aprobado' && (
                            <button type="button" className="btn-primary" style={{ padding: '7px 14px' }} disabled={busyKey === `ret-${w.retiroId}`} onClick={() => handleWithdrawalTransition(w.retiroId, 'Pagado', 'Transferencia ejecutada')}>
                              Marcar Pagado
                            </button>
                          )}
                          {['Pagado', 'Rechazado'].includes(w.estado) && <span className="table-sub">Finalizado</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {retiroModal && (
          <div className="modal-overlay" onClick={() => setRetiroModal(null)}>
            <div className="modal-content admin-modal-md" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Rechazar Retiro {retiroModal.retiroId}</h3>
                <button type="button" className="btn-close-modal" onClick={() => setRetiroModal(null)}>×</button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleWithdrawalTransition(retiroModal.retiroId, 'Rechazado', retiroObs);
                }}
                className="admin-form-grid"
              >
                <label>
                  Motivo obligatorio del rechazo
                  <textarea rows={3} value={retiroObs} onChange={(e) => setRetiroObs(e.target.value)} required minLength={5} />
                </label>
                <div className="modal-actions-end">
                  <button type="button" className="btn-secondary-sm" onClick={() => setRetiroModal(null)}>Cancelar</button>
                  <button type="submit" className="btn-danger-sm" style={{ padding: '10px 18px' }}>Confirmar rechazo</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== #9 TASAS, #10 PRODUCTOS, #11 SCORING, #12 SISTEMA ====================
  if (activeNav === 'configuracion') {
    const ratePoints = [...exchangeRates].reverse().map((r) => ({ mes: fmtDate(r.fecha).slice(0, 6), valor: r.tasaVesUsd }));

    return (
      <div className="admin-workspace">
        {renderFeedback()}
        <div className="admin-subtabs">
          <button type="button" className={`credit-plazo-pill ${configTab === 'tasas' ? 'active' : ''}`} onClick={() => setConfigTab('tasas')}>
            <ArrowRightLeft size={14} /> Tasas de cambio
          </button>
          <button type="button" className={`credit-plazo-pill ${configTab === 'productos' ? 'active' : ''}`} onClick={() => setConfigTab('productos')}>
            <Award size={14} /> Productos de crédito
          </button>
          <button type="button" className={`credit-plazo-pill ${configTab === 'scoring' ? 'active' : ''}`} onClick={() => setConfigTab('scoring')}>
            <Scale size={14} /> Parámetros Scoring
          </button>
          <button type="button" className={`credit-plazo-pill ${configTab === 'sistema' ? 'active' : ''}`} onClick={() => setConfigTab('sistema')}>
            <Sliders size={14} /> Parámetros Sistema
          </button>
        </div>

        {/* #9 Tasas de cambio */}
        {configTab === 'tasas' && (
          <div className="admin-two-col-grid">
            <div className="credito-main-card">
              <h3>Actualizar Tasa VES / USD</h3>
              <p className="credito-subtitle" style={{ marginBottom: '12px' }}>
                Regla operativa: la nueva tasa aplica únicamente a operaciones futuras. Los créditos previos conservan su tasa histórica.
              </p>
              <form onSubmit={handleCreateRate} className="admin-form-grid">
                <label>
                  Nueva tasa (Bs por 1 USD) — Actual: {tasaVigente}
                  <input type="number" step="0.01" min="0.01" placeholder="Ej. 47.25" value={newRateVal} onChange={(e) => setNewRateVal(e.target.value)} required />
                </label>
                <label>
                  Observación / Referencia (ej. BCV)
                  <input placeholder="Actualización BCV cierre de jornada" value={newRateObs} onChange={(e) => setNewRateObs(e.target.value)} />
                </label>
                <button type="submit" className="btn-primary" style={{ padding: '10px 18px' }} disabled={busyKey === 'fx'}>
                  Publicar tasa vigente
                </button>
              </form>
              <div style={{ marginTop: '18px' }}>
                <h4>Tendencia histórica VES/USD</h4>
                <MiniSparkline points={ratePoints} currency="Bs" />
              </div>
            </div>

            <div className="dashboard-table-card">
              <h4>Historial de Tasas Publicadas</h4>
              <div className="table-scroll">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Tasa VES/USD</th>
                      <th>Responsable</th>
                      <th>Observación</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exchangeRates.map((r, idx) => (
                      <tr key={r.rateId}>
                        <td>{fmtDate(r.fecha, true)}</td>
                        <td>
                          <strong>{r.tasaVesUsd} Bs</strong>
                          {idx === 0 && <span className="estado-badge aprobado" style={{ marginLeft: '6px' }}>Vigente</span>}
                        </td>
                        <td>@{r.registradoPor}</td>
                        <td>{r.observacion}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* #10 Productos de crédito y tasas */}
        {configTab === 'productos' && (
          <div className="admin-two-col-grid">
            <div className="credito-main-card">
              <h3>{productForm.codigo ? `Editar ${productForm.codigo}` : 'Crear Producto de Crédito'}</h3>
              <p className="credito-subtitle" style={{ marginBottom: '12px' }}>
                Configura productos independientes para USD y Bolívares con rangos, plazos y tasas por nivel de scoring.
              </p>
              <form onSubmit={handleSaveProduct} className="admin-form-grid">
                <div className="admin-two-fields">
                  <label>
                    Moneda
                    <select value={productForm.moneda} onChange={(e) => setProductForm({ ...productForm, moneda: e.target.value })}>
                      <option value="USD">USD ($)</option>
                      <option value="Bs">Bolívares (Bs)</option>
                    </select>
                  </label>
                  <label>
                    Código (opcional para nuevo)
                    <input value={productForm.codigo} onChange={(e) => setProductForm({ ...productForm, codigo: e.target.value })} placeholder="Ej. PROD-USD-EXPRESS" />
                  </label>
                </div>
                <label>
                  Nombre comercial del producto
                  <input value={productForm.nombre} onChange={(e) => setProductForm({ ...productForm, nombre: e.target.value })} required />
                </label>
                <div className="admin-two-fields">
                  <label>
                    Monto mínimo ({productForm.moneda})
                    <input type="number" step="0.01" value={productForm.montoMinimo} onChange={(e) => setProductForm({ ...productForm, montoMinimo: e.target.value })} required />
                  </label>
                  <label>
                    Monto máximo ({productForm.moneda})
                    <input type="number" step="0.01" value={productForm.montoMaximo} onChange={(e) => setProductForm({ ...productForm, montoMaximo: e.target.value })} required />
                  </label>
                </div>
                <label>
                  Plazos permitidos (meses separados por coma)
                  <input value={productForm.plazosPermitidos} onChange={(e) => setProductForm({ ...productForm, plazosPermitidos: e.target.value })} required />
                </label>
                <div className="admin-three-fields">
                  <label>
                    Tasa Score Alto (%)
                    <input type="number" step="0.1" value={productForm.tasaPuntajeAlto} onChange={(e) => setProductForm({ ...productForm, tasaPuntajeAlto: e.target.value })} required />
                  </label>
                  <label>
                    Tasa Score Medio (%)
                    <input type="number" step="0.1" value={productForm.tasaPuntajeMedio} onChange={(e) => setProductForm({ ...productForm, tasaPuntajeMedio: e.target.value })} required />
                  </label>
                  <label>
                    Tasa Mora Anual (%)
                    <input type="number" step="0.1" value={productForm.tasaMoraAnual} onChange={(e) => setProductForm({ ...productForm, tasaMoraAnual: e.target.value })} required />
                  </label>
                </div>
                <div className="modal-actions-end">
                  {productForm.codigo && (
                    <button type="button" className="btn-secondary-sm" onClick={() => setProductForm({ codigo: '', nombre: '', moneda: 'USD', montoMinimo: 250, montoMaximo: 5000, plazosPermitidos: '3, 6, 12', tasaPuntajeAlto: 11.5, tasaPuntajeMedio: 14.5, tasaMoraAnual: 24.0, activo: true })}>
                      Limpiar
                    </button>
                  )}
                  <button type="submit" className="btn-primary" style={{ padding: '10px 18px' }} disabled={busyKey === 'product'}>
                    Guardar producto
                  </button>
                </div>
              </form>
            </div>

            <div className="dashboard-table-card">
              <h4>Catálogo de Productos (USD y Bs)</h4>
              <div className="table-scroll">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Rango / Plazos</th>
                      <th>Tasas (Alto/Medio/Mora)</th>
                      <th>Editar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.codigo}>
                        <td>
                          <strong>{p.nombre}</strong>
                          <div className="table-sub">{p.codigo} · <span className="estado-badge enviado">{p.moneda}</span></div>
                        </td>
                        <td>
                          <div>{fmtCurrency(p.montoMinimo, p.moneda)} — {fmtCurrency(p.montoMaximo, p.moneda)}</div>
                          <div className="table-sub">Plazos: {p.plazosPermitidos?.join(', ')}m</div>
                        </td>
                        <td>
                          {p.tasaPuntajeAlto}% / {p.tasaPuntajeMedio}% / <span className="text-danger">{p.tasaMoraAnual}%</span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn-secondary-sm"
                            onClick={() => setProductForm({
                              codigo: p.codigo,
                              nombre: p.nombre,
                              moneda: p.moneda,
                              montoMinimo: p.montoMinimo,
                              montoMaximo: p.montoMaximo,
                              plazosPermitidos: (p.plazosPermitidos || []).join(', '),
                              tasaPuntajeAlto: p.tasaPuntajeAlto,
                              tasaPuntajeMedio: p.tasaPuntajeMedio,
                              tasaMoraAnual: p.tasaMoraAnual,
                              activo: p.activo
                            })}
                          >
                            <Edit3 size={14} /> Editar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* #11 Parámetros del scoring */}
        {configTab === 'scoring' && (
          <div className="admin-two-col-grid">
            <div className="credito-main-card">
              <div className="admin-section-head">
                <div>
                  <h3>Pesos y Umbrales del Scoring</h3>
                  <p className="credito-subtitle">Versión actual: <strong>v{configScoring.version || 1}</strong> · Suma obligatoria al 100%</p>
                </div>
                <span className={`estado-badge ${weightSum === 100 ? 'aprobado' : 'rechazado'}`}>
                  Suma: {weightSum}%
                </span>
              </div>

              <form onSubmit={handleSaveScoring} className="admin-form-grid" style={{ marginTop: '12px' }}>
                <div className="admin-two-fields">
                  <label>Peso Ingresos (%)
                    <input type="number" min={0} max={100} value={configScoring.pesoIngresos} onChange={(e) => setScoringDraft({ ...configScoring, pesoIngresos: Number(e.target.value) })} />
                  </label>
                  <label>Peso Antigüedad (%)
                    <input type="number" min={0} max={100} value={configScoring.pesoAntiguedad} onChange={(e) => setScoringDraft({ ...configScoring, pesoAntiguedad: Number(e.target.value) })} />
                  </label>
                  <label>Peso Historial interno (%)
                    <input type="number" min={0} max={100} value={configScoring.pesoHistorial} onChange={(e) => setScoringDraft({ ...configScoring, pesoHistorial: Number(e.target.value) })} />
                  </label>
                  <label>Peso Relación cuota/ingreso (%)
                    <input type="number" min={0} max={100} value={configScoring.pesoCuotaIngreso} onChange={(e) => setScoringDraft({ ...configScoring, pesoCuotaIngreso: Number(e.target.value) })} />
                  </label>
                </div>
                <div className="admin-two-fields">
                  <label>Peso Referencias (%)
                    <input type="number" min={0} max={100} value={configScoring.pesoReferencias} onChange={(e) => setScoringDraft({ ...configScoring, pesoReferencias: Number(e.target.value) })} />
                  </label>
                  <label>Máx. relación cuota/ingreso (%)
                    <input type="number" min={15} max={75} value={configScoring.maxRelacionCuotaIngresoPct} onChange={(e) => setScoringDraft({ ...configScoring, maxRelacionCuotaIngresoPct: Number(e.target.value) })} />
                  </label>
                </div>
                <div className="admin-two-fields">
                  <label>Umbral mínimo revisión manual
                    <input type="number" min={10} max={90} value={configScoring.umbralRevisionMin} onChange={(e) => setScoringDraft({ ...configScoring, umbralRevisionMin: Number(e.target.value) })} />
                  </label>
                  <label>Umbral aprobación directa
                    <input type="number" min={20} max={100} value={configScoring.umbralAprobacionDirecta} onChange={(e) => setScoringDraft({ ...configScoring, umbralAprobacionDirecta: Number(e.target.value) })} />
                  </label>
                </div>
                <button type="submit" className="btn-primary" style={{ padding: '10px 18px' }} disabled={weightSum !== 100 || busyKey === 'scoring'}>
                  Guardar nueva versión de Scoring
                </button>
              </form>
            </div>

            <div className="credito-main-card">
              <h3>Simulador de Caso de Prueba</h3>
              <p className="credito-subtitle" style={{ marginBottom: '12px' }}>
                Evalúa cómo clasifican estos parámetros un caso tipo antes de guardar cambios.
              </p>
              <div className="admin-form-grid">
                <label>Puntaje de Ingresos del cliente (0-100): <strong>{sampleCase.ingresosScore}</strong>
                  <input type="range" min={0} max={100} value={sampleCase.ingresosScore} onChange={(e) => setSampleCase({ ...sampleCase, ingresosScore: Number(e.target.value) })} />
                </label>
                <label>Puntaje de Antigüedad laboral/negocio (0-100): <strong>{sampleCase.antiguedadScore}</strong>
                  <input type="range" min={0} max={100} value={sampleCase.antiguedadScore} onChange={(e) => setSampleCase({ ...sampleCase, antiguedadScore: Number(e.target.value) })} />
                </label>
                <label>Historial interno (0-100): <strong>{sampleCase.historialScore}</strong>
                  <input type="range" min={0} max={100} value={sampleCase.historialScore} onChange={(e) => setSampleCase({ ...sampleCase, historialScore: Number(e.target.value) })} />
                </label>
                <label>Relación Cuota / Ingreso (%): <strong>{sampleCase.cuotaIngresoRatio}%</strong>
                  <input type="range" min={10} max={70} value={sampleCase.cuotaIngresoRatio} onChange={(e) => setSampleCase({ ...sampleCase, cuotaIngresoRatio: Number(e.target.value) })} />
                </label>
                <label>Referencias verificadas (0-100): <strong>{sampleCase.referenciasScore}</strong>
                  <input type="range" min={0} max={100} value={sampleCase.referenciasScore} onChange={(e) => setSampleCase({ ...sampleCase, referenciasScore: Number(e.target.value) })} />
                </label>
              </div>
              <div className="credit-calc-summary-card" style={{ marginTop: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Puntaje ponderado resultante</span>
                  <strong style={{ fontSize: '26px', color: '#0038ff' }}>{previewScore.score}/100</strong>
                </div>
                <p style={{ margin: '6px 0 0' }}>
                  Resultado: <strong>{previewScore.dictamen}</strong>
                  {previewScore.excedeCuota && <span className="text-danger"> · Alerta: excede límite cuota/ingreso ({configScoring.maxRelacionCuotaIngresoPct}%)</span>}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* #12 Parámetros del sistema */}
        {configTab === 'sistema' && (
          <div className="credito-main-card">
            <h3>Parámetros Operativos y de Seguridad del Sistema</h3>
            <p className="credito-subtitle" style={{ marginBottom: '14px' }}>
              Define umbrales de alertas automáticas, clasificación de días de mora y límites de sesiones/retiros.
            </p>
            <form onSubmit={handleSaveSystem} className="admin-form-grid">
              <div className="admin-three-fields">
                <label>Umbral alerta morosidad (%)
                  <input type="number" step="0.5" value={configSystem.umbralMorosidadAlertaPct} onChange={(e) => setSystemDraft({ ...configSystem, umbralMorosidadAlertaPct: Number(e.target.value) })} />
                </label>
                <label>Fondo mínimo alerta (USD)
                  <input type="number" value={configSystem.fondosMinimosAlertaUsd} onChange={(e) => setSystemDraft({ ...configSystem, fondosMinimosAlertaUsd: Number(e.target.value) })} />
                </label>
                <label>Retiro requiere aprobación admin (USD)
                  <input type="number" value={configSystem.montoRetiroAprobacionAdminUsd} onChange={(e) => setSystemDraft({ ...configSystem, montoRetiroAprobacionAdminUsd: Number(e.target.value) })} />
                </label>
                <label>Mora temprana máxima (días)
                  <input type="number" value={configSystem.diasMoraTempranaMax} onChange={(e) => setSystemDraft({ ...configSystem, diasMoraTempranaMax: Number(e.target.value) })} />
                </label>
                <label>Mora media máxima (días)
                  <input type="number" value={configSystem.diasMoraMediaMax} onChange={(e) => setSystemDraft({ ...configSystem, diasMoraMediaMax: Number(e.target.value) })} />
                </label>
                <label>Expiración de sesión (min)
                  <input type="number" value={configSystem.sesionExpiracionMin} onChange={(e) => setSystemDraft({ ...configSystem, sesionExpiracionMin: Number(e.target.value) })} />
                </label>
                <label>Máx. intentos fallidos login
                  <input type="number" value={configSystem.maxIntentosLogin} onChange={(e) => setSystemDraft({ ...configSystem, maxIntentosLogin: Number(e.target.value) })} />
                </label>
              </div>
              <div className="modal-actions-end">
                <button type="submit" className="btn-primary" style={{ padding: '10px 20px' }} disabled={busyKey === 'sys'}>
                  Guardar parámetros del sistema
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // ==================== #13 REPORTES + #14 ALERTAS + #15 BITÁCORA + IPs ====================
  const consolidatedCreditsUsd = creditos.reduce(
    (acc, c) => acc + (c.moneda === 'USD' ? Number(c.saldoPendiente || 0) : Number(c.saldoPendiente || 0) / tasaVigente),
    0
  );

  return (
    <div className="admin-workspace">
      {renderFeedback()}
      <div className="admin-subtabs">
        <button type="button" className={`credit-plazo-pill ${auditTab === 'reportes' ? 'active' : ''}`} onClick={() => setAuditTab('reportes')}>
          <BarChart3 size={14} /> Reportes exportables
        </button>
        <button type="button" className={`credit-plazo-pill ${auditTab === 'alertas' ? 'active' : ''}`} onClick={() => setAuditTab('alertas')}>
          <AlertTriangle size={14} /> Alertas ({alerts.filter((a) => !a.atendida).length})
        </button>
        <button type="button" className={`credit-plazo-pill ${auditTab === 'bitacora' ? 'active' : ''}`} onClick={() => setAuditTab('bitacora')}>
          <FileText size={14} /> Bitácora de auditoría ({auditLogs.length})
        </button>
        <button type="button" className={`credit-plazo-pill ${auditTab === 'ips' ? 'active' : ''}`} onClick={() => setAuditTab('ips')}>
          <ShieldAlert size={14} /> IPs bloqueadas ({blacklist.length})
        </button>
      </div>

      {/* #13 Reportes */}
      {auditTab === 'reportes' && (
        <div className="dashboard-table-card">
          <div className="admin-section-head" style={{ marginBottom: '14px' }}>
            <div>
              <h3>Reportes Ejecutivos Exportables</h3>
              <p className="credito-subtitle">
                Exporta informes en Excel/CSV o imprime en PDF por moneda o consolidado a tasa vigente ({tasaVigente} Bs/USD).
              </p>
            </div>
            <div className="admin-actions-wrap">
              <button
                type="button"
                className="btn-secondary-sm"
                onClick={() =>
                  downloadCsv(
                    `astrobank-reporte-cartera-${reportCurrencyMode}.csv`,
                    ['Crédito', 'Cliente', 'Cédula', 'Moneda', 'Original', 'Saldo Pendiente', 'Estado', 'Días Atraso'],
                    creditos
                      .filter((c) => reportCurrencyMode === 'consolidado' || c.moneda === reportCurrencyMode)
                      .map((c) => [c.creditoId, c.clienteNombre, c.clienteCedula, c.moneda, c.montoOriginal, c.saldoPendiente, c.estado, c.diasAtraso])
                  )
                }
              >
                <FileSpreadsheet size={14} /> Exportar Excel/CSV
              </button>
              <button type="button" className="btn-primary" style={{ padding: '8px 16px' }} onClick={() => window.print()}>
                <Printer size={14} /> Imprimir / PDF
              </button>
            </div>
          </div>

          <div className="admin-filters-bar">
            <select value={reportCurrencyMode} onChange={(e) => setReportCurrencyMode(e.target.value)}>
              <option value="consolidado">Consolidado (USD equiv. a {tasaVigente} Bs)</option>
              <option value="USD">Solo Dólares (USD)</option>
              <option value="Bs">Solo Bolívares (Bs)</option>
            </select>
            <input type="date" value={reportDesde} onChange={(e) => setReportDesde(e.target.value)} title="Fecha desde" />
            <input type="date" value={reportHasta} onChange={(e) => setReportHasta(e.target.value)} title="Fecha hasta" />
          </div>

          <div className="admin-kpi-grid" style={{ marginBottom: '18px' }}>
            <div className="admin-state-box">
              <span>Saldo Cartera Consolidada</span>
              <strong>{fmtCurrency(consolidatedCreditsUsd, 'USD')}</strong>
            </div>
            <div className="admin-state-box">
              <span>Fondos Administrados</span>
              <strong>{funds.length} fondos activos</strong>
            </div>
            <div className="admin-state-box">
              <span>Decisiones de Analistas</span>
              <strong>{decisiones.length} resueltas</strong>
            </div>
            <div className="admin-state-box">
              <span>Ganancia Neta Mensual USD</span>
              <strong>{fmtCurrency(dashboard?.porMoneda?.USD?.financieroMensual?.gananciaNeta || 0, 'USD')}</strong>
            </div>
          </div>

          <h4>Productividad por Analista</h4>
          <div className="table-scroll" style={{ marginBottom: '18px' }}>
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Analista</th>
                  <th>Estado</th>
                  <th>Casos en curso</th>
                  <th>Total decisiones</th>
                  <th>Aprobadas / Rechazadas</th>
                </tr>
              </thead>
              <tbody>
                {analysts.map((a) => (
                  <tr key={a.usuario}>
                    <td><strong>{a.nombreCompleto}</strong> (@{a.usuario})</td>
                    <td>{a.estado_cuenta}</td>
                    <td>{a.casosTomados}</td>
                    <td>{a.totalDecisiones}</td>
                    <td>{a.aprobadas} / {a.rechazadas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* #14 Alertas */}
      {auditTab === 'alertas' && (
        <div className="dashboard-table-card">
          <h3>Alertas Operativas y de Riesgo</h3>
          <p className="credito-subtitle" style={{ marginBottom: '14px' }}>
            Registra una nota de seguimiento obligatoria al marcar cada alerta como atendida.
          </p>
          <div className="admin-alerts-list">
            {alerts.map((al) => (
              <div key={al.alertaId} className={`admin-alert-card ${al.atendida ? 'resolved' : ''}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <div>
                    <span className={`estado-badge ${al.gravedad === 'Crítica' ? 'rechazado' : al.gravedad === 'Media' ? 'enviado' : 'aprobado'}`}>
                      {al.gravedad}
                    </span>{' '}
                    <strong style={{ marginLeft: '6px' }}>{al.tipo}</strong>
                  </div>
                  <span className="table-sub">{fmtDate(al.fecha, true)}</span>
                </div>
                <p style={{ margin: '8px 0' }}>{al.mensaje}</p>
                {al.atendida ? (
                  <div className="table-sub">
                    <CheckCircle2 size={13} style={{ verticalAlign: 'middle' }} /> Atendida por @{al.atendidaPor}: {al.notaAtencion}
                  </div>
                ) : (
                  <div className="admin-alert-action">
                    <input
                      placeholder="Nota de atención (mín. 5 caracteres)..."
                      value={alertNotes[al.alertaId] || ''}
                      onChange={(e) => setAlertNotes({ ...alertNotes, [al.alertaId]: e.target.value })}
                    />
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ padding: '8px 14px' }}
                      disabled={busyKey === `alt-${al.alertaId}`}
                      onClick={() => handleAttendAlert(al.alertaId)}
                    >
                      Marcar atendida
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* #15 Bitácora de auditoría */}
      {auditTab === 'bitacora' && (
        <div className="dashboard-table-card">
          <div className="admin-section-head" style={{ marginBottom: '12px' }}>
            <div>
              <h3>Bitácora de Auditoría (Solo Lectura)</h3>
              <p className="credito-subtitle">
                Registro cronológico inmutable de acciones críticas: aprobaciones, cambios de parámetros, bloqueos y consultas de expedientes.
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary-sm"
              onClick={() =>
                downloadCsv(
                  'astrobank-bitacora-auditoria.csv',
                  ['Fecha', 'Usuario', 'Rol', 'Módulo', 'Acción', 'Detalle', 'Valor Anterior', 'Valor Nuevo'],
                  filteredAuditLogs.map((l) => [fmtDate(l.fecha, true), l.usuario, l.rol, l.modulo, l.accion, l.detalle, l.valorAnterior || '', l.valorNuevo || ''])
                )
              }
            >
              <Download size={14} /> Exportar bitácora CSV
            </button>
          </div>

          <div className="admin-filters-bar">
            <div className="admin-search-box">
              <Search size={15} />
              <input placeholder="Filtrar por usuario, acción o detalle..." value={auditSearch} onChange={(e) => setAuditSearch(e.target.value)} />
            </div>
            <select value={auditModuloFilter} onChange={(e) => setAuditModuloFilter(e.target.value)}>
              <option value="todos">Todos los módulos</option>
              {auditModules.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>

          <div className="table-scroll">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Fecha y hora</th>
                  <th>Usuario</th>
                  <th>Módulo / Acción</th>
                  <th>Detalle</th>
                  <th>Cambio</th>
                </tr>
              </thead>
              <tbody>
                {filteredAuditLogs.map((l) => (
                  <tr key={l.logId}>
                    <td>{fmtDate(l.fecha, true)}</td>
                    <td>
                      <strong>@{l.usuario}</strong>
                      <div className="table-sub">{l.rol}</div>
                    </td>
                    <td>
                      <strong>{l.accion}</strong>
                      <div className="table-sub">{l.modulo}</div>
                    </td>
                    <td>{l.detalle}</td>
                    <td>
                      {l.valorAnterior || l.valorNuevo ? (
                        <div className="table-sub">
                          {l.valorAnterior || '—'} → <strong>{l.valorNuevo || '—'}</strong>
                        </div>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Seguridad IPs */}
      {auditTab === 'ips' && (
        <div className="dashboard-table-card">
          <h3>Seguridad Perimetral — IPs Bloqueadas</h3>
          <p className="credito-subtitle" style={{ marginBottom: '12px' }}>
            Direcciones IP bloqueadas automáticamente tras detectar inyección o abuso.
          </p>
          <div className="table-scroll">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Dirección IP</th>
                  <th>Motivo</th>
                  <th>Fecha de bloqueo</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {blacklist.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: '24px' }}>No hay direcciones bloqueadas actualmente.</td>
                  </tr>
                ) : (
                  blacklist.map((b) => (
                    <tr key={b._id || b.ip}>
                      <td><code>{b.ip}</code></td>
                      <td>{b.motivo}</td>
                      <td>{fmtDate(b.bloqueadoEn, true)}</td>
                      <td>
                        <button type="button" className="btn-secondary-sm" onClick={() => onUnblockIp(b.ip)}>
                          Desbloquear IP
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
