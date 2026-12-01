import mongoose from 'mongoose';

export const ORIGENES_FONDOS = [
  'Ahorros personales',
  'Salario u honorarios profesionales',
  'Ganancias comerciales / empresariales',
  'Venta de bienes o inmuebles',
  'Herencia o donación'
];

export const CAPITALES_ESTIMADOS = [
  'Menos de $500 USD',
  '$500 a $2,000 USD',
  '$2,000 a $10,000 USD',
  'Más de $10,000 USD'
];

export const EXPERIENCIAS_INVERSION = [
  'Principiante',
  'Intermedio',
  'Avanzado'
];

export const TOLERANCIAS_RIESGO = [
  'Conservador',
  'Moderado',
  'Arriesgado'
];

export const HORIZONTES_INVERSION = [
  'Corto plazo (3 a 6 meses)',
  'Mediano plazo (6 a 12 meses)',
  'Largo plazo (Más de 1 año)'
];

export const OBJETIVOS_INVERSION = [
  'Proteger mis ahorros / Preservar capital',
  'Generar ingresos pasivos mensuales',
  'Hacer crecer mi patrimonio a futuro'
];

const direccionSchema = new mongoose.Schema({
  estado: { type: String, required: true, trim: true },
  ciudad: { type: String, required: true, trim: true },
  municipio: { type: String, required: true, trim: true },
  parroquia: { type: String, required: true, trim: true },
  direccion_detallada: { type: String, required: true, trim: true },
  punto_referencia: { type: String, trim: true, default: '' }
}, { _id: false });

const datosInversionistaSchema = new mongoose.Schema({
  origen_fondos: {
    type: String,
    required: true,
    enum: ORIGENES_FONDOS
  },
  capital_estimado: {
    type: String,
    required: true,
    enum: CAPITALES_ESTIMADOS
  },
  es_pep: {
    type: Boolean,
    required: true,
    default: false
  },
  experiencia: {
    type: String,
    required: true,
    enum: EXPERIENCIAS_INVERSION
  },
  tolerancia_riesgo: {
    type: String,
    required: true,
    enum: TOLERANCIAS_RIESGO
  },
  nivel_riesgo_recomendado: {
    type: String,
    enum: ['Bajo', 'Medio', 'Alto'],
    default: 'Medio'
  },
  horizonte_inversion: {
    type: String,
    required: true,
    enum: HORIZONTES_INVERSION
  },
  objetivo_principal: {
    type: String,
    required: true,
    enum: OBJETIVOS_INVERSION
  },
  declaracion_origen_licito: {
    type: Boolean,
    required: true
  },
  fecha_declaracion: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const perfilSchema = new mongoose.Schema({
  usuario: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  tipo_documento: {
    type: String,
    required: true,
    enum: ['V', 'E', 'J', 'P'],
    default: 'V',
    trim: true
  },
  cedula: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  rif: {
    type: String,
    trim: true,
    uppercase: true,
    default: ''
  },
  archivo_documento: {
    type: String,
    required: function () {
      return ['cliente', 'inversionista'].includes(this.tipo_usuario);
    },
    trim: true,
    default: ''
  },
  nombres: {
    type: String,
    required: true,
    trim: true
  },
  apellidos: {
    type: String,
    required: true,
    trim: true
  },
  nombre_completo: {
    type: String,
    required: true,
    trim: true
  },
  fecha_nacimiento: {
    type: String,
    required: function () {
      return ['cliente', 'inversionista'].includes(this.tipo_usuario);
    },
    trim: true,
    default: ''
  },
  genero: {
    type: String,
    required: function () {
      return ['cliente', 'inversionista'].includes(this.tipo_usuario);
    },
    enum: ['Hombre', 'Mujer', '']
  },
  direccion: {
    type: direccionSchema,
    required: function () {
      return ['cliente', 'inversionista'].includes(this.tipo_usuario);
    }
  },
  ocupacion: {
    type: String,
    required: function () {
      return ['cliente', 'inversionista'].includes(this.tipo_usuario);
    },
    enum: ['Empleado', 'Independiente', 'Comerciante', 'Estudiante', 'Jubilado', 'Otro', 'Staff Interno']
  },
  rango_ingresos: {
    type: String,
    required: function () {
      return this.tipo_usuario === 'cliente';
    },
    enum: ['Menos de $150', '$150 - $400', '$400 - $800', '$800 - $1,500', 'Más de $1,500']
  },
  datos_inversionista: {
    type: datosInversionistaSchema,
    required: function () {
      return this.tipo_usuario === 'inversionista';
    }
  },
  operadora: {
    type: String,
    required: true,
    enum: ['0412', '0414', '0424', '0416', '0426']
  },
  numero_telefono: {
    type: String,
    required: true,
    trim: true,
    match: /^\d{7}$/
  },
  correo_electronico: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  tipo_usuario: {
    type: String,
    enum: ['cliente', 'inversionista', 'comercio', 'analista', 'admin'],
    default: 'cliente'
  },
  estado_documentacion: {
    type: String,
    enum: ['Pendiente', 'Verificada', 'Rechazada'],
    default: 'Pendiente'
  }
}, {
  collection: 'perfiles',
  timestamps: false
});

export const Perfil = mongoose.model('Perfil', perfilSchema);
