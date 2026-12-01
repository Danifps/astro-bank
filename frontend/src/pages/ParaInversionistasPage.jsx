import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, TrendingUp, ArrowRight } from 'lucide-react';
import InfoPageLayout from '../components/InfoPageLayout';
import { INVESTOR_FUNDS } from '../data/investorFunds';

const SIMULATOR_MONTHS = [3, 6, 12, 24];

export default function ParaInversionistasPage() {
  const [selectedFundCode, setSelectedFundCode] = useState(INVESTOR_FUNDS[1].codigo);
  const [amount, setAmount] = useState(2000);
  const [months, setMonths] = useState(12);

  const selectedFund = INVESTOR_FUNDS.find((f) => f.codigo === selectedFundCode) || INVESTOR_FUNDS[0];
  const numericAmount = Math.max(0, Number(amount) || 0);
  const estimatedYield = numericAmount * (selectedFund.rendimientoAnual / 100) * (months / 12);
  const monthlyAvg = months > 0 ? estimatedYield / months : 0;
  const finalTotal = numericAmount + estimatedYield;

  return (
    <InfoPageLayout
      title="Para inversionistas"
      subtitle="Participa en el ecosistema de crédito de Astro Bank con visibilidad sobre el rendimiento, el riesgo y el flujo de capital."
      ctaText="¿Ya cuentas con acceso de inversionista?"
      ctaLabel="Ingresar como Inversionista"
      ctaTo="/login-inversionistas"
    >
      {/* Pantalla #0: Simulador de Rendimiento Público */}
      <section className="info-simulator-card" aria-label="Simulador de rendimiento">
        <div className="info-sim-header">
          <div>
            <span className="info-sim-badge">
              <Calculator size={14} />
              <span>Simulador de Rendimiento</span>
            </span>
            <h2>Calcula cuánto puede crecer tu capital</h2>
            <p>
              Proyecta tus ganancias estimadas antes de abrir tu portafolio según el fondo y plazo de tu preferencia.
            </p>
          </div>
        </div>

        <div className="info-sim-grid">
          <div className="info-sim-controls">
            <div className="info-sim-field">
              <label htmlFor="sim-fund-select">Fondo de inversión</label>
              <select
                id="sim-fund-select"
                value={selectedFundCode}
                onChange={(e) => {
                  const next = INVESTOR_FUNDS.find((f) => f.codigo === e.target.value);
                  setSelectedFundCode(e.target.value);
                  if (next && numericAmount < next.montoMinimo) {
                    setAmount(next.montoMinimo);
                  }
                }}
              >
                {INVESTOR_FUNDS.map((fund) => (
                  <option key={fund.codigo} value={fund.codigo}>
                    {fund.nombre} ({fund.rendimientoAnual}% anual • Riesgo {fund.nivelRiesgo})
                  </option>
                ))}
              </select>
            </div>

            <div className="info-sim-field">
              <div className="info-sim-label-row">
                <label htmlFor="sim-amount-input">Monto a invertir (USD)</label>
                <span className="info-sim-min-hint">Mínimo: ${selectedFund.montoMinimo.toLocaleString('de-DE')} USD</span>
              </div>
              <input
                id="sim-amount-input"
                type="number"
                min={selectedFund.montoMinimo}
                max={100000}
                step={100}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <input
                type="range"
                min={selectedFund.montoMinimo}
                max={25000}
                step={250}
                value={Math.min(25000, Math.max(selectedFund.montoMinimo, numericAmount))}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="info-sim-range"
                aria-label="Deslizador de monto a invertir"
              />
            </div>

            <div className="info-sim-field">
              <label>Plazo de permanencia</label>
              <div className="info-sim-months">
                {SIMULATOR_MONTHS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`info-sim-month-btn ${months === m ? 'active' : ''}`}
                    onClick={() => setMonths(m)}
                  >
                    {m} meses
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="info-sim-results">
            <div className="info-sim-res-top">
              <span>Proyección estimada ({selectedFund.rendimientoAnual}% anual)</span>
              <strong>${finalTotal.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</strong>
              <small>Capital + rendimiento acumulado en {months} meses</small>
            </div>

            <div className="info-sim-res-rows">
              <div>
                <span>Capital invertido</span>
                <strong>${numericAmount.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
              </div>
              <div>
                <span>Ganancia estimada</span>
                <strong className="text-green">+${estimatedYield.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
              </div>
              <div>
                <span>Promedio mensual</span>
                <strong>+${monthlyAvg.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mes</strong>
              </div>
            </div>

            <Link to="/registro-inversionistas" className="info-sim-cta-btn">
              <TrendingUp size={16} />
              <span>Abrir Portafolio de Inversionista</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="info-section">
        <h2>Cómo funciona la participación</h2>
        <p>
          En el modelo de banca distribuida de Astro Bank, los inversionistas aportan liquidez que
          respalda las distintas líneas de crédito y planes de financiamiento ofrecidos a los
          clientes de Banca Personas.
        </p>
      </section>

      <section className="info-section">
        <h2>Beneficios del portal</h2>
        <ul className="info-list">
          <li>
            <strong>Visibilidad operativa:</strong> monitoreo en tiempo real de billeteras, montos
            colocados y evolución semestral.
          </li>
          <li>
            <strong>Diversificación por modalidad:</strong> exposición equilibrada entre líneas
            rotativas generales y financiamientos a plazo fijo.
          </li>
          <li>
            <strong>Trazabilidad:</strong> historial completo de movimientos y comprobantes
            asociados a cada operación.
          </li>
        </ul>
      </section>

      <section className="info-section">
        <h2>Acceso dedicado</h2>
        <p>
          Los usuarios con perfil de inversionista disponen de un inicio de sesión independiente
          diseñado para consultar sus métricas y gestionar su portafolio dentro del sistema.
        </p>
      </section>
    </InfoPageLayout>
  );
}
