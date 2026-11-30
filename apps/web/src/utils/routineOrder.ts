import type { RoutineExercise } from '@calisthenics/shared';

// Orden de los ejercicios de una rutina: position ascendente, los null al final, y después id.
// Igual que el back (findByRoutineIdOrderByPositionAscIdAsc).
export function sortByPosition(rows: RoutineExercise[]): RoutineExercise[] {
  const pos = (row: RoutineExercise) => row.position ?? Number.MAX_SAFE_INTEGER;
  return [...rows].sort((a, b) => pos(a) - pos(b) || a.id - b.id);
}
