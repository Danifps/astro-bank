import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Lock,
  Unlock,
  Search,
  Eye,
  PhoneCall,
  X,
  FileText,
  AlertCircle,
  ArrowRight,
  Edit3
} from 'lucide-react';
import { staffService } from '../services/staffService';

const formatMoney = (amount, currency = 'Bs') => {
  const num = Number(amount || 0).toLocaleString('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return currency === 'USD' ? `$ ${num} USD` : `Bs ${num}`;
};

const getHoursSince = (dateStr) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  return Math.max(1, Math.round(diff / (1000 * 60 * 60)));
};

const getMoraCategory = (dias) => {
  if (dias > 90) {
    return { label: 'Cartera en riesgo (+90d)', className: 'mora-riesgo' };
  }
  if (dias >= 31) {
    return { label: 'Mora media (31-90d)', className: 'mora-media' };
  }
  return { label: 'Mora temprana (1-30d)', className: 'mora-temprana' };
};

export default function AnalystWorkspace({
  activeNav,
  setActiveNav,
  currentUser,
  workspace,
  onReloadWorkspace
}) {
  const { resumen, solicitudes, decisiones, cartera, gestiones } = workspace;

  // Filtros de Bandeja de Solicitudes (Pantalla #4)
  const [filterMoneda, setFilterMoneda] = useState('Todas');
  const [filterMonto, setFilterMonto] = useState('Todos');
  const [filterPuntaje, setFilterPuntaje] = useState('Todos');
  const [filterAntiguedad, setFilterAntiguedad] = useState('Todas');

  // Filtros de Mis Decisiones (Pantalla #7)
  const [decFilterResult, setDecFilterResult] = useState('Todos');
  const [decFilterDate, setDecFilterDate] = useState('Todas');

  // Buscador de Cartera (Pantalla #8)
  const [carteraSearch, setCarteraSearch] = useState('');

  // Feedback / Errores de concurrencia
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  // Modal Detalle + Decisión (#5 y #6)
  const [selectedSol, setSelectedSol] = useState(null);
  const [decisionType, setDecisionType] = useState('Aprobar');
  const [adjMonto, setAdjMonto] = useState('');
  const [adjPlazo, setAdjPlazo] = useState('');
  const [rejectMotivo, setRejectMotivo] = useState('Capacidad de pago insuficiente');
  const [decisionNotas, setDecisionNotas] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);

  // Modal Corrección Inmutable (#7)
  const [correctionTarget, setCorrectionTarget] = useState(null);
  const [correctionType, setCorrectionType] = useState('');
  const [correctionNotes, setCorrectionNotes] = useState('');

  // Modal Detalle Cartera (#8 - solo consulta)
  const [selectedCredit, setSelectedCredit] = useState(null);

  // Modal Gestión de Cobranza (#10)
  const [selectedMoraCredit, setSelectedMoraCredit] = useState(null);
  const [cobCanal, setCobCanal] = useState('Llamada telefónica');
  const [cobResultado, setCobResultado] = useState('Contactado con promesa');
  const [cobPromesaFecha, setCobPromesaFecha] = useState('');
  const [cobPromesaMonto, setCobPromesaMonto] = useState('');
  const [cobNotas, setCobNotas] = useState('');
  const [submittingCob, setSubmittingCob] = useState(false);

  const showTempSuccess = (msg) => {
    setActionSuccess(msg);
    setTimeout(() => setActionSuccess(''), 3200);
  };

  const handleOpenDetail = (sol) => {
    setActionError('');
    setSelectedSol(sol);
    setDecisionType('Aprobar');
    setAdjMonto(String(sol.monto));
    setAdjPlazo(String(sol.plazoMeses));
    setRejectMotivo('Capacidad de pago insuficiente');
    setDecisionNotas('');
  };

  const handleClaim = async (solicitudId) => {
    setActionError('');
    const res = await staffService.claimSolicitud(solicitudId);
    if (res.ok) {
      showTempSuccess(res.mensaje);
      await onReloadWorkspace();
      if (res.solicitud) {
        handleOpenDetail(res.solicitud);
      }
    } else {
      setActionError(res.mensaje || 'No se pudo tomar el caso.');
    }
  };

  const handleRelease = async (solicitudId) => {
    setActionError('');
    const res = await staffService.releaseSolicitud(solicitudId);
    if (res.ok) {
      showTempSuccess(res.mensaje);
      setSelectedSol(null);
      await onReloadWorkspace();
    } else {
      setActionError(res.mensaje || 'No se pudo liberar el caso.');
    }
  };

  const handleDecisionSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSol) return;
    setActionError('');
    setSubmittingDecision(true);
    try {
      const res = await staffService.decideSolicitud(selectedSol.solicitudId, {
        tipoDecision: decisionType,
        montoAprobado: decisionType === 'Aprobar con ajustes' ? Number(adjMonto) : undefined,
        plazoAprobado: decisionType === 'Aprobar con ajustes' ? Number(adjPlazo) : undefined,
        motivo: decisionType === 'Rechazar' ? rejectMotivo : '',
        notas: decisionNotas
      });
      if (res.ok) {
        showTempSuccess(res.mensaje);
        setSelectedSol(null);
        await onReloadWorkspace();
      } else {
        setActionError(res.mensaje || 'Error al guardar la decisión.');
      }
    } finally {
      setSubmittingDecision(false);
    }
  };

  const handleCorrectionSubmit = async (e) => {
    e.preventDefault();
    if (!correctionTarget) return;
    setActionError('');
    const res = await staffService.createDecisionCorrection(correctionTarget.decisionId, {
      tipoDecision: correctionType || correctionTarget.tipoDecision,
      notas: correctionNotes
    });
    if (res.ok) {
      showTempSuccess(res.mensaje);
      setCorrectionTarget(null);
      setCorrectionNotes('');
      await onReloadWorkspace();
    } else {
      setActionError(res.mensaje || 'No se pudo registrar la corrección.');
    }
  };

  const handleCobranzaSubmit = async (e) => {
    e.preventDefault();
    if (!selectedMoraCredit) return;
    setActionError('');
    setSubmittingCob(true);
    try {
      const res = await staffService.registerCobranzaGestion(selectedMoraCredit.creditoId, {
        canal: cobCanal,
        resultado: cobResultado,
        promesaFecha: cobPromesaFecha,
        promesaMonto: cobPromesaMonto ? Number(cobPromesaMonto) : null,
        notas: cobNotas
      });
      if (res.ok) {
        showTempSuccess(res.mensaje);
        setCobPromesaFecha('');
        setCobPromesaMonto('');
        setCobNotas('');
        await onReloadWorkspace();
      } else {
        setActionError(res.mensaje || 'Error al registrar la gestión.');
      }
    } finally {
      setSubmittingCob(false);
    }
  };

  // Filtrado y ordenamiento (las más antiguas primero) para Bandeja (#4)
  const pendingSolicitudes = solicitudes
    .filter((s) => s.estado === 'En revisión')
    .filter((s) => (filterMoneda === 'Todas' ? true : s.moneda === filterMoneda))
    .filter((s) => {
      if (filterPuntaje === '50-59') return s.puntajeScoring >= 50 && s.puntajeScoring <= 59;
      if (filterPuntaje === '60-69') return s.puntajeScoring >= 60 && s.puntajeScoring <= 69;
      return true;
    })
    .filter((s) => {
      const hours = getHoursSince(s.fechaEnvio);
      if (filterAntiguedad === '+48h') return hours >= 48;
      if (filterAntiguedad === 'recientes') return hours < 48;
      return true;
    })
    .filter((s) => {
      if (filterMonto === 'Todos') return true;
      const equivUsd = s.moneda === 'USD' ? s.monto : s.monto / 45;
      if (filterMonto === 'bajo') return equivUsd < 1500;
      if (filterMonto === 'medio') return equivUsd >= 1500 && equivUsd <= 2500;
      return equivUsd > 2500;
    })
    .sort((a, b) => new Date(a.fechaEnvio) - new Date(b.fechaEnvio));

  const filteredDecisions = decisiones.filter((d) => {
    if (decFilterResult !== 'Todos' && d.tipoDecision !== decFilterResult) return false;
    if (decFilterDate === 'Hoy') {
      const now = new Date();
      const decDate = new Date(d.fechaDecision);
      return (
        decDate.getFullYear() === now.getFullYear() &&
        decDate.getMonth() === now.getMonth() &&
        decDate.getDate() === now.getDate()
      );
    }
    return true;
  });

  const filteredCartera = cartera.filter((c) => {
    const q = carteraSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.clienteNombre.toLowerCase().includes(q) ||
      c.creditoId.toLowerCase().includes(q) ||
      c.clienteCedula.toLowerCase().includes(q)
    );
  });

  const moraCredits = cartera
    .filter((c) => c.estado === 'En mora')
    .sort((a, b) => b.diasAtraso - a.diasAtraso);

  return (
    <>
      {actionError && (
        <div className="credit-field-error" style={{ marginBottom: 16 }}>
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{actionError}</span>
        </div>
      )}

      {actionSuccess && (
        <div className="analyst-success-banner" style={{ marginBottom: 16 }}>
          <CheckCircle size={16} />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* ===================================================
          PANTALLA #3: DASHBOARD DEL ANALISTA
         =================================================== */}
      {activeNav === 'resumen' && (
        <>
          <div className="staff-metrics-grid">
            <div className="dashboard-card staff-metric-card">
              <span className="credit-line-label">Pendientes de Revisión</span>
              <strong className="staff-metric-value">{resumen.pendientesRevision}</strong>
              <span style={{ fontSize: 12.5, color: resumen.esperandoDemasiado > 0 ? '#DC2626' : '#64748B', fontWeight: 600 }}>
                {resumen.esperandoDemasiado} con más de 48h esperando
              </span>
            </div>

            <div className="dashboard-card staff-metric-card">
              <span className="credit-line-label">Casos Asignados a Mí</span>
              <strong className="staff-metric-value" style={{ color: '#0000FF' }}>{resumen.asignadosAMi}</strong>
              <span style={{ fontSize: 12.5, color: '#64748B' }}>Bloqueados para tu evaluación</span>
            </div>

            <div className="dashboard-card staff-metric-card">
              <span className="credit-line-label">Resueltas Hoy</span>
              <strong className="staff-metric-value">{resumen.resueltasHoy}</strong>
              <span style={{ fontSize: 12.5, color: '#16A34A', fontWeight: 600 }}>
                {resumen.aprobadasHoy} aprobadas • {resumen.rechazadasHoy} rechazadas
              </span>
            </div>

            <div className="dashboard-card staff-metric-card">
              <span className="credit-line-label">Créditos en Mora</span>
              <strong className="staff-metric-value" style={{ color: '#DC2626' }}>{resumen.creditosEnMora}</strong>
              <span style={{ fontSize: 12.5, color: '#64748B' }}>Requieren gestión de cobranza</span>
            </div>
          </div>

          {/* Accesos rápidos */}
          <div className="analyst-quick-actions-row">
            <button
              type="button"
              className="credito-btn-solicitar"
              onClick={() => setActiveNav('bandeja')}
            >
              <span>Ir a Bandeja de Solicitudes ({resumen.pendientesRevision})</span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="bank-btn bank-btn-secondary"
              style={{ height: 42, display: 'inline-flex', alignItems: 'center', gap: 8 }}
              onClick={() => setActiveNav('mora')}
            >
              <AlertTriangle size={16} color="#D97706" />
              <span>Ir a Seguimiento de Mora ({resumen.creditosEnMora})</span>
            </button>
          </div>

          {/* Casos urgentes esperando > 48h */}
          <div className="inicio-section-block" style={{ marginTop: 22 }}>
            <h3 className="inicio-section-title">Solicitudes prioritarias (más antiguas primero):</h3>
            <div className="dashboard-table-card">
              <div className="table-responsive-wrapper">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>SOLICITANTE</th>
                      <th>MONTO</th>
                      <th>PLAZO</th>
                      <th>SCORING</th>
                      <th>ESPERA</th>
                      <th>ASIGNACIÓN</th>
                      <th>ACCIÓN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingSolicitudes.slice(0, 4).map((sol) => {
                      const hrs = getHoursSince(sol.fechaEnvio);
                      const lockedByOther = sol.asignadoA && sol.asignadoA !== currentUser.usuario;
                      const mine = sol.asignadoA === currentUser.usuario;
                      return (
                        <tr key={sol.solicitudId}>
                          <td>
                            <div style={{ fontWeight: 700, color: '#0F172A' }}>{sol.solicitanteNombre}</div>
                            <span style={{ fontSize: 12, color: '#64748B' }}>{sol.solicitudId}</span>
                          </td>
                          <td style={{ fontWeight: 700 }}>{formatMoney(sol.monto, sol.moneda)}</td>
                          <td>{sol.plazoMeses} meses</td>
                          <td><span className="analyst-score-pill">{sol.puntajeScoring} pts</span></td>
                          <td>
                            <span style={{ fontWeight: 700, color: hrs >= 48 ? '#DC2626' : '#64748B' }}>
                              {hrs}h {hrs >= 48 ? '(Urgente)' : ''}
                            </span>
                          </td>
                          <td>
                            {lockedByOther ? (
                              <span className="estado-badge rechazado">Bloqueado (@{sol.asignadoA})</span>
                            ) : mine ? (
                              <span className="estado-badge aprobado">Tuyo</span>
                            ) : (
                              <span className="estado-badge enviado">Disponible</span>
                            )}
                          </td>
                          <td>
                            {mine ? (
                              <button type="button" className="action-link-btn" onClick={() => handleOpenDetail(sol)}>
                                Analizar
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="action-link-btn"
                                disabled={Boolean(lockedByOther)}
                                style={{ opacity: lockedByOther ? 0.45 : 1 }}
                                onClick={() => handleClaim(sol.solicitudId)}
                              >
                                Tomar caso
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ===================================================
          PANTALLA #4: BANDEJA DE SOLICITUDES (Scoring 50-69)
         =================================================== */}
      {activeNav === 'bandeja' && (
        <div className="credito-view-container">
          <div className="credito-main-card">
            <div className="investor-section-header">
              <div>
                <h2 className="credito-hero-title">Bandeja de Solicitudes (Revisión Manual)</h2>
                <p className="credito-hero-subtitle" style={{ marginBottom: 0 }}>
                  Casos con puntaje de scoring 50–69 ordenados por antigüedad. Al tomar un caso queda bloqueado para evitar doble decisión.
                </p>
              </div>
            </div>

            <div className="analyst-filters-bar">
              <select className="bank-select" value={filterMoneda} onChange={(e) => setFilterMoneda(e.target.value)}>
                <option value="Todas">Moneda: Todas</option>
                <option value="USD">USD ($)</option>
                <option value="Bs">Bolívares (Bs)</option>
              </select>

              <select className="bank-select" value={filterMonto} onChange={(e) => setFilterMonto(e.target.value)}>
                <option value="Todos">Monto: Todos</option>
                <option value="bajo">Menor a $1.500 equiv.</option>
                <option value="medio">$1.500 a $2.500 equiv.</option>
                <option value="alto">Más de $2.500 equiv.</option>
              </select>

              <select className="bank-select" value={filterPuntaje} onChange={(e) => setFilterPuntaje(e.target.value)}>
                <option value="Todos">Puntaje: 50 a 69</option>
                <option value="50-59">50 a 59 pts (Riesgo medio-alto)</option>
                <option value="60-69">60 a 69 pts (Cercano a aprobación)</option>
              </select>

              <select className="bank-select" value={filterAntiguedad} onChange={(e) => setFilterAntiguedad(e.target.value)}>
                <option value="Todas">Antigüedad: Todas</option>
                <option value="+48h">Más de 48 horas (Urgente)</option>
                <option value="recientes">Menos de 48 horas</option>
              </select>
            </div>

            <div className="credito-table-box" style={{ marginTop: 18 }}>
              <div className="table-responsive-wrapper">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>SOLICITANTE</th>
                      <th>MONTO / MONEDA</th>
                      <th>PLAZO</th>
                      <th>PUNTAJE</th>
                      <th>ENVÍO / ESPERA</th>
                      <th>ESTADO / BLOQUEO</th>
                      <th>ACCIÓN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingSolicitudes.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', color: '#64748B' }}>
                          No hay solicitudes pendientes que coincidan con los filtros.
                        </td>
                      </tr>
                    ) : (
                      pendingSolicitudes.map((sol) => {
                        const hrs = getHoursSince(sol.fechaEnvio);
                        const lockedByOther = sol.asignadoA && sol.asignadoA !== currentUser.usuario;
                        const mine = sol.asignadoA === currentUser.usuario;
                        return (
                          <tr key={sol.solicitudId}>
                            <td>
                              <div style={{ fontWeight: 700, color: '#0F172A' }}>{sol.solicitanteNombre}</div>
                              <span style={{ fontSize: 12, color: '#64748B' }}>{sol.solicitudId} • {sol.solicitanteCedula}</span>
                            </td>
                            <td style={{ fontWeight: 700 }}>{formatMoney(sol.monto, sol.moneda)}</td>
                            <td>{sol.plazoMeses} meses</td>
                            <td><span className="analyst-score-pill">{sol.puntajeScoring} pts</span></td>
                            <td>
                              <div>{new Date(sol.fechaEnvio).toLocaleDateString('es-VE')}</div>
                              <span style={{ fontSize: 12, color: hrs >= 48 ? '#DC2626' : '#64748B', fontWeight: 600 }}>
                                Hace {hrs}h {hrs >= 48 ? '• Urgente' : ''}
                              </span>
                            </td>
                            <td>
                              {lockedByOther ? (
                                <span className="estado-badge rechazado" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                  <Lock size={12} /> @{sol.asignadoA}
                                </span>
                              ) : mine ? (
                                <span className="estado-badge aprobado" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                  <Lock size={12} /> Tomado por ti
                                </span>
                              ) : (
                                <span className="estado-badge enviado">{sol.estado}</span>
                              )}
                            </td>
                            <td>
                              {lockedByOther ? (
                                <span style={{ fontSize: 12, color: '#94A3B8' }}>En uso</span>
                              ) : mine ? (
                                <div style={{ display: 'flex', gap: 8 }}>
                                  <button type="button" className="action-link-btn" onClick={() => handleOpenDetail(sol)}>
                                    Analizar
                                  </button>
                                  <button
                                    type="button"
                                    className="action-link-btn"
                                    style={{ color: '#64748B' }}
                                    onClick={() => handleRelease(sol.solicitudId)}
                                  >
                                    Liberar
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  className="bank-btn bank-btn-primary"
                                  style={{ height: 34, padding: '0 12px', fontSize: 12.5 }}
                                  onClick={() => handleClaim(sol.solicitudId)}
                                >
                                  Tomar caso
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================
          PANTALLA #7: MIS DECISIONES (Historial inmutable)
         =================================================== */}
      {activeNav === 'decisiones' && (
        <div className="credito-view-container">
          <div className="credito-main-card">
            <div className="investor-section-header">
              <div>
                <h2 className="credito-hero-title">Mis Decisiones (Solo Lectura)</h2>
                <p className="credito-hero-subtitle" style={{ marginBottom: 0 }}>
                  Registro inmutable de casos resueltos. Las correcciones se registran como un asiento nuevo sin borrar el historial.
                </p>
              </div>

              <div className="analyst-filters-bar" style={{ marginTop: 0 }}>
                <select className="bank-select" value={decFilterDate} onChange={(e) => setDecFilterDate(e.target.value)}>
                  <option value="Todas">Fecha: Todas</option>
                  <option value="Hoy">Solo hoy</option>
                </select>
                <select className="bank-select" value={decFilterResult} onChange={(e) => setDecFilterResult(e.target.value)}>
                  <option value="Todos">Resultado: Todos</option>
                  <option value="Aprobar">Aprobar</option>
                  <option value="Aprobar con ajustes">Aprobar con ajustes</option>
                  <option value="Rechazar">Rechazar</option>
                  <option value="Solicitar más información">Solicitar más información</option>
                </select>
              </div>
            </div>

            <div className="credito-table-box" style={{ marginTop: 18 }}>
              <div className="table-responsive-wrapper">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>DECISIÓN</th>
                      <th>SOLICITUD / CLIENTE</th>
                      <th>RESULTADO</th>
                      <th>CONDICIONES / MOTIVO</th>
                      <th>FECHA</th>
                      <th>CORRECCIÓN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDecisions.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', color: '#64748B' }}>
                          Aún no has registrado decisiones en el sistema.
                        </td>
                      </tr>
                    ) : (
                      filteredDecisions.map((d) => (
                        <tr key={d.decisionId}>
                          <td>
                            <div style={{ fontFamily: 'monospace', fontWeight: 700 }}>{d.decisionId}</div>
                            {d.esCorreccionDe && (
                              <span style={{ fontSize: 11, color: '#0000FF', fontWeight: 600 }}>
                                Corrige a {d.esCorreccionDe}
                              </span>
                            )}
                          </td>
                          <td>
                            <div style={{ fontWeight: 700 }}>{d.solicitanteNombre}</div>
                            <span style={{ fontSize: 12, color: '#64748B' }}>{d.solicitudId}</span>
                          </td>
                          <td>
                            <span
                              className={`estado-badge ${
                                d.tipoDecision.startsWith('Aprobar')
                                  ? 'aprobado'
                                  : d.tipoDecision === 'Rechazar'
                                  ? 'rechazado'
                                  : 'enviado'
                              }`}
                            >
                              {d.tipoDecision}
                            </span>
                          </td>
                          <td style={{ fontSize: 13 }}>
                            {d.montoAprobado
                              ? `${formatMoney(d.montoAprobado, d.moneda)} • ${d.plazoAprobado} cuotas`
                              : d.motivo || d.notas || '—'}
                            {d.notas && d.montoAprobado ? ` (${d.notas})` : ''}
                          </td>
                          <td>{new Date(d.fechaDecision).toLocaleString('es-VE')}</td>
                          <td>
                            <button
                              type="button"
                              className="action-link-btn"
                              onClick={() => {
                                setCorrectionTarget(d);
                                setCorrectionType(d.tipoDecision);
                                setCorrectionNotes('');
                              }}
                            >
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <Edit3 size={13} /> Nuevo asiento
                              </span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================
          PANTALLA #8: CARTERA DE CRÉDITOS (Solo consulta)
         =================================================== */}
      {activeNav === 'cartera' && (
        <div className="credito-view-container">
          <div className="credito-main-card">
            <div className="investor-section-header">
              <div>
                <h2 className="credito-hero-title">Cartera de Créditos Activos</h2>
                <p className="credito-hero-subtitle" style={{ marginBottom: 0 }}>
                  Vista de solo consulta. El analista puede revisar saldos y cuotas pero no modificar créditos vigentes.
                </p>
              </div>

              <div style={{ position: 'relative', minWidth: 260 }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                <input
                  type="text"
                  className="bank-input"
                  style={{ paddingLeft: 36, height: 42 }}
                  placeholder="Buscar por cliente, cédula o N° crédito"
                  value={carteraSearch}
                  onChange={(e) => setCarteraSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="credito-table-box" style={{ marginTop: 18 }}>
              <div className="table-responsive-wrapper">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>N° CRÉDITO</th>
                      <th>CLIENTE</th>
                      <th>SALDO PENDIENTE</th>
                      <th>PRÓXIMA CUOTA</th>
                      <th>ESTADO</th>
                      <th>CONSULTA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCartera.map((c) => (
                      <tr key={c.creditoId}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{c.creditoId}</td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{c.clienteNombre}</div>
                          <span style={{ fontSize: 12, color: '#64748B' }}>{c.clienteCedula} • {c.tipo}</span>
                        </td>
                        <td style={{ fontWeight: 700 }}>{formatMoney(c.saldoPendiente, c.moneda)}</td>
                        <td>
                          <div>{formatMoney(c.proximaCuotaMonto, c.moneda)}</div>
                          <span style={{ fontSize: 12, color: '#64748B' }}>{c.proximaCuotaFecha} ({c.cuotasPagadas}/{c.cuotasTotales})</span>
                        </td>
                        <td>
                          <span className={`estado-badge ${c.estado === 'Al día' ? 'aprobado' : 'rechazado'}`}>
                            {c.estado}
                          </span>
                        </td>
                        <td>
                          <button type="button" className="action-link-btn" onClick={() => setSelectedCredit(c)}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Eye size={14} /> Ver detalle
                            </span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================
          PANTALLA #9: SEGUIMIENTO DE MORA (+ Modal #10 Cobranza)
         =================================================== */}
      {activeNav === 'mora' && (
        <div className="credito-view-container">
          <div className="credito-main-card">
            <h2 className="credito-hero-title">Seguimiento de Mora y Cobranza</h2>
            <p className="credito-hero-subtitle">
              Créditos vencidos ordenados por gravedad: Cartera en riesgo (+90d), Mora media (31–90d) y Mora temprana (1–30d).
            </p>

            <div className="credito-table-box">
              <div className="table-responsive-wrapper">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>CLIENTE / CRÉDITO</th>
                      <th>DÍAS ATRASO</th>
                      <th>GRAVEDAD</th>
                      <th>MONTO VENCIDO</th>
                      <th>INTERÉS MORATORIO</th>
                      <th>ACCIÓN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {moraCredits.map((c) => {
                      const sev = getMoraCategory(c.diasAtraso);
                      return (
                        <tr key={c.creditoId}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{c.clienteNombre}</div>
                            <span style={{ fontSize: 12, color: '#64748B' }}>{c.creditoId} • {c.telefonoContacto}</span>
                          </td>
                          <td style={{ fontWeight: 800, color: '#DC2626' }}>{c.diasAtraso} días</td>
                          <td>
                            <span className={`analyst-mora-badge ${sev.className}`}>{sev.label}</span>
                          </td>
                          <td style={{ fontWeight: 700 }}>{formatMoney(c.montoVencido, c.moneda)}</td>
                          <td style={{ fontWeight: 700, color: '#DC2626' }}>+{formatMoney(c.interesMoratorio, c.moneda)}</td>
                          <td>
                            <button
                              type="button"
                              className="bank-btn bank-btn-primary"
                              style={{ height: 34, padding: '0 12px', fontSize: 12.5 }}
                              onClick={() => {
                                setActionError('');
                                setSelectedMoraCredit(c);
                              }}
                            >
                              <PhoneCall size={14} style={{ marginRight: 6 }} />
                              Gestionar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================
          MODALES #5 y #6: DETALLE DE SOLICITUD + DECISIÓN
         =================================================== */}
      {selectedSol && (
        <div className="dashboard-modal-overlay">
          <div className="dashboard-modal-card analyst-detail-modal-card">
            <div className="dashboard-modal-header">
              <div>
                <span className="investor-fund-code">{selectedSol.solicitudId}</span>
                <h3 className="dashboard-modal-title" style={{ marginTop: 4 }}>
                  Análisis de Solicitud — {selectedSol.solicitanteNombre}
                </h3>
              </div>
              <button type="button" className="dashboard-modal-close" onClick={() => setSelectedSol(null)}>
                <X size={20} />
              </button>
            </div>

            {actionError && (
              <div className="credit-field-error">
                <AlertCircle size={15} />
                <span>{actionError}</span>
              </div>
            )}

            {/* Alertas automáticas */}
            {selectedSol.alertas?.length > 0 && (
              <div className="analyst-alerts-box">
                <strong>Alertas automáticas del sistema:</strong>
                <ul>
                  {selectedSol.alertas.map((al, i) => <li key={i}>{al}</li>)}
                </ul>
              </div>
            )}

            {/* Bloques de información */}
            <div className="analyst-detail-grid">
              <div className="analyst-detail-block">
                <h4>1. Datos del Crédito Pedido</h4>
                <div className="analyst-kv"><span>Monto solicitado:</span><strong>{formatMoney(selectedSol.monto, selectedSol.moneda)}</strong></div>
                <div className="analyst-kv"><span>Plazo:</span><strong>{selectedSol.plazoMeses} meses</strong></div>
                <div className="analyst-kv"><span>Cuota estimada:</span><strong>{formatMoney(selectedSol.cuotaEstimada, selectedSol.moneda)}/mes</strong></div>
                <div className="analyst-kv"><span>Tasa sugerida:</span><strong>{selectedSol.tasaSugerida}% anual</strong></div>
                <div className="analyst-kv"><span>Destino:</span><strong>{selectedSol.destino}</strong></div>
              </div>

              <div className="analyst-detail-block">
                <h4>2. Perfil del Solicitante (Privacidad limitada)</h4>
                <div className="analyst-kv"><span>Actividad:</span><strong>{selectedSol.actividad}</strong></div>
                <div className="analyst-kv"><span>Antigüedad:</span><strong>{selectedSol.antiguedadNegocio}</strong></div>
                <div className="analyst-kv"><span>Ingresos declarados:</span><strong>{formatMoney(selectedSol.ingresosDeclarados, selectedSol.moneda)}/mes</strong></div>
                <div className="analyst-kv"><span>Historial interno:</span><strong>{selectedSol.historialInterno}</strong></div>
                <div className="analyst-kv"><span>Documentos:</span><strong>{selectedSol.documentosAdjuntos?.join(', ')}</strong></div>
                <div className="analyst-kv"><span>Referencias:</span><strong>{selectedSol.referencias?.join(' • ')}</strong></div>
              </div>
            </div>

            {/* Resultado de Scoring Desglosado */}
            <div className="analyst-detail-block">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <h4 style={{ margin: 0 }}>3. Resultado del Scoring Desglosado</h4>
                <span className="analyst-score-pill">Total: {selectedSol.puntajeScoring} / 100 pts</span>
              </div>
              <div className="analyst-scoring-bars">
                {[
                  { label: 'Ingresos declarados', val: selectedSol.desgloseScoring?.ingresos || 0, max: 25 },
                  { label: 'Antigüedad laboral/negocio', val: selectedSol.desgloseScoring?.antiguedad || 0, max: 20 },
                  { label: 'Historial interno', val: selectedSol.desgloseScoring?.historialInterno || 0, max: 20 },
                  { label: 'Relación cuota/ingreso', val: selectedSol.desgloseScoring?.cuotaIngreso || 0, max: 20 },
                  { label: 'Referencias y recaudos', val: selectedSol.desgloseScoring?.referencias || 0, max: 15 }
                ].map((item) => (
                  <div key={item.label} className="analyst-score-row">
                    <span>{item.label}</span>
                    <div className="analyst-score-track">
                      <div className="analyst-score-fill" style={{ width: `${Math.min(100, (item.val / item.max) * 100)}%` }} />
                    </div>
                    <strong>{item.val}/{item.max}</strong>
                  </div>
                ))}
              </div>
            </div>

            {/* Pantalla #6: Cierre / Decisión (4 opciones) */}
            <form onSubmit={handleDecisionSubmit} className="analyst-decision-panel">
              <h4>4. Emitir Decisión Final</h4>
              <div className="analyst-decision-tabs">
                {['Aprobar', 'Aprobar con ajustes', 'Rechazar', 'Solicitar más información'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className={`credit-plazo-pill ${decisionType === opt ? 'active' : ''}`}
                    onClick={() => setDecisionType(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              {decisionType === 'Aprobar' && (
                <p style={{ fontSize: 13, color: '#16A34A', margin: '8px 0 0', fontWeight: 600 }}>
                  Confirma {formatMoney(selectedSol.monto, selectedSol.moneda)} a {selectedSol.plazoMeses} cuotas ({selectedSol.tasaSugerida}% anual).
                </p>
              )}

              {decisionType === 'Aprobar con ajustes' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
                  <div>
                    <label className="bank-label">Monto ajustado ({selectedSol.moneda})</label>
                    <input
                      type="number"
                      className="bank-input"
                      min={Math.round(selectedSol.monto * 0.5)}
                      max={selectedSol.monto}
                      value={adjMonto}
                      onChange={(e) => setAdjMonto(e.target.value)}
                      required
                    />
                    <span className="credit-field-hint">Límite admin: 50% a 100% del monto pedido</span>
                  </div>
                  <div>
                    <label className="bank-label">Plazo ajustado (meses)</label>
                    <input
                      type="number"
                      className="bank-input"
                      min={3}
                      max={24}
                      value={adjPlazo}
                      onChange={(e) => setAdjPlazo(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              {decisionType === 'Rechazar' && (
                <div style={{ marginTop: 10 }}>
                  <label className="bank-label">Motivo obligatorio de rechazo</label>
                  <select className="bank-select" value={rejectMotivo} onChange={(e) => setRejectMotivo(e.target.value)}>
                    <option value="Capacidad de pago insuficiente">Capacidad de pago insuficiente</option>
                    <option value="Información inconsistente">Información inconsistente</option>
                    <option value="Documentación incompleta o ilegible">Documentación incompleta o ilegible</option>
                    <option value="Alto riesgo de endeudamiento">Alto riesgo de endeudamiento</option>
                  </select>
                </div>
              )}

              <div style={{ marginTop: 10 }}>
                <label className="bank-label">
                  {decisionType === 'Solicitar más información'
                    ? 'Mensaje para el cliente (qué documento o dato falta) *'
                    : 'Observaciones del analista'}
                </label>
                <input
                  type="text"
                  className="bank-input"
                  placeholder={
                    decisionType === 'Solicitar más información'
                      ? 'Ej: Adjuntar estado de cuenta bancario legible de los últimos 3 meses'
                      : 'Notas de respaldo de la evaluación...'
                  }
                  required={decisionType === 'Solicitar más información'}
                  value={decisionNotas}
                  onChange={(e) => setDecisionNotas(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                <button
                  type="button"
                  className="bank-btn bank-btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => handleRelease(selectedSol.solicitudId)}
                >
                  <Unlock size={15} />
                  <span>Liberar Caso</span>
                </button>
                <button
                  type="submit"
                  className="bank-btn bank-btn-primary"
                  style={{ flex: 1.6 }}
                  disabled={submittingDecision}
                >
                  {submittingDecision ? 'Registrando...' : `Confirmar: ${decisionType}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================
          MODAL #7: REGISTRAR CORRECCIÓN INMUTABLE
         =================================================== */}
      {correctionTarget && (
        <div className="dashboard-modal-overlay">
          <div className="dashboard-modal-card credit-solicitar-modal-card">
            <div className="dashboard-modal-header">
              <h3 className="dashboard-modal-title">Registrar Corrección ({correctionTarget.decisionId})</h3>
              <button type="button" className="dashboard-modal-close" onClick={() => setCorrectionTarget(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCorrectionSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ margin: 0, fontSize: 13, color: '#64748B' }}>
                Las decisiones originales no se editan ni borran. Se creará un asiento nuevo vinculado a{' '}
                <strong>{correctionTarget.decisionId}</strong>.
              </p>

              <div>
                <label className="bank-label">Resultado actualizado</label>
                <select className="bank-select" value={correctionType} onChange={(e) => setCorrectionType(e.target.value)}>
                  <option value="Aprobar">Aprobar</option>
                  <option value="Aprobar con ajustes">Aprobar con ajustes</option>
                  <option value="Rechazar">Rechazar</option>
                  <option value="Solicitar más información">Solicitar más información</option>
                </select>
              </div>

              <div>
                <label className="bank-label">Justificación de la corrección</label>
                <input
                  type="text"
                  className="bank-input"
                  placeholder="Explica el motivo de la rectificación"
                  required
                  value={correctionNotes}
                  onChange={(e) => setCorrectionNotes(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="bank-btn bank-btn-secondary" style={{ flex: 1 }} onClick={() => setCorrectionTarget(null)}>
                  Cancelar
                </button>
                <button type="submit" className="bank-btn bank-btn-primary" style={{ flex: 1.4 }}>
                  Guardar Nuevo Asiento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================
          MODAL #8: DETALLE CARTERA DE CRÉDITO (Solo consulta)
         =================================================== */}
      {selectedCredit && (
        <div className="dashboard-modal-overlay">
          <div className="dashboard-modal-card credit-solicitar-modal-card">
            <div className="dashboard-modal-header">
              <div>
                <span className="investor-fund-code">{selectedCredit.creditoId}</span>
                <h3 className="dashboard-modal-title" style={{ marginTop: 4 }}>{selectedCredit.clienteNombre}</h3>
              </div>
              <button type="button" className="dashboard-modal-close" onClick={() => setSelectedCredit(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="credit-calc-summary-card">
              <div className="credit-calc-summary-grid">
                <div className="credit-calc-item">
                  <span className="credit-calc-lbl">Tipo de Crédito</span>
                  <span className="credit-calc-val">{selectedCredit.tipo}</span>
                </div>
                <div className="credit-calc-item">
                  <span className="credit-calc-lbl">Estado</span>
                  <span className="credit-calc-val">{selectedCredit.estado}</span>
                </div>
                <div className="credit-calc-item">
                  <span className="credit-calc-lbl">Monto Original</span>
                  <span className="credit-calc-val">{formatMoney(selectedCredit.montoOriginal, selectedCredit.moneda)}</span>
                </div>
                <div className="credit-calc-item">
                  <span className="credit-calc-lbl">Saldo Pendiente</span>
                  <span className="credit-calc-val-highlight">{formatMoney(selectedCredit.saldoPendiente, selectedCredit.moneda)}</span>
                </div>
                <div className="credit-calc-item">
                  <span className="credit-calc-lbl">Próxima Cuota</span>
                  <span className="credit-calc-val">{formatMoney(selectedCredit.proximaCuotaMonto, selectedCredit.moneda)} ({selectedCredit.proximaCuotaFecha})</span>
                </div>
                <div className="credit-calc-item">
                  <span className="credit-calc-lbl">Avance de Cuotas</span>
                  <span className="credit-calc-val">{selectedCredit.cuotasPagadas} de {selectedCredit.cuotasTotales}</span>
                </div>
              </div>
            </div>

            <p style={{ margin: 0, fontSize: 12, color: '#64748B', display: 'flex', alignItems: 'center', gap: 6 }}>
              <FileText size={14} /> Vista de solo consulta: los créditos activos no pueden modificarse desde este módulo.
            </p>

            <button type="button" className="bank-btn bank-btn-primary" onClick={() => setSelectedCredit(null)}>
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* ===================================================
          MODAL #10: GESTIÓN DE COBRANZA (Para casos en mora)
         =================================================== */}
      {selectedMoraCredit && (
        <div className="dashboard-modal-overlay">
          <div className="dashboard-modal-card analyst-detail-modal-card">
            <div className="dashboard-modal-header">
              <div>
                <span className="investor-fund-code">{selectedMoraCredit.creditoId} • {selectedMoraCredit.diasAtraso} días de atraso</span>
                <h3 className="dashboard-modal-title" style={{ marginTop: 4 }}>
                  Gestión de Cobranza — {selectedMoraCredit.clienteNombre}
                </h3>
              </div>
              <button type="button" className="dashboard-modal-close" onClick={() => setSelectedMoraCredit(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="credit-calc-summary-card">
              <div className="credit-calc-summary-grid">
                <div className="credit-calc-item">
                  <span className="credit-calc-lbl">Teléfono</span>
                  <span className="credit-calc-val">{selectedMoraCredit.telefonoContacto}</span>
                </div>
                <div className="credit-calc-item">
                  <span className="credit-calc-lbl">Monto Vencido + Mora</span>
                  <span className="credit-calc-val" style={{ color: '#DC2626' }}>
                    {formatMoney(selectedMoraCredit.montoVencido + selectedMoraCredit.interesMoratorio, selectedMoraCredit.moneda)}
                  </span>
                </div>
              </div>
            </div>

            <form onSubmit={handleCobranzaSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="bank-label">Canal de contacto</label>
                  <select className="bank-select" value={cobCanal} onChange={(e) => setCobCanal(e.target.value)}>
                    <option value="Llamada telefónica">Llamada telefónica</option>
                    <option value="Mensaje SMS / WhatsApp">Mensaje SMS / WhatsApp</option>
                    <option value="Correo electrónico">Correo electrónico</option>
                  </select>
                </div>
                <div>
                  <label className="bank-label">Resultado del contacto</label>
                  <select className="bank-select" value={cobResultado} onChange={(e) => setCobResultado(e.target.value)}>
                    <option value="Contactado con promesa">Contactado con promesa</option>
                    <option value="Sin respuesta">Sin respuesta</option>
                    <option value="Solicita prórroga">Solicita prórroga</option>
                    <option value="Contacto indirecto">Contacto indirecto</option>
                    <option value="Número no disponible">Número no disponible</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="bank-label">Promesa de pago (Fecha)</label>
                  <input
                    type="date"
                    className="bank-input"
                    value={cobPromesaFecha}
                    onChange={(e) => setCobPromesaFecha(e.target.value)}
                  />
                </div>
                <div>
                  <label className="bank-label">Monto prometido ({selectedMoraCredit.moneda})</label>
                  <input
                    type="number"
                    className="bank-input"
                    placeholder="Opcional"
                    value={cobPromesaMonto}
                    onChange={(e) => setCobPromesaMonto(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="bank-label">Notas de la gestión</label>
                <input
                  type="text"
                  className="bank-input"
                  placeholder="Detalle de la conversación o acuerdo alcanzado..."
                  required
                  value={cobNotas}
                  onChange={(e) => setCobNotas(e.target.value)}
                />
              </div>

              <button type="submit" className="bank-btn bank-btn-primary" disabled={submittingCob}>
                {submittingCob ? 'Guardando gestión...' : 'Registrar Gestión de Cobranza'}
              </button>
            </form>

            {/* Historial de gestiones anteriores */}
            <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: 12 }}>
              <h4 style={{ margin: '0 0 10px', fontSize: 13.5, fontWeight: 700 }}>
                Historial de gestiones anteriores
              </h4>
              <div className="investor-notif-list" style={{ maxHeight: 170 }}>
                {gestiones.filter((g) => g.creditoId === selectedMoraCredit.creditoId).length === 0 ? (
                  <p style={{ fontSize: 13, color: '#64748B', margin: 0 }}>Sin gestiones registradas aún.</p>
                ) : (
                  gestiones
                    .filter((g) => g.creditoId === selectedMoraCredit.creditoId)
                    .map((g) => (
                      <div key={g.gestionId} className="investor-notif-item" style={{ cursor: 'default' }}>
                        <div className="investor-notif-top">
                          <strong>{g.canal} • {g.resultado}</strong>
                          <span>{new Date(g.fechaGestion).toLocaleDateString('es-VE')}</span>
                        </div>
                        <p>{g.notas}</p>
                        {g.promesaFecha && (
                          <span style={{ fontSize: 11.5, color: '#0000FF', fontWeight: 600 }}>
                            Promesa: {g.promesaFecha} {g.promesaMonto ? `(${formatMoney(g.promesaMonto, selectedMoraCredit.moneda)})` : ''}
                          </span>
                        )}
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
