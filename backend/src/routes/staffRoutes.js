import { Router } from 'express';
import {
  changeStaffPassword,
  demoStaffLogin,
  getStaffOverview,
  requireStaffRole,
  staffLogin,
  verifyStaff2FA
} from '../controllers/staffAuthController.js';
import {
  claimSolicitud,
  createDecisionCorrection,
  decideSolicitud,
  getAnalystWorkspace,
  registerCobranzaGestion,
  releaseSolicitud
} from '../controllers/analystController.js';
import {
  checkLoginIpBlock,
  clearSessionCookie,
  requireActiveSession,
  requireTrustedOrigin
} from '../middlewares/security.js';

const router = Router();

router.post('/login', requireTrustedOrigin, checkLoginIpBlock, staffLogin);
router.post('/demo-login', requireTrustedOrigin, demoStaffLogin);
router.post('/verify-2fa', requireTrustedOrigin, checkLoginIpBlock, verifyStaff2FA);
router.post('/change-password', requireTrustedOrigin, requireActiveSession, requireStaffRole, changeStaffPassword);

router.post('/logout', requireTrustedOrigin, (_req, res) => {
  clearSessionCookie(res);
  return res.status(204).end();
});

router.get('/session', requireActiveSession, requireStaffRole, (req, res) => {
  return res.json({
    ok: true,
    expiresAt: req.sessionUser.exp,
    usuario: req.sessionUser.usuario,
    rol: req.sessionUser.rol
  });
});

router.get('/overview', requireActiveSession, requireStaffRole, getStaffOverview);

// Rutas operativas del Analista (y Admin)
router.get('/analyst/workspace', requireActiveSession, requireStaffRole, getAnalystWorkspace);
router.post('/analyst/solicitudes/:solicitudId/claim', requireTrustedOrigin, requireActiveSession, requireStaffRole, claimSolicitud);
router.post('/analyst/solicitudes/:solicitudId/release', requireTrustedOrigin, requireActiveSession, requireStaffRole, releaseSolicitud);
router.post('/analyst/solicitudes/:solicitudId/decide', requireTrustedOrigin, requireActiveSession, requireStaffRole, decideSolicitud);
router.post('/analyst/decisiones/:decisionId/correction', requireTrustedOrigin, requireActiveSession, requireStaffRole, createDecisionCorrection);
router.post('/analyst/cartera/:creditoId/cobranza', requireTrustedOrigin, requireActiveSession, requireStaffRole, registerCobranzaGestion);

export default router;
