// Constantes y validadores compartidos para el registro de Clientes e Inversionistas en Astro Bank

export const VENEZUELA_ESTADOS = [
  'Distrito Capital',
  'Miranda',
  'Zulia',
  'Carabobo',
  'Aragua',
  'Lara',
  'Anzoátegui',
  'Bolívar',
  'Táchira',
  'Mérida',
  'Falcón',
  'Monagas',
  'Nueva Esparta',
  'Sucre',
  'Portuguesa',
  'Barinas',
  'Guárico',
  'Trujillo',
  'Yaracuy',
  'Apure',
  'Cojedes',
  'Delta Amacuro',
  'Amazonas',
  'La Guaira'
];

export const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'tempmail.com', 'tempmail.net', 'temp-mail.org', 'guerrillamail.com', 'guerrillamail.net',
  'mailinator.com', '10minutemail.com', 'throwawaymail.com', 'yopmail.com', 'yopmail.fr',
  'sharklasers.com', 'trashmail.com', 'trashmail.net', 'dispostable.com', 'fakeinbox.com',
  'fakemailgenerator.com', 'mytemp.email', 'mohmal.com', 'generator.email', 'emailondeck.com',
  'burnermail.io', 'crazymailing.com', 'getnada.com', 'inboxkitten.com', 'dropmail.me',
  'tempail.com', 'zillamail.com', 'maildrop.cc', 'tempinbox.com', 'nada.ltd', 'getairmail.com'
]);

export const TRUSTED_EMAIL_DOMAINS = new Set([
  'gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'live.com',
  'proton.me', 'protonmail.com', 'aol.com', 'zoho.com', 'cantv.net', 'intercable.net',
  'movistar.com.ve', 'ucv.ve', 'usb.ve', 'ula.ve', 'ucab.edu.ve', 'urbe.edu'
]);

export const isGibberishDomain = (domainName) => {
  const name = domainName.toLowerCase();

  for (let len = 4; len <= Math.floor(name.length / 2); len++) {
    for (let i = 0; i <= name.length - len * 2; i++) {
      const sub = name.slice(i, i + len);
      if (name.slice(i + len).includes(sub)) {
        return true;
      }
    }
  }

  if (/[bcdfghjklmnpqrstvwxyz]{5,}/i.test(name)) {
    return true;
  }

  if (!/[aeiou]/i.test(name)) {
    return true;
  }

  if (/([a-z0-9])\1{3,}/i.test(name)) {
    return true;
  }

  const vowels = (name.match(/[aeiou]/gi) || []).length;
  const ratio = vowels / name.length;
  if (ratio < 0.15 || ratio > 0.85) {
    return true;
  }

  return false;
};

export const validateEmailAddress = (email) => {
  if (!email || !email.trim()) {
    return 'Por favor ingrese su correo electrónico.';
  }

  const trimmed = email.trim().toLowerCase();
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,12}$/;
  if (!emailRegex.test(trimmed)) {
    return 'El formato de correo no es válido (ejemplo: usuario@dominio.com).';
  }

  const parts = trimmed.split('@');
  if (parts.length !== 2) {
    return 'El correo electrónico no es válido.';
  }

  const [localPart, domain] = parts;
  if (localPart.length < 2) {
    return 'El usuario del correo es demasiado corto.';
  }

  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return 'No se admiten correos electrónicos temporales o desechables por motivos de seguridad bancaria.';
  }

  const domainParts = domain.split('.');
  if (domainParts.length < 2) {
    return 'El dominio del correo debe incluir una extensión válida (ej: .com, .net).';
  }

  const mainDomain = domainParts[0];
  const tld = domainParts[domainParts.length - 1];
  if (tld.length < 2) {
    return 'La extensión del dominio debe tener al menos 2 caracteres.';
  }

  if (!TRUSTED_EMAIL_DOMAINS.has(domain) && isGibberishDomain(mainDomain)) {
    return `El dominio "@${domain}" parece generado aleatoriamente o no es un servidor de correo válido. Use un correo real.`;
  }

  return null;
};

export const formatToDDMMYY = (isoDate) => {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  return `${day}/${month}/${year.slice(-2)}`;
};

export const getEighteenYearsAgoDateString = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().split('T')[0];
};

export const validateDateOfBirth = (dateVal) => {
  if (!dateVal) {
    return 'Por favor seleccione su fecha de nacimiento en el calendario.';
  }

  const dateObj = new Date(dateVal);
  if (isNaN(dateObj.getTime())) {
    return 'Fecha de nacimiento no válida.';
  }

  const minDate = new Date('1920-01-01');
  if (dateObj < minDate) {
    return 'Por favor seleccione un año de nacimiento válido (posterior a 1920).';
  }

  const today = new Date();
  if (dateObj > today) {
    return 'La fecha de nacimiento no puede ser futura.';
  }

  const eighteenYearsAgo = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
  if (dateObj > eighteenYearsAgo) {
    return 'Debes tener al menos 18 años cumplidos para registrarte en Astro Bank.';
  }

  return null;
};

export const validateCredentialsStep = ({ usuario, contrasena, confirmarContrasena }) => {
  if (!usuario.trim()) {
    return 'Por favor ingrese su usuario deseado.';
  }
  if (usuario.trim().length < 4) {
    return 'El usuario debe tener al menos 4 caracteres.';
  }
  if (!contrasena || contrasena.length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres.';
  }
  if (contrasena.length > 16) {
    return 'La contraseña no puede tener más de 16 caracteres.';
  }
  if (!/[A-Z]/.test(contrasena)) {
    return 'La contraseña debe contener al menos una letra mayúscula (Ej: A, B, C...).';
  }
  if (!/[0-9]/.test(contrasena)) {
    return 'La contraseña debe contener al menos un número (Ej: 1, 2, 3...).';
  }
  if (!/[^A-Za-z0-9]/.test(contrasena)) {
    return 'La contraseña debe contener al menos un carácter especial (Ej: !, @, #, $, %).';
  }
  if (contrasena !== confirmarContrasena) {
    return 'Las contraseñas no coinciden. Verifíquelas.';
  }
  return null;
};
