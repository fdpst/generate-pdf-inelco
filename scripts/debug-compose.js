import { readFileSync, writeFileSync } from 'fs';
import { composeFactura } from '../src/documents/factura/compose.js';

const payload = JSON.parse(readFileSync('fixtures/factura-muchas.json', 'utf8'));
const html = await composeFactura(payload.data, payload.options);
writeFileSync('debug.html', html);

const pageChunks = html.split('<div class="page"');
console.log('logical pages:', pageChunks.length - 1);
for (let i = 1; i < pageChunks.length; i++) {
  const chunk = pageChunks[i];
  const hasParties = chunk.includes('page-parties');
  const lineRows = (chunk.match(/<tbody>[\s\S]*?<\/tbody>/)?.[0].match(/<tr>/g) || []).length;
  console.log(`page ${i}: parties=${hasParties}, lineRows=${lineRows}`);
}
