import { useState } from 'react';
import {
  TrendingUp,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  ChevronRight,
  X,
  Check,
  CheckCircle,
  Shield,
  Calendar,
  Download,
  FileText,
  Layers,
  AlertCircle,
  Plus,
  Building2
} from 'lucide-react';
import {
  INVESTOR_FUNDS,
  INITIAL_INVESTOR_PORTFOLIO,
  INITIAL_INVESTOR_MOVEMENTS,
  INITIAL_YIELD_SCHEDULE
} from '../data/investorFunds';
import { formatFromUSD } from '../utils/currencyFormat';

const formatUSD = (num) =>
  `$ ${Number(num || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function InvestorSparkline({
  tab = 'capital',
  walletBalance = 1850,
  totalCapital = 4000,
  totalYield = 94.92,
  fmt = formatUSD
}) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const months = ['Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov'];
  const values =
    tab === 'billetera'
      ? [950, 1200, 1450, 1300, 1620, walletBalance]
      : tab === 'capital'
      ? [1800, 2200, 2500, 3200, 3850, totalCapital]
      : [18.5, 29.4, 41.2, 58.6, 76.4, totalYield];

  const min = Math.min(...values) * 0.85;
  const max = Math.max(...values) * 1.08;
  const w = 520;
  const h = 110;
  const topPad = 12;
  const bottomPad = 10;

  const points = values.map((v, i) => {
    const x = 16 + (i / (values.length - 1)) * (w - 32);
    const range = max - min || 1;
    const y = topPad + (1 - (v - min) / range) * (h - topPad - bottomPad);
    return {
      x,
      y,
      xPct: (x / w) * 100,
      yPct: (y / h) * 100,
      v,
      m: months[i]
    };
  });

  let pathD = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    pathD += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  const areaD = `${pathD} L ${points[points.length - 1].x.toFixed(1)} ${h} L ${points[0].x.toFixed(1)} ${h} Z`;

  return (
    <div className="credit-sparkline-wrap">
      <div className="credit-sparkline-meta">
        <span className="credit-sparkline-badge">
          {tab === 'billetera' ? '+14.2%' : tab === 'capital' ? '+18.4%' : '+24.1%'}
        </span>
      </div>

      <div className="credit-sparkline-chart-area">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="credit-sparkline-svg"
          preserveAspectRatio="none"
          aria-label="Evolución del portafolio"
        >
          <defs>
            <linearGradient id={`invGrad-${tab}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0000FF" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0000FF" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          <line x1="0" y1={h * 0.30} x2={w} y2={h * 0.30} stroke="#E2E8F0" strokeDasharray="4 4" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <line x1="0" y1={h * 0.66} x2={w} y2={h * 0.66} stroke="#E2E8F0" strokeDasharray="4 4" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <path d={areaD} fill={`url(#invGrad-${tab})`} />
          <path
            d={pathD}
            fill="none"
            stroke="#0000FF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {points.map((pt, idx) => {
          const isHovered = hoveredIndex === idx;
          const isLast = idx === points.length - 1;
          return (
            <div
              key={pt.m}
              className="credit-sparkline-hit-zone"
              style={{ left: `${pt.xPct}%` }}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {isHovered && <div className="credit-sparkline-vguide" />}
              {(isHovered || isLast) && (
                <span
                  className={`credit-sparkline-dot ${isHovered ? 'hovered' : ''}`}
                  style={{ top: `${pt.yPct}%` }}
                />
              )}
            </div>
          );
        })}

        {hoveredIndex !== null && (
          <div
            className="credit-sparkline-tooltip"
            style={{
              left: `${points[hoveredIndex].xPct}%`,
              top: `${points[hoveredIndex].yPct}%`
            }}
          >
            <span>{points[hoveredIndex].m}: </span>
            <strong>{fmt(points[hoveredIndex].v)}</strong>
          </div>
        )}
      </div>

      <div className="credit-sparkline-labels-row">
        {points.map((pt, idx) => {
          const isHovered = hoveredIndex === idx;
          const isLast = idx === points.length - 1;
          return (
            <span
              key={pt.m}
              className={`credit-sparkline-label ${isHovered || isLast ? 'active' : ''}`}
              style={{ left: `${pt.xPct}%` }}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {pt.m}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function parseDateToMonthIdx(dateStr) {
  const parts = String(dateStr || '').split('/');
  if (parts.length !== 3) return null;
  const month = Number(parts[1]);
  const year = Number(parts[2]);
  if (!month || !year) return null;
  return year * 12 + (month - 1);
}

function ExpectedYieldChart({ investmentsList = [], horizonMonths = 12, fmt = formatUSD }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const shortMonths = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const now = new Date();
  const currentMonthIdx = now.getFullYear() * 12 + now.getMonth();

  const getMonthlyYieldForMonthIdx = (mIdx) =>
    investmentsList.reduce((sum, inv) => {
      const startIdx = parseDateToMonthIdx(inv.fechaInicio);
      const endIdx = parseDateToMonthIdx(inv.fechaVencimiento);
      const isActiveInMonth =
        (startIdx === null || mIdx >= startIdx) &&
        (endIdx === null || mIdx <= endIdx) &&
        (inv.estado === 'Activa' || mIdx <= (endIdx ?? currentMonthIdx));
      if (!isActiveInMonth) return sum;
      return sum + (Number(inv.capitalInvertido || 0) * (Number(inv.tasaAnual || 0) / 100)) / 12;
    }, 0);

  const series =
    horizonMonths === 1
      ? ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'].map((label, idx) => ({
          m: label,
          v: Number(((getMonthlyYieldForMonthIdx(currentMonthIdx) / 4) * (idx + 1)).toFixed(2))
        }))
      : Array.from({ length: horizonMonths }, (_, offset) => {
          const mIdx = currentMonthIdx + offset;
          const mName = shortMonths[((mIdx % 12) + 12) % 12];
          return {
            m: mName,
            v: Number(getMonthlyYieldForMonthIdx(mIdx).toFixed(2))
          };
        });

  const max = Math.max(...series.map((s) => s.v), 1) * 1.15;
  const min = 0;
  const w = 680;
  const h = 150;
  const topPad = 16;
  const bottomPad = 12;

  const points = series.map((item, i) => {
    const x = 18 + (i / Math.max(series.length - 1, 1)) * (w - 36);
    const range = max - min || 1;
    const y = topPad + (1 - (item.v - min) / range) * (h - topPad - bottomPad);
    return {
      x,
      y,
      xPct: (x / w) * 100,
      yPct: (y / h) * 100,
      v: item.v,
      m: item.m
    };
  });

  let pathD = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    pathD += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  const areaD = `${pathD} L ${points[points.length - 1].x.toFixed(1)} ${h} L ${points[0].x.toFixed(1)} ${h} Z`;

  return (
    <div className="credit-sparkline-wrap" style={{ marginTop: 8 }}>
      <div className="credit-sparkline-chart-area" style={{ height: 155 }}>
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="credit-sparkline-svg"
          preserveAspectRatio="none"
          aria-label="Proyección de rendimientos esperados"
        >
          <defs>
            <linearGradient id="expectedYieldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#16A34A" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#16A34A" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          <line x1="0" y1={h * 0.30} x2={w} y2={h * 0.30} stroke="#E2E8F0" strokeDasharray="4 4" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <line x1="0" y1={h * 0.66} x2={w} y2={h * 0.66} stroke="#E2E8F0" strokeDasharray="4 4" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <path d={areaD} fill="url(#expectedYieldGrad)" />
          <path
            d={pathD}
            fill="none"
            stroke="#16A34A"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {points.map((pt, idx) => {
          const isHovered = hoveredIdx === idx;
          const isLast = idx === points.length - 1;
          return (
            <div
              key={`${pt.m}-${idx}`}
              className="credit-sparkline-hit-zone"
              style={{ left: `${pt.xPct}%` }}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {isHovered && <div className="credit-sparkline-vguide" />}
              {(isHovered || isLast) && (
                <span
                  className={`credit-sparkline-dot ${isHovered ? 'hovered' : ''}`}
                  style={{ top: `${pt.yPct}%`, borderColor: '#16A34A' }}
                />
              )}
            </div>
          );
        })}

        {hoveredIdx !== null && (
          <div
            className="credit-sparkline-tooltip"
            style={{
              left: `${points[hoveredIdx].xPct}%`,
              top: `${points[hoveredIdx].yPct}%`
            }}
          >
            <span>{points[hoveredIdx].m}: </span>
            <strong>+{fmt(points[hoveredIdx].v)}</strong>
          </div>
        )}
      </div>

      <div className="credit-sparkline-labels-row">
        {points.map((pt, idx) => {
          const isHovered = hoveredIdx === idx;
          const isLast = idx === points.length - 1;
          return (
            <span
              key={`${pt.m}-lbl-${idx}`}
              className={`credit-sparkline-label ${isHovered || isLast ? 'active' : ''}`}
              style={{ left: `${pt.xPct}%` }}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {pt.m}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export default function InvestorDashboard({
  currentUser,
  activeNav,
  setActiveNav,
  currency = 'USD',
  exchangeRate,
  withdrawalAccount,
  onOpenWithdrawalConfig,
  onAddNotification
}) {
  const formatUSD = (num) => formatFromUSD(num, currency, exchangeRate);
  const fmtMoney = formatUSD;
  const currSuffix = currency === 'USD' ? ' USD' : '';
  const [portfolioTab, setPortfolioTab] = useState('capital'); // 'billetera' | 'capital' | 'rendimiento'
  const [walletBalance, setWalletBalance] = useState(1850.0);
  const [withdrawnYield, setWithdrawnYield] = useState(0);
  const [investments, setInvestments] = useState(INITIAL_INVESTOR_PORTFOLIO);
  const [movements, setMovements] = useState(INITIAL_INVESTOR_MOVEMENTS);
  const [yieldSchedule] = useState(INITIAL_YIELD_SCHEDULE);

  // Filtros
  const [riskFilter, setRiskFilter] = useState('Todos');
  const [invStatusFilter, setInvStatusFilter] = useState('Todas');
  const [walletMovFilter, setWalletMovFilter] = useState('todos'); // 'todos' | 'billetera' | 'inversiones' | 'rendimientos'
  const [walletMonthFilter, setWalletMonthFilter] = useState('todos');
  const [yieldHorizonMonths, setYieldHorizonMonths] = useState(12); // 1 | 3 | 6 | 12
  const [reportPeriod, setReportPeriod] = useState('Noviembre 2026');

  // Modales (Pantallas #4, #5, #7, #9, #10 + Depósito)
  const [selectedFund, setSelectedFund] = useState(null); // Screen 4
  const [selectedInvestment, setSelectedInvestment] = useState(null); // Screen 7

  // Modal #5: Nueva Inversión (en 3 pasos)
  const [newInvModalOpen, setNewInvModalOpen] = useState(false);
  const [newInvStep, setNewInvStep] = useState(1);
  const [newInvFundCode, setNewInvFundCode] = useState(INVESTOR_FUNDS[1].codigo);
  const [newInvAmount, setNewInvAmount] = useState('1000');
  const [newInvOrigin, setNewInvOrigin] = useState('billetera'); // 'billetera' | 'transferencia'
  const [newInvMonths, setNewInvMonths] = useState(6);
  const [newInvError, setNewInvError] = useState('');
  const [newInvSuccess, setNewInvSuccess] = useState(false);

  // Modal #9: Solicitar Retiro
  const INVESTMENT_WITHDRAWAL_FEE_RATE = 0.05;
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawSource, setWithdrawSource] = useState('billetera'); // 'billetera' | 'rendimientos' | 'inversion'
  const [withdrawYieldTarget, setWithdrawYieldTarget] = useState('banco'); // 'banco' | 'billetera'
  const [withdrawInvestmentId, setWithdrawInvestmentId] = useState('');
  const [withdrawError, setWithdrawError] = useState('');
  const [withdrawSuccess, setWithdrawSuccess] = useState(false);

  // Modal de Depósito (parte de Screen 2 Mi Billetera)
  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [depositMethod, setDepositMethod] = useState('pagomovil'); // 'pagomovil' | 'transferencia'
  const [depositAmount, setDepositAmount] = useState('');
  const [depositBank, setDepositBank] = useState('Banco de Venezuela');
  const [depositRef, setDepositRef] = useState('');
  const [depositError, setDepositError] = useState('');
  const [depositSuccess, setDepositSuccess] = useState(false);

  // Modal #10: Vista previa Estado de Cuenta (en Mi Billetera)
  const [statementModalOpen, setStatementModalOpen] = useState(false);
  const [statementMonth, setStatementMonth] = useState('todos');

  // Cálculos dinámicos del portafolio
  const activeInvestments = investments.filter((i) => i.estado === 'Activa');
  const activeCapital = activeInvestments.reduce((sum, item) => sum + item.capitalInvertido, 0);
  const totalYieldEarned = Math.max(
    0,
    Number((investments.reduce((sum, item) => sum + item.gananciaAcumulada, 0) - withdrawnYield).toFixed(2))
  );
  const nextPayoutTotal = activeInvestments.reduce((sum, item) => sum + (item.proximoPagoMonto || 0), 0);
  const recommendedRisk = currentUser?.datosInversionista?.nivel_riesgo_recomendado || 'Medio';

  const openNewInvestment = (fundObj = null) => {
    const targetFund = fundObj || INVESTOR_FUNDS[1];
    setNewInvFundCode(targetFund.codigo);
    setNewInvAmount(String(targetFund.montoMinimo));
    setNewInvMonths(Math.max(3, Math.round(targetFund.plazoMinimoDias / 30)));
    setNewInvOrigin('billetera');
    setNewInvStep(1);
    setNewInvError('');
    setNewInvSuccess(false);
    setSelectedFund(null);
    setNewInvModalOpen(true);
  };

  const currentNewInvFund = INVESTOR_FUNDS.find((f) => f.codigo === newInvFundCode) || INVESTOR_FUNDS[0];
  const newInvAmountNum = Number(newInvAmount) || 0;
  const newInvProjectedYield = newInvAmountNum * (currentNewInvFund.rendimientoAnual / 100) * (newInvMonths / 12);
  const newInvMonthlyYield = newInvMonths > 0 ? newInvProjectedYield / newInvMonths : 0;

  const handleNewInvNext = () => {
    setNewInvError('');
    if (newInvStep === 1) {
      if (newInvAmountNum < currentNewInvFund.montoMinimo) {
        setNewInvError(`El monto mínimo para este fondo es de ${formatUSD(currentNewInvFund.montoMinimo)} USD.`);
        return;
      }
      if (newInvOrigin === 'billetera' && newInvAmountNum > walletBalance) {
        setNewInvError(`Saldo insuficiente en Mi Billetera (${formatUSD(walletBalance)} USD). Deposita fondos o usa transferencia directa.`);
        return;
      }
      setNewInvStep(2);
      return;
    }
    if (newInvStep === 2) {
      const minMonths = Math.max(1, Math.round(currentNewInvFund.plazoMinimoDias / 30));
      if (newInvMonths < minMonths) {
        setNewInvError(`El plazo mínimo para este fondo es de ${minMonths} meses.`);
        return;
      }
      setNewInvStep(3);
    }
  };

  const handleConfirmNewInvestment = (e) => {
    e.preventDefault();
    if (newInvOrigin === 'billetera') {
      if (newInvAmountNum > walletBalance) {
        setNewInvError('Saldo insuficiente en Mi Billetera.');
        return;
      }
      setWalletBalance((prev) => Math.max(0, prev - newInvAmountNum));
    }

    const now = new Date();
    const todayStr = now.toLocaleDateString('es-VE');
    const newId = `INV-2026-${String(investments.length + 1).padStart(3, '0')}`;
    const maturityDate = new Date(now);
    maturityDate.setMonth(maturityDate.getMonth() + newInvMonths);

    const createdInv = {
      id: newId,
      codigoFondo: currentNewInvFund.codigo,
      nombreFondo: currentNewInvFund.nombre,
      nivelRiesgo: currentNewInvFund.nivelRiesgo,
      capitalInvertido: newInvAmountNum,
      tasaAnual: currentNewInvFund.rendimientoAnual,
      plazoMeses: newInvMonths,
      fechaInicio: todayStr,
      fechaVencimiento: maturityDate.toLocaleDateString('es-VE'),
      proximoPagoFecha: '05/01/2027',
      proximoPagoMonto: Number(newInvMonthlyYield.toFixed(2)),
      gananciaAcumulada: 0,
      progresoPct: 5,
      diasTranscurridos: 1,
      diasTotales: newInvMonths * 30,
      estado: 'Activa'
    };

    setInvestments((prev) => [createdInv, ...prev]);
    setMovements((prev) => [
      {
        id: `MOV-INV-${String(prev.length + 1).padStart(3, '0')}`,
        fecha: todayStr,
        hora: now.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' }),
        tipo: 'Inversión',
        concepto: `Apertura ${currentNewInvFund.nombre} (${currentNewInvFund.codigo})`,
        monto: newInvAmountNum,
        flujo: 'egreso',
        estado: 'Ejecutado'
      },
      ...prev
    ]);

    if (typeof onAddNotification === 'function') {
      onAddNotification({
        id: `NOTIF-${Date.now()}`,
        titulo: 'Nueva inversión confirmada',
        mensaje: `Invertiste ${formatUSD(newInvAmountNum)} USD en ${currentNewInvFund.nombre}.`,
        tiempo: 'Justo ahora',
        leida: false
      });
    }

    setNewInvSuccess(true);
    setTimeout(() => {
      setNewInvModalOpen(false);
      setNewInvSuccess(false);
    }, 1700);
  };

  const handleDepositSubmit = (e) => {
    e.preventDefault();
    const num = Number(depositAmount) || 0;
    if (num < 50) {
      setDepositError('El depósito mínimo en Mi Billetera es de $ 50,00 USD.');
      return;
    }
    if (!depositRef.trim()) {
      setDepositError('Ingresa el número de referencia de la transferencia.');
      return;
    }

    const now = new Date();
    const metodoLabel = depositMethod === 'pagomovil' ? 'Pagomóvil' : 'Transferencia';
    setWalletBalance((prev) => prev + num);
    setMovements((prev) => [
      {
        id: `MOV-INV-${String(prev.length + 1).padStart(3, '0')}`,
        fecha: now.toLocaleDateString('es-VE'),
        hora: now.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' }),
        tipo: 'Depósito',
        concepto: `Recarga Billetera (${metodoLabel} • ${depositBank} • Ref. ${depositRef.trim()})`,
        monto: num,
        flujo: 'ingreso',
        estado: 'Acreditado'
      },
      ...prev
    ]);
    setDepositError('');
    setDepositSuccess(true);
    setTimeout(() => {
      setDepositModalOpen(false);
      setDepositSuccess(false);
      setDepositAmount('');
      setDepositRef('');
    }, 1600);
  };

  const selectedWithdrawInvestment =
    activeInvestments.find((inv) => inv.id === withdrawInvestmentId) || activeInvestments[0] || null;

  const handleWithdrawSubmit = (e) => {
    e.preventDefault();
    const num = Number(withdrawAmount) || 0;

    if (withdrawSource === 'inversion' && !selectedWithdrawInvestment) {
      setWithdrawError('No tienes inversiones activas disponibles para retirar.');
      return;
    }

    const maxAllowed =
      withdrawSource === 'billetera'
        ? walletBalance
        : withdrawSource === 'rendimientos'
        ? totalYieldEarned
        : selectedWithdrawInvestment.capitalInvertido;

    if (num < 10) {
      setWithdrawError('El retiro mínimo permitido es de $ 10,00 USD.');
      return;
    }
    if (num > maxAllowed) {
      setWithdrawError(`El monto supera el disponible seleccionado (${formatUSD(maxAllowed)} USD).`);
      return;
    }

    const fee =
      withdrawSource === 'inversion'
        ? Number((num * INVESTMENT_WITHDRAWAL_FEE_RATE).toFixed(2))
        : 0;
    const netAmount = Number((num - fee).toFixed(2));

    const isTransferToWallet = withdrawSource === 'rendimientos' && withdrawYieldTarget === 'billetera';

    if (withdrawSource === 'billetera') {
      setWalletBalance((prev) => Math.max(0, prev - num));
    } else if (withdrawSource === 'rendimientos') {
      setWithdrawnYield((prev) => Number((prev + num).toFixed(2)));
      if (isTransferToWallet) {
        setWalletBalance((prev) => Number((prev + num).toFixed(2)));
      }
    } else if (withdrawSource === 'inversion') {
      setInvestments((prev) =>
        prev.map((inv) => {
          if (inv.id !== selectedWithdrawInvestment.id) return inv;
          const remaining = Math.max(0, Number((inv.capitalInvertido - num).toFixed(2)));
          return {
            ...inv,
            capitalInvertido: remaining,
            estado: remaining === 0 ? 'Finalizada' : inv.estado
          };
        })
      );
    }

    const now = new Date();
    const concepto = isTransferToWallet
      ? 'Transferencia de Ganancias a Mi Billetera'
      : withdrawSource === 'inversion'
      ? `Retiro inversión ${selectedWithdrawInvestment.nombreFondo} (comisión 5%: ${formatUSD(fee)})`
      : withdrawSource === 'rendimientos'
      ? `Retiro de Ganancias a ${withdrawalAccount?.banco || 'Cuenta registrada'} (${withdrawalAccount?.numero || '****'})`
      : `Retiro a ${withdrawalAccount?.banco || 'Cuenta registrada'} (${withdrawalAccount?.numero || '****'})`;

    setMovements((prev) => [
      {
        id: `MOV-INV-${String(prev.length + 1).padStart(3, '0')}`,
        fecha: now.toLocaleDateString('es-VE'),
        hora: now.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' }),
        tipo: isTransferToWallet ? 'Depósito' : 'Retiro',
        concepto,
        monto: netAmount,
        flujo: isTransferToWallet ? 'ingreso' : 'egreso',
        estado: isTransferToWallet ? 'Acreditado' : 'En proceso'
      },
      ...prev
    ]);

    if (typeof onAddNotification === 'function') {
      onAddNotification({
        id: `NOTIF-${Date.now()}`,
        titulo: isTransferToWallet ? 'Ganancias transferidas a Mi Billetera' : 'Solicitud de retiro registrada',
        mensaje: isTransferToWallet
          ? `Se acreditaron ${formatUSD(num)} USD de tus ganancias en Mi Billetera.`
          : withdrawSource === 'inversion'
          ? `Retiro de ${selectedWithdrawInvestment.nombreFondo}: neto a recibir ${formatUSD(netAmount)} USD (comisión ${formatUSD(fee)}).`
          : `Se procesó tu solicitud de retiro por ${formatUSD(num)} USD.`,
        tiempo: 'Justo ahora',
        leida: false
      });
    }

    setWithdrawError('');
    setWithdrawSuccess(true);
    setTimeout(() => {
      setWithdrawModalOpen(false);
      setWithdrawSuccess(false);
      setWithdrawAmount('');
    }, 1600);
  };

  const handleDownloadCsv = () => {
    const headers = ['Comprobante', 'Fecha', 'Hora', 'Tipo', 'Concepto', 'Monto USD', 'Estado'];
    const rows = movements.map((m) => [
      m.id,
      m.fecha,
      m.hora,
      m.tipo,
      `"${m.concepto.replace(/"/g, '""')}"`,
      `${m.flujo === 'ingreso' ? '+' : '-'}${m.monto.toFixed(2)}`,
      m.estado
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `estado-cuenta-inversionista-astrobank.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredFunds = riskFilter === 'Todos'
    ? INVESTOR_FUNDS
    : INVESTOR_FUNDS.filter((f) => f.nivelRiesgo === riskFilter);

  const filteredInvestments = invStatusFilter === 'Todas'
    ? investments
    : investments.filter((inv) => inv.estado === invStatusFilter);

  const yieldHistoryMovements = movements.filter((m) => m.tipo === 'Rendimiento');

  const recentMonths = (() => {
    const monthNames = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    const now = new Date();
    return [0, 1, 2].map((offset) => {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const m = d.getMonth() + 1;
      const y = d.getFullYear();
      return {
        value: `${m}/${y}`,
        label: `${monthNames[d.getMonth()]} ${y}`
      };
    });
  })();

  const filteredWalletMovements = movements.filter((mov) => {
    if (walletMonthFilter !== 'todos') {
      const parts = String(mov.fecha || '').split('/');
      const movMonthKey = parts.length === 3 ? `${Number(parts[1])}/${Number(parts[2])}` : '';
      if (movMonthKey !== walletMonthFilter) return false;
    }

    if (walletMovFilter === 'todos') return true;
    const isInvestmentWithdrawal =
      mov.tipo === 'Retiro' && (mov.concepto || '').toLowerCase().includes('inversión');
    if (walletMovFilter === 'billetera') {
      return mov.tipo === 'Depósito' || (mov.tipo === 'Retiro' && !isInvestmentWithdrawal);
    }
    if (walletMovFilter === 'inversiones') {
      return mov.tipo === 'Inversión' || isInvestmentWithdrawal;
    }
    if (walletMovFilter === 'rendimientos') {
      return mov.tipo === 'Rendimiento';
    }
    return true;
  });

  return (
    <>
      {/* ===================================================
          PANTALLA #2: MI BILLETERA
         =================================================== */}
      {activeNav === 'billetera' ? (
        <div className="credito-view-container">
          <div className="credito-main-card">
            <div className="credito-hero-section">
              <div className="credito-hero-left">
                <h2 className="credito-hero-title">Tu liquidez de inversión bajo control.</h2>
                <p className="credito-hero-subtitle">
                  Gestiona tu saldo disponible para invertir, recarga fondos y solicita retiros hacia tu cuenta bancaria.
                </p>

                <div className="credito-lines-group investor-wallet-lines">
                  <div className="credito-line-item">
                    <span className="credito-line-label">Saldo disponible en billetera:</span>
                    <div className="credito-line-amount">{fmtMoney(walletBalance)}</div>
                  </div>

                  <div className="credito-line-item">
                    <span className="credito-line-label">Capital comprometido en fondos activos:</span>
                    <div className="credito-line-amount">{fmtMoney(activeCapital)}</div>
                  </div>

                  <div className="credito-line-item">
                    <span className="credito-line-label">Billetera de rendimiento:</span>
                    <div className="credito-line-amount">{fmtMoney(totalYieldEarned)}</div>
                  </div>
                </div>
              </div>

              <div className="credito-hero-right investor-wallet-actions">
                <button
                  type="button"
                  className="credito-btn-solicitar"
                  onClick={() => {
                    setDepositError('');
                    setDepositSuccess(false);
                    setDepositModalOpen(true);
                  }}
                >
                  <Plus size={16} />
                  <span>Depositar Fondos</span>
                </button>
                <button
                  type="button"
                  className="bank-btn bank-btn-secondary investor-withdraw-outline-btn"
                  onClick={() => {
                    setWithdrawError('');
                    setWithdrawSuccess(false);
                    setWithdrawModalOpen(true);
                  }}
                >
                  <ArrowUpRight size={16} />
                  <span>Solicitar Retiro</span>
                </button>
              </div>
            </div>

            <div className="credito-divider" />

            <div className="credito-table-section">
              <div className="investor-section-header">
                <h3 className="credito-section-title" style={{ margin: 0 }}>
                  Movimientos de Billetera y Portafolio:
                </h3>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <select
                    className="bank-select"
                    value={walletMonthFilter}
                    onChange={(e) => setWalletMonthFilter(e.target.value)}
                    aria-label="Filtrar movimientos por mes"
                    style={{ height: 36, minWidth: 170, fontSize: 13, padding: '0 12px' }}
                  >
                    <option value="todos">Últimos 3 meses (Todos)</option>
                    {recentMonths.map((rm) => (
                      <option key={rm.value} value={rm.value}>
                        {rm.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="bank-btn bank-btn-secondary"
                    style={{ height: 36, padding: '0 14px', fontSize: 13 }}
                    onClick={() => {
                      setStatementMonth(walletMonthFilter);
                      setStatementModalOpen(true);
                    }}
                  >
                    <FileText size={15} />
                    <span>Estado de Cuenta</span>
                  </button>

                  <div className="investor-filter-pills" role="tablist" aria-label="Filtrar movimientos por cartera">
                    {[
                      { id: 'todos', label: 'Todos' },
                      { id: 'billetera', label: 'Mi Billetera' },
                      { id: 'inversiones', label: 'Inversiones' },
                      { id: 'rendimientos', label: 'Rendimientos' }
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`investor-filter-pill ${walletMovFilter === f.id ? 'active' : ''}`}
                        onClick={() => setWalletMovFilter(f.id)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="credito-table-box">
                <div className="table-responsive-wrapper">
                  <table className="dashboard-table">
                    <thead>
                      <tr>
                        <th>REFERENCIA</th>
                        <th>FECHA</th>
                        <th>TIPO</th>
                        <th>DESCRIPCIÓN</th>
                        <th>MONTO</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredWalletMovements.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ textAlign: 'center', color: '#64748B', padding: '24px 12px' }}>
                            No hay movimientos registrados para este filtro.
                          </td>
                        </tr>
                      ) : (
                        filteredWalletMovements.map((mov) => (
                          <tr key={mov.id}>
                            <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{mov.id}</td>
                            <td>{mov.fecha}</td>
                            <td><span className="type-badge">{mov.tipo}</span></td>
                            <td>{mov.concepto}</td>
                            <td className={mov.flujo === 'ingreso' ? 'amount-income' : 'amount-expense'}>
                              {mov.flujo === 'ingreso' ? '+' : '-'} {formatUSD(mov.monto)}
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
        </div>
      ) : activeNav === 'fondos' ? (
        /* ===================================================
           PANTALLA #3: FONDOS DISPONIBLES (+ Modales #4 y #5)
           =================================================== */
        <div className="credito-view-container">
          <div className="credito-main-card">
            <div className="investor-section-header">
              <div>
                <h2 className="credito-hero-title">Invertir Fondos</h2>
                <p className="credito-hero-subtitle" style={{ marginBottom: 0 }}>
                  Elige el instrumento de inversión acorde a tus objetivos financieros.
                </p>
              </div>
            </div>

            <div className="investor-funds-grid">
              {INVESTOR_FUNDS.map((fund) => (
                <div key={fund.codigo} className="investor-fund-card">
                  <div className="investor-fund-info">
                    <span className="investor-fund-code">{fund.codigo}</span>
                    <h3 className="investor-fund-name">{fund.nombre}</h3>
                    <p className="investor-fund-desc">{fund.descripcion}</p>
                  </div>

                  <div className="investor-fund-metrics">
                    <div>
                      <span>Rendimiento anual</span>
                      <strong className="investor-fund-rate">{fund.rendimientoAnual}%</strong>
                    </div>
                    <div>
                      <span>Plazo mínimo</span>
                      <strong>{fund.plazoMinimoLabel}</strong>
                    </div>
                    <div>
                      <span>Monto mínimo</span>
                      <strong>{formatUSD(fund.montoMinimo)} USD</strong>
                    </div>
                    <div>
                      <span>Pagos</span>
                      <strong>{fund.frecuenciaPago}</strong>
                    </div>
                  </div>

                  <div className="investor-fund-actions">
                    <button
                      type="button"
                      className="bank-btn bank-btn-secondary"
                      onClick={() => setSelectedFund(fund)}
                    >
                      Ver detalle
                    </button>
                    <button
                      type="button"
                      className="bank-btn bank-btn-primary"
                      onClick={() => openNewInvestment(fund)}
                    >
                      Invertir ahora
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : activeNav === 'inversiones' ? (
        /* ===================================================
           PANTALLA #6: MIS INVERSIONES (+ Modal #7)
           =================================================== */
        <div className="credito-view-container">
          <div className="credito-main-card">
            <div className="investor-section-header">
              <div>
                <h2 className="credito-hero-title">Historial de Inversiones</h2>
                <p className="credito-hero-subtitle" style={{ marginBottom: 0 }}>
                  Seguimiento detallado de cada colocación activa y finalizada en tu portafolio.
                </p>
              </div>

              <div className="investor-filter-pills">
                {['Todas', 'Activa', 'Finalizada'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`investor-filter-pill ${invStatusFilter === st ? 'active' : ''}`}
                    onClick={() => setInvStatusFilter(st)}
                  >
                    {st === 'Todas' ? 'Todas' : `${st}s`}
                  </button>
                ))}
              </div>
            </div>

            <div className="credito-table-box" style={{ marginTop: 18 }}>
              <div className="table-responsive-wrapper">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>CÓDIGO</th>
                      <th>FONDO</th>
                      <th>CAPITAL</th>
                      <th>TASA ANUAL</th>
                      <th>GANANCIA ACUM.</th>
                      <th>VENCIMIENTO</th>
                      <th>ESTADO</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInvestments.map((inv) => (
                      <tr key={inv.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{inv.id}</td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{inv.nombreFondo}</div>
                          <span style={{ fontSize: 12, color: '#64748B' }}>{inv.codigoFondo}</span>
                        </td>
                        <td style={{ fontWeight: 700 }}>{formatUSD(inv.capitalInvertido)}</td>
                        <td className="investor-rate-text" style={{ fontWeight: 700 }}>{inv.tasaAnual}%</td>
                        <td className="amount-income">+{formatUSD(inv.gananciaAcumulada)}</td>
                        <td>{inv.fechaVencimiento}</td>
                        <td>
                          <span className={`estado-badge ${inv.estado === 'Activa' ? 'activa' : 'finalizada'}`}>
                            {inv.estado}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : activeNav === 'rendimientos' ? (
        /* ===================================================
           PANTALLAS #8 y #10: RENDIMIENTOS + ESTADO DE CUENTA Y REPORTES
           =================================================== */
        <div className="credito-view-container">
          <div className="credito-main-card">
            <div className="investor-statement-banner">
              <div>
                <h2 className="credito-hero-title" style={{ marginBottom: 4 }}>Rendimientos</h2>
                <p className="credito-hero-subtitle" style={{ marginBottom: 0 }}>
                  Consulta tu proyección de rendimientos, calendario de próximos pagos y abonos recibidos.
                </p>
              </div>
            </div>

            <div className="credito-divider" />

            {/* Gráfica de Rendimiento Esperado Total por Plazo */}
            {(() => {
              const now = new Date();
              const currentMonthIdx = now.getFullYear() * 12 + now.getMonth();
              let totalExpectedHorizon = 0;
              for (let offset = 0; offset < yieldHorizonMonths; offset += 1) {
                const mIdx = currentMonthIdx + offset;
                totalExpectedHorizon += investments.reduce((sum, inv) => {
                  const startIdx = parseDateToMonthIdx(inv.fechaInicio);
                  const endIdx = parseDateToMonthIdx(inv.fechaVencimiento);
                  const isActiveInMonth =
                    (startIdx === null || mIdx >= startIdx) &&
                    (endIdx === null || mIdx <= endIdx) &&
                    (inv.estado === 'Activa' || mIdx <= (endIdx ?? currentMonthIdx));
                  if (!isActiveInMonth) return sum;
                  return sum + (Number(inv.capitalInvertido || 0) * (Number(inv.tasaAnual || 0) / 100)) / 12;
                }, 0);
              }
              const avgMonthly = totalExpectedHorizon / yieldHorizonMonths;
              const horizonLabel =
                yieldHorizonMonths === 1
                  ? '1 mes'
                  : yieldHorizonMonths === 12
                  ? '1 año'
                  : `${yieldHorizonMonths} meses`;

              return (
                <div className="credito-table-section" style={{ marginBottom: 24 }}>
                  <div className="investor-section-header">
                    <div>
                      <h3 className="credito-section-title" style={{ margin: 0 }}>
                        Proyección de Rendimientos Esperados ({horizonLabel})
                      </h3>
                      <p style={{ fontSize: 13, color: '#64748B', margin: '4px 0 0' }}>
                        Variación mensual estimada según el inicio y vencimiento de tus inversiones.
                      </p>
                    </div>

                    <div className="investor-filter-pills" role="tablist" aria-label="Filtrar proyección por tiempo">
                      {[
                        { months: 1, label: '1 mes' },
                        { months: 3, label: '3 meses' },
                        { months: 6, label: '6 meses' },
                        { months: 12, label: '1 año' }
                      ].map((opt) => (
                        <button
                          key={opt.months}
                          type="button"
                          className={`investor-filter-pill ${yieldHorizonMonths === opt.months ? 'active' : ''}`}
                          onClick={() => setYieldHorizonMonths(opt.months)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                      gap: 12,
                      marginTop: 14,
                      marginBottom: 8
                    }}
                  >
                    <div className="investor-proj-card">
                      <span className="investor-proj-card-label">Capital activo actual</span>
                      <strong className="investor-proj-card-val">{formatUSD(activeCapital)} USD</strong>
                    </div>
                    <div className="investor-proj-card">
                      <span className="investor-proj-card-label">Promedio mensual est.</span>
                      <strong className="investor-proj-card-val investor-rate-text">+{formatUSD(avgMonthly)} USD</strong>
                    </div>
                    <div className="investor-proj-card-green">
                      <span className="investor-proj-card-label">
                        Total esperado ({horizonLabel})
                      </span>
                      <strong className="investor-proj-card-val">
                        +{formatUSD(totalExpectedHorizon)} USD
                      </strong>
                    </div>
                  </div>

                  <ExpectedYieldChart investmentsList={investments} horizonMonths={yieldHorizonMonths} fmt={formatUSD} />
                </div>
              );
            })()}

            {/* Calendario de próximos pagos */}
            <div className="credito-table-section" style={{ marginBottom: 24 }}>
              <h3 className="credito-section-title">Calendario de próximos pagos:</h3>
              <div className="investor-schedule-grid">
                {yieldSchedule.map((item) => (
                  <div key={item.id} className="investor-schedule-card">
                    <div className="investor-schedule-top">
                      <span className="investor-schedule-date">
                        <Calendar size={14} />
                        {item.fecha}
                      </span>
                      <span className="estado-badge aprobado">{item.estado}</span>
                    </div>
                    <strong className="investor-schedule-amount">+{formatUSD(item.monto)} USD</strong>
                    <span className="investor-schedule-fund">{item.fondo}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Historial de rendimientos acreditados */}
            <div className="credito-table-section">
              <h3 className="credito-section-title">Historial de rendimientos acreditados:</h3>
              <div className="credito-table-box">
                <div className="table-responsive-wrapper">
                  <table className="dashboard-table">
                    <thead>
                      <tr>
                        <th>COMPROBANTE</th>
                        <th>FECHA</th>
                        <th>CONCEPTO</th>
                        <th>MONTO ACREDITADO</th>
                        <th>ESTADO</th>
                      </tr>
                    </thead>
                    <tbody>
                      {yieldHistoryMovements.map((mov) => (
                        <tr key={mov.id}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{mov.id}</td>
                          <td>{mov.fecha}</td>
                          <td>{mov.concepto}</td>
                          <td className="amount-income">+{formatUSD(mov.monto)} USD</td>
                          <td><span className="estado-badge aprobado">{mov.estado}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ===================================================
           PANTALLA #1: DASHBOARD PRINCIPAL (INICIO INVERSIONISTA)
           Misma estructura visual que Usuario de Crédito
           =================================================== */
        <>
          <div className="dashboard-top-grid">
            {/* Tarjeta 1: Mi Portafolio Activo */}
            <div className="dashboard-card">
              <div>
                <div className="credit-active-header">
                  <h2 className="credit-active-title">Mi Portafolio Activo</h2>
                  <span className="credit-badge-status">
                    <CheckCircle size={13} />
                    Generando
                  </span>
                </div>

                <div className="billeteras-container">
                  <span className="billeteras-label">Vista:</span>
                  <div className="credit-tabs-row" role="tablist" aria-label="Resumen de portafolio">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={portfolioTab === 'billetera'}
                      className={`credit-tab-btn ${portfolioTab === 'billetera' ? 'active' : ''}`}
                      onClick={() => setPortfolioTab('billetera')}
                    >
                      Capital en Billetera
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={portfolioTab === 'capital'}
                      className={`credit-tab-btn ${portfolioTab === 'capital' ? 'active' : ''}`}
                      onClick={() => setPortfolioTab('capital')}
                    >
                      Capital Invertido
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={portfolioTab === 'rendimiento'}
                      className={`credit-tab-btn ${portfolioTab === 'rendimiento' ? 'active' : ''}`}
                      onClick={() => setPortfolioTab('rendimiento')}
                    >
                      Rendimientos
                    </button>
                  </div>
                </div>

                <div className="billetera-slider-viewport">
                  <div
                    className="billetera-slider-track"
                    style={{
                      width: '300%',
                      transform:
                        portfolioTab === 'billetera'
                          ? 'translateX(0%)'
                          : portfolioTab === 'capital'
                          ? 'translateX(-33.3333%)'
                          : 'translateX(-66.6667%)'
                    }}
                  >
                    <div
                      className="billetera-slide"
                      style={{ flex: '0 0 33.3333%', minWidth: '33.3333%', maxWidth: '33.3333%' }}
                    >
                      <span className="credit-line-label">Saldo disponible en Mi Billetera:</span>
                      <div className="credit-main-amount">{fmtMoney(walletBalance)}</div>

                      <InvestorSparkline
                        tab="billetera"
                        walletBalance={walletBalance}
                        totalCapital={activeCapital}
                        totalYield={totalYieldEarned}
                        fmt={formatUSD}
                      />

                      <div className="credit-progress-bar-bg">
                        <div
                          className="credit-progress-bar-fill"
                          style={{
                            width: `${Math.min(100, Math.round((walletBalance / (activeCapital + walletBalance || 1)) * 100))}%`
                          }}
                        />
                      </div>

                      <div className="credit-progress-row">
                        <span className="credit-progress-caption">
                          Liquidez inmediata • Listo para invertir o retirar
                        </span>
                        <button
                          type="button"
                          className="credit-link-details"
                          onClick={() => setActiveNav('billetera')}
                        >
                          <span>Ir a Mi Billetera</span>
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>

                    <div
                      className="billetera-slide"
                      style={{ flex: '0 0 33.3333%', minWidth: '33.3333%', maxWidth: '33.3333%' }}
                    >
                      <span className="credit-line-label">Capital total en fondos activos:</span>
                      <div className="credit-main-amount">{fmtMoney(activeCapital)}</div>

                      <InvestorSparkline
                        tab="capital"
                        walletBalance={walletBalance}
                        totalCapital={activeCapital}
                        totalYield={totalYieldEarned}
                        fmt={formatUSD}
                      />

                      <div className="credit-progress-bar-bg">
                        <div
                          className="credit-progress-bar-fill"
                          style={{
                            width: `${Math.min(100, Math.round((activeCapital / (activeCapital + walletBalance || 1)) * 100))}%`
                          }}
                        />
                      </div>

                      <div className="credit-progress-row">
                        <span className="credit-progress-caption">
                          {activeInvestments.length} fondos activos • Saldo libre: {formatUSD(walletBalance)}
                        </span>
                        <button
                          type="button"
                          className="credit-link-details"
                          onClick={() => setActiveNav('inversiones')}
                        >
                          <span>Ver mis inversiones</span>
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>

                    <div
                      className="billetera-slide"
                      style={{ flex: '0 0 33.3333%', minWidth: '33.3333%', maxWidth: '33.3333%' }}
                    >
                      <span className="credit-line-label">Rendimiento neto acumulado:</span>
                      <div className="credit-main-amount">{fmtMoney(totalYieldEarned)}</div>

                      <InvestorSparkline
                        tab="rendimiento"
                        walletBalance={walletBalance}
                        totalCapital={activeCapital}
                        totalYield={totalYieldEarned}
                        fmt={formatUSD}
                      />

                      <div className="credit-progress-bar-bg">
                        <div className="credit-progress-bar-fill" style={{ width: '68%' }} />
                      </div>

                      <div className="credit-progress-row">
                        <span className="credit-progress-caption">
                          Tasa promedio ponderada: 10.6% anual
                        </span>
                        <button
                          type="button"
                          className="credit-link-details"
                          onClick={() => setActiveNav('rendimientos')}
                        >
                          <span>Ver historial de pagos</span>
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tarjeta 2: Próximo Pago de Rendimiento + Acciones Rápidas */}
            <div className="dashboard-card cuota-card">
              <div>
                <div className="cuota-header">
                  <h2 className="cuota-title">Próximo abono:</h2>
                  <span className="cuota-badge-days">
                    <Clock size={13} />
                    En 5 días
                  </span>
                </div>

                <div className="cuota-label">Rendimiento estimado a recibir:</div>
                <div className="cuota-amount">{fmtMoney(nextPayoutTotal)}</div>
                <div className="cuota-deadline">
                  05 de Diciembre de 2026 • Billetera: {fmtMoney(walletBalance)}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button
                  type="button"
                  className="cuota-btn-pay"
                  onClick={() => setActiveNav('fondos')}
                >
                  <TrendingUp size={17} />
                  <span>Invertir Ahora</span>
                </button>
                <button
                  type="button"
                  className="bank-btn bank-btn-secondary"
                  style={{ height: 42 }}
                  onClick={() => {
                    setWithdrawError('');
                    setWithdrawSuccess(false);
                    setWithdrawModalOpen(true);
                  }}
                >
                  <ArrowUpRight size={16} />
                  <span>Solicitar Retiro</span>
                </button>
              </div>
            </div>
          </div>

          {/* Tabla 1: Inversiones Activas */}
          <div className="inicio-section-block">
            <h3 className="inicio-section-title">Mis inversiones activas:</h3>

            <div className="dashboard-table-card">
              <div className="table-responsive-wrapper">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Fecha de Vencimiento</th>
                      <th>Fondo</th>
                      <th>Capital</th>
                      <th>Ganancia</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {investments.map((inv) => (
                      <tr key={inv.id}>
                        <td>{inv.fechaVencimiento}</td>
                        <td><span className="type-badge">{inv.nombreFondo}</span></td>
                        <td style={{ fontWeight: 700 }}>{formatUSD(inv.capitalInvertido)}</td>
                        <td className="amount-income">+{formatUSD(inv.gananciaAcumulada)}</td>
                        <td>
                          <button
                            type="button"
                            className="action-link-btn"
                            onClick={() => setSelectedInvestment(inv)}
                          >
                            Ver detalles
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Tabla 2: Últimos Movimientos */}
          <div className="inicio-section-block">
            <h3 className="inicio-section-title">Últimos movimientos del portafolio:</h3>

            <div className="dashboard-table-card">
              <div className="table-responsive-wrapper">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Comprobante</th>
                      <th>Fecha</th>
                      <th>Tipo</th>
                      <th>Descripción</th>
                      <th>Monto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movements.slice(0, 5).map((mov) => (
                      <tr key={mov.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{mov.id}</td>
                        <td>{mov.fecha}</td>
                        <td><span className="type-badge">{mov.tipo}</span></td>
                        <td style={{ fontWeight: 600 }}>{mov.concepto}</td>
                        <td className={mov.flujo === 'ingreso' ? 'amount-income' : 'amount-expense'}>
                          {mov.flujo === 'ingreso' ? '+' : '-'} {formatUSD(mov.monto)} USD
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ===================================================
          MODAL #4: DETALLE DEL FONDO
         =================================================== */}
      {selectedFund && (
        <div className="dashboard-modal-overlay">
          <div className="dashboard-modal-card credit-solicitar-modal-card">
            <div className="dashboard-modal-header">
              <div>
                <span className="investor-fund-code">{selectedFund.codigo}</span>
                <h3 className="dashboard-modal-title" style={{ marginTop: 4 }}>{selectedFund.nombre}</h3>
              </div>
              <button
                type="button"
                className="dashboard-modal-close"
                onClick={() => setSelectedFund(null)}
                aria-label="Cerrar"
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ padding: 14, backgroundColor: '#F8FAFC', borderRadius: 12 }}>
                <p style={{ margin: 0, fontSize: 14, color: '#334155', lineHeight: 1.55 }}>
                  {selectedFund.descripcion}
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>RENDIMIENTO ANUAL</span>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#0000FF' }}>{selectedFund.rendimientoAnual}%</div>
                </div>
                <div>
                  <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>NIVEL DE RIESGO</span>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>{selectedFund.nivelRiesgo}</div>
                </div>
                <div>
                  <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>MONTO MÍNIMO</span>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>{formatUSD(selectedFund.montoMinimo)} USD</div>
                </div>
                <div>
                  <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>PLAZO MÍNIMO</span>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>{selectedFund.plazoMinimoLabel}</div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 12, color: '#64748B', fontWeight: 700 }}>ESTRATEGIA Y LIQUIDEZ</span>
                <p style={{ margin: 0, fontSize: 13.5, color: '#334155' }}>{selectedFund.estrategia}</p>
                <p style={{ margin: 0, fontSize: 13, color: '#64748B' }}>
                  <strong>Liquidez:</strong> {selectedFund.liquidez} • <strong>Pagos:</strong> {selectedFund.frecuenciaPago}
                </p>
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 6 }}>
                <button
                  type="button"
                  className="bank-btn bank-btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setSelectedFund(null)}
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  className="bank-btn bank-btn-primary"
                  style={{ flex: 1.5 }}
                  onClick={() => openNewInvestment(selectedFund)}
                >
                  Invertir en este fondo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================
          MODAL #5: NUEVA INVERSIÓN (EN PASOS)
         =================================================== */}
      {newInvModalOpen && (
        <div className="dashboard-modal-overlay">
          <div className="dashboard-modal-card credit-solicitar-modal-card">
            <div className="dashboard-modal-header">
              <div>
                <h3 className="dashboard-modal-title">Nueva Inversión</h3>
                <p style={{ fontSize: 12.5, color: '#64748B', margin: '3px 0 0' }}>
                  Paso {newInvStep} de 3 • Colocación en fondos Astro Bank
                </p>
              </div>
              <button
                type="button"
                className="dashboard-modal-close"
                onClick={() => setNewInvModalOpen(false)}
                aria-label="Cerrar"
              >
                <X size={20} />
              </button>
            </div>

            {newInvSuccess ? (
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <div className="investor-success-circle">
                  <Check size={30} strokeWidth={2.5} />
                </div>
                <h4 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 8px' }}>
                  ¡Inversión Activada con Éxito!
                </h4>
                <p style={{ color: '#64748B', fontSize: 14 }}>
                  Colocaste {formatUSD(newInvAmountNum)} USD en {currentNewInvFund.nombre}. Ya puedes monitorearla en Historial de Inversiones.
                </p>
              </div>
            ) : (
              <form onSubmit={handleConfirmNewInvestment} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {newInvError && (
                  <div className="credit-field-error">
                    <AlertCircle size={15} style={{ flexShrink: 0 }} />
                    <span>{newInvError}</span>
                  </div>
                )}

                {newInvStep === 1 && (
                  <>
                    <div>
                      <span className="bank-label" style={{ marginBottom: 8 }}>Plan de inversión seleccionado</span>
                      <div className="credit-calc-summary-card" style={{ gap: 10 }}>
                        <div className="credit-calc-summary-header" style={{ marginBottom: 0 }}>
                          <span className="credit-calc-title" style={{ fontSize: 15 }}>
                            {currentNewInvFund.nombre}
                          </span>
                          <span className="investor-fund-code">{currentNewInvFund.codigo}</span>
                        </div>
                        <p style={{ margin: 0, fontSize: 12.5, color: '#475569', lineHeight: 1.45 }}>
                          {currentNewInvFund.descripcion}
                        </p>
                        <div className="credit-calc-summary-grid">
                          <div className="credit-calc-item">
                            <span className="credit-calc-lbl">Rendimiento anual</span>
                            <span className="credit-calc-val" style={{ color: '#0000FF' }}>
                              {currentNewInvFund.rendimientoAnual}%
                            </span>
                          </div>
                          <div className="credit-calc-item">
                            <span className="credit-calc-lbl">Plazo mínimo</span>
                            <span className="credit-calc-val">{currentNewInvFund.plazoMinimoLabel}</span>
                          </div>
                          <div className="credit-calc-item">
                            <span className="credit-calc-lbl">Monto mínimo</span>
                            <span className="credit-calc-val">{formatUSD(currentNewInvFund.montoMinimo)} USD</span>
                          </div>
                          <div className="credit-calc-item">
                            <span className="credit-calc-lbl">Pagos</span>
                            <span className="credit-calc-val">{currentNewInvFund.frecuenciaPago}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="bank-label" htmlFor="invAmountInput">Monto a invertir (USD)</label>
                      <input
                        id="invAmountInput"
                        type="number"
                        className="bank-input"
                        min={currentNewInvFund.montoMinimo}
                        step="50"
                        value={newInvAmount}
                        onChange={(e) => {
                          setNewInvAmount(e.target.value);
                          setNewInvError('');
                        }}
                      />
                      <span className="credit-field-hint">
                        Mínimo requerido: {formatUSD(currentNewInvFund.montoMinimo)} USD • Saldo en Billetera: {formatUSD(walletBalance)} USD
                      </span>
                    </div>

                    <div>
                      <label className="bank-label">Origen de los fondos</label>
                      <div className="credit-plazo-pills-row">
                        <button
                          type="button"
                          className={`credit-plazo-pill ${newInvOrigin === 'billetera' ? 'active' : ''}`}
                          onClick={() => setNewInvOrigin('billetera')}
                        >
                          Mi Billetera ({formatUSD(walletBalance)})
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {newInvStep === 2 && (
                  <>
                    <div>
                      <label className="bank-label">Elige el plazo de permanencia</label>
                      <div className="credit-plazo-pills-row">
                        {[3, 6, 12].map((m) => {
                          const disabled = m * 30 < currentNewInvFund.plazoMinimoDias;
                          return (
                            <button
                              key={m}
                              type="button"
                              disabled={disabled}
                              className={`credit-plazo-pill ${newInvMonths === m ? 'active' : ''}`}
                              style={{ opacity: disabled ? 0.45 : 1, cursor: disabled ? 'not-allowed' : 'pointer' }}
                              onClick={() => setNewInvMonths(m)}
                            >
                              {m} Meses
                            </button>
                          );
                        })}
                      </div>
                      <span className="credit-field-hint">
                        Plazo mínimo exigido por este fondo: {currentNewInvFund.plazoMinimoLabel}
                      </span>
                    </div>

                    <div className="credit-calc-summary-card">
                      <div className="credit-calc-summary-header">
                        <span className="credit-calc-title">Proyección de Rendimiento</span>
                        <span className="credit-calc-badge">{currentNewInvFund.rendimientoAnual}% anual</span>
                      </div>
                      <div className="credit-calc-summary-grid">
                        <div className="credit-calc-item">
                          <span className="credit-calc-lbl">Capital Invertido</span>
                          <span className="credit-calc-val">{formatUSD(newInvAmountNum)} USD</span>
                        </div>
                        <div className="credit-calc-item">
                          <span className="credit-calc-lbl">Abono Mensual Est.</span>
                          <span className="credit-calc-val">+{formatUSD(newInvMonthlyYield)} USD</span>
                        </div>
                        <div className="credit-calc-item" style={{ gridColumn: 'span 2' }}>
                          <span className="credit-calc-lbl">Ganancia estimada en {newInvMonths} meses</span>
                          <span className="credit-calc-val-highlight">
                            +{formatUSD(newInvProjectedYield)} USD (Total: {formatUSD(newInvAmountNum + newInvProjectedYield)})
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {newInvStep === 3 && (
                  <div className="credit-calc-summary-card">
                    <div className="credit-calc-summary-header">
                      <span className="credit-calc-title">Confirmar Colocación</span>
                      <span className="credit-calc-badge">{currentNewInvFund.codigo}</span>
                    </div>
                    <div className="credit-calc-summary-grid">
                      <div className="credit-calc-item">
                        <span className="credit-calc-lbl">Fondo</span>
                        <span className="credit-calc-val">{currentNewInvFund.nombre}</span>
                      </div>
                      <div className="credit-calc-item">
                        <span className="credit-calc-lbl">Origen</span>
                        <span className="credit-calc-val">
                          {newInvOrigin === 'billetera' ? 'Saldo Mi Billetera' : 'Transferencia Directa'}
                        </span>
                      </div>
                      <div className="credit-calc-item">
                        <span className="credit-calc-lbl">Plazo</span>
                        <span className="credit-calc-val">{newInvMonths} meses</span>
                      </div>
                      <div className="credit-calc-item">
                        <span className="credit-calc-lbl">Monto</span>
                        <span className="credit-calc-val-highlight">{formatUSD(newInvAmountNum)} USD</span>
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: 12, marginTop: 6 }}>
                  <button
                    type="button"
                    className="bank-btn bank-btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => (newInvStep === 1 ? setNewInvModalOpen(false) : setNewInvStep((s) => s - 1))}
                  >
                    {newInvStep === 1 ? 'Cancelar' : 'Atrás'}
                  </button>
                  {newInvStep < 3 ? (
                    <button
                      type="button"
                      className="bank-btn bank-btn-primary"
                      style={{ flex: 1.5 }}
                      onClick={handleNewInvNext}
                    >
                      Siguiente
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="bank-btn bank-btn-primary"
                      style={{ flex: 1.5 }}
                    >
                      Confirmar Inversión
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ===================================================
          MODAL #7: DETALLE DE INVERSIÓN CONCRETA
         =================================================== */}
      {selectedInvestment && (
        <div className="dashboard-modal-overlay">
          <div className="dashboard-modal-card credit-solicitar-modal-card">
            <div className="dashboard-modal-header">
              <div>
                <span className="investor-fund-code">{selectedInvestment.id}</span>
                <h3 className="dashboard-modal-title" style={{ marginTop: 4 }}>{selectedInvestment.nombreFondo}</h3>
              </div>
              <button
                type="button"
                className="dashboard-modal-close"
                onClick={() => setSelectedInvestment(null)}
                aria-label="Cerrar"
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`estado-badge ${selectedInvestment.estado === 'Activa' ? 'aprobado' : 'enviado'}`}>
                  {selectedInvestment.estado}
                </span>
                <span style={{ fontSize: 13, color: '#64748B', fontWeight: 600 }}>
                  Riesgo {selectedInvestment.nivelRiesgo} • {selectedInvestment.tasaAnual}% anual
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>CAPITAL INVERTIDO</span>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#0F172A' }}>{formatUSD(selectedInvestment.capitalInvertido)} USD</div>
                </div>
                <div>
                  <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>GANANCIA ACUMULADA</span>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#16A34A' }}>+{formatUSD(selectedInvestment.gananciaAcumulada)} USD</div>
                </div>
                <div>
                  <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>INICIO / VENCIMIENTO</span>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A' }}>
                    {selectedInvestment.fechaInicio} → {selectedInvestment.fechaVencimiento}
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>PRÓXIMO ABONO</span>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0000FF' }}>
                    {selectedInvestment.proximoPagoFecha !== '-'
                      ? `${selectedInvestment.proximoPagoFecha} (+${formatUSD(selectedInvestment.proximoPagoMonto)})`
                      : 'Completado'}
                  </div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#64748B', marginBottom: 6 }}>
                  <span>Progreso del plazo ({selectedInvestment.diasTranscurridos} de {selectedInvestment.diasTotales} días)</span>
                  <strong>{selectedInvestment.progresoPct}%</strong>
                </div>
                <div className="credit-progress-bar-bg">
                  <div className="credit-progress-bar-fill" style={{ width: `${selectedInvestment.progresoPct}%` }} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  type="button"
                  className="bank-btn bank-btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => {
                    setWithdrawSource('inversion');
                    setWithdrawInvestmentId(selectedInvestment.id);
                    setWithdrawError('');
                    setSelectedInvestment(null);
                    setWithdrawModalOpen(true);
                  }}
                >
                  Solicitar Retiro
                </button>
                <button
                  type="button"
                  className="bank-btn bank-btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => setSelectedInvestment(null)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================
          MODAL #9: SOLICITAR RETIRO (Capital o Ganancias)
         =================================================== */}
      {withdrawModalOpen && (
        <div className="dashboard-modal-overlay">
          <div className="dashboard-modal-card credit-solicitar-modal-card">
            <div className="dashboard-modal-header">
              <div>
                <h3 className="dashboard-modal-title">Solicitar Retiro</h3>
                <p style={{ fontSize: 12.5, color: '#64748B', margin: '3px 0 0' }}>
                  Transfiere saldo libre o rendimientos a tu cuenta bancaria
                </p>
              </div>
              <button
                type="button"
                className="dashboard-modal-close"
                onClick={() => setWithdrawModalOpen(false)}
                aria-label="Cerrar"
              >
                <X size={20} />
              </button>
            </div>

            {withdrawSuccess ? (
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <div className="investor-success-circle">
                  <Check size={30} strokeWidth={2.5} />
                </div>
                <h4 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 8px' }}>
                  {withdrawSource === 'rendimientos' && withdrawYieldTarget === 'billetera'
                    ? '¡Ganancias Pasadas a Mi Billetera!'
                    : '¡Solicitud de Retiro Enviada!'}
                </h4>
                <p style={{ color: '#64748B', fontSize: 14 }}>
                  {withdrawSource === 'rendimientos' && withdrawYieldTarget === 'billetera'
                    ? 'Tus ganancias fueron acreditadas de inmediato en tu saldo disponible de Mi Billetera.'
                    : `El abono se acreditará en ${withdrawalAccount?.banco || 'tu cuenta configurada'} en menos de 24 horas hábiles.`}
                </p>
              </div>
            ) : (
              <form onSubmit={handleWithdrawSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {withdrawError && (
                  <div className="credit-field-error">
                    <AlertCircle size={15} style={{ flexShrink: 0 }} />
                    <span>{withdrawError}</span>
                  </div>
                )}

                <div>
                  <label className="bank-label">Origen del retiro</label>
                  <div className="credit-plazo-pills-row" style={{ flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`credit-plazo-pill ${withdrawSource === 'billetera' ? 'active' : ''}`}
                      onClick={() => {
                        setWithdrawSource('billetera');
                        setWithdrawError('');
                      }}
                    >
                      Mi Billetera ({formatUSD(walletBalance)})
                    </button>
                    <button
                      type="button"
                      className={`credit-plazo-pill ${withdrawSource === 'rendimientos' ? 'active' : ''}`}
                      onClick={() => {
                        setWithdrawSource('rendimientos');
                        setWithdrawError('');
                      }}
                    >
                      Ganancias ({formatUSD(totalYieldEarned)})
                    </button>
                    <button
                      type="button"
                      className={`credit-plazo-pill ${withdrawSource === 'inversion' ? 'active' : ''}`}
                      onClick={() => {
                        setWithdrawSource('inversion');
                        setWithdrawError('');
                      }}
                    >
                      Inversiones ({formatUSD(activeCapital)})
                    </button>
                  </div>
                </div>

                {withdrawSource === 'rendimientos' && (
                  <div>
                    <label className="bank-label">Destino de las ganancias</label>
                    <div className="credit-plazo-pills-row">
                      <button
                        type="button"
                        className={`credit-plazo-pill ${withdrawYieldTarget === 'banco' ? 'active' : ''}`}
                        onClick={() => {
                          setWithdrawYieldTarget('banco');
                          setWithdrawError('');
                        }}
                      >
                        Cuenta Bancaria
                      </button>
                      <button
                        type="button"
                        className={`credit-plazo-pill ${withdrawYieldTarget === 'billetera' ? 'active' : ''}`}
                        onClick={() => {
                          setWithdrawYieldTarget('billetera');
                          setWithdrawError('');
                        }}
                      >
                        Pasar a Mi Billetera
                      </button>
                    </div>
                  </div>
                )}

                {withdrawSource === 'inversion' && (
                  <>
                    <div>
                      <label className="bank-label" htmlFor="withdrawInvestmentSelect">
                        Selecciona la inversión activa
                      </label>
                      {activeInvestments.length === 0 ? (
                        <div className="credit-field-error">
                          <AlertCircle size={15} style={{ flexShrink: 0 }} />
                          <span>No tienes inversiones activas disponibles para retirar.</span>
                        </div>
                      ) : (
                        <select
                          id="withdrawInvestmentSelect"
                          className="bank-select"
                          value={selectedWithdrawInvestment?.id || ''}
                          onChange={(e) => {
                            setWithdrawInvestmentId(e.target.value);
                            setWithdrawError('');
                          }}
                        >
                          {activeInvestments.map((inv) => (
                            <option key={inv.id} value={inv.id}>
                              {inv.nombreFondo} — Disponible: {formatUSD(inv.capitalInvertido)} USD
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div
                      role="alert"
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        padding: '11px 13px',
                        borderRadius: 12,
                        backgroundColor: '#FFFBEB',
                        border: '1px solid #FCD34D',
                        color: '#92400E',
                        fontSize: 12.5,
                        lineHeight: 1.45
                      }}
                    >
                      <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1, color: '#D97706' }} />
                      <div>
                        <strong>Advertencia de comisión:</strong> Al retirar capital de una inversión activa se cobrará una comisión del <strong>5%</strong> sobre el monto retirado.
                        {Number(withdrawAmount) > 0 && (
                          <div style={{ marginTop: 4, fontWeight: 600 }}>
                            Comisión (5%): {formatUSD((Number(withdrawAmount) || 0) * INVESTMENT_WITHDRAWAL_FEE_RATE)} • Neto a recibir:{' '}
                            {formatUSD((Number(withdrawAmount) || 0) * (1 - INVESTMENT_WITHDRAWAL_FEE_RATE))} USD
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="bank-label" htmlFor="withdrawAmountInput">Monto a retirar (USD)</label>
                  <input
                    id="withdrawAmountInput"
                    type="number"
                    className="bank-input"
                    min="10"
                    step="10"
                    placeholder="Ej: 250"
                    required
                    value={withdrawAmount}
                    onChange={(e) => {
                      setWithdrawAmount(e.target.value);
                      setWithdrawError('');
                    }}
                  />
                </div>

                {withdrawSource === 'rendimientos' && withdrawYieldTarget === 'billetera' ? (
                  <div className="credit-calc-summary-card">
                    <div className="credit-calc-summary-header">
                      <span className="credit-calc-title">Destino: Mi Billetera</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Wallet size={18} color="#0000FF" />
                      <div style={{ fontSize: 13 }}>
                        <strong style={{ display: 'block' }}>
                          Saldo actual: {formatUSD(walletBalance)} USD
                        </strong>
                        <span style={{ color: '#64748B' }}>
                          Se acreditará al instante y sin comisiones en tu billetera.
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="credit-calc-summary-card">
                    <div className="credit-calc-summary-header">
                      <span className="credit-calc-title">Cuenta Bancaria Destino</span>
                      <button
                        type="button"
                        className="action-link-btn"
                        onClick={() => {
                          setWithdrawModalOpen(false);
                          if (typeof onOpenWithdrawalConfig === 'function') onOpenWithdrawalConfig();
                        }}
                      >
                        Cambiar
                      </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Building2 size={18} color="#0000FF" />
                      <div style={{ fontSize: 13 }}>
                        <strong style={{ display: 'block' }}>{withdrawalAccount?.banco || 'Banco de Venezuela'}</strong>
                        <span style={{ color: '#64748B' }}>
                          {withdrawalAccount?.tipo || 'Cuenta Corriente'} • {withdrawalAccount?.numero || '0102-0000-00-0000123456'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: 12 }}>
                  <button
                    type="button"
                    className="bank-btn bank-btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => setWithdrawModalOpen(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="bank-btn bank-btn-primary"
                    style={{ flex: 1.5 }}
                  >
                    {withdrawSource === 'rendimientos' && withdrawYieldTarget === 'billetera'
                      ? 'Pasar a Mi Billetera'
                      : 'Confirmar Retiro'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ===================================================
          MODAL DEPÓSITO EN MI BILLETERA (Parte de #2)
         =================================================== */}
      {depositModalOpen && (
        <div className="dashboard-modal-overlay">
          <div className="dashboard-modal-card credit-solicitar-modal-card">
            <div className="dashboard-modal-header">
              <div>
                <h3 className="dashboard-modal-title">Depositar Fondos en Billetera</h3>
                <p style={{ fontSize: 12.5, color: '#64748B', margin: '3px 0 0' }}>
                  Recarga tu saldo en USD para invertir en los fondos disponibles
                </p>
              </div>
              <button
                type="button"
                className="dashboard-modal-close"
                onClick={() => setDepositModalOpen(false)}
                aria-label="Cerrar"
              >
                <X size={20} />
              </button>
            </div>

            {depositSuccess ? (
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <div className="investor-success-circle">
                  <Check size={30} strokeWidth={2.5} />
                </div>
                <h4 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 8px' }}>
                  ¡Depósito Acreditado!
                </h4>
                <p style={{ color: '#64748B', fontSize: 14 }}>
                  Tu saldo en Mi Billetera fue actualizado correctamente.
                </p>
              </div>
            ) : (
              <form onSubmit={handleDepositSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {depositError && (
                  <div className="credit-field-error">
                    <AlertCircle size={15} style={{ flexShrink: 0 }} />
                    <span>{depositError}</span>
                  </div>
                )}

                <div>
                  <label className="bank-label" htmlFor="depMethodSelect">Método de pago:</label>
                  <select
                    id="depMethodSelect"
                    className="bank-select"
                    value={depositMethod}
                    onChange={(e) => setDepositMethod(e.target.value)}
                  >
                    <option value="pagomovil">Pagomóvil</option>
                    <option value="transferencia">Transferencia Bancaria</option>
                  </select>
                </div>

                <div className="credit-calc-summary-card" style={{ gap: 6 }}>
                  <div className="credit-calc-summary-header" style={{ marginBottom: 4 }}>
                    <span className="credit-calc-title">Datos bancarios:</span>
                  </div>
                  {depositMethod === 'pagomovil' ? (
                    <div style={{ fontSize: 13.5, lineHeight: 1.65 }}>
                      <div><strong>Rif:</strong> V-12345678-9</div>
                      <div><strong>Banco:</strong> 0108 (Provincial)</div>
                      <div><strong>Teléfono:</strong> 04123807072</div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 13.5, lineHeight: 1.65 }}>
                      <div><strong>Titular:</strong> Astro Bank C.A.</div>
                      <div><strong>Rif:</strong> V-12345678-9</div>
                      <div><strong>Banco:</strong> 0108 (BBVA Provincial)</div>
                      <div><strong>Cuenta Corriente:</strong> 0108-0001-01-0100123456</div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="bank-label" htmlFor="depBankSelect">Banco emisor</label>
                  <select
                    id="depBankSelect"
                    className="bank-select"
                    value={depositBank}
                    onChange={(e) => setDepositBank(e.target.value)}
                  >
                    <option value="Banco de Venezuela">Banco de Venezuela</option>
                    <option value="BBVA Provincial">BBVA Provincial</option>
                    <option value="Banesco">Banesco</option>
                    <option value="Banco Mercantil">Banco Mercantil</option>
                    <option value="Zelle / Transferencia USD">Transferencia Internacional USD</option>
                  </select>
                </div>

                <div>
                  <label className="bank-label" htmlFor="depAmountInput">Monto a depositar (USD)</label>
                  <input
                    id="depAmountInput"
                    type="number"
                    className="bank-input"
                    min="50"
                    step="10"
                    placeholder="Ej: 500"
                    required
                    value={depositAmount}
                    onChange={(e) => {
                      setDepositAmount(e.target.value);
                      setDepositError('');
                    }}
                  />
                </div>

                <div>
                  <label className="bank-label" htmlFor="depRefInput">Referencia bancaria</label>
                  <input
                    id="depRefInput"
                    type="text"
                    className="bank-input"
                    placeholder="Ej: 92817465"
                    required
                    value={depositRef}
                    onChange={(e) => {
                      setDepositRef(e.target.value);
                      setDepositError('');
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <button
                    type="button"
                    className="bank-btn bank-btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => setDepositModalOpen(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="bank-btn bank-btn-primary"
                    style={{ flex: 1.5 }}
                  >
                    Registrar Depósito
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ===================================================
          MODAL #10: ESTADO DE CUENTA Y COMPROBANTE PDF
         =================================================== */}
      {statementModalOpen && (() => {
        const statementMovements = movements.filter((mov) => {
          if (statementMonth === 'todos') return true;
          const parts = String(mov.fecha || '').split('/');
          const movMonthKey = parts.length === 3 ? `${Number(parts[1])}/${Number(parts[2])}` : '';
          return movMonthKey === statementMonth;
        });

        const selectedMonthLabel =
          statementMonth === 'todos'
            ? 'Últimos 3 meses (Todos)'
            : recentMonths.find((rm) => rm.value === statementMonth)?.label || statementMonth;

        const handleDownloadStatementPdf = () => {
          const printWin = window.open('', '_blank', 'width=860,height=700');
          if (!printWin) return;
          const rowsHtml = statementMovements.length === 0
            ? '<tr><td colspan="5" style="text-align:center;padding:18px;color:#64748B;">Sin movimientos registrados en este mes.</td></tr>'
            : statementMovements
                .map(
                  (m) => `
                  <tr>
                    <td style="font-family:monospace;font-weight:700;">${m.id}</td>
                    <td>${m.fecha}</td>
                    <td>${m.tipo}</td>
                    <td>${m.concepto}</td>
                    <td style="text-align:right;font-weight:700;color:${m.flujo === 'ingreso' ? '#15803D' : '#DC2626'};">
                      ${m.flujo === 'ingreso' ? '+' : '-'} ${formatUSD(m.monto)}
                    </td>
                  </tr>`
                )
                .join('');

          printWin.document.write(`
            <!DOCTYPE html>
            <html lang="es">
              <head>
                <meta charset="UTF-8" />
                <title>Estado de Cuenta - ${selectedMonthLabel}</title>
                <style>
                  body { font-family: system-ui, -apple-system, sans-serif; color: #0F172A; margin: 32px; }
                  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0000FF; padding-bottom: 14px; margin-bottom: 20px; }
                  .brand { font-size: 22px; font-weight: 800; color: #0000FF; }
                  .meta { font-size: 12.5px; color: #475569; margin-top: 4px; }
                  .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 22px; }
                  .box { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px 14px; }
                  .box span { display: block; font-size: 11.5px; color: #64748B; margin-bottom: 4px; }
                  .box strong { font-size: 16px; color: #0F172A; }
                  table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
                  th { text-align: left; background: #F1F5F9; padding: 9px 10px; border-bottom: 1px solid #CBD5E1; font-size: 11px; text-transform: uppercase; color: #475569; }
                  td { padding: 9px 10px; border-bottom: 1px solid #E2E8F0; }
                  .footer { margin-top: 24px; font-size: 11px; color: #64748B; text-align: center; }
                </style>
              </head>
              <body>
                <div class="header">
                  <div>
                    <div class="brand">Astro Bank</div>
                    <div class="meta">Comprobante Oficial de Estado de Cuenta • Inversionista</div>
                  </div>
                  <div style="text-align:right;">
                    <div style="font-weight:700;font-size:14px;">${selectedMonthLabel}</div>
                    <div class="meta">Titular: ${currentUser?.nombre || 'Inversionista Astro Bank'}</div>
                    <div class="meta">Emitido: ${new Date().toLocaleDateString('es-VE')}</div>
                  </div>
                </div>
                <div class="summary">
                  <div class="box"><span>Saldo en Billetera</span><strong>${formatUSD(walletBalance)}</strong></div>
                  <div class="box"><span>Capital Activo</span><strong>${formatUSD(activeCapital)}</strong></div>
                  <div class="box"><span>Billetera de Rendimiento</span><strong style="color:#15803D;">+${formatUSD(totalYieldEarned)}</strong></div>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Referencia</th>
                      <th>Fecha</th>
                      <th>Tipo</th>
                      <th>Descripción</th>
                      <th style="text-align:right;">Monto</th>
                    </tr>
                  </thead>
                  <tbody>${rowsHtml}</tbody>
                </table>
                <div class="footer">Documento generado electrónicamente por Astro Bank • Uso informativo y de respaldo.</div>
              </body>
            </html>
          `);
          printWin.document.close();
          printWin.focus();
          printWin.print();
        };

        return (
          <div className="dashboard-modal-overlay">
            <div className="dashboard-modal-card credit-solicitar-modal-card">
              <div className="dashboard-modal-header">
                <div>
                  <h3 className="dashboard-modal-title">Estado de Cuenta — {selectedMonthLabel}</h3>
                  <p style={{ fontSize: 12.5, color: '#64748B', margin: '3px 0 0' }}>
                    Titular: {currentUser?.nombre || 'Inversionista Astro Bank'}
                  </p>
                </div>
                <button
                  type="button"
                  className="dashboard-modal-close"
                  onClick={() => setStatementModalOpen(false)}
                  aria-label="Cerrar"
                >
                  <X size={20} />
                </button>
              </div>

              <div>
                <label className="bank-label" htmlFor="statementMonthSelect">Mes del comprobante</label>
                <select
                  id="statementMonthSelect"
                  className="bank-select"
                  value={statementMonth}
                  onChange={(e) => setStatementMonth(e.target.value)}
                >
                  <option value="todos">Últimos 3 meses (Todos)</option>
                  {recentMonths.map((rm) => (
                    <option key={rm.value} value={rm.value}>
                      {rm.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="credit-calc-summary-card">
                <div className="credit-calc-summary-grid">
                  <div className="credit-calc-item">
                    <span className="credit-calc-lbl">Capital Activo</span>
                    <span className="credit-calc-val">{formatUSD(activeCapital)}</span>
                  </div>
                  <div className="credit-calc-item">
                    <span className="credit-calc-lbl">Saldo Billetera</span>
                    <span className="credit-calc-val">{formatUSD(walletBalance)}</span>
                  </div>
                  <div className="credit-calc-item">
                    <span className="credit-calc-lbl">Rendimientos Acumulados</span>
                    <span className="credit-calc-val" style={{ color: '#16A34A' }}>+{formatUSD(totalYieldEarned)}</span>
                  </div>
                </div>
              </div>

              <div style={{ maxHeight: 210, overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: 10 }}>
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>FECHA</th>
                      <th>TIPO</th>
                      <th>DESCRIPCIÓN</th>
                      <th>MONTO</th>
                    </tr>
                  </thead>
                  <tbody>
                    {statementMovements.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', color: '#64748B', padding: '18px 10px' }}>
                          No hay movimientos en el mes seleccionado.
                        </td>
                      </tr>
                    ) : (
                      statementMovements.map((m) => (
                        <tr key={m.id}>
                          <td>{m.fecha}</td>
                          <td>{m.tipo}</td>
                          <td>{m.concepto}</td>
                          <td className={m.flujo === 'ingreso' ? 'amount-income' : 'amount-expense'}>
                            {m.flujo === 'ingreso' ? '+' : '-'} {formatUSD(m.monto)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  type="button"
                  className="bank-btn bank-btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setStatementModalOpen(false)}
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  className="bank-btn bank-btn-primary"
                  style={{ flex: 1.5 }}
                  onClick={handleDownloadStatementPdf}
                >
                  <Download size={16} />
                  <span>Descargar Comprobante (PDF)</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
