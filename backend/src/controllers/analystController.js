import {
  SolicitudEvaluacion,
  DecisionAnalista,
  CreditoCartera,
  GestionCobranza
} from '../models/AnalystRecords.js';
import { logError } from '../middlewares/security.js';

const HOURS_MS = 60 * 60 * 1000;

  export async function seedAnalystCollectionsIfEmpty() {
    const solCount = await SolicitudEvaluacion.countDocuments();
    if (solCount === 0) {
      const now = Date.now();
      await SolicitudEvaluacion.insertMany([
        {
          solicitudId: 'SOL-2026-0841',
          solicitanteNombre: 'Luis Eduardo Ramírez',
          solicitanteCedula: 'V-21456908',
          actividad: 'Comerciante / Tienda de repuestos',
          antiguedadNegocio: '3 años y 4 meses',
          ingresosDeclarados: 1850,
          referencias: ['Comercializadora Centro C.A.', 'José A. Navarro (0414-8821044)'],
          documentosAdjuntos: ['Cédula de identidad (PDF)', 'Balance comercial 2026 (PDF)'],
          monto: 2400,
          moneda: 'USD',
          plazoMeses: 12,
          destino: 'Capital de trabajo e inventario',
          cuotaEstimada: 224.0,
          tasaSugerida: 14.0,
          puntajeScoring: 64,
          desgloseScoring: {
            ingresos: 18,
            antiguedad: 14,
            historialInterno: 12,
            cuotaIngreso: 11,
            referencias: 9
          },
          historialInterno: '1 crédito anterior liquidado a tiempo (2025).',
          alertas: ['Solicitud con más de 48h en cola de revisión manual.'],
          fechaEnvio: new Date(now - 62 * HOURS_MS),
          estado: 'En revisión',
          asignadoA: null
        },
        {
          solicitudId: 'SOL-2026-0842',
          solicitanteNombre: 'Andrea Paola Herrera',
          solicitanteCedula: 'V-26781234',
          actividad: 'Profesional Independiente (Diseño)',
          antiguedadNegocio: '1 año y 2 meses',
          ingresosDeclarados: 920,
          referencias: ['Estudio Creativo Sur', 'María Torres (0412-5190321)'],
          documentosAdjuntos: ['Cédula de identidad (JPG)', 'Cotización equipo de cómputo (PNG)'],
          monto: 1650,
          moneda: 'USD',
          plazoMeses: 4,
          destino: 'Línea de Producto: Computación y Laptops',
          cuotaEstimada: 412.5,
          tasaSugerida: 12.5,
          puntajeScoring: 54,
          desgloseScoring: {
            ingresos: 14,
            antiguedad: 9,
            historialInterno: 10,
            cuotaIngreso: 12,
            referencias: 9
          },
          historialInterno: 'Cliente nuevo sin créditos previos en Astro Bank.',
          alertas: [
            'La cuota estimada supera el 40% del ingreso mensual declarado (44.8%).',
            'Antigüedad laboral menor a 2 años.'
          ],
          fechaEnvio: new Date(now - 53 * HOURS_MS),
          estado: 'En revisión',
          asignadoA: null
        },
        {
          solicitudId: 'SOL-2026-0843',
          solicitanteNombre: 'Carlos Alberto Mendoza',
          solicitanteCedula: 'V-19876543',
          actividad: 'Empleado / Analista Logístico',
          antiguedadNegocio: '4 años y 8 meses',
          ingresosDeclarados: 48000,
          referencias: ['Logística Nacional C.A.', 'Pedro R. Díaz (0424-3019940)'],
          documentosAdjuntos: ['Cédula de identidad (PDF)', 'Constancia laboral (PDF)'],
          monto: 120000,
          moneda: 'Bs',
          plazoMeses: 12,
          destino: 'Remodelación de vivienda',
          cuotaEstimada: 11400,
          tasaSugerida: 14.0,
          puntajeScoring: 67,
          desgloseScoring: {
            ingresos: 19,
            antiguedad: 16,
            historialInterno: 14,
            cuotaIngreso: 10,
            referencias: 8
          },
          historialInterno: '2 cuotas pagadas puntualmente en línea general.',
          alertas: ['Relación cuota/ingreso en límite sugerido (23.7%).'],
          fechaEnvio: new Date(now - 26 * HOURS_MS),
          estado: 'En revisión',
          asignadoA: null
        },
        {
          solicitudId: 'SOL-2026-0844',
          solicitanteNombre: 'Valeria Alejandra Castillo',
          solicitanteCedula: 'V-27345678',
          actividad: 'Comerciante / Repostería artesanal',
          antiguedadNegocio: '11 meses',
          ingresosDeclarados: 28500,
          referencias: ['Distribuidora Dulce Hogar'],
          documentosAdjuntos: ['Cédula de identidad (PDF)', 'Foto horno industrial (JPG)'],
          monto: 65000,
          moneda: 'Bs',
          plazoMeses: 6,
          destino: 'Línea de Producto: Equipos de cocina',
          cuotaEstimada: 11850,
          tasaSugerida: 12.5,
          puntajeScoring: 52,
          desgloseScoring: {
            ingresos: 12,
            antiguedad: 8,
            historialInterno: 10,
            cuotaIngreso: 13,
            referencias: 9
          },
          historialInterno: 'Sin historial crediticio interno.',
          alertas: [
            'La cuota supera el 40% del ingreso declarado (41.5%).',
            'Negocio con menos de 1 año de antigüedad.'
          ],
          fechaEnvio: new Date(now - 7 * HOURS_MS),
          estado: 'En revisión',
          asignadoA: null
        }
      ]);
    }

    const carteraCount = await CreditoCartera.countDocuments();
    if (carteraCount === 0) {
      await CreditoCartera.insertMany([
        {
          creditoId: 'CR-56201598734',
          clienteNombre: 'Enyerbert Daniel Morales',
          clienteCedula: 'V-24890123',
          telefonoContacto: '0412-3807072',
          tipo: 'Financiamiento Personal',
          moneda: 'Bs',
          montoOriginal: 240000,
          saldoPendiente: 175600,
          proximaCuotaMonto: 20881.16,
          proximaCuotaFecha: '05/12/2026',
          cuotasPagadas: 3,
          cuotasTotales: 12,
          estado: 'Al día',
          diasAtraso: 0,
          montoVencido: 0,
          interesMoratorio: 0
        },
        {
          creditoId: 'CR-47899614837',
          clienteNombre: 'Mariana Sofia Rodriguez',
          clienteCedula: 'V-22145678',
          telefonoContacto: '0424-8901234',
          tipo: 'Producto Comercial',
          moneda: 'USD',
          montoOriginal: 1800,
          saldoPendiente: 1200,
          proximaCuotaMonto: 300,
          proximaCuotaFecha: '18/11/2026',
          cuotasPagadas: 2,
          cuotasTotales: 6,
          estado: 'En mora',
          diasAtraso: 13,
          montoVencido: 300,
          interesMoratorio: 14.5
        },
        {
          creditoId: 'CR-38910421902',
          clienteNombre: 'Ricardo José Peña',
          clienteCedula: 'V-18442910',
          telefonoContacto: '0414-7723412',
          tipo: 'Financiamiento Personal',
          moneda: 'USD',
          montoOriginal: 3200,
          saldoPendiente: 2450,
          proximaCuotaMonto: 310,
          proximaCuotaFecha: '12/10/2026',
          cuotasPagadas: 3,
          cuotasTotales: 12,
          estado: 'En mora',
          diasAtraso: 50,
          montoVencido: 620,
          interesMoratorio: 68.2
        },
        {
          creditoId: 'CR-29011847210',
          clienteNombre: 'Héctor Alejandro Silva',
          clienteCedula: 'V-15229840',
          telefonoContacto: '0416-4120987',
          tipo: 'Financiamiento Empresarial',
          moneda: 'USD',
          montoOriginal: 5500,
          saldoPendiente: 4820,
          proximaCuotaMonto: 520,
          proximaCuotaFecha: '15/08/2026',
          cuotasPagadas: 1,
          cuotasTotales: 12,
          estado: 'En mora',
          diasAtraso: 108,
          montoVencido: 1560,
          interesMoratorio: 245.8
        },
        {
          creditoId: 'CR-61290481122',
          clienteNombre: 'Gabriela Valentina Pérez',
          clienteCedula: 'V-25908112',
          telefonoContacto: '0426-9918273',
          tipo: 'Línea General',
          moneda: 'Bs',
          montoOriginal: 65000,
          saldoPendiente: 42000,
          proximaCuotaMonto: 11000,
          proximaCuotaFecha: '08/12/2026',
          cuotasPagadas: 2,
          cuotasTotales: 6,
          estado: 'Al día',
          diasAtraso: 0,
          montoVencido: 0,
          interesMoratorio: 0
        }
      ]);

      await GestionCobranza.insertMany([
        {
          gestionId: 'COB-1001',
          creditoId: 'CR-29011847210',
          analistaUsuario: 'sistema.cobranza',
          canal: 'Llamada telefónica',
          resultado: 'Solicita prórroga',
          promesaFecha: '20/11/2026',
          promesaMonto: 780,
          notas: 'Cliente indicó retraso en cobranza de facturas de su comercio; prometió abono parcial.',
          fechaGestion: new Date(Date.now() - 12 * 24 * HOURS_MS)
        },
        {
          gestionId: 'COB-1002',
          creditoId: 'CR-38910421902',
          analistaUsuario: 'sistema.cobranza',
          canal: 'Mensaje SMS / WhatsApp',
          resultado: 'Sin respuesta',
          promesaFecha: '',
          promesaMonto: null,
          notas: 'Se envió recordatorio preventivo de 2 cuotas vencidas.',
          fechaGestion: new Date(Date.now() - 5 * 24 * HOURS_MS)
        }
      ]);
    }
  }

  export const getAnalystWorkspace = async (req, res) => {
    try {
      await seedAnalystCollectionsIfEmpty();

      const currentUser = req.sessionUser.usuario;
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const fortyEightHoursAgo = Date.now() - 48 * HOURS_MS;

      const [solicitudes, decisiones, cartera, gestiones] = await Promise.all([
        SolicitudEvaluacion.find().sort({ fechaEnvio: 1 }).lean(),
        DecisionAnalista.find({ analistaUsuario: currentUser }).sort({ fechaDecision: -1 }).lean(),
        CreditoCartera.find().sort({ diasAtraso: -1 }).lean(),
        GestionCobranza.find().sort({ fechaGestion: -1 }).lean()
      ]);

      const pendientes = solicitudes.filter((s) => s.estado === 'En revisión');
      const esperandoDemasiado = pendientes.filter((s) => new Date(s.fechaEnvio).getTime() <= fortyEightHoursAgo).length;
      const asignadosAMi = pendientes.filter((s) => s.asignadoA === currentUser).length;

      const decisionesHoy = decisiones.filter((d) => new Date(d.fechaDecision) >= startOfToday);
      const aprobadasHoy = decisionesHoy.filter((d) => d.tipoDecision === 'Aprobar' || d.tipoDecision === 'Aprobar con ajustes').length;
      const rechazadasHoy = decisionesHoy.filter((d) => d.tipoDecision === 'Rechazar').length;
      const creditosEnMora = cartera.filter((c) => c.estado === 'En mora').length;

      return res.json({
        ok: true,
        resumen: {
          pendientesRevision: pendientes.length,
          esperandoDemasiado,
          asignadosAMi,
          resueltasHoy: decisionesHoy.length,
          aprobadasHoy,
          rechazadasHoy,
          creditosEnMora
        },
        solicitudes,
        decisiones,
        cartera,
        gestiones
      });
    } catch (error) {
      logError('getAnalystWorkspace', error);
      return res.status(500).json({ ok: false, mensaje: 'Error al cargar la bandeja del analista.' });
    }
  };

  /**
   * Control de concurrencia: toma el caso de forma atómica si no está asignado a otro analista.
   */
  export const claimSolicitud = async (req, res) => {
    try {
      const { solicitudId } = req.params;
      const currentUser = req.sessionUser.usuario;

      const updated = await SolicitudEvaluacion.findOneAndUpdate(
        {
          solicitudId,
          estado: 'En revisión',
          $or: [{ asignadoA: null }, { asignadoA: '' }, { asignadoA: currentUser }]
        },
        {
          $set: { asignadoA: currentUser, asignadoEn: new Date() }
        },
        { new: true }
      ).lean();

      if (!updated) {
        const existing = await SolicitudEvaluacion.findOne({ solicitudId }).lean();
        if (!existing) {
          return res.status(404).json({ ok: false, mensaje: 'Solicitud no encontrada.' });
        }
        if (existing.estado !== 'En revisión') {
          return res.status(409).json({ ok: false, mensaje: `La solicitud ya fue resuelta (${existing.estado}).` });
        }
        return res.status(409).json({
          ok: false,
          mensaje: `Caso bloqueado: otro analista (@${existing.asignadoA}) ya tomó esta solicitud.`
        });
      }

      return res.json({
        ok: true,
        mensaje: `Caso ${solicitudId} asignado exclusivamente a @${currentUser}.`,
        solicitud: updated
      });
    } catch (error) {
      logError('claimSolicitud', error);
      return res.status(500).json({ ok: false, mensaje: 'Error al tomar la solicitud.' });
    }
  };

  export const releaseSolicitud = async (req, res) => {
    try {
      const { solicitudId } = req.params;
      const currentUser = req.sessionUser.usuario;
      const isAdmin = req.sessionUser.rol === 'admin';

      const query = isAdmin
        ? { solicitudId, estado: 'En revisión' }
        : { solicitudId, estado: 'En revisión', asignadoA: currentUser };

      const updated = await SolicitudEvaluacion.findOneAndUpdate(
        query,
        { $set: { asignadoA: null, asignadoEn: null } },
        { new: true }
      ).lean();

      if (!updated) {
        return res.status(409).json({ ok: false, mensaje: 'No puedes liberar este caso.' });
      }

      return res.json({ ok: true, mensaje: `Caso ${solicitudId} liberado a la cola.`, solicitud: updated });
    } catch (error) {
      logError('releaseSolicitud', error);
      return res.status(500).json({ ok: false, mensaje: 'Error al liberar el caso.' });
    }
  };

  /**
   * Registra la decisión final del analista (Aprobar, Aprobar con ajustes, Rechazar, Solicitar más información)
   * creando un registro inmutable en DecisionAnalista.
   */
  export const decideSolicitud = async (req, res) => {
    try {
      const { solicitudId } = req.params;
      const currentUser = req.sessionUser.usuario;
      const { tipoDecision, montoAprobado, plazoAprobado, motivo, notas } = req.body || {};

      const VALID_TYPES = ['Aprobar', 'Aprobar con ajustes', 'Rechazar', 'Solicitar más información'];
      if (!VALID_TYPES.includes(tipoDecision)) {
        return res.status(400).json({ ok: false, mensaje: 'Tipo de decisión no válido.' });
      }

      const solicitud = await SolicitudEvaluacion.findOne({ solicitudId });
      if (!solicitud) {
        return res.status(404).json({ ok: false, mensaje: 'Solicitud no encontrada.' });
      }
      if (solicitud.estado !== 'En revisión') {
        return res.status(409).json({ ok: false, mensaje: 'Esta solicitud ya fue procesada anteriormente.' });
      }
      if (solicitud.asignadoA && solicitud.asignadoA !== currentUser) {
        return res.status(409).json({
          ok: false,
          mensaje: `Este caso está bloqueado por @${solicitud.asignadoA}.`
        });
      }

      let finalMonto = solicitud.monto;
      let finalPlazo = solicitud.plazoMeses;

      if (tipoDecision === 'Aprobar con ajustes') {
        const m = Number(montoAprobado);
        const p = Number(plazoAprobado);
        const minMonto = Math.round(solicitud.monto * 0.5);
        if (!Number.isFinite(m) || m < minMonto || m > solicitud.monto) {
          return res.status(400).json({
            ok: false,
            mensaje: `El monto ajustado debe estar entre ${minMonto} y ${solicitud.monto} ${solicitud.moneda} (límites administrativos).`
          });
        }
        if (!Number.isInteger(p) || p < 3 || p > 24) {
          return res.status(400).json({ ok: false, mensaje: 'El plazo ajustado debe ser entre 3 y 24 meses.' });
        }
        finalMonto = m;
        finalPlazo = p;
      }

      if (tipoDecision === 'Rechazar' && (typeof motivo !== 'string' || !motivo.trim())) {
        return res.status(400).json({ ok: false, mensaje: 'Debes seleccionar un motivo de rechazo.' });
      }

      if (tipoDecision === 'Solicitar más información' && (typeof notas !== 'string' || !notas.trim())) {
        return res.status(400).json({ ok: false, mensaje: 'Indica al cliente qué información o documento falta.' });
      }

      const STATE_MAP = {
        Aprobar: 'Aprobado',
        'Aprobar con ajustes': 'Aprobado con ajustes',
        Rechazar: 'Rechazado',
        'Solicitar más información': 'Información solicitada'
      };

      solicitud.estado = STATE_MAP[tipoDecision];
      solicitud.asignadoA = currentUser;
      solicitud.asignadoEn = solicitud.asignadoEn || new Date();
      await solicitud.save();

      const decisionRecord = await DecisionAnalista.create({
        decisionId: `DEC-${Date.now().toString().slice(-6)}`,
        solicitudId: solicitud.solicitudId,
        solicitanteNombre: solicitud.solicitanteNombre,
        analistaUsuario: currentUser,
        tipoDecision,
        montoAprobado: ['Aprobar', 'Aprobar con ajustes'].includes(tipoDecision) ? finalMonto : null,
        moneda: solicitud.moneda,
        plazoAprobado: ['Aprobar', 'Aprobar con ajustes'].includes(tipoDecision) ? finalPlazo : null,
        tasaAplicada: ['Aprobar', 'Aprobar con ajustes'].includes(tipoDecision) ? solicitud.tasaSugerida : null,
        motivo: typeof motivo === 'string' ? motivo.trim() : '',
        notas: typeof notas === 'string' ? notas.trim() : '',
        esCorreccionDe: null,
        fechaDecision: new Date()
      });

      return res.json({
        ok: true,
        mensaje: `Decisión registrada (${tipoDecision}) para ${solicitud.solicitudId}.`,
        decision: decisionRecord
      });
    } catch (error) {
      logError('decideSolicitud', error);
      return res.status(500).json({ ok: false, mensaje: 'Error al registrar la decisión.' });
    }
  };

  /**
   * Inmutabilidad de decisiones: las decisiones previas no se editan ni borran;
   * las correcciones se agregan como un registro nuevo vinculado.
   */
  export const createDecisionCorrection = async (req, res) => {
    try {
      const { decisionId } = req.params;
      const currentUser = req.sessionUser.usuario;
      const { tipoDecision, notas, motivo } = req.body || {};

      const original = await DecisionAnalista.findOne({ decisionId, analistaUsuario: currentUser }).lean();
      if (!original) {
        return res.status(404).json({ ok: false, mensaje: 'Decisión original no encontrada.' });
      }
      if (typeof notas !== 'string' || !notas.trim()) {
        return res.status(400).json({ ok: false, mensaje: 'Debes indicar la observación de la corrección.' });
      }

      const VALID_TYPES = ['Aprobar', 'Aprobar con ajustes', 'Rechazar', 'Solicitar más información'];
      const finalType = VALID_TYPES.includes(tipoDecision) ? tipoDecision : original.tipoDecision;

      const correction = await DecisionAnalista.create({
        decisionId: `DEC-${Date.now().toString().slice(-6)}`,
        solicitudId: original.solicitudId,
        solicitanteNombre: original.solicitanteNombre,
        analistaUsuario: currentUser,
        tipoDecision: finalType,
        montoAprobado: original.montoAprobado,
        moneda: original.moneda,
        plazoAprobado: original.plazoAprobado,
        tasaAplicada: original.tasaAplicada,
        motivo: typeof motivo === 'string' && motivo.trim() ? motivo.trim() : original.motivo,
        notas: notas.trim(),
        esCorreccionDe: original.decisionId,
        fechaDecision: new Date()
      });

      return res.status(201).json({
        ok: true,
        mensaje: `Corrección registrada como nuevo asiento (${correction.decisionId}).`,
        decision: correction
      });
    } catch (error) {
      logError('createDecisionCorrection', error);
      return res.status(500).json({ ok: false, mensaje: 'Error al registrar la corrección.' });
    }
  };

  /**
   * Gestión de cobranza sobre un crédito en mora.
   */
  export const registerCobranzaGestion = async (req, res) => {
    try {
      const { creditoId } = req.params;
      const currentUser = req.sessionUser.usuario;
      const { canal, resultado, promesaFecha, promesaMonto, notas } = req.body || {};

      const credit = await CreditoCartera.findOne({ creditoId }).lean();
      if (!credit) {
        return res.status(404).json({ ok: false, mensaje: 'Crédito no encontrado.' });
      }
      if (typeof notas !== 'string' || !notas.trim()) {
        return res.status(400).json({ ok: false, mensaje: 'Ingresa las notas del contacto realizado.' });
      }

      const gestion = await GestionCobranza.create({
        gestionId: `COB-${Date.now().toString().slice(-6)}`,
        creditoId,
        analistaUsuario: currentUser,
        canal,
        resultado,
        promesaFecha: typeof promesaFecha === 'string' ? promesaFecha.trim() : '',
        promesaMonto: promesaMonto ? Number(promesaMonto) : null,
        notas: notas.trim(),
        fechaGestion: new Date()
      });

      return res.status(201).json({
        ok: true,
        mensaje: `Gestión de cobranza (${gestion.gestionId}) guardada.`,
        gestion
      });
    } catch (error) {
      logError('registerCobranzaGestion', error);
      return res.status(500).json({ ok: false, mensaje: 'Error al registrar la gestión de cobranza.' });
    }
  };
