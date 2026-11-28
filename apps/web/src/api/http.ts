import { env } from '../config/env';
import i18n from '../i18n';

export const UNAUTHORIZED_EVENT = 'auth:unauthorized';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type RequestOptions = Omit<RequestInit, 'body' | 'headers'> & {
  body?: unknown;
  token?: string | null;
};

// Extrae un mensaje legible de la respuesta de error. La API devuelve JSON
// ({ message, status, timestamp }) en algunos casos y texto plano en otros.
async function readErrorMessage(response: Response): Promise<string> {
  const text = await response.text();
  try {
    const data = JSON.parse(text) as { message?: unknown };
    if (typeof data?.message === 'string') {
      return data.message;
    }
    // Los errores de validación (@Valid) llegan como JSON sin mensaje.
    if (response.status === 400) {
      return i18n.t('errors.validation');
    }
  } catch {
    // No es JSON: se usa el texto tal cual.
  }
  return text || i18n.t('errors.httpStatus', { status: response.status });
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, token, ...init } = options;

  const response = await fetch(`${env.apiUrl}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    // Un 401 con token significa que la sesión caducó o el token no es válido.
    if (response.status === 401 && token) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    throw new ApiError(response.status, await readErrorMessage(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

// Mensaje para mostrar al usuario a partir de cualquier error.
export function errorMessage(error: unknown, fallback?: string): string {
  return error instanceof ApiError ? error.message : (fallback ?? i18n.t('common.unexpectedError'));
}
