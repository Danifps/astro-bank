import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Usuario } from '../models/Usuario.js';
import { Perfil } from '../models/Perfil.js';
import {
  SolicitudEvaluacion,
  DecisionAnalista,
  CreditoCartera,
  GestionCobranza
} from '../models/AnalystRecords.js';
import {
  AuditLog,
  ExchangeRate,
  CreditProduct,
  FundPool,
  WithdrawalRequest,
  SystemAlert,
  BankConfig
} from '../models/AdminGovernance.js';
import { seedAnalystCollectionsIfEmpty } from './analystController.js';
import { logError } from '../middlewares/security.js';

const TEMP_PASSWORD_TTL_MS = 48 * 60 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function generateTempPassword() {
  const token = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `Astro#${token}9`;
}

export async function recordAuditLog({
  req,
  accion,
  modulo,
  detalle,
  valorAnterior = null,
  valorNuevo = null
}) {
  try {
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    await AuditLog.create({
      logId: `LOG-${Date.now()}-${suffix}`,
      usuario: req?.sessionUser?.usuario || 'sistema',
      rol: req?.sessionUser?.rol || 'admin',
      accion,
      modulo,
      detalle,
      valorAnterior,
      valorNuevo,
      fecha: new Date()
    });
  } catch (err) {
    logError('recordAuditLog', err);
  }
}

export async function seedAdminDataIfEmpty() {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const configExists = await BankConfig.findOne({ configKey: 'global' }).lean();
  if (!configExists) {
    await BankConfig.create({
      configKey: 'global',
      scoring: {
        pesoIngresos: 30,
        pesoAntiguedad: 20,
        pesoHistorial: 20,
        pesoCuotaIngreso: 20,
        pesoReferencias: 10,
        umbralAprobacionDirecta: 75,
        umbralRevisionMin: 45,
        maxRelacionCuotaIngresoPct: 40,
        version: 1,
        actualizadoPor: 'sistema',
        actualizadoEn: new Date(now - 10 * dayMs)
      },
      sistema: {
        umbralMorosidadAlertaPct: 12,
        fondosMinimosAlertaUsd: 15000,
        diasMoraTempranaMax: 15,
        diasMoraMediaMax: 45,
        sesionExpiracionMin: 30,
        maxIntentosLogin: 5,
        montoRetiroAprobacionAdminUsd: 1500
      }
    });
  }

  if ((await ExchangeRate.countDocuments()) === 0) {
    await ExchangeRate.insertMany([
      {
        rateId: 'FX-2026-001',
        tasaVesUsd: 43.9,
        registradoPor: 'sistema',
        observacion: 'Tasa oficial de apertura operativa',
        fecha: new Date(now - 28 * dayMs)
      },
      {
        rateId: 'FX-2026-002',
        tasaVesUsd: 44.65,
        registradoPor: 'admin.master',
        observacion: 'Ajuste quincenal BCV',
        fecha: new Date(now - 20 * dayMs)
      },
      {
        rateId: 'FX-2026-003',
        tasaVesUsd: 45.4,
        registradoPor: 'admin.master',
        observacion: 'Actualización cierre de mes',
        fecha: new Date(now - 12 * dayMs)
      },
      {
        rateId: 'FX-2026-004',
        tasaVesUsd: 46.15,
        registradoPor: 'admin.master',
        observacion: 'Revisión semanal mesa cambiaria',
        fecha: new Date(now - 5 * dayMs)
      },
      {
        rateId: 'FX-2026-005',
        tasaVesUsd: 46.85,
        registradoPor: 'admin.master',
        observacion: 'Tasa vigente BCV para operaciones nuevas',
        fecha: new Date(now - 1 * dayMs)
      }
    ]);
  }

  if ((await CreditProduct.countDocuments()) === 0) {
    await CreditProduct.insertMany([
      {
        codigo: 'PROD-USD-MICRO',
        nombre: 'Microcrédito Impulso USD',
        moneda: 'USD',
        montoMinimo: 250,
        montoMaximo: 3000,
        plazosPermitidos: [3, 6, 9, 12],
        tasaPuntajeAlto: 11.5,
        tasaPuntajeMedio: 14.5,
        tasaMoraAnual: 24.0,
        activo: true
      },
      {
        codigo: 'PROD-USD-COM',
        nombre: 'Capital Comercial USD',
        moneda: 'USD',
        montoMinimo: 1000,
        montoMaximo: 15000,
        plazosPermitidos: [6, 12, 18, 24],
        tasaPuntajeAlto: 10.5,
        tasaPuntajeMedio: 13.5,
        tasaMoraAnual: 22.0,
        activo: true
      },
      {
        codigo: 'PROD-BS-PERS',
        nombre: 'Crédito Personal Bolívares',
        moneda: 'Bs',
        montoMinimo: 15000,
        montoMaximo: 250000,
        plazosPermitidos: [3, 6, 9, 12],
        tasaPuntajeAlto: 13.0,
        tasaPuntajeMedio: 16.5,
        tasaMoraAnual: 28.0,
        activo: true
      },
      {
        codigo: 'PROD-BS-COM',
        nombre: 'Línea Comercio Nacional Bs',
        moneda: 'Bs',
        montoMinimo: 50000,
        montoMaximo: 750000,
        plazosPermitidos: [6, 12, 18],
        tasaPuntajeAlto: 12.0,
        tasaPuntajeMedio: 15.0,
        tasaMoraAnual: 26.0,
        activo: true
      }
    ]);
  }

  if ((await FundPool.countDocuments()) === 0) {
    await FundPool.insertMany([
      {
        codigo: 'FND-USD-CONS',
        nombre: 'Fondo Conservador USD',
        moneda: 'USD',
        capitalAportado: 125000,
        capitalColocado: 92400,
        cupoMaximo: 200000,
        montoMinimo: 250,
        rendimientoOfrecido: 8.2,
        morosidadPct: 4.1,
        abierto: true
      },
      {
        codigo: 'FND-USD-CREC',
        nombre: 'Fondo Crecimiento Pyme USD',
        moneda: 'USD',
        capitalAportado: 84000,
        capitalColocado: 71800,
        cupoMaximo: 120000,
        montoMinimo: 500,
        rendimientoOfrecido: 11.4,
        morosidadPct: 7.8,
        abierto: true
      },
      {
        codigo: 'FND-BS-COM',
        nombre: 'Fondo Comercio Nacional Bs',
        moneda: 'Bs',
        capitalAportado: 3650000,
        capitalColocado: 3120000,
        cupoMaximo: 5000000,
        montoMinimo: 10000,
        rendimientoOfrecido: 12.8,
        morosidadPct: 9.4,
        abierto: true
      }
    ]);
  }

  if ((await WithdrawalRequest.countDocuments()) === 0) {
    await WithdrawalRequest.insertMany([
      {
        retiroId: 'RET-2026-041',
        inversionistaUsuario: 'investor.demo',
        inversionistaNombre: 'Carlos Mendoza',
        moneda: 'USD',
        monto: 2450,
        tipoRetiro: 'Capital anticipado',
        cuentaDestino: 'Banco Mercantil USD - 0105...8841',
        requiereAprobacionAdmin: true,
        estado: 'Solicitado',
        observacionAdmin: '',
        fechaSolicitud: new Date(now - 6 * 60 * 60 * 1000)
      },
      {
        retiroId: 'RET-2026-042',
        inversionistaUsuario: 'maria.inv',
        inversionistaNombre: 'María Fernanda Rojas',
        moneda: 'USD',
        monto: 680,
        tipoRetiro: 'Rendimientos',
        cuentaDestino: 'Banesco - 0134...4410',
        requiereAprobacionAdmin: false,
        estado: 'Aprobado',
        observacionAdmin: 'Rendimientos trimestrales validados contra liquidación.',
        fechaSolicitud: new Date(now - 18 * 60 * 60 * 1000)
      },
      {
        retiroId: 'RET-2026-043',
        inversionistaUsuario: 'rafael.cap',
        inversionistaNombre: 'Rafael Antonio Silva',
        moneda: 'Bs',
        monto: 98000,
        tipoRetiro: 'Capital + Rendimientos',
        cuentaDestino: 'BBVA Provincial - 0108...1290',
        requiereAprobacionAdmin: true,
        estado: 'Solicitado',
        observacionAdmin: '',
        fechaSolicitud: new Date(now - 11 * 60 * 60 * 1000)
      },
      {
        retiroId: 'RET-2026-044',
        inversionistaUsuario: 'lucia.fondos',
        inversionistaNombre: 'Lucía Valentina Paredes',
        moneda: 'USD',
        monto: 420,
        tipoRetiro: 'Rendimientos',
        cuentaDestino: 'Banco Nacional de Crédito - 0191...7732',
        requiereAprobacionAdmin: false,
        estado: 'Pagado',
        observacionAdmin: 'Liquidado vía transferencia bancaria.',
        fechaSolicitud: new Date(now - 3 * dayMs)
      }
    ]);
  }

  if ((await SystemAlert.countDocuments()) === 0) {
    await SystemAlert.insertMany([
      {
        alertaId: 'ALT-2026-101',
        tipo: 'Retiro pendiente de aprobación',
        gravedad: 'Crítica',
        mensaje: 'El retiro RET-2026-041 de $2,450.00 USD por capital anticipado supera el umbral administrativo.',
        atendida: false,
        fecha: new Date(now - 5 * 60 * 60 * 1000)
      },
      {
        alertaId: 'ALT-2026-102',
        tipo: 'Cola sin asignar (>48h)',
        gravedad: 'Media',
        mensaje: 'Existen solicitudes en revisión manual que superan las 48 horas sin resolución definitiva.',
        atendida: false,
        fecha: new Date(now - 14 * 60 * 60 * 1000)
      },
      {
        alertaId: 'ALT-2026-103',
        tipo: 'Liquidez del Fondo Comercio Bs',
        gravedad: 'Media',
        mensaje: 'El Fondo Comercio Nacional Bs tiene el 85.4% de su capital colocado; monitorear liquidez disponible.',
        atendida: false,
        fecha: new Date(now - 26 * 60 * 60 * 1000)
      },
      {
        alertaId: 'ALT-2026-104',
        tipo: 'Tasa cambiaria actualizada',
        gravedad: 'Informativa',
        mensaje: 'La tasa oficial BCV fue actualizada a 46.85 Bs/USD para operaciones futuras.',
        atendida: true,
        notaAtencion: 'Verificada sincronización en calculadora de crédito y portafolio.',
        atendidaPor: 'admin.master',
        fecha: new Date(now - 1 * dayMs)
      }
    ]);
  }

  if ((await AuditLog.countDocuments()) === 0) {
    await AuditLog.insertMany([
      {
        logId: 'LOG-INIT-001',
        usuario: 'admin.master',
        rol: 'admin',
        accion: 'Actualización de tasa de cambio',
        modulo: 'Tasas de cambio',
        detalle: 'Tasa VES/USD actualizada para nuevas operaciones.',
        valorAnterior: '46.15',
        valorNuevo: '46.85',
        fecha: new Date(now - 1 * dayMs)
      },
      {
        logId: 'LOG-INIT-002',
        usuario: 'analista.demo',
        rol: 'analista',
        accion: 'Resolución de solicitud',
        modulo: 'Evaluación crediticia',
        detalle: 'Decisión emitida sobre expediente asignado.',
        valorAnterior: 'En revisión',
        valorNuevo: 'Aprobado',
        fecha: new Date(now - 2 * dayMs)
      },
      {
        logId: 'LOG-INIT-003',
        usuario: 'admin.master',
        rol: 'admin',
        accion: 'Revisión de parámetros de scoring',
        modulo: 'Scoring',
        detalle: 'Versión 1 activa validada con suma de pesos al 100%.',
        valorAnterior: null,
        valorNuevo: 'v1 (30/20/20/20/10)',
        fecha: new Date(now - 10 * dayMs)
      }
    ]);
  }
}

function summarizeByCurrency(creditos, funds, products, solicitudes) {
  const currencies = ['USD', 'Bs'];
  const result = {};

  for (const currency of currencies) {
    const curCredits = creditos.filter((c) => c.moneda === currency);
    const curFunds = funds.filter((f) => f.moneda === currency);
    const curSolicitudes = solicitudes.filter((s) => s.moneda === currency);

    const activeStatuses = ['Al día', 'En mora', 'Reestructurado'];
    const activosList = curCredits.filter((c) => activeStatuses.includes(c.estado));
    const carteraColocada = activosList.reduce((acc, c) => acc + Number(c.saldoPendiente || 0), 0);
    const montoOriginalTotal = curCredits.reduce((acc, c) => acc + Number(c.montoOriginal || 0), 0);
    const saldoEnMora = curCredits
      .filter((c) => c.estado === 'En mora')
      .reduce((acc, c) => acc + Number(c.saldoPendiente || 0), 0);
    const morosidadPct = carteraColocada > 0 ? Number(((saldoEnMora / carteraColocada) * 100).toFixed(2)) : 0;

    const aportado = curFunds.reduce((acc, f) => acc + Number(f.capitalAportado || 0), 0);
    const colocado = curFunds.reduce((acc, f) => acc + Number(f.capitalColocado || 0), 0);
    const disponible = Math.max(0, aportado - colocado);

    const avgCreditRate = curProductsRate(products, currency);
    const avgYieldRate = curFunds.length
      ? curFunds.reduce((acc, f) => acc + Number(f.rendimientoOfrecido || 0), 0) / curFunds.length
      : 9.5;

    const ingresosIntereses = Number(((carteraColocada * (avgCreditRate / 100)) / 12).toFixed(2));
    const costoRendimientos = Number(((colocado * (avgYieldRate / 100)) / 12).toFixed(2));
    const gananciaNeta = Number((ingresosIntereses - costoRendimientos).toFixed(2));

    const creditosPorEstado = {
      enEvaluacion: curSolicitudes.filter((s) => s.estado === 'En revisión' || s.estado === 'Información solicitada').length,
      activos: curCredits.filter((c) => c.estado === 'Al día' || c.estado === 'Reestructurado').length,
      enMora: curCredits.filter((c) => c.estado === 'En mora').length,
      cerrados: curCredits.filter((c) => c.estado === 'Cerrado').length,
      castigados: curCredits.filter((c) => c.estado === 'Castigado').length
    };

    const baseFactor = carteraColocada > 0 ? carteraColocada : 10000;
    const evolucion = [
      { mes: 'Jul', valor: Math.round(baseFactor * 0.72) },
      { mes: 'Ago', valor: Math.round(baseFactor * 0.78) },
      { mes: 'Sep', valor: Math.round(baseFactor * 0.84) },
      { mes: 'Oct', valor: Math.round(baseFactor * 0.91) },
      { mes: 'Nov', valor: Math.round(baseFactor * 0.96) },
      { mes: 'Dic', valor: Math.round(carteraColocada) }
    ];

    result[currency] = {
      carteraColocada,
      montoOriginalTotal,
      saldoEnMora,
      morosidadPct,
      fondos: {
        aportado,
        colocado,
        disponible
      },
      financieroMensual: {
        ingresosIntereses,
        costoRendimientos,
        gananciaNeta
      },
      creditosPorEstado,
      evolucion
    };
  }

  return result;
}

function curProductsRate(products, currency) {
  const list = products.filter((p) => p.moneda === currency && p.activo);
  if (!list.length) return currency === 'USD' ? 13.5 : 15.0;
  return list.reduce((acc, p) => acc + ((p.tasaPuntajeAlto + p.tasaPuntajeMedio) / 2), 0) / list.length;
}

export async function getAdminDashboardData(req, res) {
  try {
    await Promise.all([seedAnalystCollectionsIfEmpty(), seedAdminDataIfEmpty()]);

    const [
      usuarios,
      perfiles,
      solicitudes,
      decisiones,
      creditos,
      cobranzas,
      exchangeRates,
      products,
      funds,
      withdrawals,
      alerts,
      auditLogs,
      config
    ] = await Promise.all([
      Usuario.find().select('-contrasena').sort({ fecha_registro: -1 }).lean(),
      Perfil.find().lean(),
      SolicitudEvaluacion.find().sort({ fechaEnvio: 1 }).lean(),
      DecisionAnalista.find().sort({ fechaDecision: -1 }).lean(),
      CreditoCartera.find().sort({ diasAtraso: -1 }).lean(),
      GestionCobranza.find().sort({ fechaGestion: -1 }).lean(),
      ExchangeRate.find().sort({ fecha: -1 }).lean(),
      CreditProduct.find().sort({ moneda: 1, codigo: 1 }).lean(),
      FundPool.find().sort({ moneda: 1, codigo: 1 }).lean(),
      WithdrawalRequest.find().sort({ fechaSolicitud: -1 }).lean(),
      SystemAlert.find().sort({ atendida: 1, fecha: -1 }).lean(),
      AuditLog.find().sort({ fecha: -1 }).limit(150).lean(),
      BankConfig.findOne({ configKey: 'global' }).lean()
    ]);

    const perfilByUser = new Map(perfiles.map((p) => [p.usuario, p]));
    const now = Date.now();

    const analistasList = usuarios
      .filter((u) => u.rol === 'analista')
      .map((u) => {
        const p = perfilByUser.get(u.usuario);
        const casosTomados = solicitudes.filter((s) => s.asignadoA === u.usuario && s.estado === 'En revisión').length;
        const decisionesAnalista = decisiones.filter((d) => d.analistaUsuario === u.usuario);
        return {
          usuario: u.usuario,
          cedula: u.cedula,
          nombreCompleto: p?.nombre_completo || u.usuario,
          nombres: p?.nombres || '',
          apellidos: p?.apellidos || '',
          correo: p?.correo_electronico || '',
          operadora: p?.operadora || '0412',
          telefono: p?.numero_telefono || '',
          estado_cuenta: u.estado_cuenta,
          fecha_registro: u.fecha_registro,
          ultimo_acceso: u.ultimo_acceso,
          casosTomados,
          totalDecisiones: decisionesAnalista.length,
          aprobadas: decisionesAnalista.filter((d) => d.tipoDecision.startsWith('Aprobar')).length,
          rechazadas: decisionesAnalista.filter((d) => d.tipoDecision === 'Rechazar').length
        };
      });

    const enrichedSolicitudes = solicitudes.map((s) => ({
      ...s,
      horasEnCola: Math.max(0, Math.round((now - new Date(s.fechaEnvio).getTime()) / (60 * 60 * 1000)))
    }));

    const porMoneda = summarizeByCurrency(creditos, funds, products, solicitudes);
    const currentRate = exchangeRates[0]?.tasaVesUsd || 46.85;

    const resumenUsuarios = {
      clientesActivos: usuarios.filter((u) => u.rol === 'cliente' && u.estado_cuenta === 'activo').length,
      inversionistasActivos: usuarios.filter((u) => u.rol === 'inversionista' && u.estado_cuenta === 'activo').length,
      analistasActivos: usuarios.filter((u) => u.rol === 'analista' && u.estado_cuenta === 'activo').length,
      totalBloqueados: usuarios.filter((u) => u.estado_cuenta === 'bloqueado').length,
      docsPendientes: perfiles.filter(
        (p) => ['cliente', 'inversionista'].includes(p.tipo_usuario) && p.estado_documentacion === 'Pendiente'
      ).length
    };

    const customersAndInvestors = usuarios
      .filter((u) => ['cliente', 'inversionista'].includes(u.rol))
      .map((u) => {
        const p = perfilByUser.get(u.usuario);
        return {
          usuario: u.usuario,
          rol: u.rol,
          cedula: u.cedula,
          nombreCompleto: p?.nombre_completo || u.usuario,
          correo: p?.correo_electronico || '',
          telefono: p ? `${p.operadora}-${p.numero_telefono}` : 'N/A',
          estado_cuenta: u.estado_cuenta,
          estado_documentacion: p?.estado_documentacion || 'Pendiente',
          fecha_registro: u.fecha_registro,
          ultimo_acceso: u.ultimo_acceso
        };
      });

    const cobrosPorCredito = cobranzas.reduce((acc, item) => {
      acc[item.creditoId] = (acc[item.creditoId] || 0) + 1;
      return acc;
    }, {});

    return res.json({
      ok: true,
      dashboard: {
        porMoneda,
        tasaVigente: currentRate,
        resumenUsuarios,
        alertasPendientes: alerts.filter((a) => !a.atendida).length,
        retirosPendientes: withdrawals.filter((w) => w.estado === 'Solicitado').length
      },
      analystsPerformance: analistasList,
      usersList: customersAndInvestors,
      solicitudes: enrichedSolicitudes,
      decisiones,
      creditos: creditos.map((c) => ({ ...c, gestionesCobranzaCount: cobrosPorCredito[c.creditoId] || 0 })),
      funds,
      withdrawals,
      exchangeRates,
      products,
      config,
      alerts,
      auditLogs
    });
  } catch (err) {
    logError('GET /admin/governance/overview', err);
    return res.status(500).json({ ok: false, mensaje: 'No se pudo cargar la información de administración.' });
  }
}

export async function editAnalystContact(req, res) {
  try {
    const targetUser = String(req.params.usuario || '').trim().toLowerCase();
    const { nombres, apellidos, correo, operadora, numero_telefono } = req.body || {};

    const analyst = await Usuario.findOne({ usuario: targetUser, rol: 'analista' });
    const perfil = await Perfil.findOne({ usuario: targetUser });
    if (!analyst || !perfil) {
      return res.status(404).json({ ok: false, mensaje: 'Analista no encontrado.' });
    }

    const cleanEmail = String(correo || '').trim().toLowerCase();
    const cleanPhone = String(numero_telefono || '').replace(/\D/g, '');
    if (!String(nombres || '').trim() || !String(apellidos || '').trim()) {
      return res.status(400).json({ ok: false, mensaje: 'Nombres y apellidos son obligatorios.' });
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ ok: false, mensaje: 'Correo electrónico inválido.' });
    }
    if (!/^\d{7}$/.test(cleanPhone)) {
      return res.status(400).json({ ok: false, mensaje: 'El número de teléfono debe tener 7 dígitos.' });
    }

    const emailConflict = await Perfil.findOne({
      correo_electronico: cleanEmail,
      usuario: { $ne: targetUser }
    });
    if (emailConflict) {
      return res.status(409).json({ ok: false, mensaje: 'Ese correo ya pertenece a otro usuario.' });
    }

    const prevSnapshot = `${perfil.nombre_completo} (${perfil.correo_electronico}, ${perfil.operadora}-${perfil.numero_telefono})`;
    perfil.nombres = String(nombres).trim();
    perfil.apellidos = String(apellidos).trim();
    perfil.nombre_completo = `${perfil.nombres} ${perfil.apellidos}`.trim();
    perfil.correo_electronico = cleanEmail;
    perfil.operadora = ['0412', '0414', '0424', '0416', '0426'].includes(operadora) ? operadora : perfil.operadora;
    perfil.numero_telefono = cleanPhone;
    await perfil.save();

    await recordAuditLog({
      req,
      accion: 'Edición de datos de analista',
      modulo: 'Gestión de analistas',
      detalle: `Se actualizaron los datos de contacto de @${targetUser}.`,
      valorAnterior: prevSnapshot,
      valorNuevo: `${perfil.nombre_completo} (${perfil.correo_electronico}, ${perfil.operadora}-${perfil.numero_telefono})`
    });

    return res.json({ ok: true, mensaje: `Datos de @${targetUser} actualizados correctamente.` });
  } catch (err) {
    logError('PATCH /admin/analysts/:usuario', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al actualizar el analista.' });
  }
}

export async function resetAnalystPassword(req, res) {
  try {
    const targetUser = String(req.params.usuario || '').trim().toLowerCase();
    const analyst = await Usuario.findOne({ usuario: targetUser, rol: 'analista' });
    if (!analyst) {
      return res.status(404).json({ ok: false, mensaje: 'Analista no encontrado.' });
    }

    const claveTemporal = generateTempPassword();
    analyst.contrasena = await bcrypt.hash(claveTemporal, 10);
    analyst.debe_cambiar_clave = true;
    analyst.expiracion_temporal = new Date(Date.now() + TEMP_PASSWORD_TTL_MS);
    analyst.intentos_fallidos = 0;
    analyst.bloqueado_hasta = null;
    if (analyst.estado_cuenta === 'bloqueado') {
      analyst.estado_cuenta = 'pendiente';
    }
    await analyst.save();

    await recordAuditLog({
      req,
      accion: 'Restablecimiento de contraseña temporal',
      modulo: 'Gestión de analistas',
      detalle: `Se generó nueva clave temporal de 48h con cambio obligatorio para @${targetUser}.`,
      valorAnterior: 'Clave anterior revocada',
      valorNuevo: 'Clave temporal (48h)'
    });

    return res.json({
      ok: true,
      mensaje: `Contraseña temporal generada para @${targetUser}.`,
      claveTemporal,
      expiracionTemporal: analyst.expiracion_temporal
    });
  } catch (err) {
    logError('POST /admin/analysts/:usuario/reset-password', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al restablecer la contraseña.' });
  }
}

export async function getAnalystActivity(req, res) {
  try {
    const targetUser = String(req.params.usuario || '').trim().toLowerCase();
    const analyst = await Usuario.findOne({ usuario: targetUser, rol: 'analista' }).select('-contrasena').lean();
    if (!analyst) {
      return res.status(404).json({ ok: false, mensaje: 'Analista no encontrado.' });
    }

    const [perfil, casosAsignados, decisiones, gestiones] = await Promise.all([
      Perfil.findOne({ usuario: targetUser }).lean(),
      SolicitudEvaluacion.find({ asignadoA: targetUser }).sort({ fechaEnvio: -1 }).lean(),
      DecisionAnalista.find({ analistaUsuario: targetUser }).sort({ fechaDecision: -1 }).limit(20).lean(),
      GestionCobranza.find({ analistaUsuario: targetUser }).sort({ fechaGestion: -1 }).limit(20).lean()
    ]);

    return res.json({
      ok: true,
      actividad: {
        usuario: analyst.usuario,
        nombreCompleto: perfil?.nombre_completo || analyst.usuario,
        estado_cuenta: analyst.estado_cuenta,
        ultimo_acceso: analyst.ultimo_acceso,
        casosAsignados,
        decisiones,
        gestiones
      }
    });
  } catch (err) {
    logError('GET /admin/analysts/:usuario/activity', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al consultar la actividad del analista.' });
  }
}

export async function inspectUserDetail(req, res) {
  try {
    const targetUser = String(req.params.usuario || '').trim().toLowerCase();
    const user = await Usuario.findOne({
      usuario: targetUser,
      rol: { $in: ['cliente', 'inversionista'] }
    })
      .select('-contrasena')
      .lean();
    if (!user) {
      return res.status(404).json({ ok: false, mensaje: 'Usuario no encontrado.' });
    }

    const perfil = await Perfil.findOne({ usuario: targetUser }).lean();
    const formattedCedula = perfil ? `${perfil.tipo_documento}-${perfil.cedula}` : `V-${user.cedula}`;

    const [solicitudes, creditos, retiros] = await Promise.all([
      SolicitudEvaluacion.find({
        $or: [{ solicitanteCedula: formattedCedula }, { solicitanteCedula: user.cedula }]
      }).lean(),
      CreditoCartera.find({
        $or: [{ clienteCedula: formattedCedula }, { clienteCedula: user.cedula }]
      }).lean(),
      WithdrawalRequest.find({ inversionistaUsuario: targetUser }).sort({ fechaSolicitud: -1 }).lean()
    ]);

    await recordAuditLog({
      req,
      accion: 'Consulta de expediente personal',
      modulo: 'Gestión de usuarios',
      detalle: `Administrador consultó el expediente completo del ${user.rol} @${targetUser}.`,
      valorAnterior: null,
      valorNuevo: `Lectura registrada (${formattedCedula})`
    });

    return res.json({
      ok: true,
      detalle: {
        usuario: user,
        perfil,
        solicitudes,
        creditos,
        retiros
      }
    });
  } catch (err) {
    logError('GET /admin/governance/users/:usuario', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al consultar el expediente del usuario.' });
  }
}

export async function toggleUserBlock(req, res) {
  try {
    const targetUser = String(req.params.usuario || '').trim().toLowerCase();
    const { estado_cuenta, motivo = '' } = req.body || {};
    if (!['activo', 'bloqueado'].includes(estado_cuenta)) {
      return res.status(400).json({ ok: false, mensaje: 'Estado inválido.' });
    }
    if (estado_cuenta === 'bloqueado' && String(motivo).trim().length < 5) {
      return res.status(400).json({ ok: false, mensaje: 'Indica un motivo de al menos 5 caracteres para bloquear la cuenta.' });
    }

    const user = await Usuario.findOne({
      usuario: targetUser,
      rol: { $in: ['cliente', 'inversionista'] }
    });
    if (!user) {
      return res.status(404).json({ ok: false, mensaje: 'Usuario no encontrado.' });
    }

    const prevState = user.estado_cuenta;
    user.estado_cuenta = estado_cuenta;
    if (estado_cuenta === 'activo') {
      user.intentos_fallidos = 0;
      user.bloqueado_hasta = null;
    }
    await user.save();

    await recordAuditLog({
      req,
      accion: estado_cuenta === 'bloqueado' ? 'Bloqueo de cuenta de usuario' : 'Desbloqueo de cuenta de usuario',
      modulo: 'Gestión de usuarios',
      detalle: `${estado_cuenta === 'bloqueado' ? 'Bloqueo' : 'Reactivación'} de @${targetUser}. ${motivo ? `Motivo: ${String(motivo).trim()}` : ''}`.trim(),
      valorAnterior: prevState,
      valorNuevo: estado_cuenta
    });

    return res.json({
      ok: true,
      mensaje: `Cuenta @${targetUser} actualizada a ${estado_cuenta}.`
    });
  } catch (err) {
    logError('PATCH /admin/governance/users/:usuario/block', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al actualizar el bloqueo de la cuenta.' });
  }
}

export async function updateUserDocStatus(req, res) {
  try {
    const targetUser = String(req.params.usuario || '').trim().toLowerCase();
    const { estado_documentacion, observacion = '' } = req.body || {};
    if (!['Verificada', 'Rechazada', 'Pendiente'].includes(estado_documentacion)) {
      return res.status(400).json({ ok: false, mensaje: 'Estado documental inválido.' });
    }

    const perfil = await Perfil.findOne({ usuario: targetUser });
    if (!perfil || !['cliente', 'inversionista'].includes(perfil.tipo_usuario)) {
      return res.status(404).json({ ok: false, mensaje: 'Perfil de usuario no encontrado.' });
    }

    const prevState = perfil.estado_documentacion || 'Pendiente';
    perfil.estado_documentacion = estado_documentacion;
    await perfil.save();

    await recordAuditLog({
      req,
      accion: 'Verificación documental',
      modulo: 'Gestión de usuarios',
      detalle: `Documentación de @${targetUser} marcada como ${estado_documentacion}.${observacion ? ` Obs: ${String(observacion).trim()}` : ''}`,
      valorAnterior: prevState,
      valorNuevo: estado_documentacion
    });

    return res.json({
      ok: true,
      mensaje: `Documentación de @${targetUser} actualizada a ${estado_documentacion}.`
    });
  } catch (err) {
    logError('PATCH /admin/governance/users/:usuario/docs', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al actualizar estado de documentación.' });
  }
}

export async function reassignSolicitud(req, res) {
  try {
    const { solicitudId } = req.params;
    const { nuevoAnalista, motivo = '' } = req.body || {};

    const sol = await SolicitudEvaluacion.findOne({ solicitudId });
    if (!sol) {
      return res.status(404).json({ ok: false, mensaje: 'Solicitud no encontrada.' });
    }
    if (sol.estado !== 'En revisión' && sol.estado !== 'Información solicitada') {
      return res.status(400).json({ ok: false, mensaje: 'Solo se pueden reasignar solicitudes activas en revisión.' });
    }

    const cleanTarget = nuevoAnalista ? String(nuevoAnalista).trim().toLowerCase() : null;
    if (cleanTarget) {
      const targetAnalyst = await Usuario.findOne({ usuario: cleanTarget, rol: 'analista' }).lean();
      if (!targetAnalyst) {
        return res.status(404).json({ ok: false, mensaje: 'El analista destino no existe.' });
      }
      if (targetAnalyst.estado_cuenta === 'bloqueado') {
        return res.status(400).json({ ok: false, mensaje: 'No se puede asignar a un analista desactivado.' });
      }
    }

    const prevAssignee = sol.asignadoA || 'Sin asignar';
    sol.asignadoA = cleanTarget;
    sol.asignadoEn = cleanTarget ? new Date() : null;
    await sol.save();

    await recordAuditLog({
      req,
      accion: 'Reasignación de solicitud',
      modulo: 'Supervisión de solicitudes',
      detalle: `Solicitud ${solicitudId} reasignada.${motivo ? ` Motivo: ${String(motivo).trim()}` : ''}`,
      valorAnterior: prevAssignee,
      valorNuevo: cleanTarget || 'Sin asignar'
    });

    return res.json({
      ok: true,
      mensaje: cleanTarget
        ? `Solicitud ${solicitudId} asignada a @${cleanTarget}.`
        : `Solicitud ${solicitudId} devuelta a cola sin asignar.`
    });
  } catch (err) {
    logError('PATCH /admin/governance/solicitudes/:solicitudId/reassign', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al reasignar la solicitud.' });
  }
}

export async function getCreditoAmortizacionDetalle(req, res) {
  try {
    const { creditoId } = req.params;
    const credito = await CreditoCartera.findOne({ creditoId }).lean();
    if (!credito) {
      return res.status(404).json({ ok: false, mensaje: 'Crédito no encontrado.' });
    }

    const gestiones = await GestionCobranza.find({ creditoId }).sort({ fechaGestion: -1 }).lean();

    const cuotas = [];
    const total = Number(credito.cuotasTotales || 1);
    const pagadas = Number(credito.cuotasPagadas || 0);
    const montoCuota = Number(credito.proximaCuotaMonto || 0);
    const capitalPorCuota = Number((Number(credito.montoOriginal || 0) / total).toFixed(2));
    const interesPorCuota = Math.max(0, Number((montoCuota - capitalPorCuota).toFixed(2)));

    for (let i = 1; i <= total; i += 1) {
      let estadoCuota = 'Pendiente';
      if (i <= pagadas) estadoCuota = 'Pagada';
      else if (i === pagadas + 1 && credito.estado === 'En mora') estadoCuota = 'Vencida';
      else if (credito.estado === 'Castigado') estadoCuota = 'Castigada';

      cuotas.push({
        numero: i,
        capital: capitalPorCuota,
        interes: interesPorCuota,
        totalCuota: montoCuota,
        estado: estadoCuota
      });
    }

    return res.json({
      ok: true,
      credito,
      cuotas,
      gestiones
    });
  } catch (err) {
    logError('GET /admin/governance/creditos/:creditoId', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al consultar el detalle del crédito.' });
  }
}

export async function applyCreditAdminAction(req, res) {
  try {
    const { creditoId } = req.params;
    const { accion, observacion, nuevoPlazoMeses } = req.body || {};

    if (!['Castigado', 'Reestructurado'].includes(accion)) {
      return res.status(400).json({ ok: false, mensaje: 'Acción restringida inválida.' });
    }
    if (typeof observacion !== 'string' || observacion.trim().length < 10) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Se requiere una observación justificativa de al menos 10 caracteres.'
      });
    }

    const credito = await CreditoCartera.findOne({ creditoId });
    if (!credito) {
      return res.status(404).json({ ok: false, mensaje: 'Crédito no encontrado.' });
    }
    if (['Cerrado', 'Castigado', 'Reestructurado'].includes(credito.estado)) {
      return res.status(400).json({
        ok: false,
        mensaje: `El crédito ${creditoId} ya se encuentra en estado ${credito.estado} y no admite otra acción.`
      });
    }

    const cleanObs = observacion.trim();
    const prevEstado = credito.estado;

    if (accion === 'Castigado') {
      credito.estado = 'Castigado';
      credito.observacionAdmin = cleanObs;
      await credito.save();

      await recordAuditLog({
        req,
        accion: 'Crédito marcado como castigado',
        modulo: 'Gestión de créditos',
        detalle: `El crédito ${creditoId} (${credito.clienteNombre}) fue marcado como Castigado. Obs: ${cleanObs}`,
        valorAnterior: prevEstado,
        valorNuevo: 'Castigado'
      });

      return res.json({
        ok: true,
        mensaje: `Crédito ${creditoId} marcado como Castigado sin alterar su historial original.`
      });
    }

    const plazo = Number(nuevoPlazoMeses) > 0 ? Math.min(36, Math.max(3, Number(nuevoPlazoMeses))) : credito.cuotasTotales;
    const saldoReestructurado = Number(credito.saldoPendiente) + Number(credito.interesMoratorio || 0);
    const nuevaCuota = Number((saldoReestructurado / plazo).toFixed(2));
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const nuevoCreditoId = `${credito.creditoId}-R${suffix}`;

    credito.estado = 'Reestructurado';
    credito.observacionAdmin = `Reestructurado hacia ${nuevoCreditoId}. ${cleanObs}`;
    await credito.save();

    await CreditoCartera.create({
      creditoId: nuevoCreditoId,
      clienteNombre: credito.clienteNombre,
      clienteCedula: credito.clienteCedula,
      telefonoContacto: credito.telefonoContacto,
      tipo: `${credito.tipo} (Reestructurado)`,
      moneda: credito.moneda,
      montoOriginal: saldoReestructurado,
      saldoPendiente: saldoReestructurado,
      proximaCuotaMonto: nuevaCuota,
      proximaCuotaFecha: '30 días desde reestructuración',
      cuotasPagadas: 0,
      cuotasTotales: plazo,
      estado: 'Al día',
      diasAtraso: 0,
      montoVencido: 0,
      interesMoratorio: 0,
      observacionAdmin: `Origen: ${credito.creditoId}. ${cleanObs}`
    });

    await recordAuditLog({
      req,
      accion: 'Reestructuración de crédito',
      modulo: 'Gestión de créditos',
      detalle: `Crédito ${creditoId} reestructurado en nuevo registro ${nuevoCreditoId} a ${plazo} cuotas. Obs: ${cleanObs}`,
      valorAnterior: `${creditoId} (${prevEstado}, saldo ${credito.saldoPendiente} ${credito.moneda})`,
      valorNuevo: `${nuevoCreditoId} (Al día, ${plazo} cuotas de ${nuevaCuota} ${credito.moneda})`
    });

    return res.json({
      ok: true,
      mensaje: `Crédito ${creditoId} reestructurado como ${nuevoCreditoId} preservando el registro original.`
    });
  } catch (err) {
    logError('POST /admin/governance/creditos/:creditoId/action', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al aplicar la acción sobre el crédito.' });
  }
}

export async function toggleFundStatus(req, res) {
  try {
    const { codigo } = req.params;
    const { abierto, cupoMaximo, rendimientoOfrecido } = req.body || {};
    const fund = await FundPool.findOne({ codigo });
    if (!fund) {
      return res.status(404).json({ ok: false, mensaje: 'Fondo no encontrado.' });
    }

    const prevDesc = `${fund.abierto ? 'Abierto' : 'Cerrado'} | Cupo ${fund.cupoMaximo} | Rend ${fund.rendimientoOfrecido}%`;
    if (typeof abierto === 'boolean') fund.abierto = abierto;
    if (Number.isFinite(Number(cupoMaximo)) && Number(cupoMaximo) >= fund.capitalAportado) {
      fund.cupoMaximo = Number(cupoMaximo);
    }
    if (Number.isFinite(Number(rendimientoOfrecido)) && Number(rendimientoOfrecido) > 0 && Number(rendimientoOfrecido) <= 60) {
      fund.rendimientoOfrecido = Number(rendimientoOfrecido);
    }
    await fund.save();

    await recordAuditLog({
      req,
      accion: 'Actualización de configuración de fondo',
      modulo: 'Gestión de fondos',
      detalle: `Fondo ${fund.nombre} (${codigo}) actualizado.`,
      valorAnterior: prevDesc,
      valorNuevo: `${fund.abierto ? 'Abierto' : 'Cerrado'} | Cupo ${fund.cupoMaximo} | Rend ${fund.rendimientoOfrecido}%`
    });

    return res.json({ ok: true, mensaje: `Fondo ${fund.nombre} actualizado.`, fund });
  } catch (err) {
    logError('PATCH /admin/governance/funds/:codigo', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al actualizar el fondo.' });
  }
}

export async function updateWithdrawalStatus(req, res) {
  try {
    const { retiroId } = req.params;
    const { estado, observacionAdmin = '' } = req.body || {};

    if (!['Aprobado', 'Pagado', 'Rechazado'].includes(estado)) {
      return res.status(400).json({ ok: false, mensaje: 'Estado de retiro inválido.' });
    }
    if (estado === 'Rechazado' && String(observacionAdmin).trim().length < 5) {
      return res.status(400).json({ ok: false, mensaje: 'Indica un motivo de rechazo (mínimo 5 caracteres).' });
    }

    const retiro = await WithdrawalRequest.findOne({ retiroId });
    if (!retiro) {
      return res.status(404).json({ ok: false, mensaje: 'Solicitud de retiro no encontrada.' });
    }

    const allowedTransitions = {
      Solicitado: ['Aprobado', 'Rechazado'],
      Aprobado: ['Pagado', 'Rechazado'],
      Pagado: [],
      Rechazado: []
    };
    if (!allowedTransitions[retiro.estado]?.includes(estado)) {
      return res.status(400).json({
        ok: false,
        mensaje: `No se puede pasar de ${retiro.estado} a ${estado}.`
      });
    }

    const prevEstado = retiro.estado;
    retiro.estado = estado;
    if (String(observacionAdmin).trim()) {
      retiro.observacionAdmin = String(observacionAdmin).trim();
    }
    await retiro.save();

    if (estado === 'Pagado') {
      const targetFund = await FundPool.findOne({ moneda: retiro.moneda });
      if (targetFund) {
        const nextCap = Math.max(targetFund.capitalColocado, targetFund.capitalAportado - retiro.monto);
        targetFund.capitalAportado = Number(nextCap.toFixed(2));
        await targetFund.save();
      }
    }

    await recordAuditLog({
      req,
      accion: `Gestión de retiro (${estado})`,
      modulo: 'Inversiones y retiros',
      detalle: `Retiro ${retiroId} de ${retiro.inversionistaNombre} (${retiro.monto} ${retiro.moneda}) actualizado.`,
      valorAnterior: prevEstado,
      valorNuevo: estado
    });

    return res.json({ ok: true, mensaje: `Retiro ${retiroId} marcado como ${estado}.`, retiro });
  } catch (err) {
    logError('PATCH /admin/governance/withdrawals/:retiroId', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al gestionar la solicitud de retiro.' });
  }
}

export async function createExchangeRate(req, res) {
  try {
    const { tasaVesUsd, observacion = '' } = req.body || {};
    const rateVal = Number(tasaVesUsd);
    if (!Number.isFinite(rateVal) || rateVal <= 0 || rateVal > 100000) {
      return res.status(400).json({ ok: false, mensaje: 'Ingresa una tasa VES/USD válida mayor a 0.' });
    }

    const latest = await ExchangeRate.findOne().sort({ fecha: -1 }).lean();
    const rateId = `FX-${Date.now()}`;
    const saved = await ExchangeRate.create({
      rateId,
      tasaVesUsd: Number(rateVal.toFixed(4)),
      registradoPor: req.sessionUser.usuario,
      observacion: String(observacion || 'Actualización administrativa de tasa oficial').trim(),
      fecha: new Date()
    });

    await recordAuditLog({
      req,
      accion: 'Actualización de tasa de cambio',
      modulo: 'Tasas de cambio',
      detalle: `Nueva tasa VES/USD aplicada únicamente a operaciones futuras. ${saved.observacion}`,
      valorAnterior: latest ? `${latest.tasaVesUsd} Bs/USD` : 'N/A',
      valorNuevo: `${saved.tasaVesUsd} Bs/USD`
    });

    return res.status(201).json({
      ok: true,
      mensaje: `Tasa actualizada a ${saved.tasaVesUsd} Bs/USD para futuras operaciones.`,
      exchangeRate: saved
    });
  } catch (err) {
    logError('POST /admin/governance/exchange-rates', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al registrar la tasa de cambio.' });
  }
}

export async function saveCreditProduct(req, res) {
  try {
    const {
      codigo,
      nombre,
      moneda,
      montoMinimo,
      montoMaximo,
      plazosPermitidos,
      tasaPuntajeAlto,
      tasaPuntajeMedio,
      tasaMoraAnual,
      activo = true
    } = req.body || {};

    if (!['USD', 'Bs'].includes(moneda) || !String(nombre || '').trim()) {
      return res.status(400).json({ ok: false, mensaje: 'Nombre y moneda válida (USD o Bs) son obligatorios.' });
    }

    const minM = Number(montoMinimo);
    const maxM = Number(montoMaximo);
    const tAlto = Number(tasaPuntajeAlto);
    const tMedio = Number(tasaPuntajeMedio);
    const tMora = Number(tasaMoraAnual);
    const plazos = Array.isArray(plazosPermitidos)
      ? plazosPermitidos.map(Number).filter((n) => Number.isFinite(n) && n > 0)
      : String(plazosPermitidos || '')
          .split(',')
          .map((v) => Number(v.trim()))
          .filter((n) => Number.isFinite(n) && n > 0);

    if (!(minM > 0 && maxM > minM)) {
      return res.status(400).json({ ok: false, mensaje: 'El monto máximo debe ser mayor al monto mínimo.' });
    }
    if (plazos.length === 0) {
      return res.status(400).json({ ok: false, mensaje: 'Define al menos un plazo permitido en meses.' });
    }
    if (!(tAlto > 0 && tMedio >= tAlto && tMora >= tMedio)) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Las tasas deben cumplir: puntaje alto <= puntaje medio <= tasa de mora.'
      });
    }

    const productCode = String(codigo || '').trim().toUpperCase() || `PROD-${moneda.toUpperCase()}-${Date.now().toString().slice(-4)}`;
    const existing = await CreditProduct.findOne({ codigo: productCode });

    if (existing) {
      const prev = `${existing.nombre} (${existing.montoMinimo}-${existing.montoMaximo} ${existing.moneda}, tasas ${existing.tasaPuntajeAlto}/${existing.tasaPuntajeMedio}%)`;
      existing.nombre = String(nombre).trim();
      existing.moneda = moneda;
      existing.montoMinimo = minM;
      existing.montoMaximo = maxM;
      existing.plazosPermitidos = plazos;
      existing.tasaPuntajeAlto = tAlto;
      existing.tasaPuntajeMedio = tMedio;
      existing.tasaMoraAnual = tMora;
      existing.activo = Boolean(activo);
      await existing.save();

      await recordAuditLog({
        req,
        accion: 'Edición de producto de crédito',
        modulo: 'Productos y tasas',
        detalle: `Producto ${productCode} actualizado.`,
        valorAnterior: prev,
        valorNuevo: `${existing.nombre} (${minM}-${maxM} ${moneda}, tasas ${tAlto}/${tMedio}%)`
      });

      return res.json({ ok: true, mensaje: `Producto ${existing.nombre} actualizado.`, product: existing });
    }

    const created = await CreditProduct.create({
      codigo: productCode,
      nombre: String(nombre).trim(),
      moneda,
      montoMinimo: minM,
      montoMaximo: maxM,
      plazosPermitidos: plazos,
      tasaPuntajeAlto: tAlto,
      tasaPuntajeMedio: tMedio,
      tasaMoraAnual: tMora,
      activo: Boolean(activo)
    });

    await recordAuditLog({
      req,
      accion: 'Creación de producto de crédito',
      modulo: 'Productos y tasas',
      detalle: `Nuevo producto ${created.nombre} (${productCode}) creado en ${moneda}.`,
      valorAnterior: null,
      valorNuevo: `${minM}-${maxM} ${moneda} | Tasas ${tAlto}% / ${tMedio}%`
    });

    return res.status(201).json({ ok: true, mensaje: `Producto ${created.nombre} creado.`, product: created });
  } catch (err) {
    logError('POST /admin/governance/products', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al guardar el producto de crédito.' });
  }
}

export async function updateScoringParams(req, res) {
  try {
    const {
      pesoIngresos,
      pesoAntiguedad,
      pesoHistorial,
      pesoCuotaIngreso,
      pesoReferencias,
      umbralAprobacionDirecta,
      umbralRevisionMin,
      maxRelacionCuotaIngresoPct
    } = req.body || {};

    const pIng = Number(pesoIngresos);
    const pAnt = Number(pesoAntiguedad);
    const pHis = Number(pesoHistorial);
    const pCuo = Number(pesoCuotaIngreso);
    const pRef = Number(pesoReferencias);
    const sumaPesos = pIng + pAnt + pHis + pCuo + pRef;

    if (sumaPesos !== 100) {
      return res.status(400).json({
        ok: false,
        mensaje: `La suma de los pesos del scoring debe ser exactamente 100% (actual: ${sumaPesos}%).`
      });
    }

    const uAprob = Number(umbralAprobacionDirecta);
    const uRev = Number(umbralRevisionMin);
    const maxRel = Number(maxRelacionCuotaIngresoPct);

    if (!(uRev >= 10 && uRev < uAprob && uAprob <= 100)) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Los umbrales deben cumplir: 10 <= revisión mínima < aprobación directa <= 100.'
      });
    }
    if (!(maxRel >= 15 && maxRel <= 75)) {
      return res.status(400).json({
        ok: false,
        mensaje: 'La relación máxima cuota/ingreso debe estar entre 15% y 75%.'
      });
    }

    await seedAdminDataIfEmpty();
    const config = await BankConfig.findOne({ configKey: 'global' });
    const prevVersion = `v${config.scoring.version} (${config.scoring.pesoIngresos}/${config.scoring.pesoAntiguedad}/${config.scoring.pesoHistorial}/${config.scoring.pesoCuotaIngreso}/${config.scoring.pesoReferencias})`;

    config.scoring = {
      pesoIngresos: pIng,
      pesoAntiguedad: pAnt,
      pesoHistorial: pHis,
      pesoCuotaIngreso: pCuo,
      pesoReferencias: pRef,
      umbralAprobacionDirecta: uAprob,
      umbralRevisionMin: uRev,
      maxRelacionCuotaIngresoPct: maxRel,
      version: Number(config.scoring.version || 1) + 1,
      actualizadoPor: req.sessionUser.usuario,
      actualizadoEn: new Date()
    };
    await config.save();

    const newVersionDesc = `v${config.scoring.version} (${pIng}/${pAnt}/${pHis}/${pCuo}/${pRef})`;
    await recordAuditLog({
      req,
      accion: 'Actualización de parámetros del scoring',
      modulo: 'Scoring',
      detalle: `Nueva versión ${newVersionDesc} con umbrales ${uRev}/${uAprob} y máx cuota/ingreso ${maxRel}%.`,
      valorAnterior: prevVersion,
      valorNuevo: newVersionDesc
    });

    return res.json({
      ok: true,
      mensaje: `Parámetros del scoring guardados como versión ${config.scoring.version}.`,
      scoring: config.scoring
    });
  } catch (err) {
    logError('PATCH /admin/governance/scoring', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al guardar los parámetros de scoring.' });
  }
}

export async function updateSystemParams(req, res) {
  try {
    const {
      umbralMorosidadAlertaPct,
      fondosMinimosAlertaUsd,
      diasMoraTempranaMax,
      diasMoraMediaMax,
      sesionExpiracionMin,
      maxIntentosLogin,
      montoRetiroAprobacionAdminUsd
    } = req.body || {};

    const moraPct = Number(umbralMorosidadAlertaPct);
    const fondosMin = Number(fondosMinimosAlertaUsd);
    const moraTemp = Number(diasMoraTempranaMax);
    const moraMed = Number(diasMoraMediaMax);
    const sesionMin = Number(sesionExpiracionMin);
    const maxIntentos = Number(maxIntentosLogin);
    const retiroMax = Number(montoRetiroAprobacionAdminUsd);

    if (
      !(moraPct > 0 && moraPct <= 50) ||
      !(fondosMin >= 1000) ||
      !(moraTemp >= 1 && moraMed > moraTemp) ||
      !(sesionMin >= 5 && sesionMin <= 120) ||
      !(maxIntentos >= 3 && maxIntentos <= 10) ||
      !(retiroMax >= 100)
    ) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Revisa los límites ingresados en los parámetros del sistema.'
      });
    }

    await seedAdminDataIfEmpty();
    const config = await BankConfig.findOne({ configKey: 'global' });
    const prev = JSON.stringify(config.sistema);

    config.sistema = {
      umbralMorosidadAlertaPct: moraPct,
      fondosMinimosAlertaUsd: fondosMin,
      diasMoraTempranaMax: moraTemp,
      diasMoraMediaMax: moraMed,
      sesionExpiracionMin: sesionMin,
      maxIntentosLogin: maxIntentos,
      montoRetiroAprobacionAdminUsd: retiroMax
    };
    await config.save();

    await recordAuditLog({
      req,
      accion: 'Actualización de parámetros del sistema',
      modulo: 'Parámetros del sistema',
      detalle: 'Se actualizaron los umbrales operativos, plazos de mora y límites de seguridad.',
      valorAnterior: prev,
      valorNuevo: JSON.stringify(config.sistema)
    });

    return res.json({
      ok: true,
      mensaje: 'Parámetros del sistema actualizados correctamente.',
      sistema: config.sistema
    });
  } catch (err) {
    logError('PATCH /admin/governance/system-params', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al guardar los parámetros del sistema.' });
  }
}

export async function attendSystemAlert(req, res) {
  try {
    const { alertaId } = req.params;
    const { notaAtencion } = req.body || {};
    if (typeof notaAtencion !== 'string' || notaAtencion.trim().length < 5) {
      return res.status(400).json({ ok: false, mensaje: 'Ingresa una nota de atención (mínimo 5 caracteres).' });
    }

    const alerta = await SystemAlert.findOne({ alertaId });
    if (!alerta) {
      return res.status(404).json({ ok: false, mensaje: 'Alerta no encontrada.' });
    }

    alerta.atendida = true;
    alerta.notaAtencion = notaAtencion.trim();
    alerta.atendidaPor = req.sessionUser.usuario;
    await alerta.save();

    await recordAuditLog({
      req,
      accion: 'Atención de alerta del sistema',
      modulo: 'Alertas',
      detalle: `Alerta ${alertaId} (${alerta.tipo}) marcada como atendida: ${alerta.notaAtencion}`,
      valorAnterior: 'Pendiente',
      valorNuevo: 'Atendida'
    });

    return res.json({ ok: true, mensaje: `Alerta ${alertaId} marcada como atendida.`, alerta });
  } catch (err) {
    logError('PATCH /admin/governance/alerts/:alertaId', err);
    return res.status(500).json({ ok: false, mensaje: 'Error al atender la alerta.' });
  }
}
