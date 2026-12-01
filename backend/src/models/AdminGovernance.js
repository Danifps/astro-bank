import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  logId: { type: String, required: true, unique: true },
  usuario: { type: String, required: true },
  rol: { type: String, required: true },
  accion: { type: String, required: true },
  modulo: { type: String, required: true },
  detalle: { type: String, required: true },
  valorAnterior: { type: String, default: '' },
  valorNuevo: { type: String, default: '' },
  fecha: { type: Date, default: Date.now }
}, {
  collection: 'bitacora_auditoria',
  timestamps: false
});

const exchangeRateSchema = new mongoose.Schema({
  rateId: { type: String, required: true, unique: true },
  tasaVesUsd: { type: Number, required: true },
  registradoPor: { type: String, required: true },
  observacion: { type: String, default: '' },
  fecha: { type: Date, default: Date.now }
}, {
  collection: 'tasas_cambio',
  timestamps: false
});

const creditProductSchema = new mongoose.Schema({
  codigo: { type: String, required: true, unique: true },
  nombre: { type: String, required: true },
  moneda: { type: String, enum: ['USD', 'Bs'], required: true },
  montoMinimo: { type: Number, required: true },
  montoMaximo: { type: Number, required: true },
  plazosPermitidos: { type: [Number], default: [3, 6, 12] },
  tasaPuntajeAlto: { type: Number, required: true }, // >= 70
  tasaPuntajeMedio: { type: Number, required: true }, // 50-69
  tasaMoraAnual: { type: Number, required: true },
  activo: { type: Boolean, default: true }
}, {
  collection: 'productos_credito',
  timestamps: false
});

const fundPoolSchema = new mongoose.Schema({
  codigo: { type: String, required: true, unique: true },
  nombre: { type: String, required: true },
  moneda: { type: String, enum: ['USD', 'Bs'], required: true },
  capitalAportado: { type: Number, required: true },
  capitalColocado: { type: Number, required: true },
  cupoMaximo: { type: Number, required: true },
  montoMinimo: { type: Number, required: true },
  rendimientoOfrecido: { type: Number, required: true },
  morosidadPct: { type: Number, default: 0 },
  abierto: { type: Boolean, default: true }
}, {
  collection: 'gestion_fondos',
  timestamps: false
});

const withdrawalRequestSchema = new mongoose.Schema({
  retiroId: { type: String, required: true, unique: true },
  inversionistaUsuario: { type: String, required: true },
  inversionistaNombre: { type: String, required: true },
  moneda: { type: String, enum: ['USD', 'Bs'], default: 'USD' },
  monto: { type: Number, required: true },
  tipoRetiro: { type: String, enum: ['Rendimientos', 'Capital anticipado', 'Capital vencido'], default: 'Rendimientos' },
  cuentaDestino: { type: String, required: true },
  requiereAprobacionAdmin: { type: Boolean, default: true },
  estado: { type: String, enum: ['Solicitado', 'Aprobado', 'Pagado', 'Rechazado'], default: 'Solicitado' },
  observacionAdmin: { type: String, default: '' },
  fechaSolicitud: { type: Date, default: Date.now }
}, {
  collection: 'solicitudes_retiro',
  timestamps: false
});

const systemAlertSchema = new mongoose.Schema({
  alertaId: { type: String, required: true, unique: true },
  tipo: { type: String, required: true },
  gravedad: { type: String, enum: ['Crítica', 'Media', 'Informativa'], default: 'Media' },
  mensaje: { type: String, required: true },
  atendida: { type: Boolean, default: false },
  notaAtencion: { type: String, default: '' },
  atendidaPor: { type: String, default: '' },
  fecha: { type: Date, default: Date.now }
}, {
  collection: 'alertas_sistema',
  timestamps: false
});

const bankConfigSchema = new mongoose.Schema({
  configKey: { type: String, required: true, unique: true, default: 'global' },
  scoring: {
    pesoIngresos: { type: Number, default: 25 },
    pesoAntiguedad: { type: Number, default: 20 },
    pesoHistorial: { type: Number, default: 20 },
    pesoCuotaIngreso: { type: Number, default: 20 },
    pesoReferencias: { type: Number, default: 15 },
    umbralAprobacionDirecta: { type: Number, default: 70 },
    umbralRevisionMin: { type: Number, default: 50 },
    maxRelacionCuotaIngresoPct: { type: Number, default: 40 },
    version: { type: Number, default: 1 },
    actualizadoPor: { type: String, default: 'sistema' },
    actualizadoEn: { type: Date, default: Date.now }
  },
  sistema: {
    umbralMorosidadAlertaPct: { type: Number, default: 8.0 },
    fondosMinimosAlertaUsd: { type: Number, default: 5000 },
    diasMoraTempranaMax: { type: Number, default: 30 },
    diasMoraMediaMax: { type: Number, default: 90 },
    sesionExpiracionMin: { type: Number, default: 15 },
    maxIntentosLogin: { type: Number, default: 5 },
    montoRetiroAprobacionAdminUsd: { type: Number, default: 500 }
  }
}, {
  collection: 'configuracion_banco',
  timestamps: false
});

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export const ExchangeRate = mongoose.model('ExchangeRate', exchangeRateSchema);
export const CreditProduct = mongoose.model('CreditProduct', creditProductSchema);
export const FundPool = mongoose.model('FundPool', fundPoolSchema);
export const WithdrawalRequest = mongoose.model('WithdrawalRequest', withdrawalRequestSchema);
export const SystemAlert = mongoose.model('SystemAlert', systemAlertSchema);
export const BankConfig = mongoose.model('BankConfig', bankConfigSchema);
