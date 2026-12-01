import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Upload,
  FileCheck,
  Info,
  AlertCircle,
  ShieldCheck,
  Loader2,
  Shield,
  TrendingUp,
  Flame,
  Check
} from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { authService } from '../services/authService';
import {
  VENEZUELA_ESTADOS,
  validateEmailAddress,
  formatToDDMMYY,
  getEighteenYearsAgoDateString,
  validateDateOfBirth,
  validateCredentialsStep
} from '../utils/registrationValidation';
import '../styles/Register.css';

const TOTAL_STEPS = 8;

const STEPS_CONFIG = [
  {
    id: 1,
    title: 'Documento de Identidad',
    subtitle: 'Ingresa tu cédula oficial, foto o PDF legible y tu RIF si posees uno.',
    category: 'Identidad'
  },
  {
    id: 2,
    title: '¿Cómo te llamas?',
    subtitle: 'Ingresa tus nombres y apellidos separados, tal como figuran en tu documento.',
    category: 'Nombre'
  },
  {
    id: 3,
    title: 'Datos Personales',
    subtitle: 'Selecciona tu fecha de nacimiento en el calendario y tu género.',
    category: 'Perfil'
  },
  {
    id: 4,
    title: 'Dirección de Residencia',
    subtitle: 'Indica tu ubicación domiciliaria normalizada para registro de inversor.',
    category: 'Dirección'
  },
  {
    id: 5,
    title: 'Actividad Económica y Origen de Fondos',
    subtitle: 'Declara tu actividad principal, procedencia de fondos y capital estimado.',
    category: 'Finanzas'
  },
  {
    id: 6,
    title: 'Perfil de Inversionista',
    subtitle: 'Define tu experiencia, tolerancia al riesgo y horizonte para recomendarte planes.',
    category: 'Perfil de Inversión'
  },
  {
    id: 7,
    title: 'Información de Contacto',
    subtitle: 'Teléfono y correo electrónico verificado para alertas y reportes de portafolio.',
    category: 'Contacto'
  },
  {
    id: 8,
    title: 'Seguridad y Declaración Jurada',
    subtitle: 'Establece tus credenciales privadas y confirma el origen lícito de tus fondos.',
    category: 'Seguridad'
  }
];

const ORIGEN_FONDOS_OPTIONS = [
  'Ahorros personales',
  'Salario u honorarios profesionales',
  'Ganancias comerciales / empresariales',
  'Venta de bienes o inmuebles',
  'Herencia o donación'
];

const CAPITAL_ESTIMADO_OPTIONS = [
  'Menos de $500 USD',
  '$500 a $2,000 USD',
  '$2,000 a $10,000 USD',
  'Más de $10,000 USD'
];

const EXPERIENCIA_OPTIONS = [
  {
    value: 'Principiante',
    title: 'Principiante',
    desc: 'Primera vez invirtiendo'
  },
  {
    value: 'Intermedio',
    title: 'Intermedio',
    desc: 'He invertido antes en instrumentos básicos'
  },
  {
    value: 'Avanzado',
    title: 'Avanzado',
    desc: 'Manejo portafolios o activos con frecuencia'
  }
];

const RIESGO_OPTIONS = [
  {
    value: 'Conservador',
    title: 'Conservador',
    desc: 'Prefiero bajo riesgo y rendimientos estables',
    tag: 'Riesgo Bajo',
    icon: Shield
  },
  {
    value: 'Moderado',
    title: 'Moderado',
    desc: 'Busco equilibrio entre seguridad y rentabilidad',
    tag: 'Riesgo Medio',
    icon: TrendingUp
  },
  {
    value: 'Arriesgado',
    title: 'Arriesgado',
    desc: 'Acepto mayor volatilidad para buscar rendimientos más altos',
    tag: 'Riesgo Alto',
    icon: Flame
  }
];

const HORIZONTE_OPTIONS = [
  { value: 'Corto plazo (3 a 6 meses)', shortLabel: 'Corto plazo', sub: '3 a 6 meses' },
  { value: 'Mediano plazo (6 a 12 meses)', shortLabel: 'Mediano plazo', sub: '6 a 12 meses' },
  { value: 'Largo plazo (Más de 1 año)', shortLabel: 'Largo plazo', sub: 'Más de 1 año' }
];

const OBJETIVO_OPTIONS = [
  'Proteger mis ahorros / Preservar capital',
  'Generar ingresos pasivos mensuales',
  'Hacer crecer mi patrimonio a futuro'
];

export default function InvestorRegisterPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successModal, setSuccessModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [cedulaFileName, setCedulaFileName] = useState('');

  const maxAllowedBirthDate = getEighteenYearsAgoDateString();

  const [formData, setFormData] = useState({
    // Paso 1: Identidad + RIF opcional
    tipoDocumento: 'V',
    numeroDocumento: '',
    archivoDocumento: null,
    rifTipo: 'V',
    rifNumero: '',

    // Paso 2: Nombres y Apellidos
    nombres: '',
    apellidos: '',

    // Paso 3: Perfil
    fechaNacimiento: '',
    genero: '',

    // Paso 4: Dirección
    estado: '',
    ciudad: '',
    municipio: '',
    parroquia: '',
    direccionDetallada: '',
    puntoReferencia: '',

    // Paso 5: Finanzas (Actividad Económica, Origen de Fondos, Capital Estimado, PEP)
    ocupacion: '',
    origenFondos: '',
    capitalEstimado: '',
    esPep: null, // null | true | false

    // Paso 6: Perfil de Inversionista
    experiencia: '',
    toleranciaRiesgo: '',
    horizonteInversion: '',
    objetivoPrincipal: '',

    // Paso 7: Contacto
    operadora: '0412',
    numeroTelefono: '',
    correoElectronico: '',

    // Paso 8: Seguridad + Declaración jurada
    usuario: '',
    contrasena: '',
    confirmarContrasena: '',
    declaracionOrigenLicito: false
  });

  const currentStepConfig = STEPS_CONFIG[step - 1] || STEPS_CONFIG[0];
  const progressPercent = Math.round((step / TOTAL_STEPS) * 100);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        e.target.value = '';
        setCedulaFileName('');
        setFormData((prev) => ({ ...prev, archivoDocumento: null }));
        setErrorMessage('El archivo no debe exceder los 5 MB.');
        return;
      }
      if (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        e.target.value = '';
        setCedulaFileName('');
        setFormData((prev) => ({ ...prev, archivoDocumento: null }));
        setErrorMessage('Solo se permiten archivos PDF, JPEG, PNG o WebP.');
        return;
      }
      setCedulaFileName(file.name);
      setFormData((prev) => ({
        ...prev,
        archivoDocumento: file
      }));
      if (errorMessage) setErrorMessage('');
    }
  };

  const handleRemoveFile = (e) => {
    e.stopPropagation();
    setCedulaFileName('');
    setFormData((prev) => ({
      ...prev,
      archivoDocumento: null
    }));
  };

  const handleNumericKeyDown = (e) => {
    const allowed = ['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter'];
    if (allowed.includes(e.key) || e.ctrlKey || e.metaKey) return;
    if (!/^[0-9]$/.test(e.key)) {
      e.preventDefault();
    }
  };

  const handleCedulaPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text');
    const numericOnly = pasted.replace(/\D/g, '').slice(0, 9);
    setFormData((prev) => ({ ...prev, numeroDocumento: numericOnly }));
    if (errorMessage) setErrorMessage('');
  };

  const handleRifPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text');
    const numericOnly = pasted.replace(/\D/g, '').slice(0, 9);
    setFormData((prev) => ({ ...prev, rifNumero: numericOnly }));
    if (errorMessage) setErrorMessage('');
  };

  const handleNameChange = (e) => {
    const { name, value } = e.target;
    const cleanLetters = value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '');
    setFormData((prev) => ({ ...prev, [name]: cleanLetters }));
    if (errorMessage) setErrorMessage('');
  };

  const handleNamePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text');
    const cleanLetters = text.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '');
    const { name } = e.target;
    setFormData((prev) => ({ ...prev, [name]: cleanLetters }));
    if (errorMessage) setErrorMessage('');
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }));
      if (errorMessage) setErrorMessage('');
      return;
    }

    if (name === 'numeroDocumento' || name === 'rifNumero') {
      const numericVal = value.replace(/\D/g, '').slice(0, 9);
      setFormData((prev) => ({ ...prev, [name]: numericVal }));
      if (errorMessage) setErrorMessage('');
      return;
    }

    if (name === 'numeroTelefono') {
      const numericVal = value.replace(/\D/g, '').slice(0, 7);
      setFormData((prev) => ({ ...prev, [name]: numericVal }));
      if (errorMessage) setErrorMessage('');
      return;
    }

    if (name === 'contrasena' || name === 'confirmarContrasena') {
      const limitedVal = value.slice(0, 16);
      setFormData((prev) => ({ ...prev, [name]: limitedVal }));
      if (errorMessage) setErrorMessage('');
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage('');
  };

  const setField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errorMessage) setErrorMessage('');
  };

  const formatOptionalRif = () => {
    const digits = formData.rifNumero.trim().replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 9) {
      return `${formData.rifTipo}-${digits.slice(0, 8)}-${digits.slice(8)}`;
    }
    return `${formData.rifTipo}-${digits}`;
  };

  const validateCurrentStep = () => {
    if (step === 1) {
      if (!formData.numeroDocumento.trim()) {
        setErrorMessage('Por favor ingrese su número de cédula.');
        return false;
      }
      if (formData.numeroDocumento.length < 5 || formData.numeroDocumento.length > 9) {
        setErrorMessage('El número de cédula debe contener entre 5 y 9 dígitos numéricos.');
        return false;
      }
      if (!formData.archivoDocumento) {
        setErrorMessage('Por favor suba una foto o copia de su cédula de identidad.');
        return false;
      }
      const rifDigits = formData.rifNumero.trim();
      if (rifDigits && (rifDigits.length < 8 || rifDigits.length > 9)) {
        setErrorMessage('Si ingresas un RIF, debe tener entre 8 y 9 dígitos numéricos (ej: 123456789).');
        return false;
      }
    } else if (step === 2) {
      if (!formData.nombres.trim() || formData.nombres.trim().length < 2) {
        setErrorMessage('Por favor ingrese sus nombres (mínimo 2 caracteres).');
        return false;
      }
      if (!formData.apellidos.trim() || formData.apellidos.trim().length < 2) {
        setErrorMessage('Por favor ingrese sus apellidos (mínimo 2 caracteres).');
        return false;
      }
    } else if (step === 3) {
      const dateErr = validateDateOfBirth(formData.fechaNacimiento);
      if (dateErr) {
        setErrorMessage(dateErr);
        return false;
      }
      if (!formData.genero) {
        setErrorMessage('Por favor seleccione su género.');
        return false;
      }
    } else if (step === 4) {
      if (!formData.estado) {
        setErrorMessage('Por favor seleccione su estado de residencia.');
        return false;
      }
      if (!formData.ciudad.trim() || !formData.municipio.trim() || !formData.parroquia.trim() || !formData.direccionDetallada.trim()) {
        setErrorMessage('Por favor complete todos los campos obligatorios de dirección.');
        return false;
      }
    } else if (step === 5) {
      if (!formData.ocupacion) {
        setErrorMessage('Por favor seleccione su ocupación o actividad principal.');
        return false;
      }
      if (!formData.origenFondos) {
        setErrorMessage('Por favor seleccione el origen principal de los fondos a invertir.');
        return false;
      }
      if (!formData.capitalEstimado) {
        setErrorMessage('Por favor seleccione el capital estimado a invertir inicialmente.');
        return false;
      }
      if (typeof formData.esPep !== 'boolean') {
        setErrorMessage('Por favor indique si es una Persona Expuesta Políticamente (PEP).');
        return false;
      }
    } else if (step === 6) {
      if (!formData.experiencia) {
        setErrorMessage('Por favor seleccione su experiencia previa invirtiendo.');
        return false;
      }
      if (!formData.toleranciaRiesgo) {
        setErrorMessage('Por favor seleccione su tolerancia al riesgo.');
        return false;
      }
      if (!formData.horizonteInversion) {
        setErrorMessage('Por favor seleccione su horizonte de inversión deseado.');
        return false;
      }
      if (!formData.objetivoPrincipal) {
        setErrorMessage('Por favor seleccione su objetivo principal de inversión.');
        return false;
      }
    } else if (step === 7) {
      if (!formData.numeroTelefono.trim() || formData.numeroTelefono.length !== 7) {
        setErrorMessage('El número de teléfono debe tener exactamente 7 dígitos.');
        return false;
      }
      const emailErr = validateEmailAddress(formData.correoElectronico);
      if (emailErr) {
        setErrorMessage(emailErr);
        return false;
      }
    } else if (step === 8) {
      const credErr = validateCredentialsStep({
        usuario: formData.usuario,
        contrasena: formData.contrasena,
        confirmarContrasena: formData.confirmarContrasena
      });
      if (credErr) {
        setErrorMessage(credErr);
        return false;
      }
      if (!formData.declaracionOrigenLicito) {
        setErrorMessage('Debes aceptar la declaración jurada de origen lícito de fondos y los Términos y Condiciones para crear tu cuenta.');
        return false;
      }
    }

    setErrorMessage('');
    return true;
  };

  const handleNext = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateCurrentStep()) return;

    if (step < TOTAL_STEPS) {
      setStep((prev) => prev + 1);
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      return;
    }

    const usuarioNormalizado = formData.usuario.trim().toLowerCase();
    const cedulaNormalizada = formData.numeroDocumento.trim().replace(/\D/g, '');
    const nombresLimpios = formData.nombres.trim();
    const apellidosLimpios = formData.apellidos.trim();

    const payload = {
      usuario: {
        usuario: usuarioNormalizado,
        cedula: cedulaNormalizada,
        contrasena: formData.contrasena,
        rol: 'inversionista'
      },
      perfil: {
        usuario: usuarioNormalizado,
        tipo_documento: formData.tipoDocumento,
        cedula: cedulaNormalizada,
        rif: formatOptionalRif(),
        nombres: nombresLimpios,
        apellidos: apellidosLimpios,
        nombre_completo: `${nombresLimpios} ${apellidosLimpios}`.trim(),
        fecha_nacimiento: formData.fechaNacimiento,
        genero: formData.genero,
        direccion: {
          estado: formData.estado,
          ciudad: formData.ciudad.trim(),
          municipio: formData.municipio.trim(),
          parroquia: formData.parroquia.trim(),
          direccion_detallada: formData.direccionDetallada.trim(),
          punto_referencia: formData.puntoReferencia.trim()
        },
        ocupacion: formData.ocupacion,
        operadora: formData.operadora,
        numero_telefono: formData.numeroTelefono.trim(),
        correo_electronico: formData.correoElectronico.trim().toLowerCase(),
        tipo_usuario: 'inversionista',
        datos_inversionista: {
          origen_fondos: formData.origenFondos,
          capital_estimado: formData.capitalEstimado,
          es_pep: formData.esPep,
          experiencia: formData.experiencia,
          tolerancia_riesgo: formData.toleranciaRiesgo,
          horizonte_inversion: formData.horizonteInversion,
          objetivo_principal: formData.objetivoPrincipal,
          declaracion_origen_licito: formData.declaracionOrigenLicito
        }
      }
    };

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const res = await authService.registerInvestor(payload, formData.archivoDocumento);
      if (res.ok) {
        setSuccessModal(true);
      } else {
        setErrorMessage(res.mensaje || 'Error al procesar el registro de inversionista en Astro Bank.');
        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      }
    } catch (error) {
      console.error('Error al registrar inversionista:', error);
      setErrorMessage('No se pudo conectar con el servidor de Astro Bank. Verifica que el backend esté en ejecución.');
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    if (isSubmitting) return;
    if (step === 1) {
      navigate('/login-inversionistas');
    } else {
      setStep((prev) => prev - 1);
      setErrorMessage('');
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  };

  return (
    <AuthLayout hideVisual={true}>
      <div className="auth-form-card">
        <div className="investor-portal-pill">
          <TrendingUp size={14} />
          <span>Registro Portal de Inversionistas</span>
        </div>

        {/* Barra de progreso de 8 pasos */}
        <div className="register-progress-container" aria-label={`Progreso: Paso ${step} de ${TOTAL_STEPS}`}>
          <div className="register-progress-header">
            <div className="register-progress-step-tag">
              <span className="step-badge-number">Paso {step} de {TOTAL_STEPS}</span>
              <span className="step-badge-dot">•</span>
              <span className="step-badge-category">{currentStepConfig.category}</span>
            </div>
            <span className="register-progress-percentage">{progressPercent}%</span>
          </div>

          <div className="register-progress-track">
            <div
              className="register-progress-fill"
              style={{ width: `${progressPercent}%` }}
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
        </div>

        {/* Encabezado de paso */}
        <div className="register-step-heading">
          <h1 className="register-title">{currentStepConfig.title}</h1>
          <p className="register-subtitle">{currentStepConfig.subtitle}</p>
        </div>

        {errorMessage && (
          <div className="register-alert-error" role="alert">
            <AlertCircle size={18} className="register-alert-icon" />
            <span className="register-alert-text">{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleNext} className="bank-form" noValidate>
          <div className="register-step-content" key={step}>

            {/* PASO 1: Identidad (Cédula + Foto/PDF + RIF Opcional) */}
            {step === 1 && (
              <>
                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="numeroDocumento">
                    Tipo y número de cédula
                  </label>
                  <div className="doc-input-group">
                    <select
                      name="tipoDocumento"
                      id="tipoDocumento"
                      value={formData.tipoDocumento}
                      onChange={handleChange}
                      className="bank-select doc-select"
                      aria-label="Tipo de documento"
                    >
                      <option value="V">V</option>
                      <option value="E">E</option>
                      <option value="J">J</option>
                      <option value="P">P</option>
                    </select>
                    <input
                      type="text"
                      id="numeroDocumento"
                      name="numeroDocumento"
                      value={formData.numeroDocumento}
                      onChange={handleChange}
                      onPaste={handleCedulaPaste}
                      onKeyDown={handleNumericKeyDown}
                      placeholder="Número de cédula (solo dígitos)"
                      className="bank-input doc-number-input"
                      maxLength={9}
                      inputMode="numeric"
                      autoFocus
                      required
                    />
                  </div>
                  <span className="field-hint-text">
                    Solo números (sin letras, puntos, comas ni caracteres especiales).
                  </span>
                </div>

                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="rifNumero">
                    Número de RIF <span className="optional-label-tag">(Opcional)</span>
                  </label>
                  <div className="doc-input-group">
                    <select
                      name="rifTipo"
                      id="rifTipo"
                      value={formData.rifTipo}
                      onChange={handleChange}
                      className="bank-select doc-select"
                      aria-label="Tipo de RIF"
                    >
                      <option value="V">V</option>
                      <option value="E">E</option>
                      <option value="J">J</option>
                      <option value="G">G</option>
                      <option value="P">P</option>
                    </select>
                    <input
                      type="text"
                      id="rifNumero"
                      name="rifNumero"
                      value={formData.rifNumero}
                      onChange={handleChange}
                      onPaste={handleRifPaste}
                      onKeyDown={handleNumericKeyDown}
                      placeholder="Ej: 123456789 (9 dígitos)"
                      className="bank-input doc-number-input"
                      maxLength={9}
                      inputMode="numeric"
                    />
                  </div>
                  <span className="field-hint-text">
                    Común para retenciones fiscales y liquidación de rendimientos.
                  </span>
                </div>

                <div className="bank-form-group">
                  <label className="bank-label">
                    Cédula de identidad (Foto o PDF)
                  </label>
                  <div className="document-upload-zone">
                    <input
                      type="file"
                      id="archivoDocumento"
                      name="archivoDocumento"
                      accept="application/pdf,image/jpeg,image/png,image/webp"
                      onChange={handleFileUpload}
                      className="document-file-input"
                    />
                    {cedulaFileName ? (
                      <div className="document-file-info">
                        <div className="document-file-badge">
                          <FileCheck size={20} className="file-check-icon" />
                          <span className="document-file-name">{cedulaFileName}</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveFile}
                          className="document-remove-btn"
                          title="Quitar archivo"
                        >
                          Quitar
                        </button>
                      </div>
                    ) : (
                      <label htmlFor="archivoDocumento" className="document-upload-label">
                        <Upload size={22} className="upload-icon" />
                        <span className="upload-main-text">Adjuntar foto o copia de cédula</span>
                        <span className="upload-sub-text">Haz clic o arrastra aquí (JPG, PNG o PDF, máx. 5MB)</span>
                      </label>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* PASO 2: Nombre */}
            {step === 2 && (
              <>
                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="nombres">
                    Nombres
                  </label>
                  <input
                    type="text"
                    id="nombres"
                    name="nombres"
                    value={formData.nombres}
                    onChange={handleNameChange}
                    onPaste={handleNamePaste}
                    placeholder="Ej: Daniel Alejandro"
                    className="bank-input"
                    autoFocus
                    required
                  />
                  <span className="field-hint-text">
                    Solo letras y espacios. Sin números ni signos especiales.
                  </span>
                </div>

                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="apellidos">
                    Apellidos
                  </label>
                  <input
                    type="text"
                    id="apellidos"
                    name="apellidos"
                    value={formData.apellidos}
                    onChange={handleNameChange}
                    onPaste={handleNamePaste}
                    placeholder="Ej: Morales Castillo"
                    className="bank-input"
                    required
                  />
                  <span className="field-hint-text">
                    Tus apellidos tal como aparecen en tu documento oficial.
                  </span>
                </div>
              </>
            )}

            {/* PASO 3: Perfil (Fecha de nacimiento +18 y Género) */}
            {step === 3 && (
              <>
                <div className="bank-form-group">
                  <div className="label-with-badge">
                    <label className="bank-label" htmlFor="fechaNacimiento">
                      Fecha de Nacimiento
                    </label>
                    {formData.fechaNacimiento && (
                      <span className="date-format-badge">
                        DD/MM/YY: {formatToDDMMYY(formData.fechaNacimiento)}
                      </span>
                    )}
                  </div>
                  <input
                    type="date"
                    id="fechaNacimiento"
                    name="fechaNacimiento"
                    value={formData.fechaNacimiento}
                    onChange={handleChange}
                    min="1920-01-01"
                    max={maxAllowedBirthDate}
                    className="bank-input bank-input-date"
                    autoFocus
                    required
                  />
                  <span className="field-hint-text">
                    Despliega el calendario para seleccionar tu fecha. Debes ser mayor de 18 años.
                  </span>
                </div>

                <div className="bank-form-group">
                  <label className="bank-label">Género</label>
                  <div className="gender-toggle-group">
                    <button
                      type="button"
                      className={`gender-toggle-btn ${formData.genero === 'Hombre' ? 'active' : ''}`}
                      onClick={() => setField('genero', 'Hombre')}
                    >
                      Hombre
                    </button>
                    <button
                      type="button"
                      className={`gender-toggle-btn ${formData.genero === 'Mujer' ? 'active' : ''}`}
                      onClick={() => setField('genero', 'Mujer')}
                    >
                      Mujer
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* PASO 4: Dirección */}
            {step === 4 && (
              <div className="address-step-container">
                <div className="address-grid-2col">
                  <div className="bank-form-group">
                    <label className="bank-label" htmlFor="estado">Estado</label>
                    <select
                      id="estado"
                      name="estado"
                      value={formData.estado}
                      onChange={handleChange}
                      className="bank-select"
                      autoFocus
                      required
                    >
                      <option value="">Selecciona tu estado</option>
                      {VENEZUELA_ESTADOS.map((est) => (
                        <option key={est} value={est}>{est}</option>
                      ))}
                    </select>
                  </div>

                  <div className="bank-form-group">
                    <label className="bank-label" htmlFor="ciudad">Ciudad</label>
                    <input
                      type="text"
                      id="ciudad"
                      name="ciudad"
                      value={formData.ciudad}
                      onChange={handleChange}
                      placeholder="Ej: Caracas"
                      className="bank-input"
                      required
                    />
                  </div>
                </div>

                <div className="address-grid-2col">
                  <div className="bank-form-group">
                    <label className="bank-label" htmlFor="municipio">Municipio</label>
                    <input
                      type="text"
                      id="municipio"
                      name="municipio"
                      value={formData.municipio}
                      onChange={handleChange}
                      placeholder="Ej: Libertador / Chacao"
                      className="bank-input"
                      required
                    />
                  </div>

                  <div className="bank-form-group">
                    <label className="bank-label" htmlFor="parroquia">Parroquia o Sector</label>
                    <input
                      type="text"
                      id="parroquia"
                      name="parroquia"
                      value={formData.parroquia}
                      onChange={handleChange}
                      placeholder="Ej: El Recreo / Altamira"
                      className="bank-input"
                      required
                    />
                  </div>
                </div>

                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="direccionDetallada">
                    Avenida, Calle, Edificio o Casa
                  </label>
                  <input
                    type="text"
                    id="direccionDetallada"
                    name="direccionDetallada"
                    value={formData.direccionDetallada}
                    onChange={handleChange}
                    placeholder="Ej: Av. Francisco de Miranda, Edif. Centro Plaza, Piso 4"
                    className="bank-input"
                    required
                  />
                </div>

                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="puntoReferencia">
                    Punto de Referencia (Opcional)
                  </label>
                  <input
                    type="text"
                    id="puntoReferencia"
                    name="puntoReferencia"
                    value={formData.puntoReferencia}
                    onChange={handleChange}
                    placeholder="Ej: Frente a la estación del metro"
                    className="bank-input"
                  />
                </div>
              </div>
            )}

            {/* PASO 5 (Modificado): Actividad Económica, Origen de Fondos, Capital Estimado y PEP */}
            {step === 5 && (
              <>
                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="ocupacion">
                    Ocupación o actividad principal
                  </label>
                  <select
                    name="ocupacion"
                    id="ocupacion"
                    value={formData.ocupacion}
                    onChange={handleChange}
                    className="bank-select"
                    autoFocus
                    required
                  >
                    <option value="">Selecciona tu ocupación</option>
                    <option value="Empleado">Empleado / Asalariado</option>
                    <option value="Independiente">Independiente / Profesional Autónomo</option>
                    <option value="Comerciante">Comerciante / Empresario</option>
                    <option value="Estudiante">Estudiante Universitario</option>
                    <option value="Jubilado">Jubilado / Pensionado</option>
                    <option value="Otro">Otro</option>
                  </select>
                </div>

                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="origenFondos">
                    Origen principal de los fondos a invertir
                  </label>
                  <select
                    name="origenFondos"
                    id="origenFondos"
                    value={formData.origenFondos}
                    onChange={handleChange}
                    className="bank-select"
                    required
                  >
                    <option value="">Selecciona el origen de tus fondos</option>
                    {ORIGEN_FONDOS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>

                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="capitalEstimado">
                    Capital estimado a invertir inicialmente
                  </label>
                  <select
                    name="capitalEstimado"
                    id="capitalEstimado"
                    value={formData.capitalEstimado}
                    onChange={handleChange}
                    className="bank-select"
                    required
                  >
                    <option value="">Selecciona tu capital estimado</option>
                    {CAPITAL_ESTIMADO_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>

                <div className="bank-form-group">
                  <label className="bank-label">
                    ¿Eres una Persona Expuesta Políticamente (PEP)?
                  </label>
                  <div className="gender-toggle-group">
                    <button
                      type="button"
                      className={`gender-toggle-btn ${formData.esPep === true ? 'active' : ''}`}
                      onClick={() => setField('esPep', true)}
                    >
                      Sí
                    </button>
                    <button
                      type="button"
                      className={`gender-toggle-btn ${formData.esPep === false ? 'active' : ''}`}
                      onClick={() => setField('esPep', false)}
                    >
                      No
                    </button>
                  </div>
                  <span className="economic-declaration-hint">
                    <Info size={14} />
                    Declaración estándar contra legitimación de capitales aplicable a cargos públicos de alto nivel o familiares directos.
                  </span>
                </div>
              </>
            )}

            {/* PASO 6 (Nuevo): Perfil de Inversionista */}
            {step === 6 && (
              <>
                <div className="bank-form-group">
                  <label className="bank-label">Experiencia previa invirtiendo</label>
                  <div className="investor-radio-stack" role="radiogroup" aria-label="Experiencia previa invirtiendo">
                    {EXPERIENCIA_OPTIONS.map((item) => {
                      const active = formData.experiencia === item.value;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`investor-option-row ${active ? 'active' : ''}`}
                          onClick={() => setField('experiencia', item.value)}
                        >
                          <div className="investor-option-radio-dot">
                            {active && <span className="investor-option-radio-inner" />}
                          </div>
                          <div className="investor-option-text">
                            <strong>{item.title}</strong>
                            <span>{item.desc}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bank-form-group">
                  <label className="bank-label">Tolerancia al riesgo</label>
                  <div className="investor-risk-grid" role="radiogroup" aria-label="Tolerancia al riesgo">
                    {RIESGO_OPTIONS.map((item) => {
                      const IconComp = item.icon;
                      const active = formData.toleranciaRiesgo === item.value;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`investor-risk-card ${active ? 'active' : ''}`}
                          onClick={() => setField('toleranciaRiesgo', item.value)}
                        >
                          <div className="investor-risk-card-top">
                            <div className="investor-risk-icon">
                              <IconComp size={18} />
                            </div>
                            <span className="investor-risk-tag">{item.tag}</span>
                          </div>
                          <strong className="investor-risk-title">{item.title}</strong>
                          <span className="investor-risk-desc">{item.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bank-form-group">
                  <label className="bank-label">Horizonte de inversión deseado</label>
                  <div className="investor-horizon-grid">
                    {HORIZONTE_OPTIONS.map((opt) => {
                      const active = formData.horizonteInversion === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          className={`investor-horizon-btn ${active ? 'active' : ''}`}
                          onClick={() => setField('horizonteInversion', opt.value)}
                        >
                          <strong>{opt.shortLabel}</strong>
                          <span>{opt.sub}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="objetivoPrincipal">
                    Objetivo principal
                  </label>
                  <select
                    name="objetivoPrincipal"
                    id="objetivoPrincipal"
                    value={formData.objetivoPrincipal}
                    onChange={handleChange}
                    className="bank-select"
                    required
                  >
                    <option value="">Selecciona tu objetivo principal</option>
                    {OBJETIVO_OPTIONS.map((obj) => (
                      <option key={obj} value={obj}>{obj}</option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {/* PASO 7: Contacto */}
            {step === 7 && (
              <>
                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="numeroTelefono">
                    Número de Teléfono y Operadora
                  </label>
                  <div className="phone-input-group">
                    <select
                      name="operadora"
                      id="operadora"
                      value={formData.operadora}
                      onChange={handleChange}
                      className="bank-select phone-operator-select"
                      aria-label="Operadora telefónica"
                    >
                      <option value="0412">0412</option>
                      <option value="0414">0414</option>
                      <option value="0424">0424</option>
                      <option value="0416">0416</option>
                      <option value="0426">0426</option>
                    </select>
                    <input
                      type="tel"
                      id="numeroTelefono"
                      name="numeroTelefono"
                      value={formData.numeroTelefono}
                      onChange={handleChange}
                      onKeyDown={handleNumericKeyDown}
                      placeholder="Número (7 dígitos)"
                      className="bank-input phone-number-input"
                      maxLength={7}
                      inputMode="numeric"
                      autoFocus
                      required
                    />
                  </div>
                  <span className="field-hint-text">
                    Ej: 0412 1234567 (solo dígitos).
                  </span>
                </div>

                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="correoElectronico">
                    Correo Electrónico
                  </label>
                  <input
                    type="email"
                    id="correoElectronico"
                    name="correoElectronico"
                    value={formData.correoElectronico}
                    onChange={handleChange}
                    placeholder="nombre@ejemplo.com"
                    className="bank-input"
                    autoComplete="email"
                    required
                  />
                  <span className="field-hint-text">
                    Debe ser un correo auténtico y activo. No se admiten correos temporales ni dominios ficticios.
                  </span>
                </div>

                <div className="contact-security-notice">
                  <ShieldCheck size={18} />
                  <span>Enviaremos códigos de seguridad 2FA y reportes de rendimiento a este contacto.</span>
                </div>
              </>
            )}

            {/* PASO 8: Seguridad + Declaración jurada */}
            {step === 8 && (
              <>
                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="usuario">
                    Nombre de Usuario
                  </label>
                  <input
                    type="text"
                    id="usuario"
                    name="usuario"
                    value={formData.usuario}
                    onChange={handleChange}
                    placeholder="Usuario para ingresar al portal"
                    className="bank-input"
                    autoComplete="username"
                    autoFocus
                    required
                  />
                  <span className="field-hint-text">
                    Mínimo 4 caracteres (letras y números).
                  </span>
                </div>

                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="contrasena">
                    Contraseña
                  </label>
                  <div className="password-input-wrapper">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="contrasena"
                      name="contrasena"
                      value={formData.contrasena}
                      onChange={handleChange}
                      placeholder="Contraseña (8 a 16 caracteres)"
                      className="bank-input"
                      autoComplete="new-password"
                      maxLength={16}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      title={showPassword ? 'Ocultar clave' : 'Ver clave'}
                      aria-label={showPassword ? 'Ocultar clave' : 'Ver clave'}
                    >
                      {showPassword ? (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                  <span className="field-hint-text">
                    Debe contener al menos 1 mayúscula, 1 número y 1 carácter especial.
                  </span>
                </div>

                <div className="bank-form-group">
                  <label className="bank-label" htmlFor="confirmarContrasena">
                    Confirmar Contraseña
                  </label>
                  <div className="password-input-wrapper">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      id="confirmarContrasena"
                      name="confirmarContrasena"
                      value={formData.confirmarContrasena}
                      onChange={handleChange}
                      placeholder="Repite tu contraseña"
                      className="bank-input"
                      autoComplete="new-password"
                      maxLength={16}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      title={showConfirmPassword ? 'Ocultar clave' : 'Ver clave'}
                      aria-label={showConfirmPassword ? 'Ocultar clave' : 'Ver clave'}
                    >
                      {showConfirmPassword ? (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* Checkbox obligatorio de Declaración Jurada justo encima del botón Crear mi Cuenta */}
                <label className={`sworn-declaration-box ${formData.declaracionOrigenLicito ? 'checked' : ''}`}>
                  <input
                    type="checkbox"
                    name="declaracionOrigenLicito"
                    checked={formData.declaracionOrigenLicito}
                    onChange={handleChange}
                    className="sworn-declaration-native-input"
                  />
                  <span className="sworn-declaration-checkbox" aria-hidden="true">
                    {formData.declaracionOrigenLicito && <Check size={14} strokeWidth={3} />}
                  </span>
                  <span className="sworn-declaration-text">
                    Declaro bajo fe de juramento que los fondos a invertir provienen de actividades lícitas y acepto los Términos y Condiciones del Portal de Inversionistas de Astro Bank.
                  </span>
                </label>
              </>
            )}

          </div>

          {/* Botones de navegación */}
          <div className="step-actions-row">
            <button
              type="button"
              className="bank-btn bank-btn-secondary"
              onClick={handleBack}
              disabled={isSubmitting}
            >
              Regresar
            </button>
            <button
              type="submit"
              className="bank-btn bank-btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                  <span>Creando portafolio...</span>
                </span>
              ) : (
                step === TOTAL_STEPS ? 'Crear mi Cuenta' : 'Siguiente'
              )}
            </button>
          </div>

          {step === 1 && (
            <div className="register-switch-portal-hint">
              <span>¿Buscas crédito personal en lugar de invertir? </span>
              <Link to="/registro">Regístrate en Banca Personas</Link>
            </div>
          )}
        </form>

        {/* Modal de éxito */}
        {successModal && (
          <div className="success-modal-overlay">
            <div className="success-modal-card">
              <div className="success-modal-icon" aria-hidden="true">
                <svg className="success-check-svg" viewBox="0 0 52 52" width="46" height="46">
                  <circle
                    className="success-check-circle"
                    cx="26"
                    cy="26"
                    r="23"
                    fill="none"
                    stroke="#0000FF"
                    strokeWidth="3.2"
                  />
                  <path
                    className="success-check-tick"
                    fill="none"
                    stroke="#0000FF"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M14.5 27.5l8 8 16-16"
                  />
                </svg>
              </div>
              <h2 className="success-modal-title">¡Portafolio de Inversionista Creado!</h2>
              <p className="success-modal-desc">
                Tu cuenta de inversionista <strong>@{formData.usuario.trim().toLowerCase()}</strong> (perfil <strong>{formData.toleranciaRiesgo}</strong>) ha sido registrada exitosamente en <strong>Astro Bank</strong>. Ya puedes ingresar al Portal de Inversionistas.
              </p>
              <button
                type="button"
                className="bank-btn bank-btn-primary"
                style={{ width: '100%' }}
                onClick={() => navigate('/login-inversionistas')}
              >
                Ir al Portal de Inversionistas
              </button>
            </div>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}
