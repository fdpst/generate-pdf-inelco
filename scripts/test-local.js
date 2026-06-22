/**
 * Prueba local: convierte un archivo .html en PDF.
 *
 * Uso:
 *   npm run test:html -- ruta/a/ejemplo.html
 *   npm run test:html -- ruta/a/ejemplo.html salida.pdf
 */
import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';

const htmlPath = process.argv[2];
const outputPath = process.argv[3] || 'salida.pdf';

const baseUrl = process.env.PDF_SERVICE_URL || 'http://localhost:3000';
const token = process.env.PDF_SERVICE_TOKEN || 'token-secreto-compartido';

if (!htmlPath) {
  console.error('Uso: npm run test:html -- <archivo.html> [salida.pdf]');
  process.exit(1);
}

const html = readFileSync(resolve(htmlPath), 'utf8');

const body = {
  html,
  options: {
    paper: 'A4',
    orientation: 'portrait',
    margin_top: '10mm',
    margin_right: '10mm',
    margin_bottom: '10mm',
    margin_left: '10mm',
  },
  meta: {
    template: 'local-test',
    document_type: 'factura',
    document_id: 0,
    reference: 'LOCAL-TEST',
  },
};

console.log(`Enviando ${htmlPath} (${Buffer.byteLength(html, 'utf8')} bytes) a ${baseUrl}/api/v1/generate ...`);

const response = await fetch(`${baseUrl}/api/v1/generate`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    Accept: 'application/pdf',
  },
  body: JSON.stringify(body),
});

if (!response.ok) {
  const text = await response.text();
  console.error(`Error ${response.status}:`, text);
  process.exit(1);
}

const pdf = Buffer.from(await response.arrayBuffer());
writeFileSync(resolve(outputPath), pdf);

console.log(`PDF guardado en: ${resolve(outputPath)} (${pdf.length} bytes)`);
