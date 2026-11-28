// Catálogos: regiones del cuerpo, categorías de ejercicio, tipos de rutina y ejercicios.
// Las respuestas de regiones, categorías y tipos son id + name. Ver docs/diseno-frontend/05.

export interface BodyRegion {
  id: number;
  name: string;
}

export interface ExerciseCategory {
  id: number;
  name: string;
}

export interface TypeRoutine {
  id: number;
  name: string;
}

export interface NameRequest {
  name: string;
}

export interface Exercise {
  id: number;
  name: string;
  description: string | null;
  exerciseCategoryId: number;
  // Nombre JSON de la respuesta. La petición usa `weighted` (ver ExerciseRequest).
  isWeighted: boolean;
}

export interface ExerciseRequest {
  name: string;
  description: string | null;
  weighted: boolean;
  exerciseCategoryId: number;
}
