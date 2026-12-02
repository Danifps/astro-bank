export const BCV_EXCHANGE_RATE = 46.5;

const CURRENCY_STORAGE_KEY = 'astro_currency';
const BCV_RATE_STORAGE_KEY = 'astro_bcv_rate';
const BCV_API_URL = 'https://ve.dolarapi.com/v1/dolares/oficial';

export function getInitialCurrency() {
  try {
    const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
    return saved === 'BS' ? 'BS' : 'USD';
  } catch {
    return 'USD';
  }
}

export function saveCurrencyPreference(currency) {
  try {
    localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export function getCachedBcvRate() {
  try {
    const raw = localStorage.getItem(BCV_RATE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.promedio === 'number' && parsed.promedio > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore parse errors
  }
  return { promedio: BCV_EXCHANGE_RATE, fechaActualizacion: null, live: false };
}

export async function fetchLiveBcvRate() {
  try {
    const res = await fetch(BCV_API_URL);
    if (!res.ok) throw new Error('HTTP error');
    const data = await res.json();
    const promedio = Number(data?.promedio);
    if (Number.isFinite(promedio) && promedio > 0) {
      const result = {
        promedio,
        fechaActualizacion: data.fechaActualizacion || new Date().toISOString(),
        live: true
      };
      try {
        localStorage.setItem(BCV_RATE_STORAGE_KEY, JSON.stringify(result));
      } catch {
        // Ignore
      }
      return result;
    }
  } catch {
    // Fallback to cached/default rate
  }
  return getCachedBcvRate();
}

/**
 * Formatea un monto base en USD a USD o Bolívares según la moneda activa.
 */
export function formatFromUSD(amountUsd, currency = 'USD', rate = getCachedBcvRate().promedio) {
  const num = Number(amountUsd || 0);
  if (currency === 'BS') {
    const inBs = num * rate;
    return `Bs ${inBs.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `$ ${num.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Convierte cadenas formateadas en Bolívares (ej: "Bs 243.234,32", "BS 104.405,80", "- Bs 1.250,00")
 * a Dólares cuando currency === 'USD'.
 */
export function formatBsText(text, currency = 'BS', rate = getCachedBcvRate().promedio) {
  if (!text || currency === 'BS') return text;
  return String(text).replace(
    /([+-]\s*)?(?:BS\.?|Bs\.?)\s*([\d.]+,\d{2})|([\d.]+,\d{2})\s*(?:BS\.?|Bs\.?)/gi,
    (_match, sign = '', numLeft, numRight) => {
      const raw = (numLeft || numRight || '0').replace(/\./g, '').replace(',', '.');
      const valUsd = (Number(raw) || 0) / rate;
      const formatted = valUsd.toLocaleString('de-DE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
      return `${sign}$ ${formatted} USD`;
    }
  );
}
