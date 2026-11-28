// Rutinas, ejercicios de rutina y asignaciones a cliente.

export interface Routine {
  id: number;
  name: string;
  typeRoutineId: number;
}

export interface RoutineRequest {
  name: string;
  typeRoutineId: number;
}

// La API no tiene campo de orden: el orden provisional es el id ascendente.
export interface RoutineExercise {
  id: number;
  sets: number;
  reps: number;
  restSeconds: number;
  bodyRegionId: number;
  exerciseId: number;
  routineId: number;
}

export interface RoutineExerciseRequest {
  routineId: number;
  exerciseId: number;
  bodyRegionId: number;
  sets: number;
  reps: number;
  restSeconds: number;
}

// Asignación de rutina a cliente. La API no tiene PUT ni DELETE: no se puede desactivar una asignación.
export interface ClientRoutine {
  id: number;
  userId: number;
  routineId: number;
  startDate: string;
  endDate: string | null;
  observations: string | null;
  active: boolean;
}

export interface ClientRoutineRequest {
  userId: number;
  routineId: number;
  startDate: string;
  endDate: string | null;
  observations: string | null;
  active: boolean;
}
