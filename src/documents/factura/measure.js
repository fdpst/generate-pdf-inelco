import { buildDocumentStyles } from './styles.js';
import {
  buildMeasureBody,
  renderDocument,
  renderPage,
} from './render.js';
import { getContentBox, waitForPdfLayout } from '../../utils/pageSize.js';

async function measureRowHeights(page) {
  return page.$$eval('.lineas-factura tbody tr', (rows) =>
    rows.map((row) => Math.ceil(row.getBoundingClientRect().height)),
  );
}

function probeHtml(pageHtml, options) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    ${buildDocumentStyles(options)}
  </style></head><body>${pageHtml}</body></html>`;
}

async function probePageFits(page, prepared, startIndex, count, isFirst, withTotals, options) {
  const slice = prepared.lineas.slice(startIndex, startIndex + count);
  const pageHtml = renderPage({
    ...prepared,
    lineas: slice,
    isFirst,
    isLast: withTotals,
  });

  await page.setContent(probeHtml(pageHtml, options), { waitUntil: 'load' });
  await waitForPdfLayout(page);

  return page.evaluate(() => {
    const pageEl = document.querySelector('.page');
    if (!pageEl) {
      return false;
    }

    const top = pageEl.querySelector('.page-top');
    const body = pageEl.querySelector('.page-body');
    const bottom = pageEl.querySelector('.page-bottom');
    if (!body || !bottom) {
      return false;
    }

    const pageRect = pageEl.getBoundingClientRect();
    const bottomRect = bottom.getBoundingClientRect();
    const bodyRect = body.getBoundingClientRect();

    // Pie (totales/legal) no puede salirse de la página
    if (bottomRect.bottom > pageRect.bottom + 2) {
      return false;
    }

    // La tabla no puede invadir el bloque de totales/legal
    const table = body.querySelector('table');
    if (table) {
      const tableRect = table.getBoundingClientRect();
      if (tableRect.bottom > bottomRect.top + 2) {
        return false;
      }
      if (table.scrollHeight > body.clientHeight + 2) {
        return false;
      }
    }

    // Cabecera no puede solaparse con el cuerpo
    if (top) {
      const topRect = top.getBoundingClientRect();
      if (topRect.bottom > bodyRect.top + 2) {
        return false;
      }
    }

    return true;
  });
}

async function findMaxRows(page, prepared, startIndex, isFirst, withTotals, options, maxCount) {
  if (maxCount === 0) {
    return 0;
  }

  let lo = 1;
  let hi = maxCount;
  let best = 0;

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const fits = await probePageFits(page, prepared, startIndex, mid, isFirst, withTotals, options);

    if (fits) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  return best;
}

export async function paginateLineasWithProbe(page, prepared, options = {}) {
  const { lineas } = prepared;
  const pages = [];
  let index = 0;

  while (index < lineas.length) {
    const isFirst = pages.length === 0;
    const remaining = lineas.length - index;

    // ¿Caben todas las líneas restantes CON totales? → última página
    const fitsWithTotals = await probePageFits(
      page,
      prepared,
      index,
      remaining,
      isFirst,
      true,
      options,
    );

    let count;

    if (fitsWithTotals) {
      count = remaining;
    } else {
      // Página intermedia: medir sin totales
      count = await findMaxRows(
        page,
        prepared,
        index,
        isFirst,
        false,
        options,
        remaining,
      );

      // Si al empaquetar vaciamos el resto, ESTA será la última página
      // y llevará totales: hay que recalcular reservando espacio para ellos.
      if (count >= remaining) {
        count = await findMaxRows(
          page,
          prepared,
          index,
          isFirst,
          true,
          options,
          remaining,
        );
      }
    }

    if (count === 0 && remaining > 0) {
      // Caso extremo: ni 1 línea cabe con totales → forzar 1 y seguir
      // (los totales irán a una página siguiente si quedan más líneas)
      count = 1;
    }

    const pageCount = Math.min(count, remaining);
    const isLast = index + pageCount >= lineas.length;

    // Si por el caso extremo marcamos isLast pero no cabe con totales,
    // mejor dejar una página solo de totales no es posible aquí;
    // el probe con withTotals ya redujo count cuando pudo.
    pages.push({
      lineas: lineas.slice(index, index + pageCount),
      isFirst,
      isLast,
    });

    index += pageCount;
  }

  if (pages.length > 0) {
    pages[pages.length - 1].isLast = true;
  }

  // Seguridad: la última página siempre lleva totales; si no caben,
  // mover líneas a una página nueva hasta que quepa.
  while (pages.length > 0) {
    const last = pages[pages.length - 1];
    const startIndex = pages
      .slice(0, -1)
      .reduce((sum, p) => sum + p.lineas.length, 0);

    const fits = await probePageFits(
      page,
      prepared,
      startIndex,
      last.lineas.length,
      pages.length === 1,
      true,
      options,
    );

    if (fits || last.lineas.length <= 1) {
      break;
    }

    const moved = last.lineas.pop();
    last.isLast = false;
    last.isFirst = pages.length === 1 && last.lineas.length > 0;
    pages.push({
      lineas: [moved],
      isFirst: false,
      isLast: true,
    });
  }

  // Recalcular flags isFirst/isLast
  pages.forEach((p, i) => {
    p.isFirst = i === 0;
    p.isLast = i === pages.length - 1;
  });

  const totalPacked = pages.reduce((sum, p) => sum + p.lineas.length, 0);
  if (totalPacked !== lineas.length) {
    throw new Error(`Pagination error: packed ${totalPacked}/${lineas.length} lines`);
  }

  return pages;
}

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

  const rowHeights = await measureRowHeights(page);

  return { rowHeights, contentBox };
}

export function buildFinalHtml(prepared, pages, options = {}) {
  return renderDocument(prepared, pages, options);
}
