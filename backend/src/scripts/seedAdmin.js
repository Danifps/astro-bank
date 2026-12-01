import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Usuario } from '../models/Usuario.js';
import { Perfil } from '../models/Perfil.js';

/**
 * Script semilla ("seed") ejecutado por el programador una sola vez para crear
 * la cuenta inicial de Administrador de Astro Bank usando variables de entorno.
 *
 * Uso:
 *   npm run seed:admin
 *
 * Variables requeridas en backend/.env:
 *   ADMIN_SEED_USER
 *   ADMIN_SEED_EMAIL
 *   ADMIN_SEED_PASS
 *   ADMIN_SEED_CEDULA (opcional, por defecto 10000001)
 *   ADMIN_SEED_NAME   (opcional, por defecto Administrador Principal)
 *   ADMIN_SEED_PHONE  (opcional, formato 0412-1234567)
 */
async function seedAdmin() {
  const usuario = (process.env.ADMIN_SEED_USER || '').trim().toLowerCase();
  const correo = (process.env.ADMIN_SEED_EMAIL || '').trim().toLowerCase();
  const contrasenaTemporal = process.env.ADMIN_SEED_PASS || '';
  const cedula = (process.env.ADMIN_SEED_CEDULA || '10000001').replace(/\D/g, '');
  const nombreCompleto = (process.env.ADMIN_SEED_NAME || 'Administrador Principal').trim();
  const telefonoRaw = (process.env.ADMIN_SEED_PHONE || '0412-0000001').replace(/\D/g, '');

  if (!usuario || !correo || !contrasenaTemporal) {
    console.error('❌ Faltan variables de entorno obligatorias en backend/.env:');
    console.error('   ADMIN_SEED_USER, ADMIN_SEED_EMAIL y ADMIN_SEED_PASS');
    process.exit(1);
  }

  const operadora = ['0412', '0414', '0424', '0416', '0426'].includes(telefonoRaw.slice(0, 4))
    ? telefonoRaw.slice(0, 4)
    : '0412';
  const numeroTelefono = /^\d{7}$/.test(telefonoRaw.slice(4, 11))
    ? telefonoRaw.slice(4, 11)
    : '0000001';

  await connectDB();

  try {
    if (mongoose.connection.readyState !== 1) {
      throw new Error('No se pudo conectar a MongoDB.');
    }

    const existing = await Usuario.findOne({
      $or: [{ usuario }, { cedula }, { rol: 'admin' }]
    });

    if (existing) {
      console.log(`ℹ️ Ya existe una cuenta de administrador o conflicto (@${existing.usuario}). No se realizaron cambios.`);
      await mongoose.connection.close();
      process.exit(0);
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(contrasenaTemporal, salt);

    await Usuario.create({
      usuario,
      cedula,
      contrasena: hashedPassword,
      rol: 'admin',
      estado_cuenta: 'activo',
      debe_cambiar_clave: true, // Obliga a cambiar la contraseña temporal en el primer inicio de sesión
      creado_por: 'seed-programador',
      fecha_registro: new Date()
    });

    const nameParts = nombreCompleto.split(/\s+/);
    const nombres = nameParts.slice(0, Math.max(1, Math.ceil(nameParts.length / 2))).join(' ');
    const apellidos = nameParts.slice(Math.max(1, Math.ceil(nameParts.length / 2))).join(' ') || 'Astro Bank';

    await Perfil.create({
      usuario,
      tipo_documento: 'V',
      cedula,
      archivo_documento: '',
      nombres,
      apellidos,
      nombre_completo: nombreCompleto,
      fecha_nacimiento: '',
      genero: '',
      ocupacion: 'Staff Interno',
      operadora,
      numero_telefono: numeroTelefono,
      correo_electronico: correo,
      tipo_usuario: 'admin'
    });

    console.log('✅ Administrador inicial creado exitosamente en MongoDB:');
    console.log(`   Usuario: ${usuario}`);
    console.log(`   Correo (2FA): ${correo}`);
    console.log('   Estado: activo (cambio de contraseña obligatorio en el primer inicio de sesión)');
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }
}

seedAdmin().catch((error) => {
  console.error('❌ Error al ejecutar script semilla de administrador:', error.message);
  process.exit(1);
});
