const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const SESSION_STORAGE_KEY = 'astro_user';
export const MAX_SESSION_MS = 10 * 60 * 1000;

const LOCAL_PROVISIONAL_USERS = {
  cliente: {
    usuario: 'demo.persona',
    rol: 'cliente',
    nombre: 'Daniel Alejandro Morales',
    cedula: 'V-24890123',
    rif: '',
    perfil: 'Personas',
    correo: 'daniel.morales@astrobank.com',
    telefono: '0412-3807072',
    fechaNacimiento: '1995-08-20',
    datosInversionista: null,
    isDemo: true,
    localDemoOnly: true
  },
  inversionista: {
    usuario: 'demo.inversionista',
    rol: 'inversionista',
    nombre: 'Mariana Sofía Mendoza',
    cedula: 'V-19876543',
    rif: 'V-19876543-0',
    perfil: 'Inversionista',
    correo: 'mariana.inversor@astrobank.com',
    telefono: '0414-5550142',
    fechaNacimiento: '1990-05-15',
    datosInversionista: {
      origen_fondos: 'Ahorros personales',
      capital_estimado: '$2,000 a $10,000 USD',
      es_pep: false,
      experiencia: 'Intermedio',
      tolerancia_riesgo: 'Moderado',
      nivel_riesgo_recomendado: 'Medio',
      horizonte_inversion: 'Mediano plazo (6 a 12 meses)',
      objetivo_principal: 'Generar ingresos pasivos mensuales',
      declaracion_origen_licito: true
    },
    isDemo: true,
    localDemoOnly: true
  }
};

async function postRegistration(endpoint, payload, documentFile, fallbackMessage) {
  try {
    const formData = new FormData();
    formData.append('payload', JSON.stringify(payload));
    formData.append('archivoDocumento', documentFile);

    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      credentials: 'include',
      body: formData
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`Error en ${endpoint}:`, error);
    return {
      ok: false,
      mensaje: fallbackMessage
    };
  }
}

export const authService = {
  saveSession(usuario, authMeta = {}) {
    const expiresAt = typeof authMeta.expiresAt === 'number'
      ? authMeta.expiresAt
      : Date.now() + MAX_SESSION_MS;

    const sessionData = { ...usuario, expiresAt };

    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
    return sessionData;
  },

  getActiveSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;

      const session = JSON.parse(raw);
      if (!session || typeof session.expiresAt !== 'number' || Date.now() >= session.expiresAt) {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        return null;
      }

      return session;
    } catch {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
  },

  clearSession() {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(SESSION_STORAGE_KEY);
  },

  async logout() {
    this.clearSession();
    try {
      const response = await fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error(`Logout rechazado (${response.status}).`);
      }
    } catch (error) {
      console.error('Error al cerrar la sesión en el servidor:', error);
      return false;
    }
  },

  async verifySession() {
    try {
      const response = await fetch(`${API_URL}/auth/session`, {
        method: 'GET',
        credentials: 'include'
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return {
          ok: false,
          expired: Boolean(data.expired),
          mensaje: data.mensaje || 'Sesión expirada.'
        };
      }

      return data;
    } catch (error) {
      console.error('No se pudo verificar la sesión con el servidor:', error);
      return { ok: false, offline: true, expired: false };
    }
  },

  /**
   * Iniciar sesión en Astro Bank
   * @param {string} usuarioOCedula Nombre de usuario o cédula
   * @param {string} claveAcceso Contraseña
   */
  async login(usuarioOCedula, claveAcceso) {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ usuarioOCedula, claveAcceso })
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error en authService.login:', error);
      return {
        ok: false,
        mensaje: 'No se pudo conectar con el servidor de Astro Bank (http://localhost:4000). Asegúrate de que el backend esté iniciado.'
      };
    }
  },

  /**
   * Acceso provisional en entorno local/desarrollo para Personas o Inversionistas.
   * @param {'cliente' | 'inversionista'} tipo
   */
  async demoLogin(tipo = 'cliente') {
    const safeType = tipo === 'inversionista' ? 'inversionista' : 'cliente';
    try {
      const response = await fetch(`${API_URL}/auth/demo-login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ tipo: safeType })
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok && data?.ok && data?.usuario) {
        return data;
      }

      if (import.meta.env.DEV) {
        return {
          ok: true,
          usuario: LOCAL_PROVISIONAL_USERS[safeType],
          expiresAt: Date.now() + MAX_SESSION_MS,
          sessionDurationMs: MAX_SESSION_MS
        };
      }

      return {
        ok: false,
        mensaje: data?.mensaje || 'El acceso provisional no está habilitado.'
      };
    } catch {
      if (import.meta.env.DEV) {
        return {
          ok: true,
          usuario: LOCAL_PROVISIONAL_USERS[safeType],
          expiresAt: Date.now() + MAX_SESSION_MS,
          sessionDurationMs: MAX_SESSION_MS
        };
      }
      return {
        ok: false,
        mensaje: 'No se pudo conectar con el servidor de Astro Bank.'
      };
    }
  },

  /**
   * Registro completo de cliente natural
   * @param {object} payload Objeto con { usuario, perfil }
   */
  async register(payload, documentFile) {
    return postRegistration(
      '/auth/register',
      payload,
      documentFile,
      'No se pudo conectar con el servidor de Astro Bank para registrar el cliente.'
    );
  },

  /**
   * Registro completo de inversionista
   * @param {object} payload Objeto con { usuario, perfil }
   */
  async registerInvestor(payload, documentFile) {
    return postRegistration(
      '/auth/register-investor',
      payload,
      documentFile,
      'No se pudo conectar con el servidor de Astro Bank para registrar el inversionista.'
    );
  }
};
