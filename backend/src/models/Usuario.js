import mongoose from 'mongoose';

const usuarioSchema = new mongoose.Schema({
  usuario: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  cedula: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  contrasena: {
    type: String,
    required: true
  },
  rol: {
    type: String,
    enum: ['cliente', 'inversionista', 'comercio', 'analista', 'admin'],
    default: 'cliente'
  },
  estado_cuenta: {
    type: String,
    enum: ['activo', 'pendiente', 'bloqueado'],
    default: 'activo'
  },
  debe_cambiar_clave: {
    type: Boolean,
    default: false
  },
  expiracion_temporal: {
    type: Date,
    default: null
  },
  intentos_fallidos: {
    type: Number,
    default: 0
  },
  bloqueado_hasta: {
    type: Date,
    default: null
  },
  codigo_2fa_hash: {
    type: String,
    default: null
  },
  codigo_2fa_expira: {
    type: Date,
    default: null
  },
  intentos_2fa: {
    type: Number,
    default: 0
  },
  creado_por: {
    type: String,
    default: null
  },
  ultimo_acceso: {
    type: Date,
    default: null
  },
  fecha_registro: {
    type: Date,
    default: Date.now
  }
}, {
  collection: 'usuarios',
  timestamps: false
});

export const Usuario = mongoose.model('Usuario', usuarioSchema);
