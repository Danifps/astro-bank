import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { Usuario } from '../models/Usuario.js';
import { Perfil } from '../models/Perfil.js';
import {
  clearFailedLoginAttempts,
  createSessionToken,
  getClientIp,
  logError,
  registerFailedLoginAttempt,
  setSessionCookie,
  verifySessionToken
} from '../middlewares/security.js';

const STAFF_ROLES = new Set(['admin', 'analista']);
const STAFF_SESSION_TTL_MS = 15 * 60 * 1000; // 15 minutos de sesión corta para personal interno
const TWO_FA_TTL_MS = 5 * 60 * 1000;
const ACCOUNT_LOCK_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,16}$/;

function maskEmail(email = '') {
  const [local, domain] = String(email).split('@');
  if (!local || !domain) return '***@astrobank.com';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export function requireStaffRole(req, res, next) {
  if (!STAFF_ROLES.has(req.sessionUser?.rol)) {
    return res.status(403).json({
      ok: false,
      mensaje: 'No autorizado. Acceso exclusivo para personal interno de Astro Bank.'
    });
  }
  return next();
}

async function findStaffAccount(rawIdentifier) {
  const clean = rawIdentifier.trim().toLowerCase();
  const digitsOnly = clean.replace(/\D/g, '');

  let userFound = await Usuario.findOne({ usuario: clean });
  let perfilFound = null;

  if (!userFound) {
    perfilFound = await Perfil.findOne({
      $or: [
        { correo_electronico: clean },
        ...(digitsOnly ? [{ cedula: digitsOnly }] : [])
      ]
    });
    if (perfilFound) {
      userFound = await Usuario.findOne({ usuario: perfilFound.usuario });
    }
  }

  if (userFound && !perfilFound) {
    perfilFound = await Perfil.findOne({ usuario: userFound.usuario });
  }

  return { userFound, perfilFound };
}

/**
 * Paso 1 del Login de Oficina (Analista / Administrador):
 * - Mensajes genéricos ante cualquier fallo (no revela si el usuario existe).
 * - Bloqueo temporal tras 5 intentos fallidos por cuenta o por IP.
 * - Si es válido, genera código 2FA de 6 dígitos enviado al correo.
 */
export const staffLogin = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        ok: false,
        mensaje: 'Servicio de autenticación temporalmente no disponible.'
      });
    }

    const { identificador, clave } = req.body || {};
    if (typeof identificador !== 'string' || typeof clave !== 'string' || !identificador.trim() || !clave) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Credenciales inválidas.'
      });
    }

    const { userFound, perfilFound } = await findStaffAccount(identificador);

    // Si existe como cuenta de personal y está bloqueada temporalmente por intentos fallidos
    if (userFound && STAFF_ROLES.has(userFound.rol)) {
      if (userFound.bloqueado_hasta && userFound.bloqueado_hasta.getTime() > Date.now()) {
        const secs = Math.max(1, Math.ceil((userFound.bloqueado_hasta.getTime() - Date.now()) / 1000));
        res.setHeader('Retry-After', String(secs));
        return res.status(429).json({
          ok: false,
          bloqueado: true,
          mensaje: 'Cuenta bloqueada temporalmente por múltiples intentos fallidos. Intenta en unos minutos.'
        });
      }
    }

    let validCredentials = false;

    if (userFound && STAFF_ROLES.has(userFound.rol)) {
      const notManuallyBlocked = userFound.estado_cuenta !== 'bloqueado';
      const inviteNotExpired = userFound.estado_cuenta !== 'pendiente'
        || !userFound.expiracion_temporal
        || userFound.expiracion_temporal.getTime() > Date.now();
      const hasBcrypt = userFound.contrasena?.startsWith('$2a$') || userFound.contrasena?.startsWith('$2b$');

      if (notManuallyBlocked && inviteNotExpired && hasBcrypt) {
        validCredentials = await bcrypt.compare(clave, userFound.contrasena);
      }
    }

    if (!validCredentials) {
      // Incrementar contador de cuenta staff si existe
      if (userFound && STAFF_ROLES.has(userFound.rol)) {
        const nextFails = (userFound.intentos_fallidos || 0) + 1;
        userFound.intentos_fallidos = nextFails;
        if (nextFails >= MAX_FAILED_ATTEMPTS) {
          userFound.bloqueado_hasta = new Date(Date.now() + ACCOUNT_LOCK_MS);
        }
        await userFound.save();
      }

      const ipAttempt = await registerFailedLoginAttempt(req);
      if (ipAttempt.blocked) {
        res.setHeader('Retry-After', String(ipAttempt.retryAfterSeconds));
        return res.status(429).json({
          ok: false,
          bloqueado: true,
          mensaje: 'Cuenta bloqueada temporalmente por múltiples intentos fallidos. Intenta en unos minutos.'
        });
      }

      return res.status(401).json({
        ok: false,
        mensaje: 'Credenciales inválidas.'
      });
    }

    // Credenciales válidas -> limpiar fallos y emitir código 2FA
    await clearFailedLoginAttempts(req);
    const code = String(crypto.randomInt(100000, 999999));
    const codeHash = await bcrypt.hash(code, 10);

    userFound.intentos_fallidos = 0;
    userFound.bloqueado_hasta = null;
    userFound.codigo_2fa_hash = codeHash;
    userFound.codigo_2fa_expira = new Date(Date.now() + TWO_FA_TTL_MS);
    userFound.intentos_2fa = 0;
    await userFound.save();

    const correoReal = perfilFound?.correo_electronico || `${userFound.usuario}@astrobank.com`;
    const correoEnmascarado = maskEmail(correoReal);
    const challenge = createSessionToken(
      { type: 'staff_2fa', usuario: userFound.usuario, rol: userFound.rol },
      getClientIp(req),
      TWO_FA_TTL_MS
    );

    console.log(`🔐 [STAFF 2FA] Código de verificación enviado a ${correoEnmascarado}: ${code}`);

    return res.status(200).json({
      ok: true,
      requires2FA: true,
      challengeToken: challenge.token,
      correoEnmascarado,
      mensaje: `Código de verificación enviado a ${correoEnmascarado}.`,
      ...(process.env.NODE_ENV !== 'production' ? { devPreviewCode: code } : {})
    });
  } catch (error) {
    logError('staffLogin', error);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno en el servicio de acceso de oficina.'
    });
  }
};

/**
 * Paso 2 del Login de Oficina: Verificación del código 2FA
 */
export const verifyStaff2FA = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        ok: false,
        mensaje: 'Servicio temporalmente no disponible.'
      });
    }

    const { challengeToken, codigo } = req.body || {};
    if (typeof challengeToken !== 'string' || typeof codigo !== 'string' || !codigo.trim()) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Código de verificación inválido o expirado.'
      });
    }

    const verified = verifySessionToken(challengeToken, getClientIp(req));
    if (!verified.valid || verified.payload?.type !== 'staff_2fa' || !STAFF_ROLES.has(verified.payload?.rol)) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Sesión de verificación expirada. Inicia sesión nuevamente.'
      });
    }

    const userFound = await Usuario.findOne({ usuario: verified.payload.usuario });
    if (!userFound || !STAFF_ROLES.has(userFound.rol)) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Código de verificación inválido o expirado.'
      });
    }

    if (
      !userFound.codigo_2fa_hash ||
      !userFound.codigo_2fa_expira ||
      userFound.codigo_2fa_expira.getTime() < Date.now()
    ) {
      return res.status(401).json({
        ok: false,
        mensaje: 'El código de verificación ha expirado. Inicia sesión nuevamente.'
      });
    }

    const cleanCode = codigo.trim();
    const matches = await bcrypt.compare(cleanCode, userFound.codigo_2fa_hash);
    if (!matches) {
      userFound.intentos_2fa = (userFound.intentos_2fa || 0) + 1;
      if (userFound.intentos_2fa >= MAX_FAILED_ATTEMPTS) {
        userFound.codigo_2fa_hash = null;
        userFound.codigo_2fa_expira = null;
        userFound.bloqueado_hasta = new Date(Date.now() + ACCOUNT_LOCK_MS);
        await userFound.save();
        return res.status(429).json({
          ok: false,
          bloqueado: true,
          mensaje: 'Demasiados códigos incorrectos. Cuenta bloqueada temporalmente.'
        });
      }
      await userFound.save();
      return res.status(401).json({
        ok: false,
        mensaje: 'Código de verificación inválido o expirado.'
      });
    }

    // 2FA válido -> limpiar desafío y emitir cookie de sesión corta de 15 minutos
    userFound.codigo_2fa_hash = null;
    userFound.codigo_2fa_expira = null;
    userFound.intentos_2fa = 0;
    userFound.ultimo_acceso = new Date();
    await userFound.save();

    const perfilFound = await Perfil.findOne({ usuario: userFound.usuario }).lean();

    const session = createSessionToken(
      { usuario: userFound.usuario, rol: userFound.rol },
      getClientIp(req),
      STAFF_SESSION_TTL_MS
    );
    setSessionCookie(res, session.token, STAFF_SESSION_TTL_MS);

    const usuarioRespuesta = {
      usuario: userFound.usuario,
      rol: userFound.rol,
      nombre: perfilFound?.nombre_completo || userFound.usuario,
      cedula: perfilFound ? `${perfilFound.tipo_documento}-${perfilFound.cedula}` : userFound.cedula,
      correo: perfilFound?.correo_electronico || `${userFound.usuario}@astrobank.com`,
      estadoCuenta: userFound.estado_cuenta,
      debeCambiarClave: Boolean(userFound.debe_cambiar_clave)
    };

    return res.status(200).json({
      ok: true,
      requiereCambioClave: Boolean(userFound.debe_cambiar_clave),
      usuario: usuarioRespuesta,
      expiresAt: session.expiresAt,
      sessionDurationMs: session.sessionDurationMs
    });
  } catch (error) {
    logError('verifyStaff2FA', error);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al verificar el código 2FA.'
    });
  }
};

/**
 * Paso 3 (Primer ingreso obligatorio): Cambio de contraseña temporal
 * y activación definitiva de cuenta ('pendiente' -> 'activo').
 */
export const changeStaffPassword = async (req, res) => {
  try {
    const { claveActual, nuevaClave } = req.body || {};
    if (typeof claveActual !== 'string' || typeof nuevaClave !== 'string' || !claveActual || !nuevaClave) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Debes ingresar tu contraseña temporal actual y la nueva contraseña.'
      });
    }

    if (!PASSWORD_REGEX.test(nuevaClave)) {
      return res.status(400).json({
        ok: false,
        mensaje: 'La nueva contraseña debe tener entre 8 y 16 caracteres, 1 mayúscula, 1 número y 1 carácter especial.'
      });
    }

    if (claveActual === nuevaClave) {
      return res.status(400).json({
        ok: false,
        mensaje: 'La nueva contraseña debe ser diferente a la contraseña temporal.'
      });
    }

    const userFound = await Usuario.findOne({ usuario: req.sessionUser.usuario });
    if (!userFound || !STAFF_ROLES.has(userFound.rol)) {
      return res.status(403).json({
        ok: false,
        mensaje: 'No autorizado.'
      });
    }

    const matchesCurrent = await bcrypt.compare(claveActual, userFound.contrasena);
    if (!matchesCurrent) {
      return res.status(401).json({
        ok: false,
        mensaje: 'La contraseña temporal actual es incorrecta.'
      });
    }

    const salt = await bcrypt.genSalt(10);
    userFound.contrasena = await bcrypt.hash(nuevaClave, salt);
    userFound.debe_cambiar_clave = false;
    userFound.estado_cuenta = 'activo';
    userFound.expiracion_temporal = null;
    await userFound.save();

    return res.status(200).json({
      ok: true,
      mensaje: 'Contraseña actualizada correctamente. Tu cuenta ahora está activa.'
    });
  } catch (error) {
    logError('changeStaffPassword', error);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al actualizar la contraseña.'
    });
  }
};

/**
 * Resumen operativo en vivo para Analistas y Administradores
 */
export const getStaffOverview = async (_req, res) => {
  try {
    const [totalClientes, totalInversionistas, totalAnalistas, pendientesActivar, perfilesRecientes] = await Promise.all([
      Usuario.countDocuments({ rol: 'cliente' }),
      Usuario.countDocuments({ rol: 'inversionista' }),
      Usuario.countDocuments({ rol: 'analista' }),
      Usuario.countDocuments({ rol: 'analista', estado_cuenta: 'pendiente' }),
      Perfil.find({ tipo_usuario: { $in: ['cliente', 'inversionista'] } })
        .select('usuario tipo_documento cedula nombre_completo correo_electronico tipo_usuario operadora numero_telefono datos_inversionista.tolerancia_riesgo')
        .limit(15)
        .lean()
    ]);

    return res.json({
      ok: true,
      resumen: {
        totalClientes,
        totalInversionistas,
        totalAnalistas,
        pendientesActivar
      },
      perfilesRecientes
    });
  } catch (error) {
    logError('getStaffOverview', error);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error al consultar métricas de oficina.'
    });
  }
};

const DEMO_STAFF_USERS = {
  analista: {
    usuario: 'demo.analista',
    rol: 'analista',
    nombre: 'Laura Elena Gómez',
    cedula: 'V-25410987',
    correo: 'analista.demo@astrobank.com',
    estadoCuenta: 'activo',
    debeCambiarClave: false,
    isDemo: true
  },
  admin: {
    usuario: 'demo.admin',
    rol: 'admin',
    nombre: 'Carlos Enrique Torres',
    cedula: 'V-14890321',
    correo: 'admin.demo@astrobank.com',
    estadoCuenta: 'activo',
    debeCambiarClave: false,
    isDemo: true
  }
};

/**
 * Acceso provisional en desarrollo para probar el panel de Analista y Administrador.
 * Deshabilitado completamente en producción.
 */
export const demoStaffLogin = (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({
      ok: false,
      mensaje: 'Ruta no encontrada en la API de Astro Bank.'
    });
  }

  const rol = req.body?.rol === 'admin' ? 'admin' : 'analista';
  const staffDemo = DEMO_STAFF_USERS[rol];

  const session = createSessionToken(
    { usuario: staffDemo.usuario, rol: staffDemo.rol },
    getClientIp(req),
    STAFF_SESSION_TTL_MS
  );
  setSessionCookie(res, session.token, STAFF_SESSION_TTL_MS);

  return res.status(200).json({
    ok: true,
    mensaje: `Sesión provisional (${staffDemo.rol}) iniciada.`,
    usuario: staffDemo,
    expiresAt: session.expiresAt,
    sessionDurationMs: session.sessionDurationMs
  });
};
