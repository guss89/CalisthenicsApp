# Instrucciones: aplicar el nuevo estilo visual al frontend

Estas instrucciones son para Claude Code. Describen cómo llevar la maqueta `maquetas/dashboard-mejorado.html` a la aplicación real en `apps/web`, usando Mantine como base. La maqueta es solo referencia visual: **no se copia tal cual**.

## 1. Contexto

- Frontend: `apps/web` (React 19, Vite, react-router, Mantine 9, i18next).
- Tema actual: `apps/web/src/theme.ts` (`createTheme` con `primaryColor: 'indigo'`, `defaultRadius: 'md'`). Estilos globales: `apps/web/src/index.css` y `App.css`. Entrada: `apps/web/src/main.tsx`.
- Layout: `apps/web/src/layouts/AppLayout.tsx` (AppShell con header y navbar).
- Pantalla de inicio: `apps/web/src/pages/HomePage.tsx`.
- Estados de pago y membresía: `apps/web/src/components/common/StatusBadges.tsx`.
- Sistema de diseño de referencia: `docs/diseno-frontend/01-sistema-de-diseno.md` del repo de la API (`C:\portafolio\ApiTest\calisthenics`). Sus reglas siguen vigentes.

## 2. Reglas que no se deben romper

1. **Paleta:** mantener los nombres semánticos de `colorTokens` en `theme.ts` (`primary: indigo`, `accent: teal`, `warning: yellow`, `danger: red`, `neutral: gray`, `success: green`). Los cambios de color van en el tema, no en los componentes.
2. **Estados con color y texto:** los pagos y membresías deben seguir mostrando texto, no solo color.
3. **Contraste:** 4.5:1 para texto normal y 3:1 para elementos de interfaz.
4. **Modo claro y oscuro:** `defaultColorScheme="auto"`. Todo lo nuevo debe verse bien en los dos modos. Usa variables de Mantine (`var(--mantine-color-body)`, `light-dark()`, `useComputedColorScheme`) en lugar de colores fijos.
5. **Accesibilidad:** foco visible, `aria-label` en botones solo con icono, y respeto a `prefers-reduced-motion`.
6. **i18n:** todo texto visible va por `t()`. Si agregas claves, añádelas en `src/i18n/resources.ts` en español **e** inglés con la misma estructura.
7. **Sin cambios en la capa de datos:** no tocar `src/api/*`, `useLoad`, `useAuth` ni los tipos de `packages/shared`. No inventar endpoints.
8. **Sin dependencias nuevas** salvo que se pida. Usa lo que ya hay en Mantine (`@mantine/core`, `@mantine/dates`, `@mantine/hooks`). Para iconos, usa `@tabler/icons-react` solo si ya está instalado o si se aprueba agregarlo.
9. **Dinero:** formatear con `Intl` según el idioma activo (ver `src/config/currency.ts`).

## 3. Cambios por fase

Hazlos en orden. Después de cada fase, ejecuta `npm run lint` y `npm run build` en `apps/web` y corrige lo que falle.

### Fase 1: tema global (`theme.ts`, `index.css`, `main.tsx`)

- Tipografía: fuente Inter con fallback a `system-ui` (Segoe UI, Roboto). Si Inter no está instalada, usa solo el fallback y no agregues una dependencia sin preguntar.
- Radios: `defaultRadius: 'lg'` (16px) para tarjetas y paneles. Botones y campos pueden quedar en `md`.
- Sombras: definir `shadows` en `createTheme` con una sombra suave para tarjetas (similar a `--shadow-sm` de la maqueta) y otra más marcada para hover (`--shadow-md`).
- Fondo de la aplicación: un tono gris muy claro en modo claro y gris azulado oscuro en modo oscuro. Configúralo con `other` o con variables CSS, no con colores sueltos en los componentes.
- Degradado de marca: definir una constante (por ejemplo `brandGradient` en `theme.ts`) con `linear-gradient(135deg, indigo 0%, teal 100%)` para el logo, el avatar y el hero. Usa las variables de color de Mantine, no hex fijos.
- Encabezados: `Title` con `fw={700}` y `letterSpacing` ligeramente negativo.

### Fase 2: layout (`AppLayout.tsx`)

- Header: fondo con transparencia y desenfoque (`backdrop-filter: blur`) con borde inferior sutil. Mantén los botones existentes (idioma, modo claro/oscuro, cerrar sesión).
- Navbar (240px): marca con el logo y el nombre, encabezados de sección existentes (`nav.operation`, `nav.catalogs`, `nav.account`) con el estilo de la maqueta (mayúsculas, peso 700, tono atenuado). Enlace activo con fondo indigo suave y texto indigo. Conserva `RouterNavLink` y la lógica de roles.
- No cambies las rutas ni la lógica de `visibleItems`.

### Fase 3: pantalla de inicio (`HomePage.tsx`)

La maqueta muestra un dashboard completo. Solo implementa lo que la API ya da. **Antes de escribir código, revisa los servicios de `src/api/*` y los DTO de `packages/shared` y de la API (`dto/*Response.java`) para confirmar qué datos existen.** Lo que no exista se deja fuera o como marcador visible, no se inventa.

Bloques a implementar, en este orden:

1. **Cabecera de bienvenida:** saludo con el nombre del usuario y la fecha de hoy. Bloque con degradado de marca (`brandGradient`) y texto blanco. Usa `Paper` o `Box` con estilos del tema.
2. **Indicadores (`SimpleGrid` de 4 columnas en escritorio, 2 en tablet, 1 en móvil):** tarjetas con icono en un círculo tintado, cifra grande, etiqueta y variación si hay datos para calcularla. Ejemplos que sí se pueden calcular con datos existentes: clientes activos, pagos pendientes o por vencer, revisiones atrasadas. Los que no tengan fuente de datos se omiten.
3. **Revisiones pendientes:** reutiliza la lógica de `CoachReview` (`utils/evaluations.ts`). Muestra la lista con etiquetas de estado (`Badge` con texto: "Atrasada", "Pendiente", "Al día").
4. **Actividad reciente y próximos vencimientos:** solo si hay datos de membresías o pagos disponibles para el rol. Si no, omitir el bloque.
5. **Gráficas:** usar `@mantine/charts` solo si el usuario aprueba agregar la dependencia. Si no, omitir las gráficas en esta fase y dejar la tarjeta del progreso de fuerza para una fase posterior.

Estados obligatorios (de `docs/diseno-frontend/01`): cargando con `Skeleton`, vacío con mensaje y acción, error con `Alert` y reintento.

Para el rol `CLIENT`, la pantalla de inicio debe mostrar la cabecera y, si hay rutina asignada, una tarjeta de "Próxima sesión" usando los datos de `ClientRoutine`. Si no hay datos, mostrar el estado vacío.

### Fase 4: pulido

- Tablas (`Table`): filas con `highlightOnHover`, cifras con `fw={500}` y alineadas a la derecha, cabeceras en mayúsculas pequeñas.
- Barras de progreso: usar `Progress` con el gradiente de marca.
- Animaciones: entrada suave de tarjetas con CSS (`@keyframes`, 0.5s) y hover con `translateY(-2px)`. Todo dentro de `@media (prefers-reduced-motion: no-preference)`.
- Revisar `ResponsiveList` y `DataState` para que sigan funcionando con los nuevos estilos.

## 4. Lo que queda fuera de esta tarea

- Rediseñar formularios y modales (`ClientFormModal`, `PaymentFormModal`, etc.). Se hará en otra tarea.
- Cambiar de librería de componentes. Se decidió quedarse con Mantine.
- Modificar la API.

## 5. Criterios de aceptación

- `npm run lint` y `npm run build` pasan en `apps/web` sin errores nuevos.
- La app se ve bien en modo claro y oscuro, en escritorio (≥1280px), tablet (768px) y móvil (375px).
- Todos los textos nuevos están en i18n (español e inglés).
- El contraste cumple lo indicado en la sección 2.
- Ningún archivo de `src/api/*`, `src/auth/*` ni `packages/shared` cambió, salvo que se haya pedido.
- Se informa qué archivos se modificaron, por qué, y qué bloques de la maqueta no se implementaron y por qué.

## 6. Entrega

- No hagas commit hasta que el usuario lo pida.
- Al terminar, lista: archivos modificados, claves i18n agregadas, bloques omitidos y motivo, y capturas o descripción de cada pantalla revisada.
