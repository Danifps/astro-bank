import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const BACKEND_DIR = path.join(ROOT_DIR, 'backend');
const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');
const NPM_CMD = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const COLORS = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m'
};

function logBanner(message, color = COLORS.cyan) {
  console.log(`${color}${COLORS.bold}${message}${COLORS.reset}`);
}

function runNpmSync(args, cwd, label) {
  logBanner(`> [${label}] npm ${args.join(' ')}`, COLORS.cyan);
  const result = process.platform === 'win32'
    ? spawnSync('cmd.exe', ['/d', '/s', '/c', NPM_CMD, ...args], {
        cwd,
        stdio: 'inherit'
      })
    : spawnSync(NPM_CMD, args, {
        cwd,
        stdio: 'inherit'
      });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function ensureDependencies(target) {
  const targets = target === 'all' ? ['backend', 'frontend'] : [target];
  for (const name of targets) {
    const dir = name === 'backend' ? BACKEND_DIR : FRONTEND_DIR;
    const nodeModulesPath = path.join(dir, 'node_modules');
    if (!existsSync(nodeModulesPath)) {
      logBanner(`Instalando dependencias faltantes en ${name}/...`, COLORS.yellow);
      runNpmSync(['install'], dir, name.toUpperCase());
    }
  }
}

function checkBackendEnv() {
  const envPath = path.join(BACKEND_DIR, '.env');
  if (!existsSync(envPath)) {
    logBanner(
      'AVISO: No se encontró backend/.env. Copia backend/.env.example a backend/.env y configura MONGODB_URI y SESSION_SECRET.',
      COLORS.yellow
    );
  }
}

function pipePrefixed(stream, label, color, outputStream) {
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });
  rl.on('line', (line) => {
    outputStream.write(`${color}[${label}]${COLORS.reset} ${line}\n`);
  });
}

function launchService({ label, color, args, cwd }) {
  const child = spawn(process.execPath, args, {
    cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, FORCE_COLOR: '1' }
  });

  pipePrefixed(child.stdout, label, color, process.stdout);
  pipePrefixed(child.stderr, label, color, process.stderr);
  return child;
}

function startUnified(mode) {
  ensureDependencies('all');
  checkBackendEnv();

  if (mode === 'start' && !existsSync(path.join(FRONTEND_DIR, 'dist'))) {
    logBanner('Compilando frontend para modo producción...', COLORS.cyan);
    runNpmSync(['run', 'build'], FRONTEND_DIR, 'FRONTEND');
  }

  console.log('');
  logBanner('==================================================', COLORS.green);
  logBanner(`  Astro Bank — Inicio unificado (${mode.toUpperCase()})`, COLORS.green);
  logBanner('  Frontend:     http://localhost:5173', COLORS.cyan);
  logBanner('  Backend API:  http://localhost:4000', COLORS.cyan);
  logBanner('  Portal Staff: http://localhost:5173/acceso-staff', COLORS.cyan);
  logBanner('  Pulsa Ctrl+C para detener ambos servicios.', COLORS.yellow);
  logBanner('==================================================', COLORS.green);
  console.log('');

  const backendArgs = mode === 'start' ? ['src/server.js'] : ['--watch', 'src/server.js'];
  const viteBin = path.join(FRONTEND_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  const frontendArgs =
    mode === 'start'
      ? [viteBin, 'preview', '--port', '5173', '--strictPort']
      : [viteBin];

  const children = [
    {
      name: 'BACKEND',
      proc: launchService({
        label: 'BACKEND',
        color: COLORS.cyan,
        args: backendArgs,
        cwd: BACKEND_DIR
      })
    },
    {
      name: 'FRONTEND',
      proc: launchService({
        label: 'FRONTEND',
        color: COLORS.magenta,
        args: frontendArgs,
        cwd: FRONTEND_DIR
      })
    }
  ];

  let shuttingDown = false;
  function stopAll(exitCode = 0) {
    if (shuttingDown) return;
    shuttingDown = true;
    for (const item of children) {
      if (!item.proc.killed) {
        item.proc.kill('SIGTERM');
      }
    }
    setTimeout(() => {
      for (const item of children) {
        if (!item.proc.killed) {
          item.proc.kill('SIGKILL');
        }
      }
      process.exit(exitCode);
    }, 600);
  }

  for (const item of children) {
    item.proc.on('exit', (code, signal) => {
      if (shuttingDown) return;
      logBanner(
        `[${item.name}] finalizó (${signal || `código ${code ?? 0}`}). Deteniendo el resto de servicios...`,
        code === 0 ? COLORS.yellow : COLORS.red
      );
      stopAll(code ?? 0);
    });
  }

  process.on('SIGINT', () => {
    logBanner('\nDeteniendo Astro Bank...', COLORS.yellow);
    stopAll(0);
  });
  process.on('SIGTERM', () => stopAll(0));
}

const command = process.argv[2] || 'dev';

switch (command) {
  case 'dev':
    startUnified('dev');
    break;
  case 'start':
    startUnified('start');
    break;
  case 'install':
    runNpmSync(['install'], BACKEND_DIR, 'BACKEND');
    runNpmSync(['install'], FRONTEND_DIR, 'FRONTEND');
    logBanner('Todas las dependencias de backend y frontend quedaron instaladas.', COLORS.green);
    break;
  case 'build':
    ensureDependencies('frontend');
    runNpmSync(['run', 'build'], FRONTEND_DIR, 'FRONTEND');
    break;
  case 'test':
    ensureDependencies('backend');
    runNpmSync(['test'], BACKEND_DIR, 'BACKEND');
    break;
  case 'lint':
    ensureDependencies('frontend');
    runNpmSync(['run', 'lint'], FRONTEND_DIR, 'FRONTEND');
    break;
  case 'seed:admin':
    ensureDependencies('backend');
    checkBackendEnv();
    runNpmSync(['run', 'seed:admin'], BACKEND_DIR, 'BACKEND');
    break;
  case 'dev:backend':
    ensureDependencies('backend');
    checkBackendEnv();
    runNpmSync(['run', 'dev'], BACKEND_DIR, 'BACKEND');
    break;
  case 'dev:frontend':
    ensureDependencies('frontend');
    runNpmSync(['run', 'dev'], FRONTEND_DIR, 'FRONTEND');
    break;
  default:
    logBanner(`Comando desconocido: "${command}"`, COLORS.red);
    console.log('Comandos válidos: dev | start | build | test | lint | install | seed:admin | dev:backend | dev:frontend');
    process.exit(1);
}
