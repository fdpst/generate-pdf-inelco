import { getBrowser, resetBrowser, isRecoverableError } from './browser.js';
import { configurePdfPage, waitForPdfLayout } from './utils/pageSize.js';

const PAPER_FORMATS = new Set([
  'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6',
  'Letter', 'Legal', 'Tabloid', 'Ledger',
]);

function parseMargin(value, fallback) {
  if (!value || typeof value !== 'string') {
    return fallback;
  }
  return value.trim();
}

function normalizeOptions(options = {}) {
  const paper = PAPER_FORMATS.has(options.paper) ? options.paper : 'A4';
  const orientation = options.orientation === 'landscape' ? 'landscape' : 'portrait';

  return {
    format: paper,
    landscape: orientation === 'landscape',
    margin: {
      top: '0',
      right: '0',
      bottom: '0',
      left: '0',
    },
    printBackground: true,
    // false: Chromium usa format A4; evita hojas en blanco con .page de altura fija
    preferCSSPageSize: false,
  };
}

async function renderPdfOnce(html, options, timeoutMs) {
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    page.setDefaultTimeout(timeoutMs);

    await configurePdfPage(page, options);

    await page.setContent(html, {
      waitUntil: 'load',
      timeout: timeoutMs,
    });

    await waitForPdfLayout(page);

    const pdfOptions = normalizeOptions(options);
    const pdfBuffer = await page.pdf(pdfOptions);

    return Buffer.from(pdfBuffer);
  } finally {
    await page.close().catch(() => {});
  }
}

export async function renderPdf(html, options = {}, timeoutMs = 60000) {
  try {
    return await renderPdfOnce(html, options, timeoutMs);
  } catch (error) {
    if (!isRecoverableError(error)) {
      throw error;
    }

    await resetBrowser();
    return renderPdfOnce(html, options, timeoutMs);
  }
}

export { closeBrowser } from './browser.js';
