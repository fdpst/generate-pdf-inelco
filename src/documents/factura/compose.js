import { getBrowser } from '../../browser.js';
import { configurePdfPage } from '../../utils/pageSize.js';
import { validateFactura } from './validate.js';
import { prepareFactura } from './prepare.js';
import {
  measureFacturaLayout,
  paginateLineasWithProbe,
  buildFinalHtml,
} from './measure.js';

export async function composeFactura(data, options = {}) {
  const validation = validateFactura(data);
  if (!validation.valid) {
    const error = new Error('Validation failed');
    error.statusCode = 422;
    error.errors = validation.errors;
    throw error;
  }

  const prepared = prepareFactura(data);
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await configurePdfPage(page, options);

    await measureFacturaLayout(page, prepared, options);

    const pages = await paginateLineasWithProbe(page, prepared, options);

    return buildFinalHtml(prepared, pages, options);
  } finally {
    await page.close().catch(() => {});
  }
}
