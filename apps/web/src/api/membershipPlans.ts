import type { MembershipPlan, MembershipPlanRequest } from '@calisthenics/shared';
import { apiRequest } from './http';

const BASE = '/api/v1/membership-plans';

export function getPlans(token: string): Promise<MembershipPlan[]> {
  return apiRequest<MembershipPlan[]>(BASE, { token });
}

export function createPlan(token: string, body: MembershipPlanRequest): Promise<MembershipPlan> {
  return apiRequest<MembershipPlan>(BASE, { method: 'POST', body, token });
}

export function updatePlan(token: string, id: number, body: MembershipPlanRequest): Promise<MembershipPlan> {
  return apiRequest<MembershipPlan>(`${BASE}/${id}`, { method: 'PUT', body, token });
}

export function deletePlan(token: string, id: number): Promise<void> {
  return apiRequest<void>(`${BASE}/${id}`, { method: 'DELETE', token });
}
