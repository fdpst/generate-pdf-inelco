import { composeFactura } from './factura/compose.js';

const composers = {
  factura: composeFactura,
};

export function isSupportedDocumentType(documentType) {
  return Object.hasOwn(composers, documentType);
}

export async function composeDocument(documentType, data, options) {
  const composer = composers[documentType];
  if (!composer) {
    const error = new Error(`Unsupported document_type: ${documentType}`);
    error.statusCode = 422;
    throw error;
  }

  return composer(data, options);
}
