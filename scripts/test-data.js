/**
 * Prueba local con JSON (modo document_type + data).
 *
 * Uso:
 *   npm run test:data -- fixtures/factura-pocas.json
 *   npm run test:data -- fixtures/factura-muchas.json salida.pdf
 */
import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';

const jsonPath = process.argv[2];
const outputPath = process.argv[3] || 'salida-data.pdf';

const baseUrl = process.env.PDF_SERVICE_URL || 'http://localhost:3000';
const token = process.env.PDF_SERVICE_TOKEN || 'token-secreto-compartido';

if (!jsonPath) {
  console.error('Uso: npm run test:data -- <archivo.json> [salida.pdf]');
  process.exit(1);
}

const payload = JSON.parse(readFileSync(resolve(jsonPath), 'utf8'));

console.log(
  `Enviando ${jsonPath} (${payload.document_type}, ${payload.data?.lineas?.length ?? 0} líneas) ...`,
);

const response = await fetch(`${baseUrl}/api/v1/generate`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    Accept: 'application/pdf',
  },
  body: JSON.stringify(payload),
});

if (!response.ok) {
  const text = await response.text();
  console.error(`Error ${response.status}:`, text);
  process.exit(1);
}

console.log('Cabeceras del servicio:');
for (const key of ['x-pdf-build', 'x-pdf-code-tag', 'x-pdf-mode', 'x-pdf-pid']) {
  const value = response.headers.get(key);
  if (value) {
    console.log(`  ${key}: ${value}`);
  }
}

const pdf = Buffer.from(await response.arrayBuffer());
writeFileSync(resolve(outputPath), pdf);

console.log(`PDF guardado en: ${resolve(outputPath)} (${pdf.length} bytes)`);
