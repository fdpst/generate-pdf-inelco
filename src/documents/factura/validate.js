export function validateFactura(data) {
  const errors = {};

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: { data: ['The data field is required.'] } };
  }

  if (!data.cabecera?.numero) {
    errors['data.cabecera.numero'] = ['The cabecera.numero field is required.'];
  }
  if (!data.empresa?.nombre) {
    errors['data.empresa.nombre'] = ['The empresa.nombre field is required.'];
  }
  if (!data.cliente?.razon_social) {
    errors['data.cliente.razon_social'] = ['The cliente.razon_social field is required.'];
  }
  if (!Array.isArray(data.lineas) || data.lineas.length === 0) {
    errors['data.lineas'] = ['The lineas field must be a non-empty array.'];
  }
  if (!data.totales || typeof data.totales !== 'object') {
    errors['data.totales'] = ['The totales field is required.'];
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, errors: null };
}
