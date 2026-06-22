const LOGO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCwAA8A/9k=';

const empresa = {
  nombre: 'ELECTROTECNIA INELCO, S.L.',
  cif: 'B54830138',
  direccion: 'Polígono Industrial Carrús C/ Monovar 58 Nave A5',
  ciudad: 'Elche',
  cp: '03206',
  provincia: 'Alicante',
  telefono: '636475346',
  email: 'administracion@inelcoelectrotecnia.com',
  web: 'www.inelcoelectrotecnia.com',
  pie_legal: 'ELECTROTECNIA INELCO, S.L. Inscrita en el Registro Mercantil de Alicante, Tomo 3823, Folio 74, Hoja Nº A-142857, inscripción 1ª.',
};

const cliente = {
  razon_social: 'PROMOANTILLA 222 SL',
  nombre_comercial: 'PROMOANTILLA 222',
  cif: 'B53671731',
  direccion: 'c/ Angel 2',
  ciudad: 'Elche',
  codigo_postal: '03201',
  provincia: 'Alicante',
};

export const facturaPocas = {
  document_type: 'factura',
  options: {
    paper: 'A4',
    orientation: 'portrait',
    margin_top: '30px',
    margin_right: '40px',
    margin_bottom: '52px',
    margin_left: '40px',
  },
  meta: {
    document_id: 42,
    reference: 'F 12',
  },
  data: {
    titulo: 'Factura',
    es_nota_credito: false,
    cabecera: {
      numero: 'F 12',
      serie: 'F',
      fecha: '2026-05-27',
      fecha_formateada: '27/05/2026',
      logo_base64: LOGO,
    },
    empresa,
    cliente,
    obra: null,
    lineas: [
      {
        descripcion: 'Mano de obra instalación',
        precio: 450.0,
        cantidad: 8,
        dcto: 0,
        subtotal: 3600.0,
        total: 3600.0,
      },
    ],
    totales: {
      modo: 'iva_unico',
      base_imponible: 3600.0,
      porcentaje_iva: 21,
      total_iva: 756.0,
      total_con_iva: 4356.0,
      moneda: 'EUR',
      ivas_agrupados: [],
    },
    observaciones: null,
    layout: {
      repetir_cabecera_en_todas_las_paginas: true,
      repetir_pie_legal_en_todas_las_paginas: true,
      totales_solo_ultima_pagina: true,
      totales_posicion: 'inferior',
    },
  },
};

const descripcionesLargas = [
  'CERTIFICACIÓN JUNIO, RESIDENCIAL 61 VIVIENDAS CON GARAJES Y TRASTEROS',
  'Sector E15 C/Antonio Bueno Vallejo, 11 con C/Pintor de Juanes, 16, Elche',
  '5. BANDEJA VARILLA ZINCADA 200X100',
  'Instalación de bandeja metálica de varilla zincada de 200x100, según memoria adjunta y planos. Totalmente instalado según normativa vigente y en correcto funcionamiento.',
  '9. BANDEJA VARILLA ZINCADA 150X60',
  '48. INFRAESTRUCTURA - Instalación infraestructura según memoria adjunta y planos.',
  '36. PUNTO DE LUZ LED - Instalación punto de pantalla led 1.20cm 440 lúmenes, bajo tubo rígido.',
  '37. PUNTO DE LUZ EMERGENCIA - Instalación punto de emergencia estanca de 300 lúmenes.',
  '42. BANDEJA PERFORADA PVC CON TAPA 300X60',
  '16. TUBO CORRUGADO DOBLE CAPA PVC 40mm - Instalación según memoria y planos.',
  'Certificación anterior N/Fact. B4-B13-B32-B48',
];

function buildLineas(count) {
  const lineas = [];
  for (let i = 0; i < count; i++) {
    const desc = descripcionesLargas[i % descripcionesLargas.length];
    const precio = Math.round((Math.random() * 5000 + 10) * 100) / 100;
    const cantidad = i % 7 === 0 ? -1 : Math.floor(Math.random() * 80) + 1;
    const total = Math.round(precio * cantidad * 100) / 100;
    lineas.push({
      descripcion: `${i + 1}. ${desc}`,
      precio,
      cantidad,
      dcto: 0,
      subtotal: total,
      total,
    });
  }
  return lineas;
}

export const facturaMuchas = {
  document_type: 'factura',
  options: facturaPocas.options,
  meta: {
    document_id: 103,
    reference: 'B 58',
    generated_at: '2026-06-12T10:30:00+02:00',
  },
  data: {
    titulo: 'Factura',
    es_nota_credito: false,
    cabecera: {
      numero: 'B 58',
      serie: 'B',
      fecha: '2026-06-12',
      fecha_formateada: '12/06/2026',
      logo_base64: LOGO,
    },
    empresa,
    cliente,
    obra: {
      nro_orden: 'PS4001',
      nombre: '61 viviendas Elche',
    },
    lineas: buildLineas(32),
    totales: {
      modo: 'desglose_iva',
      base_imponible: 24662.04,
      total_iva: 5179.03,
      total_con_iva: 29841.07,
      moneda: 'EUR',
      ivas_agrupados: [
        { porcentaje: 10, base_imponible: 5000.0, total_iva: 500.0 },
        { porcentaje: 21, base_imponible: 19662.04, total_iva: 4129.03 },
      ],
    },
    observaciones: 'Transferencia | ES2800813138210001112019',
    layout: {
      repetir_cabecera_en_todas_las_paginas: true,
      repetir_pie_legal_en_todas_las_paginas: true,
      totales_solo_ultima_pagina: true,
      totales_posicion: 'inferior',
      zona_reservada_pie_legal_mm: 18,
      zona_reservada_cabecera_mm: 45,
    },
  },
};

export const facturaNotaCredito = {
  document_type: 'factura',
  options: facturaPocas.options,
  meta: { document_id: 200, reference: 'NC 5' },
  data: {
    titulo: 'Nota de crédito',
    es_nota_credito: true,
    cabecera: {
      numero: 'NC 5',
      fecha_formateada: '01/06/2026',
      logo_base64: LOGO,
    },
    empresa,
    cliente,
    obra: null,
    lineas: [
      {
        descripcion: 'Abono por devolución material',
        precio: 1500,
        cantidad: -1,
        dcto: 0,
        subtotal: -1500,
        total: -1500,
      },
    ],
    totales: {
      modo: 'sin_iva',
      base_imponible: -1500.0,
      total_con_iva: -1500.0,
      moneda: 'EUR',
    },
    observaciones: null,
  },
};
