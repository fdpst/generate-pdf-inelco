const moneyFormatter = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const qtyFormatter = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 3,
});

export function formatMoney(value, moneda = 'EUR') {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '0,00';
  }
  const formatted = moneyFormatter.format(Number(value));
  return moneda === 'EUR' ? `${formatted} €` : formatted;
}

export function formatMoneyPlain(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '0,00';
  }
  return moneyFormatter.format(Number(value));
}

export function formatQty(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '0';
  }
  return qtyFormatter.format(Number(value));
}

export function formatPct(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '0';
  }
  return moneyFormatter.format(Number(value));
}

export function formatPercent(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '0';
  }
  const n = Number(value);
  return Number.isInteger(n) ? String(n) : moneyFormatter.format(n);
}
