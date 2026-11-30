import { Group, Text } from '@mantine/core';

interface Props {
  size?: number;
  withWordmark?: boolean;
  variant?: 'naranja' | 'negro';
  className?: string;
}

// Cráneo de la R de CURSES como símbolo principal. "CURSES" es el nombre de marca (no se traduce).
export function CursesLogo({ size = 40, withWordmark = true, variant = 'naranja', className }: Props) {
  const src = variant === 'naranja' ? '/curses/curses-skull-naranja.png' : '/curses/curses-skull-negro.png';
  return (
    <Group gap="xs" wrap="nowrap">
      {/* La clase (p. ej. curses-logo-float) va solo al cráneo, no a la palabra. */}
      <img src={src} alt="" width={size} height={size} aria-hidden="true" className={className} />
      {withWordmark && (
        <Text
          fw={400}
          tt="uppercase"
          style={{
            // Black Ops One solo tiene un peso (400); no forzar negrita.
            fontFamily: '"Black Ops One", Impact, sans-serif',
            fontSize: size * 0.5,
            letterSpacing: '0.08em',
            // curses.5 en oscuro (5.7:1), curses.6 en claro (4.9:1 sobre blanco).
            color: 'light-dark(var(--mantine-color-curses-6), var(--mantine-color-curses-5))',
          }}
        >
          Curses
        </Text>
      )}
    </Group>
  );
}
