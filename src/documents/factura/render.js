import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import Handlebars from 'handlebars';
import { buildDocumentStyles } from './styles.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

function loadTemplate(name) {
  return Handlebars.compile(readFileSync(join(__dirname, 'templates', name), 'utf8'));
}

Handlebars.registerHelper('eq', (a, b) => a === b);

const templates = {
  header: loadTemplate('header.hbs'),
  parties: loadTemplate('parties.hbs'),
  lineasHead: loadTemplate('lineas-head.hbs'),
  lineaRow: loadTemplate('linea-row.hbs'),
  totals: loadTemplate('totals.hbs'),
  legal: loadTemplate('legal.hbs'),
  page: loadTemplate('page.hbs'),
  document: loadTemplate('document.hbs'),
};

export function renderHeader(data) {
  return templates.header(data);
}

export function renderParties(data) {
  return templates.parties(data);
}

export function renderLineasHead() {
  return templates.lineasHead({});
}

export function renderLineaRow(linea) {
  return templates.lineaRow(linea);
}

export function renderTotals(data) {
  return templates.totals(data);
}

export function renderLegal(data) {
  return templates.legal(data);
}

function shouldShowParties(data) {
  if (data.layout?.repetir_cabecera_en_todas_las_paginas === false) {
    return Boolean(data.isFirst);
  }
  return true;
}

export function renderPage(pageData) {
  const lineasHtml = pageData.lineas.map((l) => renderLineaRow(l)).join('');
  return templates.page({
    ...pageData,
    lineasHtml,
    headerHtml: renderHeader(pageData),
    partiesHtml: shouldShowParties(pageData) ? renderParties(pageData) : '',
    lineasHeadHtml: renderLineasHead(),
    totalsHtml: pageData.isLast ? renderTotals(pageData) : '',
    legalHtml: renderLegal(pageData),
  });
}

export function renderDocument(prepared, pages, options = {}) {
  const pagesHtml = pages.map((page) => renderPage({
    ...prepared,
    ...page,
  })).join('');

  return templates.document({
    styles: buildDocumentStyles(options),
    pagesHtml,
  });
}

export function buildMeasureBody(prepared, contentWidthPx) {
  const lineasRows = prepared.lineas.map((l) => renderLineaRow(l)).join('');

  return `<div class="measure-root" style="width:${contentWidthPx}px">
    <div data-measure="header">${renderHeader(prepared)}</div>
    <div data-measure="parties">${renderParties(prepared)}</div>
    <table class="table-bordered lineas-factura" data-measure="lineas-table">
      ${renderLineasHead()}
      <tbody>${lineasRows}</tbody>
    </table>
    <div data-measure="totals">${renderTotals(prepared)}</div>
    <div data-measure="legal">${renderLegal(prepared)}</div>
  </div>`;
}

export { buildDocumentStyles };
