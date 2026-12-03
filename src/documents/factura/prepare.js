import { formatMoneyPlain, formatPct, formatPercent, formatQty } from '../../utils/format.js';

function isZero(value) {
  if (value === null || value === undefined || value === '') {
    return true;
  }
  return Number(value) === 0;
}

// Columna "% Dto": el porcentaje de descuento de la línea (dcto_pct).
// Laravel envía en "dcto" el importe en €; solo se usa si no llega dcto_pct (datos antiguos).
function descuentoLinea(linea) {
  if (linea.dcto_pct !== undefined && linea.dcto_pct !== null && linea.dcto_pct !== '') {
    return isZero(linea.dcto_pct) ? '' : `${formatPct(linea.dcto_pct)} %`;
  }
  return isZero(linea.dcto) ? '' : formatPct(linea.dcto);
}

function prepareLinea(linea) {
  return {
    ...linea,
    precio_fmt: isZero(linea.precio) ? '' : formatMoneyPlain(linea.precio),
    cantidad_fmt: isZero(linea.cantidad) ? '' : formatQty(linea.cantidad),
    dcto_fmt: descuentoLinea(linea),
    total_fmt: isZero(linea.total) ? '' : formatMoneyPlain(linea.total),
  };
}

function prepareTotales(totales) {
  const modo = totales.modo || 'iva_unico';
  const moneda = totales.moneda || 'EUR';

  return {
    ...totales,
    modo,
    moneda,
    base_imponible_fmt: formatMoneyPlain(totales.base_imponible),
    total_iva_fmt: totales.total_iva != null ? formatMoneyPlain(totales.total_iva) : null,
    total_con_iva_fmt: formatMoneyPlain(totales.total_con_iva),
    porcentaje_iva_fmt: totales.porcentaje_iva != null ? formatPercent(totales.porcentaje_iva) : null,
    ivas_agrupados: (totales.ivas_agrupados || []).map((iva) => ({
      ...iva,
      porcentaje_fmt: formatPercent(iva.porcentaje),
      base_imponible_fmt: formatMoneyPlain(iva.base_imponible),
      total_iva_fmt: formatMoneyPlain(iva.total_iva),
    })),
    show_resumen_iva: (totales.ivas_agrupados || []).length > 1,
  };
}

export function prepareFactura(data) {
  const layout = {
    repetir_cabecera_en_todas_las_paginas: true,
    repetir_pie_legal_en_todas_las_paginas: true,
    totales_solo_ultima_pagina: true,
    totales_posicion: 'inferior',
    zona_reservada_pie_legal_mm: 18,
    zona_reservada_cabecera_mm: 45,
    ...data.layout,
  };

  const empresa = data.empresa || {};
  const cliente = data.cliente || {};

  return {
    ...data,
    titulo: data.titulo || (data.es_nota_credito ? 'Nota de crédito' : 'Factura'),
    es_nota_credito: Boolean(data.es_nota_credito),
    layout,
    cabecera: data.cabecera || {},
    empresa: {
      ...empresa,
      direccion_completa: [
        empresa.direccion,
        empresa.ciudad,
        [empresa.cp, empresa.provincia].filter(Boolean).join(' - '),
      ].filter(Boolean),
    },
    cliente: {
      ...cliente,
      direccion_completa: [
        cliente.direccion,
        cliente.ciudad,
        [cliente.codigo_postal, cliente.provincia].filter(Boolean).join(' - '),
      ].filter(Boolean),
    },
    obra: data.obra || null,
    lineas: (data.lineas || []).map(prepareLinea),
    totales: prepareTotales(data.totales || {}),
    observaciones: data.observaciones || null,
  };
}
