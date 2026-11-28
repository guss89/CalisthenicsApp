import type {
  BodyRegion,
  Exercise,
  ExerciseCategory,
  ExerciseRequest,
  NameRequest,
  TypeRoutine,
} from '@calisthenics/shared';
import { apiRequest } from './http';

// Regiones, categorías y tipos comparten forma: id + name.
// Las respuestas de PUT son entidades: la pantalla recarga el listado tras guardar.
function nameCatalog<T>(base: string) {
  return {
    list: (token: string) => apiRequest<T[]>(base, { token }),
    create: (token: string, body: NameRequest) => apiRequest<T>(base, { method: 'POST', body, token }),
    update: (token: string, id: number, body: NameRequest) =>
      apiRequest<T>(`${base}/${id}`, { method: 'PUT', body, token }),
    remove: (token: string, id: number) => apiRequest<void>(`${base}/${id}`, { method: 'DELETE', token }),
  };
}

export const bodyRegionsApi = nameCatalog<BodyRegion>('/api/v1/body-regions');
export const exerciseCategoriesApi = nameCatalog<ExerciseCategory>('/api/v1/exercise-category');
export const typeRoutinesApi = nameCatalog<TypeRoutine>('/api/v1/type-routine');

const EXERCISES = '/api/v1/exercises';

export const exercisesApi = {
  list: (token: string) => apiRequest<Exercise[]>(EXERCISES, { token }),
  create: (token: string, body: ExerciseRequest) => apiRequest<Exercise>(EXERCISES, { method: 'POST', body, token }),
  update: (token: string, id: number, body: ExerciseRequest) =>
    apiRequest<Exercise>(`${EXERCISES}/${id}`, { method: 'PUT', body, token }),
  remove: (token: string, id: number) => apiRequest<void>(`${EXERCISES}/${id}`, { method: 'DELETE', token }),
};
