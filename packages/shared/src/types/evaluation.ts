// /api/v1/evaluations. GET, POST y PUT devuelven EvaluationResponse (solo ids, sin objetos anidados).
// Solo ADMIN crea, edita o borra (SecurityConfig). Las fechas son YYYY-MM-DD.
export interface Evaluation {
  id: number;
  userId: number;
  exerciseId: number;
  maxReps: number | null;
  maxWeight: number | null;
  notes: string | null;
  registerDate: string;
}

export interface EvaluationRequest {
  userId: number;
  exerciseId: number;
  maxReps: number | null;
  maxWeight: number | null;
  notes: string | null;
  registerDate: string;
}
