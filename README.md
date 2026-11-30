# Pulse

**En vivo:** https://pulse-runs.pages.dev

Red social deportiva para hacer actividades con gente: encuentra un grupo de running cerca, únete, di "Voy", aparece y confirma tu asistencia.

Mobile-first web app (PWA). React + TypeScript + Vite en el front, Supabase (Postgres, auth, row-level security) detrás. Sin servidor propio.

## Cómo correrlo

```bash
npm install
cp .env.example .env      # y rellena los valores (ver abajo)
npm run dev               # http://localhost:5173 — ábrelo en modo móvil del navegador
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Comprueba tipos y genera `dist/` |
| `npm run preview` | Sirve el build de producción (para probar la PWA y el modo sin conexión) |
| `npm test` | Tests unitarios: requisito de entrada, ventana de asistencia, botón de cada sesión, filtros, horas locales |
| `npm run test:db` | Tests de seguridad contra la base de datos real (crea y borra usuarios de prueba) |
| `npm run test:e2e` | Ciclo completo en Android (Chrome) e iPhone (Safari/WebKit). Espera ~3 min a que empiece una sesión de verdad. La primera vez: `npx playwright install chromium webkit` |
| `npm run deploy` | Build + publica en Cloudflare Pages (`pulse-runs`). La primera vez: `npx wrangler login` |
| `node scripts/make-icons.mjs` | Regenera los iconos de la app en `public/` |

## PWA

Se instala desde el navegador: en Android aparece "Instalar" en Perfil; en iPhone, Safari → Compartir → "Añadir a pantalla de inicio". La app (código, iconos y fuentes) queda guardada en el teléfono y abre sin conexión; los datos de Supabase nunca se cachean, siempre son frescos.

## Variables de entorno (`.env`, nunca se sube a git)

| Variable | Dónde se usa |
|---|---|
| `VITE_SUPABASE_URL` | App (navegador). URL del proyecto Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | App (navegador). Clave pública; la seguridad la pone RLS |
| `SUPABASE_ACCESS_TOKEN` | Solo scripts locales (`scripts/db.mjs`, `test:db`). **Secreto** |
| `SUPABASE_PROJECT_REF` | Solo scripts locales. ID del proyecto |

## Base de datos

- `supabase/migrations/` — el esquema y **todas las reglas de seguridad**. Si cambias algo, crea un archivo nuevo, no edites uno ya aplicado.
- `supabase/seed.sql` — 8 grupos inventados (4 Madrid, 4 CDMX) con sesiones para 4 semanas.
- Aplicar SQL al proyecto: `node --env-file=.env scripts/db.mjs ruta/al/archivo.sql`

Reglas que impone la base de datos (no solo la app):
- Solo el admin de un grupo edita el grupo y sus sesiones.
- Cada usuario cambia solo su perfil, sus "Voy" y su asistencia.
- Unirse a un grupo con requisito falla si no tienes suficientes sesiones asistidas.
- La asistencia solo se acepta con "Voy" previo y desde la hora de inicio hasta 3 h después (reloj del servidor).
- El teléfono del admin solo lo ven los miembros (función `group_contact`).

## Estructura

```
src/
  i18n/es.ts        todos los textos de la interfaz
  styles.css        tokens de diseño "Dorsal" y estilos base
  lib/              cliente Supabase, ciudades, actividades, formato, reglas
  auth/             sesión + perfil del usuario
  components/       piezas reutilizables (barra de pestañas…)
  pages/            una pantalla por archivo
tests/db/           tests de seguridad de la base de datos
scripts/db.mjs      ejecuta SQL contra el proyecto
```

## Estado

- [x] Hito 1 — proyecto, esquema con seguridad, inicio de sesión, onboarding, datos de prueba
- [x] Hito 2 — Descubrir, página de grupo, unirse
- [x] Hito 3 — Crear grupo y sesiones
- [x] Hito 4 — "Voy", asistencia, historial y requisito de entrada
- [x] Hito 5 — estados vacíos/carga/error, PWA, tests
- [x] Hito 6 — deploy público en Cloudflare Pages

Fuera de v1: chat (se usa WhatsApp), pagos (solo se muestra el precio), funciones de seguridad, mapa, notificaciones push, apps nativas.
