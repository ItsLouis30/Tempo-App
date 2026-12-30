<div align="center">

<img src="public/logo.png" alt="Logo de Tempo" width="120" />

# Tempo

**Escribe tus tareas como las piensas.**

Organizador de tareas web con fechas escritas, subtareas, calendario, Pomodoro y música para concentrarte.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_y_Auth-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

### [Abrir Tempo](https://tempo-app-web.vercel.app)

![Vista Hoy de Tempo](public/screenshots/vista-hoy.png)

</div>

## Contenido

- [Qué es Tempo](#qué-es-tempo)
- [Novedades de la versión 2.0](#novedades-de-la-versión-20)
- [Pantallas](#pantallas)
- [Funciones](#funciones)
- [Instalación](#instalación)
- [Tecnologías](#tecnologías)
- [Arquitectura](#arquitectura)
- [Base de datos](#base-de-datos)
- [Organización del código](#organización-del-código)
- [Decisiones técnicas](#decisiones-técnicas)
- [Licencia](#licencia)

---

## Qué es Tempo

Tempo nació para algo sencillo: apuntar lo que tienes que hacer y marcarlo cuando lo terminas, sin rellenar formularios.

Escribes «entregar informe mañana 5pm» y Tempo separa la fecha del nombre. Después te muestra qué está atrasado, qué toca hoy y qué viene. Y cuando quieres concentrarte en algo, tienes un Pomodoro, un cronómetro, sonidos de ambiente y tu playlist de Spotify en el mismo sitio.

Funciona en ordenador y en móvil, desde el navegador.

---

## Novedades de la versión 2.0

Diciembre de 2026

| Novedad | Qué cambia |
| :--- | :--- |
| **Fechas escritas** | Entiende «mañana 5pm», «el viernes», «en 3 días» o «15 de enero». |
| **Tareas repetitivas** | «gym cada lunes», «pagar luz el 15 de cada mes». Al completar una, se crea la siguiente. |
| **Subtareas** | Una lista de pasos dentro de cada tarea, con su contador («2 de 5»). |
| **Vista Hoy** | Atrasadas, de hoy, próximas y sin fecha, en ese orden. |
| **Arrastrar y soltar** | Para ordenar tareas o completarlas, con ratón, dedo o teclado. |
| **Marcar al instante** | El cambio se ve enseguida y se puede deshacer. |
| **Estadísticas de enfoque** | Tiempo por día y por tarea, y racha de días. |
| **Avatar y bienvenida** | Emoji y color para tu perfil, y un saludo que cambia con la hora. |
| **Seguridad** | Permisos más estrictos en los tableros compartidos y en las etiquetas. |

---

## Pantallas

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="public/screenshots/vista-kanban.png" alt="Vista Kanban" /><br />
      <b>Kanban.</b> Pendientes y completadas en columnas, con el resumen de productividad al lado.
    </td>
    <td width="50%" valign="top">
      <img src="public/screenshots/calendario.png" alt="Calendario mensual" /><br />
      <b>Calendario.</b> Tus tareas por mes o por semana, y el panel de recordatorios.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <img src="public/screenshots/estadisticas.png" alt="Estadísticas de enfoque" /><br />
      <b>Estadísticas.</b> Tiempo de hoy, racha, gráfico por día y tareas con más tiempo.
    </td>
    <td valign="top">
      <img src="public/screenshots/pomodoro.png" alt="Temporizador Pomodoro" /><br />
      <b>Pomodoro.</b> Un temporizador a pantalla completa para la tarea que elijas.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <img src="public/screenshots/perfil.png" alt="Configuración de perfil" /><br />
      <b>Perfil.</b> Tu nombre y tu avatar, con emoji o iniciales y color de fondo.
    </td>
    <td valign="top">
      <img src="public/screenshots/shared.png" alt="Tablero compartido" /><br />
      <b>Tablero compartido.</b> Lo que ve quien abre tu enlace: puede mirar, pero no cambiar nada.
    </td>
  </tr>
</table>

<div align="center">

<img src="public/screenshots/movil.png" alt="Tempo en el móvil" width="260" />
&nbsp;&nbsp;&nbsp;
<img src="public/screenshots/audio.png" alt="Panel de música y ambiente" width="480" />

*Tempo en el móvil y panel de música y ambiente*

</div>

### Todas las rutas

| Ruta | Pantalla | Quién entra |
| :--- | :--- | :--- |
| `/` | Página principal, con novedades que se pueden probar | Cualquiera |
| `/auth/sign-up` y `/auth/login` | Crear cuenta e iniciar sesión | Cualquiera |
| `/auth/forgot-password` y `/auth/update-password` | Recuperar y cambiar la contraseña | Cualquiera |
| `/auth/confirmed` | Aviso de cuenta activada | Cualquiera |
| `/onboarding` | Primer paso: decir tu nombre | Con sesión |
| `/dashboard` | Tareas: vistas Hoy, Kanban y Lista | Con sesión |
| `/dashboard/calendario` | Calendario y recordatorios | Con sesión |
| `/dashboard/estadisticas` | Estadísticas de enfoque | Con sesión |
| `/dashboard/perfil` | Nombre y avatar | Con sesión |
| `/dashboard/pomodoro/[taskId]` | Pomodoro de una tarea | Con sesión |
| `/dashboard/cronometro/[taskId]` | Cronómetro de una tarea | Con sesión |
| `/shared/[token]` | Tablero de solo lectura | Quien tenga el enlace |

---

## Funciones

### Apuntar tareas

Escribe la tarea en el campo de arriba y pulsa Enter. Si pones una fecha, Tempo la separa del nombre:

| Escribes | Tarea | Fecha |
| :--- | :--- | :--- |
| `entregar informe mañana 5pm` | entregar informe | Mañana, 5:00 p. m. |
| `cita con el dentista el viernes a las 10` | cita con el dentista | El próximo viernes, 10:00 a. m. |
| `llamar a Ana en 2 horas` | llamar a Ana | Dentro de dos horas |
| `renovar DNI 15 de enero` | renovar DNI | 15 de enero |
| `gym cada lunes 7am` | gym | Lunes, 7:00 a. m., cada semana |
| `pagar luz el 15 de cada mes` | pagar luz | El próximo día 15, cada mes |

Si no escribes ninguna, vence en 3 días. Con **Detalles** puedes elegir a mano la fecha, la prioridad, las etiquetas y la repetición.

### Organizarlas

- **Tres vistas:** Hoy, Kanban y Lista. Tempo recuerda la última que usaste.
- **Prioridad** alta, media o baja, y **etiquetas** de colores que creas tú. Con **Administrar**, en los filtros o al elegir etiqueta, puedes renombrarlas, cambiarles el color o eliminarlas.
- **Subtareas** para dividir algo grande en pasos, al crear la tarea con **Detalles** o después, desde el tablero.
- **Anotaciones** en cada tarea, y un bloc de **notas rápidas** en el panel.
- **Búsqueda y filtros** por prioridad, fecha y etiquetas.
- **Orden manual** arrastrando las tarjetas.

### Repetirlas

Una tarea puede repetirse cada día, de lunes a viernes, cada semana, cada mes o cada año. Cuando la completas, aparece la siguiente con su nueva fecha. En **Filtrar → Tareas que se repiten** las ves todas y puedes cambiar cada cuánto se repiten, pararlas o eliminarlas.

### Calendario y recordatorios

Las tareas aparecen el día en que vencen, por mes o por semana. Puedes crear recordatorios con fecha, hora y mensaje. El aviso llega con sonido y notificación del navegador **mientras Tempo está abierto**.

### Concentrarse

- **Pomodoro** con duración, descansos y número de ciclos a tu medida.
- **Cronómetro** libre, con el tiempo que elijas.
- **Estadísticas** de los últimos 7 o 30 días: tiempo por día, tareas con más tiempo, racha actual y mejor racha.

### Música y ambiente

Mezcla cuatro sonidos (lluvia, agua, pájaros y chimenea), cada uno con su volumen, o pega el enlace de una playlist de Spotify.

### Compartir

Genera un enlace público de tu tablero. Quien lo abra ve tus tareas sin necesitar una cuenta y no puede modificarlas.

### Personalizar

![Temas de color](public/screenshots/themes.png)

Seis temas (Midnight, Forest, Ocean, Aurora, Sunset y Graphite) y un avatar con emoji o tus iniciales.

---

## Instalación

### Requisitos

- **Node.js 20.9** o superior
- **pnpm**
- Un proyecto de [Supabase](https://supabase.com/)

### 1. Descargar e instalar

```bash
git clone https://github.com/ItsLouis30/Tempo-App.git
cd Tempo-App
pnpm install
```

### 2. Crear la base de datos

En Supabase, abre **SQL Editor** y ejecuta estos archivos, uno por uno y en este orden:

| Orden | Archivo | Qué hace |
| :---: | :--- | :--- |
| 1 | [`Script_SQL.txt`](Script_SQL.txt) | Tablas principales y sus permisos |
| 2 | [`sql/2026-12-29_seguridad_tablero_compartido.sql`](sql/2026-12-29_seguridad_tablero_compartido.sql) | Permisos del tablero compartido y las etiquetas |
| 3 | [`sql/2026-12-29_estadisticas_enfoque.sql`](sql/2026-12-29_estadisticas_enfoque.sql) | Sesiones de enfoque y estadísticas |
| 4 | [`sql/2026-12-29_subtareas.sql`](sql/2026-12-29_subtareas.sql) | Subtareas |
| 5 | [`sql/2026-12-29_tareas_repetitivas.sql`](sql/2026-12-29_tareas_repetitivas.sql) | Repetición de tareas |

> Si ya tenías Tempo instalado, salta el primero y ejecuta solo los que te falten.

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

### Comandos

| Comando | Qué hace |
| :--- | :--- |
| `pnpm dev` | Inicia el entorno de desarrollo |
| `pnpm build` | Prepara la versión de producción |
| `pnpm start` | Sirve la versión de producción |
| `pnpm lint` | Revisa el código con ESLint |

---

## Tecnologías

| Área | Herramientas |
| :--- | :--- |
| **Base** | Next.js 16 (App Router y Cache Components), React 19, TypeScript |
| **Datos y cuentas** | Supabase: Postgres, Auth y permisos por fila (RLS) |
| **Estado** | SWR, para los datos en pantalla y los cambios al instante |
| **Interfaz** | Tailwind CSS, Radix UI, shadcn/ui, Lucide |
| **Calendario** | FullCalendar |
| **Arrastrar y soltar** | dnd-kit |
| **Animaciones** | Framer Motion, GSAP ScrollTrigger, Lenis |
| **Publicación** | Vercel |

---

## Arquitectura

```mermaid
flowchart TD
    V([Visitante]) --> L[Página principal]
    V -->|enlace compartido| C[Tablero de solo lectura]
    U([Usuario]) --> P[proxy.ts<br/>comprueba la sesión]
    P -->|sin sesión| A[Iniciar sesión]
    P -->|con sesión| D[Dashboard]

    D --> T[Tareas y subtareas]
    D --> K[Calendario y recordatorios]
    D --> F[Pomodoro y cronómetro]
    D --> E[Estadísticas]
    D --> M[Música, temas y perfil]

    A --> S[(Supabase Auth)]
    T --> DB[(Supabase Postgres<br/>con RLS)]
    K --> DB
    F --> DB
    E -->|get_focus_stats| DB
    C -->|get_shared_board_data| DB
    DB -->|al completar una tarea repetitiva| N[Crea la siguiente]
```

---

## Base de datos

```mermaid
erDiagram
    profiles ||--o{ tasks : tiene
    profiles ||--o{ tags : crea
    profiles ||--o| shared_links : comparte
    tasks ||--o{ subtasks : "se divide en"
    tasks ||--o{ task_notes : anota
    tasks ||--o{ reminders : avisa
    tasks ||--o{ focus_sessions : registra
    tasks ||--o{ task_tags : lleva
    tags ||--o{ task_tags : clasifica
```

| Tabla | Qué guarda |
| :--- | :--- |
| `profiles` | Nombre, avatar, tema y notas rápidas |
| `tasks` | Título, fecha, prioridad, orden, repetición y ajustes del Pomodoro |
| `subtasks` | Pasos de cada tarea |
| `task_notes` | Anotaciones de cada tarea |
| `tags` y `task_tags` | Etiquetas y a qué tareas pertenecen |
| `reminders` | Recordatorios con fecha y mensaje |
| `focus_sessions` | Minutos de enfoque, con su fecha |
| `shared_links` | El enlace público del tablero, uno por usuario |
| `pomodoro_sessions` | De la primera versión; ahora se usa `focus_sessions` |

| Función | Qué hace |
| :--- | :--- |
| `get_shared_board_data` | Devuelve el tablero de un enlace activo, sin dar acceso a las tablas |
| `get_focus_stats` | Suma el tiempo de enfoque por día y por tarea |
| `repeat_completed_task` | Al completar una tarea repetitiva, crea la siguiente |

---

## Organización del código

```text
Tempo-App/
├── app/                        Rutas de la aplicación
│   ├── page.tsx                Página principal
│   ├── layout.tsx              Diseño general, tipografía y metadatos
│   ├── auth/                   Registro, acceso y contraseña
│   ├── onboarding/             Primer paso tras crear la cuenta
│   ├── dashboard/              Zona privada
│   │   ├── calendario/
│   │   ├── cronometro/[taskId]/
│   │   ├── estadisticas/
│   │   ├── perfil/
│   │   └── pomodoro/[taskId]/
│   ├── shared/[token]/         Tablero compartido
│   ├── robots.ts y sitemap.ts  Para los buscadores
│   └── not-found.tsx           Página de error 404
│
├── components/                 Interfaz, agrupada por tema
│   ├── auth/                   Mensajes de cuenta y correo
│   ├── calendar/               Calendario y recordatorios
│   ├── cronometro-module/      Cronómetro
│   ├── dashboard/              Bienvenida y reloj del cielo
│   ├── header/                 Cabecera, navegación y menús
│   ├── landing/                Página principal: portada, intro y novedades
│   ├── mobile/                 Paneles propios del móvil
│   ├── music/                  Sonidos de ambiente y Spotify
│   ├── notifications/          Panel de recordatorios
│   ├── onboarding-module/      Formulario del primer paso
│   ├── pomodoro-module/        Pomodoro
│   ├── shared-board/           Tablero de solo lectura
│   ├── stats/                  Gráficos de estadísticas
│   ├── tasks/                  Tareas: vistas, subtareas, arrastre y notas
│   ├── theme/                  Temas de color y fondo
│   ├── transition/             Animación al entrar en los temporizadores
│   ├── ui/                     Piezas básicas: botones, campos, avisos
│   └── user/                   Avatar y perfil
│
├── hooks/                      Lógica reutilizable de React
│   ├── use-task-status.ts      Marcar, desmarcar y deshacer
│   ├── use-subtasks.ts         Subtareas
│   ├── use-task-view.ts        Vista elegida (Hoy, Kanban o Lista)
│   ├── use-countdown.ts        Temporizador del Pomodoro y el cronómetro
│   ├── use-focus-time.ts       Guarda el tiempo de enfoque
│   ├── use-reminders.ts        Recordatorios
│   └── use-notification-sound.ts
│
├── lib/                        Reglas y utilidades, sin interfaz
│   ├── parse-task-date.ts      Entiende las fechas escritas
│   ├── recurrence.ts           Opciones de repetición
│   ├── today-tasks.ts          Reparto de la vista Hoy
│   ├── task-order.ts           Posición al arrastrar
│   ├── focus-stats.ts          Días y rachas
│   ├── countdown.ts            Cuenta atrás que no se desfasa
│   ├── peru-time.ts            Fechas en hora de Perú
│   ├── welcome.ts              Saludos según la hora
│   ├── themes.ts y avatar.ts   Temas, emojis y colores
│   └── supabase/               Conexión en navegador, servidor y proxy
│
├── public/                     Logo, capturas y sonidos
├── sql/                        Cambios de la base de datos, por fecha
├── types/                      Tipos compartidos
├── Script_SQL.txt              Base de datos inicial
└── proxy.ts                    Protege las rutas privadas
```

---

## Decisiones técnicas

- **Cada usuario solo accede a lo suyo.** Lo garantizan las reglas de la base de datos, no solo la interfaz.
- **Las tareas repetitivas se crean en la base de datos**, así que funcionan igual desde la lista, al arrastrar o desde el Pomodoro.
- **Los cambios se guardan en orden**, para que «Deshacer» nunca llegue antes que lo que deshace. Si algo falla, la pantalla vuelve atrás y avisa.
- **Las fechas se interpretan en el navegador**, con reglas propias y sin servicios de IA.
- **Los temporizadores usan la hora real**, no cuentan segundos: siguen siendo exactos aunque la pestaña quede en segundo plano.
- **Al arrastrar una tarea normalmente se guarda solo esa**, con una posición intermedia entre sus vecinas.
- **Los enlaces compartidos usan un código aleatorio de 128 bits**, imposible de adivinar en la práctica.
- **Los días y las horas van en hora de Perú** (`America/Lima`), estés donde estés.
- **El móvil tiene sus propios paneles**, que suben desde abajo, en lugar de encoger los del ordenador.

---

## Licencia

Tempo usa la licencia [MIT](LICENSE).

<div align="center">

<br />

<img src="public/logo.png" alt="" width="40" />

Hecho por [ItsLouis30](https://github.com/ItsLouis30)

</div>
