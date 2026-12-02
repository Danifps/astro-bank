# Astro Bank

Plataforma de banca digital y microfinanciamiento desarrollada con **React + Vite** en el frontend y **Node.js + Express + MongoDB (Mongoose)** en el backend.

---

## Estructura del Proyecto

```text
astro-bank/
├── package.json              # Scripts unificados desde la raíz del proyecto
├── README.md                 # Guía principal de arquitectura y ejecución
├── scripts/
│   └── run.mjs               # Orquestador que inicia backend y frontend juntos
├── backend/                  # API REST Express + seguridad + MongoDB
│   ├── .env.example          # Plantilla de variables de entorno
│   ├── package.json
│   └── src/
│       ├── config/           # Conexión a MongoDB (db.js)
│       ├── controllers/      # Lógica de auth, staff, analista y administrador
│       ├── middlewares/      # Cabeceras, CORS, sanitización, rate limit y uploads
│       ├── models/           # Esquemas Mongoose
│       ├── routes/           # Endpoints /api/auth, /api/staff y /api/admin
│       ├── scripts/          # Utilidades CLI (seedAdmin.js)
│       └── server.js         # Punto de entrada del servidor API (puerto 4000)
├── frontend/                 # Aplicación SPA React + Vite
│   ├── package.json
│   ├── vite.config.js
│   ├── public/               # Recursos estáticos públicos (audio, videos, logos)
│   └── src/
│       ├── assets/           # Imágenes e íconos empaquetados
│       ├── components/       # Componentes UI y espacios Analyst/Admin/Investor
│       ├── data/             # Catálogos y datos base
│       ├── hooks/            # Hooks personalizados
│       ├── pages/            # Páginas y rutas de la aplicación
│       ├── services/         # Clientes HTTP (authService, staffService)
│       ├── styles/           # Hojas de estilo por módulo (claro y oscuro)
│       └── utils/            # Validadores y helpers
├── database/                 # Colecciones JSON de referencia y semillas
│   ├── scripts/
│   └── seeds/
└── docs/                     # Documentación complementaria
```

---

## Instalación y Configuración Inicial

1. **Instalar dependencias de todo el proyecto** (desde la raíz `astro-bank/`):
   ```bash
   npm run install:all
   ```
   *(En Windows PowerShell con política restringida, utiliza `npm.cmd run install:all`.)*

2. **Configurar variables de entorno del backend**:
   Copia `backend/.env.example` a `backend/.env` y completa al menos:
   - `MONGODB_URI` (tu cadena de conexión a MongoDB Atlas o local)
   - `SESSION_SECRET` (clave secreta para firmar cookies de sesión)
   - `ALLOWED_ORIGINS` (por defecto incluye `http://localhost:5173`)

3. *(Opcional)* **Sembrar usuario administrador inicial**:
   Completa las variables `ADMIN_SEED_*` en `backend/.env` y ejecuta:
   ```bash
   npm run seed:admin
   ```

---

## Arranque Unificado (Un Solo Comando)

Desde la carpeta raíz `astro-bank/`:

- **Modo desarrollo (Frontend + Backend simultáneamente en una sola terminal):**
  ```bash
  npm run dev
  ```
  *(O en Windows PowerShell: `npm.cmd run dev`)*

- **Modo producción / preview (compila si hace falta e inicia API + Preview en el puerto 5173):**
  ```bash
  npm start
  ```

### URLs locales
- **Frontend (Clientes / Inversionistas / Landing):** `http://localhost:5173`
- **Portal interno de Oficina (Analista / Admin):** `http://localhost:5173/acceso-staff`
- **Backend API & Salud:** `http://localhost:4000/health`

---

## Acceso Interno (Analista y Administrador)

El acceso para el personal de oficina (**Analista** y **Administrador**) es un portal oculto que **no tiene enlace visible** desde la página principal ni desde el login de clientes o inversionistas. Para ingresar, se debe abrir directamente la ruta en el navegador:

- **Link de inicio de sesión:** `http://localhost:5173/acceso-staff` (ruta `/acceso-staff`)
- **Panel interno (al iniciar sesión):** `http://localhost:5173/panel-staff`

### Flujo de ingreso
1. Ingresa tu **usuario o correo** y **contraseña** en `/acceso-staff`.
2. Completa la **doble verificación (2FA)** ingresando el código de 6 dígitos *(en modo desarrollo, el código de vista previa aparece en la misma pantalla)*.
3. Si es tu primer ingreso con una contraseña temporal, el sistema te pedirá **cambiar la contraseña** antes de redirigirte a `/panel-staff`.

> **Nota sobre creación de cuentas:** No existe registro público para personal interno. El primer **Administrador** se genera con `npm run seed:admin` (configurando las variables `ADMIN_SEED_*` en `backend/.env`), y los **Analistas** son creados directamente por el Administrador desde su panel.

---

## Otros Comandos Disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia Backend (`--watch`) y Frontend (`Vite`) al mismo tiempo |
| `npm start` | Inicia Backend y Frontend compilado juntos |
| `npm run build` | Genera la compilación de producción del frontend en `frontend/dist` |
| `npm test` | Ejecuta las pruebas unitarias del backend (`node --test`) |
| `npm run lint` | Ejecuta ESLint sobre el frontend |
| `npm run dev:backend` | Ejecuta únicamente el backend |
| `npm run dev:frontend` | Ejecuta únicamente el frontend |
