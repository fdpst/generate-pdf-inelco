const PAPER_MM = {
  A4: { width: 210, height: 297 },
  Letter: { width: 216, height: 279 },
};

export function getPaperDimensions(paper = 'A4', orientation = 'portrait') {
  const size = PAPER_MM[paper] || PAPER_MM.A4;
  if (orientation === 'landscape') {
    return { width: size.height, height: size.width };
  }
  return { ...size };
}

export function parseCssSizeToPx(value, referencePx) {
  if (!value) {
    return 0;
  }

  const trimmed = String(value).trim().toLowerCase();

  if (trimmed.endsWith('px')) {
    return parseFloat(trimmed);
  }
  if (trimmed.endsWith('mm')) {
    return (parseFloat(trimmed) / 25.4) * 96;
  }
  if (trimmed.endsWith('cm')) {
    return (parseFloat(trimmed) / 2.54) * 96;
  }
  if (trimmed.endsWith('in')) {
    return parseFloat(trimmed) * 96;
  }
  if (trimmed.endsWith('%')) {
    return (parseFloat(trimmed) / 100) * referencePx;
  }

  const numeric = parseFloat(trimmed);
  return Number.isNaN(numeric) ? 0 : numeric;
}

export function getContentBox(options = {}) {
  const paper = getPaperDimensions(options.paper || 'A4', options.orientation || 'portrait');
  const pageWidthPx = (paper.width / 25.4) * 96;
  const pageHeightPx = (paper.height / 25.4) * 96;

  const marginTop = parseCssSizeToPx(options.margin_top || '30px', pageHeightPx);
  const marginRight = parseCssSizeToPx(options.margin_right || '40px', pageWidthPx);
  const marginBottom = parseCssSizeToPx(options.margin_bottom || '52px', pageHeightPx);
  const marginLeft = parseCssSizeToPx(options.margin_left || '40px', pageWidthPx);

  return {
    pageWidthPx,
    pageHeightPx,
    contentWidthPx: pageWidthPx - marginLeft - marginRight,
    contentHeightPx: pageHeightPx - marginTop - marginBottom,
    margins: { top: marginTop, right: marginRight, bottom: marginBottom, left: marginLeft },
  };
}

/** Margen de seguridad para que Chromium no parta la página a medias */
export const PAGE_SAFETY_PX = 16;

export function getSafeContentHeight(contentHeightPx) {
  return Math.floor(contentHeightPx - PAGE_SAFETY_PX);
}

/** Viewport y media print alineados con page.pdf() (crítico en Docker/Linux). */
export async function configurePdfPage(page, options = {}) {
  const contentBox = getContentBox(options);
  await page.setViewport({
    width: Math.ceil(contentBox.pageWidthPx),
    height: Math.ceil(contentBox.pageHeightPx - PAGE_SAFETY_PX),
    deviceScaleFactor: 1,
  });
  await page.emulateMediaType('print');
  return contentBox;
}

export async function waitForPdfLayout(page) {
  await page.evaluate(() => document.fonts?.ready);
  await page.emulateMediaType('print');
}
