import type {
  ClientRoutine,
  ClientRoutineRequest,
  Routine,
  RoutineExercise,
  RoutineExerciseReorderRequest,
  RoutineExerciseRequest,
  RoutineRequest,
} from '@calisthenics/shared';
import { apiRequest } from './http';

const ROUTINES = '/api/v1/routines';
const ROUTINE_EXERCISES = '/api/v1/routine-exercise';
const CLIENT_ROUTINES = '/api/v1/client-routine';

export const routinesApi = {
  list: (token: string) => apiRequest<Routine[]>(ROUTINES, { token }),
  create: (token: string, body: RoutineRequest) => apiRequest<Routine>(ROUTINES, { method: 'POST', body, token }),
  update: (token: string, id: number, body: RoutineRequest) =>
    apiRequest<Routine>(`${ROUTINES}/${id}`, { method: 'PUT', body, token }),
  remove: (token: string, id: number) => apiRequest<void>(`${ROUTINES}/${id}`, { method: 'DELETE', token }),
};

export const routineExercisesApi = {
  // Sin filtro en la API: la pantalla filtra por routineId.
  list: (token: string) => apiRequest<RoutineExercise[]>(ROUTINE_EXERCISES, { token }),
  create: (token: string, body: RoutineExerciseRequest) =>
    apiRequest<RoutineExercise>(ROUTINE_EXERCISES, { method: 'POST', body, token }),
  remove: (token: string, id: number) => apiRequest<void>(`${ROUTINE_EXERCISES}/${id}`, { method: 'DELETE', token }),
  // Solo ADMIN. ids: todos los ejercicios de la rutina, en el orden nuevo.
  reorder: (token: string, routineId: number, ids: number[]) =>
    apiRequest<RoutineExercise[]>(`${ROUTINE_EXERCISES}/routine/${routineId}/reorder`, {
      method: 'PUT',
      body: { ids } satisfies RoutineExerciseReorderRequest,
      token,
    }),
};

export const clientRoutinesApi = {
  // Sin filtro en la API: la pantalla filtra por userId.
  list: (token: string) => apiRequest<ClientRoutine[]>(CLIENT_ROUTINES, { token }),
  create: (token: string, body: ClientRoutineRequest) =>
    apiRequest<ClientRoutine>(CLIENT_ROUTINES, { method: 'POST', body, token }),
};
