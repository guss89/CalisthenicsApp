import type { SVGProps } from 'react';

export type CursesIconName =
  | 'dominadas' | 'rutina' | 'progreso' | 'clientes' | 'membresia'
  | 'pagos' | 'planes' | 'catalogos' | 'usuarios' | 'racha' | 'calendario';

// viewBox 24x24, stroke currentColor: hereda el color del texto o de la clase de Mantine.
const PATHS: Record<CursesIconName, string[]> = {
  dominadas: ['M3 4h18', 'M9 4l-1 6', 'M15 4l1 6', 'M12 15v-3', 'M10 22l2-4 2 4'],
  rutina: ['M5 4h14v17H5z', 'M9 3h6v3H9z', 'M9 12h6', 'M9 16h4'],
  progreso: ['M3 17l6-6 4 4 8-8', 'M15 7h6v6'],
  clientes: ['M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6', 'M16 5a3 3 0 0 1 0 6', 'M21 20c0-2.6-1.7-4.8-4-5.6'],
  membresia: ['M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z', 'M14 6v12'],
  pagos: ['M3 6h18v13H3z', 'M3 10h18', 'M16 14.5h.01'],
  planes: ['M12 3l9 5-9 5-9-5 9-5z', 'M3 13l9 5 9-5'],
  catalogos: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
  usuarios: ['M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z'],
  racha: ['M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z'],
  calendario: ['M4 5h16v15H4z', 'M4 10h16', 'M8 3v4', 'M16 3v4'],
};

interface Props extends SVGProps<SVGSVGElement> {
  name: CursesIconName;
  size?: number;
}

export function CursesIcon({ name, size = 22, ...rest }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
