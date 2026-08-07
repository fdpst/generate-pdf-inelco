/**
 * Formato numérico español fijo:
 * - miles: punto (.)
 * - decimales: coma (,)
 *
 * No dependemos de Intl/ICU del contenedor (en Docker slim a menudo falla).
 */
function toNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function formatGrouped(integerPart) {
  const negative = integerPart.startsWith('-');
  const digits = negative ? integerPart.slice(1) : integerPart;
  const withDots = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return negative ? `-${withDots}` : withDots;
}

/**
 * @param {number} value
 * @param {number} minFractionDigits
 * @param {number} maxFractionDigits
 */
function formatNumberEs(value, minFractionDigits, maxFractionDigits) {
  const fixed = value.toFixed(maxFractionDigits);
  let [intPart, fracPart = ''] = fixed.split('.');

  // Quitar ceros sobrantes si max > min (p.ej. cantidades)
  if (maxFractionDigits > minFractionDigits) {
    fracPart = fracPart.replace(/0+$/, '');
    if (fracPart.length < minFractionDigits) {
      fracPart = fracPart.padEnd(minFractionDigits, '0');
    }
  }

  const grouped = formatGrouped(intPart);
  if (fracPart.length === 0 && minFractionDigits === 0) {
    return grouped;
  }
  if (fracPart.length === 0) {
    return `${grouped},${'0'.repeat(minFractionDigits)}`;
  }
  return `${grouped},${fracPart}`;
}

export function formatMoney(value, moneda = 'EUR') {
  const n = toNumber(value);
  if (n === null) {
    return moneda === 'EUR' ? '0,00 €' : '0,00';
  }
  const formatted = formatNumberEs(n, 2, 2);
  return moneda === 'EUR' ? `${formatted} €` : formatted;
}

export function formatMoneyPlain(value) {
  const n = toNumber(value);
  if (n === null) {
    return '0,00';
  }
  return formatNumberEs(n, 2, 2);
}

export function formatQty(value) {
  const n = toNumber(value);
  if (n === null) {
    return '0';
  }
  return formatNumberEs(n, 0, 3);
}

export function formatPct(value) {
  const n = toNumber(value);
  if (n === null) {
    return '0,00';
  }
  return formatNumberEs(n, 2, 2);
}

export function formatPercent(value) {
  const n = toNumber(value);
  if (n === null) {
    return '0';
  }
  if (Number.isInteger(n)) {
    return formatGrouped(String(n));
  }
  return formatNumberEs(n, 2, 2);
}
