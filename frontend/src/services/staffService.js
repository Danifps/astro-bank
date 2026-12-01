const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const STAFF_SESSION_KEY = 'astro_staff_user';
export const STAFF_MAX_SESSION_MS = 15 * 60 * 1000;

async function jsonRequest(url, options = {}) {
  try {
    const response = await fetch(url, {
      credentials: 'include',
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {})
      }
    });
    const data = await response.json().catch(() => ({}));
    return { status: response.status, okResponse: response.ok, ...data };
  } catch (error) {
    console.error('Staff API error:', error);
    return {
      ok: false,
      offline: true,
      mensaje: 'No se pudo conectar con el servidor de Astro Bank.'
    };
  }
}

export const staffService = {
  saveSession(usuario, authMeta = {}) {
    const expiresAt = typeof authMeta.expiresAt === 'number'
      ? authMeta.expiresAt
      : Date.now() + STAFF_MAX_SESSION_MS;
    const sessionData = { ...usuario, expiresAt };
    sessionStorage.setItem(STAFF_SESSION_KEY, JSON.stringify(sessionData));
    return sessionData;
  },

  getActiveSession() {
    try {
      const raw = sessionStorage.getItem(STAFF_SESSION_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw);
      if (
        !session ||
        !['admin', 'analista'].includes(session.rol) ||
        typeof session.expiresAt !== 'number' ||
        Date.now() >= session.expiresAt
      ) {
        sessionStorage.removeItem(STAFF_SESSION_KEY);
        return null;
      }
      return session;
    } catch {
      sessionStorage.removeItem(STAFF_SESSION_KEY);
      return null;
    }
  },

  clearSession() {
    sessionStorage.removeItem(STAFF_SESSION_KEY);
  },

  async login(identificador, clave) {
    return jsonRequest(`${API_URL}/staff/login`, {
      method: 'POST',
      body: JSON.stringify({ identificador, clave })
    });
  },

  async demoLogin(rol = 'analista') {
    const safeRole = rol === 'admin' ? 'admin' : 'analista';
    return jsonRequest(`${API_URL}/staff/demo-login`, {
      method: 'POST',
      body: JSON.stringify({ rol: safeRole })
    });
  },

  async verify2FA(challengeToken, codigo) {
    return jsonRequest(`${API_URL}/staff/verify-2fa`, {
      method: 'POST',
      body: JSON.stringify({ challengeToken, codigo })
    });
  },

  async changePassword(claveActual, nuevaClave) {
    return jsonRequest(`${API_URL}/staff/change-password`, {
      method: 'POST',
      body: JSON.stringify({ claveActual, nuevaClave })
    });
  },

  async verifySession() {
    return jsonRequest(`${API_URL}/staff/session`, { method: 'GET' });
  },

  async logout() {
    this.clearSession();
    try {
      await fetch(`${API_URL}/staff/logout`, {
        method: 'POST',
        credentials: 'include'
      });
    } catch {
      // ignore network failure on logout
    }
  },

  async getOverview() {
    return jsonRequest(`${API_URL}/staff/overview`, { method: 'GET' });
  },

  async getAnalysts() {
    return jsonRequest(`${API_URL}/admin/analysts`, { method: 'GET' });
  },

  async createAnalyst(payload) {
    return jsonRequest(`${API_URL}/admin/analysts`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async updateAnalystStatus(usuario, estado_cuenta) {
    return jsonRequest(`${API_URL}/admin/analysts/${encodeURIComponent(usuario)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ estado_cuenta })
    });
  },

  async getBlacklist() {
    return jsonRequest(`${API_URL}/admin/blacklist`, { method: 'GET' });
  },

  async unblockIp(ip) {
    return jsonRequest(`${API_URL}/admin/blacklist/${encodeURIComponent(ip)}`, {
      method: 'DELETE'
    });
  },

  async getAnalystWorkspace() {
    return jsonRequest(`${API_URL}/staff/analyst/workspace`, { method: 'GET' });
  },

  async claimSolicitud(solicitudId) {
    return jsonRequest(`${API_URL}/staff/analyst/solicitudes/${encodeURIComponent(solicitudId)}/claim`, {
      method: 'POST'
    });
  },

  async releaseSolicitud(solicitudId) {
    return jsonRequest(`${API_URL}/staff/analyst/solicitudes/${encodeURIComponent(solicitudId)}/release`, {
      method: 'POST'
    });
  },

  async decideSolicitud(solicitudId, payload) {
    return jsonRequest(`${API_URL}/staff/analyst/solicitudes/${encodeURIComponent(solicitudId)}/decide`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async createDecisionCorrection(decisionId, payload) {
    return jsonRequest(`${API_URL}/staff/analyst/decisiones/${encodeURIComponent(decisionId)}/correction`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async registerCobranzaGestion(creditoId, payload) {
    return jsonRequest(`${API_URL}/staff/analyst/cartera/${encodeURIComponent(creditoId)}/cobranza`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async getAdminGovernanceOverview() {
    return jsonRequest(`${API_URL}/admin/governance/overview`);
  },

  async editAnalystContact(usuario, payload) {
    return jsonRequest(`${API_URL}/admin/analysts/${encodeURIComponent(usuario)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  async resetAnalystPassword(usuario) {
    return jsonRequest(`${API_URL}/admin/analysts/${encodeURIComponent(usuario)}/reset-password`, {
      method: 'POST'
    });
  },

  async getAnalystActivity(usuario) {
    return jsonRequest(`${API_URL}/admin/analysts/${encodeURIComponent(usuario)}/activity`);
  },

  async inspectUserDetail(usuario) {
    return jsonRequest(`${API_URL}/admin/governance/users/${encodeURIComponent(usuario)}`);
  },

  async toggleUserBlock(usuario, payload) {
    return jsonRequest(`${API_URL}/admin/governance/users/${encodeURIComponent(usuario)}/block`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  async updateUserDocStatus(usuario, payload) {
    return jsonRequest(`${API_URL}/admin/governance/users/${encodeURIComponent(usuario)}/docs`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  async reassignSolicitud(solicitudId, payload) {
    return jsonRequest(`${API_URL}/admin/governance/solicitudes/${encodeURIComponent(solicitudId)}/reassign`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  async getCreditoAmortizacionDetalle(creditoId) {
    return jsonRequest(`${API_URL}/admin/governance/creditos/${encodeURIComponent(creditoId)}`);
  },

  async applyCreditAdminAction(creditoId, payload) {
    return jsonRequest(`${API_URL}/admin/governance/creditos/${encodeURIComponent(creditoId)}/action`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async toggleFundStatus(codigo, payload) {
    return jsonRequest(`${API_URL}/admin/governance/funds/${encodeURIComponent(codigo)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  async updateWithdrawalStatus(retiroId, payload) {
    return jsonRequest(`${API_URL}/admin/governance/withdrawals/${encodeURIComponent(retiroId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  async createExchangeRate(payload) {
    return jsonRequest(`${API_URL}/admin/governance/exchange-rates`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async saveCreditProduct(payload) {
    return jsonRequest(`${API_URL}/admin/governance/products`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async updateScoringParams(payload) {
    return jsonRequest(`${API_URL}/admin/governance/scoring`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  async updateSystemParams(payload) {
    return jsonRequest(`${API_URL}/admin/governance/system-params`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  async attendSystemAlert(alertaId, payload) {
    return jsonRequest(`${API_URL}/admin/governance/alerts/${encodeURIComponent(alertaId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  }
};
