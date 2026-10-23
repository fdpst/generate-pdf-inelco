import { PAGE_SAFETY_PX } from '../../utils/pageSize.js';

export const FACTURA_STYLES = `
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
  }
  body {
    font-family: 'Liberation Sans', 'DejaVu Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif;
    font-size: 12px;
    color: #000;
  }
  .page {
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
    /* NO break-inside:avoid aquí: Chromium deja páginas en blanco
       si el bloque .page es casi tan alto como el folio A4. */
  }
  .page:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  .page-top {
    flex-shrink: 0;
    margin-bottom: 12px;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .page-body {
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
  }
  .page-bottom {
    flex-shrink: 0;
    margin-top: auto;
    background: #fff;
    padding-top: 12px;
  }
  .text-center { text-align: center; }
  .text-left { text-align: left; }
  .text-right { text-align: right; }
  .text-uppercase { text-transform: uppercase; }
  .text-bold, strong { font-weight: bold; }
  .font-size-14 { font-size: 14px; }
  .font-size-12 { font-size: 12px; }
  .font-size-10 { font-size: 10px; }
  .full-width { width: 100%; }
  .ma-0 { margin: 0; }
  .mb-0 { margin-bottom: 0; }
  .bg-primary { background-color: #F2F2F2; }
  .pa-4 { padding: 4px; }
  .border-right { border-right: 1px solid black; }
  .table-bordered {
    border-collapse: collapse;
    font-size: 12px;
    width: 100%;
    border: none;
  }
  .table-bordered th,
  .table-bordered td {
    padding: 4px;
    border: none;
    vertical-align: top;
  }
  .lineas-factura tbody tr {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .page-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 12px;
  }
  .page-header-left {
    flex: 1 1 50%;
    min-width: 0;
  }
  .page-header-logo {
    flex: 0 0 auto;
    max-width: 45%;
    text-align: center;
  }
  .page-header h3 {
    margin: 0;
    font-size: 18px;
  }
  .page-header .logo {
    display: block;
    width: auto;
    max-width: 100%;
    max-height: 72px;
    height: auto;
    object-fit: contain;
    margin: 0 auto;
  }
  .page-parties {
    margin-top: 8px;
    margin-bottom: 12px;
  }
  .page-totals {
    page-break-inside: avoid;
    break-inside: avoid;
    padding-bottom: 8px;
    padding-left: 16px;
    margin-bottom: 4px;
    background: #fff;
    font-size: 12px;
  }
  .totals-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 32px;
  }
  .totals-iva-block {
    flex: 1 1 auto;
  }
  .totals-breakdown {
    border-collapse: collapse;
    font-size: 12px;
    border: none;
  }
  .totals-breakdown td {
    border: none;
    padding: 4px 16px 4px 0;
    vertical-align: bottom;
  }
  .totals-breakdown .totals-head td {
    background-color: #F2F2F2;
    padding: 4px 16px 4px 4px;
    font-weight: normal;
    text-align: left;
  }
  .totals-breakdown .totals-values td {
    text-align: right;
    padding-top: 6px;
    padding-right: 16px;
  }
  .totals-breakdown .totals-summary td {
    padding-top: 8px;
    font-weight: bold;
  }
  .totals-grand-box {
    flex-shrink: 0;
    background-color: #F2F2F2;
    padding: 8px 20px;
    text-align: right;
    min-width: 150px;
  }
  .totals-grand-label {
    font-weight: bold;
    font-size: 12px;
    letter-spacing: 0.02em;
  }
  .totals-grand-amount {
    font-weight: bold;
    font-size: 14px;
    margin-top: 4px;
  }
  .page-legal {
    text-align: center;
    font-size: 10px;
    background: #fff;
    padding-top: 8px;
  }
  .obra-line {
    margin-top: 10px;
    margin-bottom: 4px;
    font-size: 12px;
    font-weight: bold;
  }
  .observaciones {
    margin-top: 16px;
    font-size: 12px;
  }
`;

export function buildDocumentStyles(options = {}) {
  const landscape = options.orientation === 'landscape';
  const pageSize = landscape ? 'A4 landscape' : 'A4';
  const pageWidth = landscape ? '297mm' : '210mm';
  const pageHeight = landscape ? '210mm' : '297mm';
  const pageHeightSafetyMm = ((PAGE_SAFETY_PX / 96) * 25.4).toFixed(2);
  const mt = options.margin_top || '30px';
  const mr = options.margin_right || '40px';
  const mb = options.margin_bottom || '52px';
  const ml = options.margin_left || '40px';

  return `
    @page {
      size: ${pageSize};
      margin: 0;
    }
    ${FACTURA_STYLES}
    .page {
      width: ${pageWidth};
      height: calc(${pageHeight} - ${pageHeightSafetyMm}mm);
      padding: ${mt} ${mr} ${mb} ${ml};
    }
  `;
}
