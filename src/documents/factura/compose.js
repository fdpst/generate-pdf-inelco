import { getBrowser } from '../../browser.js';
import { getContentBox, PAGE_SAFETY_PX } from '../../utils/pageSize.js';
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
  const contentBox = getContentBox(options);
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setViewport({
      width: Math.ceil(contentBox.pageWidthPx),
      height: Math.ceil(contentBox.pageHeightPx - PAGE_SAFETY_PX),
    });

    await measureFacturaLayout(page, prepared, options);

    const pages = await paginateLineasWithProbe(page, prepared, options);

    return buildFinalHtml(prepared, pages, options);
  } finally {
    await page.close().catch(() => {});
  }
}
