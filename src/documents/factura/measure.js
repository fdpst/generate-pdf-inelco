import { buildDocumentStyles } from './styles.js';
import {
  buildMeasureBody,
  renderDocument,
} from './render.js';
import {
  getContentBox,
  PAGE_SAFETY_PX,
  waitForPdfLayout,
} from '../../utils/pageSize.js';

/** Espacio extra por redondeos Chromium (Docker vs local). */
const PACK_SAFETY_PX = 24;
const PAGE_TOP_GAP_PX = 12;
const PAGE_BOTTOM_GAP_PX = 12;

export async function measureFacturaLayout(page, prepared, options = {}) {
  const contentBox = getContentBox(options);
  const bodyHtml = buildMeasureBody(prepared, contentBox.contentWidthPx);

  await page.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body { margin: 0; padding: 0; }
    ${buildDocumentStyles(options)}
  </style></head><body>${bodyHtml}</body></html>`, {
    waitUntil: 'load',
  });

  await waitForPdfLayout(page);

  const metrics = await page.evaluate(() => {
    const heightOf = (selector) => {
      const el = document.querySelector(selector);
      return el ? Math.ceil(el.getBoundingClientRect().height) : 0;
    };

    const thead = document.querySelector('.lineas-factura thead');
    const rows = [...document.querySelectorAll('.lineas-factura tbody tr')].map((row) =>
      Math.ceil(row.getBoundingClientRect().height),
    );

    return {
      header: heightOf('[data-measure="header"]'),
      parties: heightOf('[data-measure="parties"]'),
      thead: thead ? Math.ceil(thead.getBoundingClientRect().height) : 0,
      rows,
      totals: heightOf('[data-measure="totals"]'),
      legal: heightOf('[data-measure="legal"]'),
    };
  });

  return { metrics, contentBox };
}

function topBlockHeight(metrics, showParties) {
  return metrics.header
    + (showParties ? metrics.parties : 0)
    + PAGE_TOP_GAP_PX;
}

function bottomBlockHeight(metrics, withTotals) {
  return PAGE_BOTTOM_GAP_PX
    + (withTotals ? metrics.totals : 0)
    + metrics.legal;
}

function availableForTable(contentBox, metrics, showParties, withTotals) {
  const usable = contentBox.contentHeightPx - PAGE_SAFETY_PX - PACK_SAFETY_PX;
  return Math.floor(
    usable
    - topBlockHeight(metrics, showParties)
    - bottomBlockHeight(metrics, withTotals),
  );
}

function countFittingRows(rowHeights, startIndex, maxHeight, theadHeight) {
  if (maxHeight <= theadHeight) {
    return 0;
  }

  let used = theadHeight;
  let count = 0;

  for (let i = startIndex; i < rowHeights.length; i += 1) {
    const rowH = rowHeights[i] || 18;
    if (used + rowH > maxHeight) {
      break;
    }
    used += rowH;
    count += 1;
  }

  return count;
}

function shouldShowPartiesOnPage(prepared, isFirst) {
  if (prepared.layout?.repetir_cabecera_en_todas_las_paginas === false) {
    return Boolean(isFirst);
  }
  return true;
}

/**
 * Paginación por alturas reales: reserva espacio de totales en la última página.
 */
export function paginateLineasByHeights(prepared, metrics, contentBox) {
  const { lineas } = prepared;
  const rowHeights = metrics.rows || [];
  const pages = [];
  let index = 0;

  while (index < lineas.length) {
    const isFirst = pages.length === 0;
    const remaining = lineas.length - index;
    const showParties = shouldShowPartiesOnPage(prepared, isFirst);

    const spaceWithTotals = availableForTable(contentBox, metrics, showParties, true);
    const fitWithTotals = countFittingRows(
      rowHeights,
      index,
      spaceWithTotals,
      metrics.thead,
    );

    let count;

    if (fitWithTotals >= remaining) {
      count = remaining;
    } else {
      const spaceWithoutTotals = availableForTable(
        contentBox,
        metrics,
        showParties,
        false,
      );
      count = countFittingRows(
        rowHeights,
        index,
        spaceWithoutTotals,
        metrics.thead,
      );

      // Si sin totales cabrían todas, esta sería la última: hay que dejar
      // solo las que quepan CON totales y pasar el resto a la siguiente.
      if (count >= remaining) {
        count = fitWithTotals;
      }
    }

    if (count <= 0) {
      count = 1;
    }

    count = Math.min(count, remaining);

    pages.push({
      lineas: lineas.slice(index, index + count),
      isFirst,
      isLast: index + count >= lineas.length,
    });

    index += count;
  }

  pages.forEach((page, i) => {
    page.isFirst = i === 0;
    page.isLast = i === pages.length - 1;
  });

  const totalPacked = pages.reduce((sum, p) => sum + p.lineas.length, 0);
  if (totalPacked !== lineas.length) {
    throw new Error(`Pagination error: packed ${totalPacked}/${lineas.length} lines`);
  }

  return pages;
}

/** @deprecated usar paginateLineasByHeights */
export async function paginateLineasWithProbe(page, prepared, options = {}) {
  const { metrics, contentBox } = await measureFacturaLayout(page, prepared, options);
  return paginateLineasByHeights(prepared, metrics, contentBox);
}

export function buildFinalHtml(prepared, pages, options = {}) {
  return renderDocument(prepared, pages, options);
}
