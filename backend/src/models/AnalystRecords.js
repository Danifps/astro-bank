import mongoose from 'mongoose';

const solicitudEvaluacionSchema = new mongoose.Schema({
  solicitudId: { type: String, required: true, unique: true, trim: true },
  solicitanteNombre: { type: String, required: true, trim: true },
  solicitanteCedula: { type: String, required: true, trim: true },
  actividad: { type: String, required: true, trim: true },
  antiguedadNegocio: { type: String, required: true, trim: true },
  ingresosDeclarados: { type: Number, required: true },
  referencias: { type: [String], default: [] },
  documentosAdjuntos: { type: [String], default: [] },
  monto: { type: Number, required: true },
  moneda: { type: String, enum: ['USD', 'Bs'], default: 'Bs' },
  plazoMeses: { type: Number, required: true },
  destino: { type: String, required: true, trim: true },
  cuotaEstimada: { type: Number, required: true },
  tasaSugerida: { type: Number, required: true },
  puntajeScoring: { type: Number, required: true, min: 0, max: 100 },
  desgloseScoring: {
    ingresos: { type: Number, default: 0 },
    antiguedad: { type: Number, default: 0 },
    historialInterno: { type: Number, default: 0 },
    cuotaIngreso: { type: Number, default: 0 },
    referencias: { type: Number, default: 0 }
  },
  historialInterno: { type: String, default: 'Sin historial previo' },
  alertas: { type: [String], default: [] },
  fechaEnvio: { type: Date, required: true },
  estado: {
    type: String,
    enum: ['En revisión', 'Aprobado', 'Aprobado con ajustes', 'Rechazado', 'Información solicitada'],
    default: 'En revisión'
  },
  asignadoA: { type: String, default: null },
  asignadoEn: { type: Date, default: null }
}, {
  collection: 'solicitudes_evaluacion',
  timestamps: false
});

const decisionAnalistaSchema = new mongoose.Schema({
  decisionId: { type: String, required: true, unique: true, trim: true },
  solicitudId: { type: String, required: true, trim: true },
  solicitanteNombre: { type: String, required: true, trim: true },
  analistaUsuario: { type: String, required: true, trim: true },
  tipoDecision: {
    type: String,
    enum: ['Aprobar', 'Aprobar con ajustes', 'Rechazar', 'Solicitar más información'],
    required: true
  },
  montoAprobado: { type: Number, default: null },
  moneda: { type: String, enum: ['USD', 'Bs'], default: 'Bs' },
  plazoAprobado: { type: Number, default: null },
  tasaAplicada: { type: Number, default: null },
  motivo: { type: String, default: '' },
  notas: { type: String, default: '' },
  esCorreccionDe: { type: String, default: null },
  fechaDecision: { type: Date, default: Date.now }
}, {
  collection: 'decisiones_analista',
  timestamps: false
});

const creditoCarteraSchema = new mongoose.Schema({
  creditoId: { type: String, required: true, unique: true, trim: true },
  clienteNombre: { type: String, required: true, trim: true },
  clienteCedula: { type: String, required: true, trim: true },
  telefonoContacto: { type: String, default: '' },
  tipo: { type: String, required: true, trim: true },
  moneda: { type: String, enum: ['USD', 'Bs'], default: 'Bs' },
  montoOriginal: { type: Number, required: true },
  saldoPendiente: { type: Number, required: true },
  proximaCuotaMonto: { type: Number, required: true },
  proximaCuotaFecha: { type: String, required: true },
  cuotasPagadas: { type: Number, default: 0 },
  cuotasTotales: { type: Number, required: true },
  estado: { type: String, enum: ['Al día', 'En mora', 'Castigado', 'Reestructurado', 'Cerrado'], default: 'Al día' },
  diasAtraso: { type: Number, default: 0 },
  montoVencido: { type: Number, default: 0 },
  interesMoratorio: { type: Number, default: 0 },
  observacionAdmin: { type: String, default: '' }
}, {
  collection: 'cartera_creditos',
  timestamps: false
});

const gestionCobranzaSchema = new mongoose.Schema({
  gestionId: { type: String, required: true, unique: true, trim: true },
  creditoId: { type: String, required: true, trim: true },
  analistaUsuario: { type: String, required: true, trim: true },
  canal: { type: String, enum: ['Llamada telefónica', 'Mensaje SMS / WhatsApp', 'Correo electrónico'], required: true },
  resultado: {
    type: String,
    enum: ['Contactado con promesa', 'Sin respuesta', 'Solicita prórroga', 'Contacto indirecto', 'Número no disponible'],
    required: true
  },
  promesaFecha: { type: String, default: '' },
  promesaMonto: { type: Number, default: null },
  notas: { type: String, required: true, trim: true },
  fechaGestion: { type: Date, default: Date.now }
}, {
  collection: 'gestiones_cobranza',
  timestamps: false
});

export const SolicitudEvaluacion = mongoose.model('SolicitudEvaluacion', solicitudEvaluacionSchema);
export const DecisionAnalista = mongoose.model('DecisionAnalista', decisionAnalistaSchema);
export const CreditoCartera = mongoose.model('CreditoCartera', creditoCarteraSchema);
export const GestionCobranza = mongoose.model('GestionCobranza', gestionCobranzaSchema);
