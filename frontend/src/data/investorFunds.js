// Catálogo estructurado de fondos compatibles con la colección tipos_inversionista / tipos_inversiones

export const INVESTOR_FUNDS = [
  {
    codigo: 'TIP-INV-01',
    nombre: 'Fondo Conservador USD',
    moneda: 'USD',
    rendimientoAnual: 8.5,
    plazoMinimoDias: 90,
    plazoMinimoLabel: '3 meses (90 días)',
    montoMinimo: 500,
    nivelRiesgo: 'Bajo',
    toleranciaMatch: 'Conservador',
    frecuenciaPago: 'Mensual',
    liquidez: 'Alta (rescate programado cada 30 días)',
    descripcion: 'Inversión de bajo riesgo orientada a preservar capital y generar rendimientos estables en dólares.',
    estrategia: 'Cartera respaldada por cartera de microcréditos comerciales AAA de corto plazo y reservas líquidas.'
  },
  {
    codigo: 'TIP-INV-02',
    nombre: 'Fondo Renta Fija Mixta',
    moneda: 'USD',
    rendimientoAnual: 12.0,
    plazoMinimoDias: 180,
    plazoMinimoLabel: '6 meses (180 días)',
    montoMinimo: 1000,
    nivelRiesgo: 'Medio',
    toleranciaMatch: 'Moderado',
    frecuenciaPago: 'Mensual',
    liquidez: 'Media (ventanas trimestrales)',
    descripcion: 'Equilibrio óptimo entre seguridad operativa y rentabilidad periódica para horizontes medianos.',
    estrategia: 'Diversificación 60% financiamiento personal garantizado y 40% líneas comerciales corporativas.'
  },
  {
    codigo: 'TIP-INV-03',
    nombre: 'Fondo Liquidez Exprés',
    moneda: 'USD',
    rendimientoAnual: 6.8,
    plazoMinimoDias: 30,
    plazoMinimoLabel: '1 mes (30 días)',
    montoMinimo: 250,
    nivelRiesgo: 'Bajo',
    toleranciaMatch: 'Conservador',
    frecuenciaPago: 'Al vencimiento',
    liquidez: 'Inmediata al cierre del ciclo mensual',
    descripcion: 'Ideal para rentabilizar capital disponible a corto plazo manteniendo flexibilidad de retiro.',
    estrategia: 'Operaciones rotativas de alta rotación en Banca Personas con respaldo de tesorería.'
  },
  {
    codigo: 'TIP-INV-04',
    nombre: 'Fondo Crecimiento Plus',
    moneda: 'USD',
    rendimientoAnual: 16.5,
    plazoMinimoDias: 360,
    plazoMinimoLabel: '12 meses (360 días)',
    montoMinimo: 2500,
    nivelRiesgo: 'Alto',
    toleranciaMatch: 'Arriesgado',
    frecuenciaPago: 'Mensual / Compuesto',
    liquidez: 'Estructurada al plazo (12 meses)',
    descripcion: 'Diseñado para inversionistas que buscan maximizar el crecimiento patrimonial a mediano y largo plazo.',
    estrategia: 'Financiamiento de línea productiva, tecnología y expansión de comercios aliados Astro Bank.'
  }
];

export const INITIAL_INVESTOR_PORTFOLIO = [
  {
    id: 'INV-2026-001',
    codigoFondo: 'TIP-INV-02',
    nombreFondo: 'Fondo Renta Fija Mixta',
    nivelRiesgo: 'Medio',
    capitalInvertido: 2500.0,
    tasaAnual: 12.0,
    plazoMeses: 6,
    fechaInicio: '05/09/2026',
    fechaVencimiento: '05/03/2027',
    proximoPagoFecha: '05/12/2026',
    proximoPagoMonto: 25.0,
    gananciaAcumulada: 75.0,
    progresoPct: 50,
    diasTranscurridos: 90,
    diasTotales: 180,
    estado: 'Activa'
  },
  {
    id: 'INV-2026-002',
    codigoFondo: 'TIP-INV-01',
    nombreFondo: 'Fondo Conservador USD',
    nivelRiesgo: 'Bajo',
    capitalInvertido: 1500.0,
    tasaAnual: 8.5,
    plazoMeses: 3,
    fechaInicio: '15/10/2026',
    fechaVencimiento: '15/01/2027',
    proximoPagoFecha: '15/12/2026',
    proximoPagoMonto: 10.63,
    gananciaAcumulada: 15.95,
    progresoPct: 52,
    diasTranscurridos: 47,
    diasTotales: 90,
    estado: 'Activa'
  },
  {
    id: 'INV-2026-003',
    codigoFondo: 'TIP-INV-03',
    nombreFondo: 'Fondo Liquidez Exprés',
    nivelRiesgo: 'Bajo',
    capitalInvertido: 700.0,
    tasaAnual: 6.8,
    plazoMeses: 1,
    fechaInicio: '01/10/2026',
    fechaVencimiento: '01/11/2026',
    proximoPagoFecha: '-',
    proximoPagoMonto: 0,
    gananciaAcumulada: 3.97,
    progresoPct: 100,
    diasTranscurridos: 30,
    diasTotales: 30,
    estado: 'Finalizada'
  }
];

export const INITIAL_INVESTOR_MOVEMENTS = [
  {
    id: 'MOV-INV-004',
    fecha: '25/11/2026',
    hora: '10:15 AM',
    tipo: 'Rendimiento',
    concepto: 'Abono mensual — Fondo Renta Fija Mixta',
    monto: 25.0,
    flujo: 'ingreso',
    estado: 'Acreditado'
  },
  {
    id: 'MOV-INV-003',
    fecha: '15/11/2026',
    hora: '09:00 AM',
    tipo: 'Rendimiento',
    concepto: 'Abono mensual — Fondo Conservador USD',
    monto: 10.63,
    flujo: 'ingreso',
    estado: 'Acreditado'
  },
  {
    id: 'MOV-INV-002',
    fecha: '15/10/2026',
    hora: '03:40 PM',
    tipo: 'Inversión',
    concepto: 'Colocación en Fondo Conservador USD (TIP-INV-01)',
    monto: 1500.0,
    flujo: 'egreso',
    estado: 'Ejecutado'
  },
  {
    id: 'MOV-INV-001',
    fecha: '10/10/2026',
    hora: '11:20 AM',
    tipo: 'Depósito',
    concepto: 'Recarga de Billetera Inversionista (Ref. 9028172)',
    monto: 3000.0,
    flujo: 'ingreso',
    estado: 'Acreditado'
  }
];

export const INITIAL_YIELD_SCHEDULE = [
  {
    id: 'PAY-01',
    fecha: '05/12/2026',
    fondo: 'Fondo Renta Fija Mixta (TIP-INV-02)',
    inversionId: 'INV-2026-001',
    monto: 25.0,
    estado: 'Próximo pago'
  },
  {
    id: 'PAY-02',
    fecha: '15/12/2026',
    fondo: 'Fondo Conservador USD (TIP-INV-01)',
    inversionId: 'INV-2026-002',
    monto: 10.63,
    estado: 'Programado'
  },
  {
    id: 'PAY-03',
    fecha: '05/01/2027',
    fondo: 'Fondo Renta Fija Mixta (TIP-INV-02)',
    inversionId: 'INV-2026-001',
    monto: 25.0,
    estado: 'Programado'
  }
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'NOTIF-1',
    titulo: 'Rendimiento próximo a acreditarse',
    mensaje: 'El 05/12/2026 recibirás $25,00 USD de tu Fondo Renta Fija Mixta.',
    tiempo: 'Hace 2 horas',
    leida: false
  },
  {
    id: 'NOTIF-2',
    titulo: 'Fondo recomendado disponible',
    mensaje: 'Fondo Renta Fija Mixta (12.0% anual) coincide con tu perfil de riesgo.',
    tiempo: 'Ayer',
    leida: false
  },
  {
    id: 'NOTIF-3',
    titulo: 'Estado de cuenta mensual listo',
    mensaje: 'Ya puedes descargar tu resumen de portafolio de noviembre 2026.',
    tiempo: 'Hace 3 días',
    leida: true
  }
];
