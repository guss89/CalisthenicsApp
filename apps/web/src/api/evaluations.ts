import type { Evaluation, EvaluationRequest } from '@calisthenics/shared';
import { apiRequest } from './http';

const BASE = '/api/v1/evaluations';

// La API no filtra por cliente: ADMIN recibe todas y los demás solo las suyas.
export const evaluationsApi = {
  list(token: string): Promise<Evaluation[]> {
    return apiRequest<Evaluation[]>(BASE, { token });
  },
  create(token: string, body: EvaluationRequest): Promise<Evaluation> {
    return apiRequest<Evaluation>(BASE, { method: 'POST', body, token });
  },
};
