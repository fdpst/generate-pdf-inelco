import { buildDocumentStyles } from './styles.js';
import {
  buildMeasureBody,
  renderDocument,
  renderPage,
} from './render.js';
import { getContentBox } from '../../utils/pageSize.js';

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
  await page.evaluate(() => document.fonts?.ready);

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

    if (bottomRect.bottom > pageRect.bottom + 2) {
      return false;
    }

    const table = body.querySelector('table');
    if (table && table.scrollHeight > body.clientHeight + 2) {
      return false;
    }

    if (top) {
      const topRect = top.getBoundingClientRect();
      const bodyRect = body.getBoundingClientRect();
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

    const fitsWithTotals = await probePageFits(
      page,
      prepared,
      index,
      remaining,
      isFirst,
      true,
      options,
    );

    let count = fitsWithTotals
      ? remaining
      : await findMaxRows(
        page,
        prepared,
        index,
        isFirst,
        false,
        options,
        remaining,
      );

    if (count === 0 && remaining > 0) {
      count = 1;
    }

    const pageCount = Math.min(count, remaining);

    pages.push({
      lineas: lineas.slice(index, index + pageCount),
      isFirst,
      isLast: index + pageCount >= lineas.length,
    });

    index += pageCount;
  }

  if (pages.length > 0) {
    pages[pages.length - 1].isLast = true;
  }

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

  await page.evaluate(() => document.fonts?.ready);

  const rowHeights = await measureRowHeights(page);

  return { rowHeights, contentBox };
}

export function buildFinalHtml(prepared, pages, options = {}) {
  return renderDocument(prepared, pages, options);
}
