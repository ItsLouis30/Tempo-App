<div align="center">

# Tempo

**Escribe tus tareas como las piensas.**

[Abrir Tempo](https://tempo-app-web.vercel.app) · [Novedades](#novedades-de-la-versión-20) · [Instalación](#instalación)

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_y_Auth-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)

![Vista Hoy de Tempo](public/screenshots/dashboard-hoy.png)

</div>

Tempo es un organizador de tareas web. Escribes «entregar informe mañana 5pm» y él separa la fecha del nombre. Después te muestra qué está atrasado, qué toca hoy y qué viene. Cuando quieras concentrarte, tienes Pomodoro, cronómetro, sonidos de ambiente y Spotify.

## Novedades de la versión 2.0

Diciembre de 2026

- **Fechas escritas:** entiende «mañana 5pm», «el viernes», «en 3 días» o «15 de enero».
- **Tareas repetitivas:** «gym cada lunes», «pagar luz el 15 de cada mes». Al completar una, se crea la siguiente.
- **Subtareas:** una lista de pasos dentro de cada tarea, con su contador («2 de 5»).
- **Vista Hoy:** atrasadas, de hoy, próximas y sin fecha, en ese orden.
- **Arrastrar y soltar:** para ordenar tareas o completarlas, con ratón, dedo o teclado.
- **Marcar al instante:** el cambio se ve enseguida y se puede deshacer.
- **Estadísticas de enfoque:** tiempo por día y por tarea, y racha de días.
- **Avatar y bienvenida:** emoji y color para tu perfil, y un saludo que cambia con la hora.
- **Seguridad:** permisos más estrictos en los tableros compartidos y en las etiquetas.

## Qué puedes hacer

| | |
| :--- | :--- |
| **Tareas** | Prioridad, etiquetas, notas, subtareas y repetición. Vistas Hoy, Kanban y Lista, con búsqueda y filtros. |
| **Calendario** | Tus tareas por mes o por semana, con recordatorios. |
| **Enfoque** | Pomodoro y cronómetro en cada tarea, y estadísticas del tiempo dedicado. |
| **Ambiente** | Lluvia, agua, pájaros y chimenea que se pueden mezclar, y playlists de Spotify. |
| **Compartir** | Un enlace público de solo lectura; quien lo abre no necesita cuenta. |
| **Personalizar** | Seis temas de color y avatar. |

Funciona en ordenador y en móvil. Los días y las horas se calculan en hora de Perú (`America/Lima`).

## Instalación

Necesitas **Node.js 20.9 o superior**, **pnpm** y un proyecto de [Supabase](https://supabase.com/).

### 1. Descargar e instalar

```bash
git clone https://github.com/ItsLouis30/Tempo-App.git
cd Tempo-App
pnpm install
```

### 2. Crear la base de datos

En Supabase, abre **SQL Editor** y ejecuta estos archivos, uno por uno y en este orden:

1. [`Script_SQL.txt`](Script_SQL.txt)
2. [`sql/2026-12-29_seguridad_tablero_compartido.sql`](sql/2026-12-29_seguridad_tablero_compartido.sql)
3. [`sql/2026-12-29_estadisticas_enfoque.sql`](sql/2026-12-29_estadisticas_enfoque.sql)
4. [`sql/2026-12-29_subtareas.sql`](sql/2026-12-29_subtareas.sql)
5. [`sql/2026-12-29_tareas_repetitivas.sql`](sql/2026-12-29_tareas_repetitivas.sql)

Si ya tenías Tempo instalado, salta el primero y ejecuta solo los que te falten.

### 3. Configurar las claves

Copia `.env.example` como `.env.local` y complétalo con los datos de tu proyecto de Supabase:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Para que funcionen los correos de activación y de recuperar contraseña, añade las direcciones de tu web en **Authentication → URL Configuration**, por ejemplo `http://localhost:3000/**`.

### 4. Abrir Tempo

```bash
pnpm dev
```

Entra en `http://localhost:3000`.

| Comando | Qué hace |
| :--- | :--- |
| `pnpm dev` | Inicia el entorno de desarrollo |
| `pnpm build` | Prepara la versión de producción |
| `pnpm start` | Sirve la versión de producción |
| `pnpm lint` | Revisa el código con ESLint |

## Cómo está hecho

- **Next.js 16** (App Router, Cache Components) y **React 19**, con TypeScript.
- **Supabase:** Postgres, inicio de sesión y permisos por fila (RLS).
- **SWR** para los datos en pantalla y los cambios al instante.
- **Tailwind CSS**, Radix UI y Lucide para la interfaz.
- **dnd-kit** para arrastrar y **FullCalendar** para el calendario.
- **Framer Motion**, GSAP y Lenis para las animaciones.

```mermaid
flowchart LR
    U([Usuario]) --> P[proxy.ts<br/>comprueba la sesión]
    P --> D[Dashboard]
    V([Visitante]) --> L[Página principal]
    V -->|enlace compartido| C[Tablero de solo lectura]

    D --> T[Tareas y subtareas]
    D --> K[Calendario y recordatorios]
    D --> F[Pomodoro, cronómetro y estadísticas]

    T --> DB[(Supabase<br/>Postgres + RLS)]
    K --> DB
    F --> DB
    C -->|función get_shared_board_data| DB
    DB -->|al completar una tarea repetitiva| N[Crea la siguiente]
```

Algunas decisiones:

- **Cada usuario solo accede a lo suyo.** Lo garantizan las reglas de la base de datos, no solo la interfaz.
- **Las tareas repetitivas se crean en la base de datos**, así que funcionan igual desde la lista, al arrastrar o desde el Pomodoro.
- **Los cambios se guardan en orden**, para que «Deshacer» nunca llegue antes que lo que deshace. Si algo falla, la pantalla vuelve atrás y avisa.
- **Las fechas se interpretan en el navegador**, con reglas propias y sin servicios de IA ([`lib/parse-task-date.ts`](lib/parse-task-date.ts)).

## Estructura

```text
app/           Rutas: página principal, auth, onboarding, dashboard y tablero compartido
components/    Interfaz, agrupada por tema (tasks, calendar, dashboard, landing...)
hooks/         Lógica reutilizable: estado de tareas, subtareas, recordatorios
lib/           Fechas, repetición, estadísticas y conexión con Supabase
sql/           Cambios de la base de datos, por fecha
public/        Sonidos, logo y capturas
```

## Licencia

Consulta el archivo [LICENSE](LICENSE).

---

Hecho por [ItsLouis30](https://github.com/ItsLouis30).
