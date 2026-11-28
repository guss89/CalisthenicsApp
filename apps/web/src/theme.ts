import { createTheme } from '@mantine/core';

// Paleta aprobada (docs/diseno-frontend/01-sistema-de-diseno.md). En el código se usan los
// nombres semánticos para que un cambio de marca toque un solo sitio.
export const colorTokens = {
  primary: 'indigo',
  accent: 'teal',
  warning: 'yellow',
  danger: 'red',
  neutral: 'gray',
  success: 'green',
} as const;

export const theme = createTheme({
  primaryColor: colorTokens.primary,
  defaultRadius: 'md',
  // Respeta prefers-reduced-motion del sistema (docs/diseno-frontend/01, accesibilidad).
  respectReducedMotion: true,
});
