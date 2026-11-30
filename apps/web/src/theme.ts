import { createTheme, type MantineColorsTuple } from '@mantine/core';

// Escalas de marca CURSES (CURSES-tema-animaciones-iconos.md, secciones 3.2 y 4).
const curses: MantineColorsTuple = [
  '#FFF1EB', '#FFDCCB', '#FFC2A5', '#FBA47B', '#F38655',
  '#E85420', '#C94417', '#A83612', '#862A0E', '#5E1D09',
];

const ember: MantineColorsTuple = [
  '#FFF6E5', '#FDEBC4', '#FBDD9C', '#F8CC70', '#F5B950',
  '#F2A93B', '#D98B1F', '#AD6C17', '#7F4E11', '#523209',
];

// Negros y grises cálidos. También es la escala "dark" para que el modo oscuro sea negro de marca.
const ink: MantineColorsTuple = [
  '#F4F2F1', '#E4E0DD', '#C9C3BF', '#A29B96', '#7A736E',
  '#55504C', '#33302E', '#201E1D', '#121111', '#000000',
];

// Los cambios de color van aquí; los componentes usan solo los nombres semánticos.
export const colorTokens = {
  primary: 'curses',
  accent: 'ember',
  warning: 'yellow',
  danger: 'red',
  neutral: 'ink',
  success: 'green',
} as const;

// Degradado de marca. Todo el recorrido cumple contraste con texto blanco (>= 4.5:1).
export const brandGradient =
  'linear-gradient(135deg, var(--mantine-color-curses-8) 0%, var(--mantine-color-curses-7) 100%)';

export const theme = createTheme({
  colors: { curses, ember, ink, dark: ink },
  primaryColor: colorTokens.primary,
  // Shade 6 en claro (4.9:1 con blanco), shade 5 en oscuro.
  primaryShade: { light: 6, dark: 5 },
  // Texto oscuro automático sobre fondos claros (p. ej. shade 5 en oscuro), blanco sobre los oscuros.
  autoContrast: true,
  defaultRadius: 'lg',
  fontFamily: 'Inter, system-ui, "Segoe UI", Roboto, sans-serif',
  headings: {
    // Bebas Neue solo tiene un peso: 400, para no forzar negrita simulada.
    fontFamily: '"Bebas Neue", Impact, sans-serif',
    fontWeight: '400',
  },
  shadows: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.25)',
    md: '0 8px 24px rgba(232, 84, 32, 0.18)',
  },
  // Respeta prefers-reduced-motion del sistema.
  respectReducedMotion: true,
});
