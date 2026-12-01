import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { BlacklistedAddress } from '../models/BlacklistedAddress.js';
import { Usuario } from '../models/Usuario.js';
import { Perfil } from '../models/Perfil.js';
import { SolicitudEvaluacion } from '../models/AnalystRecords.js';
import {
  recordAuditLog,
  getAdminDashboardData,
  editAnalystContact,
  resetAnalystPassword,
  getAnalystActivity,
  inspectUserDetail,
  toggleUserBlock,
  updateUserDocStatus,
  reassignSolicitud,
  getCreditoAmortizacionDetalle,
  applyCreditAdminAction,
  toggleFundStatus,
  updateWithdrawalStatus,
  createExchangeRate,
  saveCreditProduct,
  updateScoringParams,
  updateSystemParams,
  attendSystemAlert
} from '../controllers/adminGovernanceController.js';
import {
  logError,
  removeBlacklistedAddress,
  requireActiveSession,
  requireTrustedOrigin
} from '../middlewares/security.js';

const router = Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TEMP_PASSWORD_TTL_MS = 48 * 60 * 60 * 1000; // Invitación válida por 48 horas

/**
 * Genera una contraseña temporal aleatoria que cumple la política bancaria
 * (12 caracteres: mayúsculas, minúsculas, dígitos y símbolo especial).
 */
function generateTemporaryPassword() {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const special = '!@#$%*';
  const all = upper + lower + digits + special;

  const chars = [
    upper[crypto.randomInt(upper.length)],
    upper[crypto.randomInt(upper.length)],
    lower[crypto.randomInt(lower.length)],
    lower[crypto.randomInt(lower.length)],
    digits[crypto.randomInt(digits.length)],
    digits[crypto.randomInt(digits.length)],
    special[crypto.randomInt(special.length)]
  ];

  while (chars.length < 12) {
    chars.push(all[crypto.randomInt(all.length)]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

/**
 * Todas las rutas admin requieren sesión activa con rol 'admin'.
 */
function requireAdmin(req, res, next) {
  if (req.sessionUser?.rol !== 'admin') {
    return res.status(403).json({ ok: false, mensaje: 'Acceso restringido a administradores.' });
  }
  return next();
}

/**
 * GET /api/admin/analysts
 * Lista el personal de oficina (analistas y administradores) sin exponer contraseñas.
 */
router.get('/analysts', requireActiveSession, requireAdmin, async (_req, res) => {
  try {
    const staffUsers = await Usuario.find({ rol: { $in: ['analista', 'admin'] } })
      .select('usuario cedula rol estado_cuenta debe_cambiar_clave expiracion_temporal creado_por ultimo_acceso fecha_registro')
      .sort({ fecha_registro: -1 })
      .lean();

    const usernames = staffUsers.map((u) => u.usuario);
    const profiles = await Perfil.find({ usuario: { $in: usernames } })
      .select('usuario tipo_documento cedula nombre_completo correo_electronico operadora numero_telefono')
      .lean();
    const profileMap = new Map(profiles.map((p) => [p.usuario, p]));

    const personal = staffUsers.map((u) => {
      const p = profileMap.get(u.usuario);
      return {
        usuario: u.usuario,
        rol: u.rol,
        estadoCuenta: u.estado_cuenta || 'activo',
        debeCambiarClave: Boolean(u.debe_cambiar_clave),
        expiracionTemporal: u.expiracion_temporal || null,
        creadoPor: u.creado_por || 'script-semilla',
        ultimoAcceso: u.ultimo_acceso || null,
        fechaRegistro: u.fecha_registro,
        nombreCompleto: p?.nombre_completo || u.usuario,
        cedula: p ? `${p.tipo_documento}-${p.cedula}` : u.cedula,
        correo: p?.correo_electronico || `${u.usuario}@astrobank.com`,
        telefono: p ? `${p.operadora}-${p.numero_telefono}` : '-'
      };
    });

    return res.json({ ok: true, personal });
  } catch (err) {
    logError('GET /admin/analysts', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al consultar el personal interno.' });
  }
});

/**
 * POST /api/admin/analysts
 * Flujo por invitación: el admin crea un analista con nombre, cédula, correo y teléfono.
 * La cuenta inicia en estado 'pendiente' con contraseña temporal válida por 48h y cambio obligatorio.
 */
router.post('/analysts', requireTrustedOrigin, requireActiveSession, requireAdmin, async (req, res) => {
  let usuarioCreadoId = null;
  try {
    const {
      nombres,
      apellidos,
      tipo_documento = 'V',
      cedula,
      correo,
      operadora = '0412',
      numero_telefono
    } = req.body || {};

    if (
      typeof nombres !== 'string' ||
      typeof apellidos !== 'string' ||
      typeof cedula !== 'string' ||
      typeof correo !== 'string' ||
      typeof numero_telefono !== 'string' ||
      !nombres.trim() ||
      !apellidos.trim()
    ) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Completa nombre, apellido, cédula, correo y teléfono del analista.'
      });
    }

    const cleanCedula = cedula.replace(/\D/g, '');
    const cleanPhone = numero_telefono.replace(/\D/g, '');
    const cleanEmail = correo.trim().toLowerCase();

    if (cleanCedula.length < 5 || cleanCedula.length > 9) {
      return res.status(400).json({ ok: false, mensaje: 'La cédula debe tener entre 5 y 9 dígitos.' });
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ ok: false, mensaje: 'El correo electrónico no tiene un formato válido.' });
    }
    if (!/^\d{7}$/.test(cleanPhone)) {
      return res.status(400).json({ ok: false, mensaje: 'El número de teléfono debe tener 7 dígitos.' });
    }

    const baseUser = `${nombres.trim().charAt(0)}${apellidos.trim().split(/\s+/)[0]}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');
    const candidateUser = `${baseUser || 'analista'}.${cleanCedula.slice(-4)}`;

    const existing = await Usuario.findOne({
      $or: [{ usuario: candidateUser }, { cedula: cleanCedula }]
    });
    if (existing) {
      return res.status(409).json({
        ok: false,
        mensaje: 'Ya existe un usuario registrado con esa cédula o identificador.'
      });
    }

    const existingEmail = await Perfil.findOne({ correo_electronico: cleanEmail });
    if (existingEmail) {
      return res.status(409).json({
        ok: false,
        mensaje: 'El correo electrónico ya está asociado a otra cuenta.'
      });
    }

    const claveTemporal = generateTemporaryPassword();
    const hashedPassword = await bcrypt.hash(claveTemporal, 10);
    const expiracionTemporal = new Date(Date.now() + TEMP_PASSWORD_TTL_MS);

    const nuevoUsuario = new Usuario({
      usuario: candidateUser,
      cedula: cleanCedula,
      contrasena: hashedPassword,
      rol: 'analista',
      estado_cuenta: 'pendiente',
      debe_cambiar_clave: true,
      expiracion_temporal: expiracionTemporal,
      creado_por: req.sessionUser.usuario,
      fecha_registro: new Date()
    });
    await nuevoUsuario.save();
    usuarioCreadoId = nuevoUsuario._id;

    const nombresLimpios = nombres.trim();
    const apellidosLimpios = apellidos.trim();
    const nuevoPerfil = new Perfil({
      usuario: candidateUser,
      tipo_documento: ['V', 'E', 'J', 'P'].includes(tipo_documento) ? tipo_documento : 'V',
      cedula: cleanCedula,
      archivo_documento: '',
      nombres: nombresLimpios,
      apellidos: apellidosLimpios,
      nombre_completo: `${nombresLimpios} ${apellidosLimpios}`.trim(),
      fecha_nacimiento: '',
      genero: '',
      ocupacion: 'Staff Interno',
      operadora: ['0412', '0414', '0424', '0416', '0426'].includes(operadora) ? operadora : '0412',
      numero_telefono: cleanPhone,
      correo_electronico: cleanEmail,
      tipo_usuario: 'analista'
    });
    await nuevoPerfil.save();

    await recordAuditLog({
      req,
      accion: 'Creación de analista por invitación',
      modulo: 'Gestión de analistas',
      detalle: `Se invitó al analista @${candidateUser} (${nuevoPerfil.nombre_completo}) en estado pendiente.`,
      valorAnterior: null,
      valorNuevo: `@${candidateUser} (pendiente 48h)`
    });

    return res.status(201).json({
      ok: true,
      mensaje: 'Analista creado por invitación en estado pendiente (válido por 48 horas).',
      invitacion: {
        usuario: candidateUser,
        correo: cleanEmail,
        nombreCompleto: nuevoPerfil.nombre_completo,
        claveTemporal,
        expiracionTemporal
      }
    });
  } catch (err) {
    if (usuarioCreadoId) {
      await Usuario.deleteOne({ _id: usuarioCreadoId }).catch(() => { });
    }
    logError('POST /admin/analysts', err);
    return res.status(500).json({ ok: false, mensaje: 'Error interno al crear la invitación del analista.' });
  }
});

/**
 * PATCH /api/admin/analysts/:usuario/status
 * Permite al administrador activar o desactivar a un analista (impide desactivar si posee casos tomados sin reasignar).
 */
router.patch('/analysts/:usuario/status', requireTrustedOrigin, requireActiveSession, requireAdmin, async (req, res) => {
  try {
    const targetUser = String(req.params.usuario || '').trim().toLowerCase();
    const { estado_cuenta } = req.body || {};

    if (!['activo', 'bloqueado'].includes(estado_cuenta)) {
      return res.status(400).json({ ok: false, mensaje: 'Estado inválido.' });
    }
    if (targetUser === req.sessionUser.usuario) {
      return res.status(400).json({ ok: false, mensaje: 'No puedes modificar el estado de tu propia cuenta activa.' });
    }

    const analyst = await Usuario.findOne({ usuario: targetUser, rol: 'analista' });
    if (!analyst) {
      return res.status(404).json({ ok: false, mensaje: 'Analista no encontrado.' });
    }

    if (estado_cuenta === 'bloqueado') {
      const activeAssigned = await SolicitudEvaluacion.countDocuments({
        asignadoA: targetUser,
        estado: { $in: ['En revisión', 'Información solicitada'] }
      });
      if (activeAssigned > 0) {
        return res.status(409).json({
          ok: false,
          mensaje: `No puedes desactivar a @${targetUser} porque tiene ${activeAssigned} solicitud(es) tomada(s). Reasígnalas primero en Supervisión.`
        });
      }
    }

    const prevEstado = analyst.estado_cuenta;
    analyst.estado_cuenta = estado_cuenta;
    if (estado_cuenta === 'activo') {
      analyst.intentos_fallidos = 0;
      analyst.bloqueado_hasta = null;
    }
    await analyst.save();

    await recordAuditLog({
      req,
      accion: estado_cuenta === 'bloqueado' ? 'Desactivación de analista' : 'Reactivación de analista',
      modulo: 'Gestión de analistas',
      detalle: `Estado de @${targetUser} cambiado de ${prevEstado} a ${estado_cuenta}.`,
      valorAnterior: prevEstado,
      valorNuevo: estado_cuenta
    });

    return res.json({
      ok: true,
      mensaje: `Estado de @${targetUser} actualizado a ${estado_cuenta}.`
    });
  } catch (err) {
    logError('PATCH /admin/analysts/:usuario/status', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al actualizar el estado del analista.' });
  }
});

/**
 * GET /api/admin/blacklist
 * Lista todas las IPs/MACs bloqueadas.
 */
router.get('/blacklist', requireActiveSession, requireAdmin, async (_req, res) => {
  try {
    const bloqueadas = await BlacklistedAddress.find()
      .sort({ bloqueadoEn: -1 })
      .lean();
    return res.json({ ok: true, total: bloqueadas.length, bloqueadas });
  } catch (err) {
    return res.status(500).json({ ok: false, mensaje: 'Error al obtener la lista de bloqueos.' });
  }
});

/**
 * DELETE /api/admin/blacklist/:ip
 * Desbloquea manualmente una IP (y elimina su registro de la BD + cache).
 */
router.delete('/blacklist/:ip', requireTrustedOrigin, requireActiveSession, requireAdmin, async (req, res) => {
  const { ip } = req.params;
  try {
    const result = await removeBlacklistedAddress(ip);
    if (result.deletedCount === 0) {
      return res.status(404).json({ ok: false, mensaje: `La IP ${ip} no está en la lista de bloqueos.` });
    }
    await recordAuditLog({
      req,
      accion: 'Desbloqueo de dirección IP',
      modulo: 'Seguridad e IPs',
      detalle: `Se eliminó la dirección ${ip} de la lista negra del sistema.`,
      valorAnterior: 'Bloqueada',
      valorNuevo: 'Desbloqueada'
    });
    return res.json({ ok: true, mensaje: `IP ${ip} desbloqueada y eliminada de la lista negra.` });
  } catch (err) {
    return res.status(500).json({ ok: false, mensaje: 'Error al desbloquear la IP.' });
  }
});

/* --- RUTAS DE GOBERNANZA Y ADMINISTRACIÓN COMPLETA --- */
router.get('/governance/overview', requireActiveSession, requireAdmin, getAdminDashboardData);
router.patch('/analysts/:usuario', requireTrustedOrigin, requireActiveSession, requireAdmin, editAnalystContact);
router.post('/analysts/:usuario/reset-password', requireTrustedOrigin, requireActiveSession, requireAdmin, resetAnalystPassword);
router.get('/analysts/:usuario/activity', requireActiveSession, requireAdmin, getAnalystActivity);

router.get('/governance/users/:usuario', requireActiveSession, requireAdmin, inspectUserDetail);
router.patch('/governance/users/:usuario/block', requireTrustedOrigin, requireActiveSession, requireAdmin, toggleUserBlock);
router.patch('/governance/users/:usuario/docs', requireTrustedOrigin, requireActiveSession, requireAdmin, updateUserDocStatus);

router.patch('/governance/solicitudes/:solicitudId/reassign', requireTrustedOrigin, requireActiveSession, requireAdmin, reassignSolicitud);
router.get('/governance/creditos/:creditoId', requireActiveSession, requireAdmin, getCreditoAmortizacionDetalle);
router.post('/governance/creditos/:creditoId/action', requireTrustedOrigin, requireActiveSession, requireAdmin, applyCreditAdminAction);

router.patch('/governance/funds/:codigo', requireTrustedOrigin, requireActiveSession, requireAdmin, toggleFundStatus);
router.patch('/governance/withdrawals/:retiroId', requireTrustedOrigin, requireActiveSession, requireAdmin, updateWithdrawalStatus);

router.post('/governance/exchange-rates', requireTrustedOrigin, requireActiveSession, requireAdmin, createExchangeRate);
router.post('/governance/products', requireTrustedOrigin, requireActiveSession, requireAdmin, saveCreditProduct);
router.patch('/governance/scoring', requireTrustedOrigin, requireActiveSession, requireAdmin, updateScoringParams);
router.patch('/governance/system-params', requireTrustedOrigin, requireActiveSession, requireAdmin, updateSystemParams);
router.patch('/governance/alerts/:alertaId', requireTrustedOrigin, requireActiveSession, requireAdmin, attendSystemAlert);

export default router;
