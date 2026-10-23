import 'dotenv/config';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { createAuthMiddleware } from './auth.js';
import { createConcurrencyLimiter } from './concurrency.js';
import { composeDocument, isSupportedDocumentType } from './documents/registry.js';
import { renderPdf, closeBrowser } from './pdfRenderer.js';

const PORT = parseInt(process.env.PORT || '3000', 10);
const TOKEN = process.env.PDF_SERVICE_TOKEN || '';
const MAX_PAYLOAD_SIZE = parseInt(process.env.MAX_HTML_SIZE || String(5 * 1024 * 1024), 10);
const REQUEST_TIMEOUT = parseInt(process.env.PDF_SERVICE_TIMEOUT || '60', 10) * 1000;
const MAX_CONCURRENT = parseInt(process.env.MAX_CONCURRENT || '5', 10);
const RATE_LIMIT = parseInt(process.env.RATE_LIMIT || '60', 10);
const VERSION = '1.1.6';
const BUILD_ID = '2026-10-23-blank-pages-fix';
/** Cambia al tocar lógica de negocio (prepare, estilos, etc.) para verificar despliegue real */
const CODE_TAG = 'blank-pages-fix-v1';

const app = express();
const limitConcurrency = createConcurrencyLimiter(MAX_CONCURRENT);

app.disable('x-powered-by');
app.use(express.json({ limit: MAX_PAYLOAD_SIZE }));

app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'HTML exceeds maximum allowed size' });
  }
  next(err);
});

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: RATE_LIMIT,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests' },
});

app.use('/api/v1', limiter);

app.get('/api/v1/health', (_req, res) => {
  res.json({
    status: 'ok',
    version: VERSION,
    build: BUILD_ID,
    code_tag: CODE_TAG,
    pid: process.pid,
    engine: 'chromium',
    modes: ['html', 'data'],
    document_types: ['factura'],
  });
});

const auth = createAuthMiddleware(TOKEN);

function extractLogMeta(body) {
  const { meta, document_type } = body ?? {};
  const base = meta && typeof meta === 'object'
    ? {
        template: meta.template,
        document_type: document_type || meta.document_type,
        document_id: meta.document_id,
        reference: meta.reference,
      }
    : {};

  if (document_type && !base.document_type) {
    base.document_type = document_type;
  }

  return base;
}

async function generateFromRequest(body) {
  const { html, document_type, data, options } = body ?? {};

  if (document_type && data) {
    if (!isSupportedDocumentType(document_type)) {
      const error = new Error(`Unsupported document_type: ${document_type}`);
      error.statusCode = 422;
      error.errors = { document_type: [`Unsupported document_type: ${document_type}`] };
      throw error;
    }

    const composedHtml = await composeDocument(document_type, data, options || {});
    const pdfBuffer = await renderPdf(composedHtml, options || {}, REQUEST_TIMEOUT);
    return { pdfBuffer, mode: 'data' };
  }

  if (html && typeof html === 'string' && html.trim() !== '') {
    const htmlBytes = Buffer.byteLength(html, 'utf8');
    if (htmlBytes > MAX_PAYLOAD_SIZE) {
      const error = new Error('Payload too large');
      error.statusCode = 413;
      throw error;
    }

    const pdfBuffer = await renderPdf(html, options || {}, REQUEST_TIMEOUT);
    return { pdfBuffer, mode: 'html' };
  }

  const error = new Error('Validation failed');
  error.statusCode = 422;
  error.errors = {
    html: ['Provide html or document_type + data.'],
    document_type: ['Provide document_type + data or html.'],
    data: ['Provide document_type + data or html.'],
  };
  throw error;
}

app.post('/api/v1/generate', auth, async (req, res) => {
  const logMeta = extractLogMeta(req.body);
  const start = Date.now();

  try {
    const { pdfBuffer, mode } = await limitConcurrency(() =>
      generateFromRequest(req.body),
    );

    const elapsed = Date.now() - start;
    console.log(
      `[generate] OK ${elapsed}ms mode=${mode}`,
      JSON.stringify({ ...logMeta, size: pdfBuffer.length }),
    );

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Length': pdfBuffer.length,
      'X-PDF-Build': BUILD_ID,
      'X-PDF-Code-Tag': CODE_TAG,
      'X-PDF-Mode': mode,
      'X-PDF-PID': String(process.pid),
    });
    res.send(pdfBuffer);
  } catch (error) {
    const elapsed = Date.now() - start;
    console.error(
      `[generate] FAIL ${elapsed}ms`,
      JSON.stringify(logMeta),
      error.message,
    );

    if (error.statusCode === 422) {
      return res.status(422).json({
        message: error.message || 'Validation failed',
        errors: error.errors || {},
      });
    }

    if (error.statusCode === 413) {
      return res.status(413).json({ message: 'HTML exceeds maximum allowed size' });
    }

    res.status(500).json({
      message: 'PDF generation failed',
      detail: error.message,
    });
  }
});

if (!TOKEN) {
  console.warn('WARNING: PDF_SERVICE_TOKEN no está configurado. Todas las peticiones devolverán 401.');
}

const server = app.listen(PORT, () => {
  console.log(`Servicio PDF escuchando en puerto ${PORT} (build: ${BUILD_ID})`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Puerto ${PORT} en uso. Mata el proceso anterior:`);
    console.error(`  netstat -ano | findstr :${PORT}`);
    console.error('  taskkill /PID <pid> /F');
    process.exit(1);
  }
  throw error;
});

async function shutdown() {
  console.log('Cerrando servicio...');
  server.close();
  await closeBrowser();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
