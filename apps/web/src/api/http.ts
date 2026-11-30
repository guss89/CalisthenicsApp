import { env } from '../config/env';
import i18n from '../i18n';

export const UNAUTHORIZED_EVENT = 'auth:unauthorized';

export class ApiError extends Error {
  status: number;
  // Código estable que devuelve la API (p. ej. ADMIN_SELF_DEACTIVATE). Puede faltar.
  code: string | null;

  constructor(status: number, message: string, code: string | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

// Código de la API → clave de traducción. El texto lo decide el front, no el back.
const CODE_KEYS = {
  ADMIN_SELF_DEACTIVATE: 'apiErrors.adminSelfDeactivate',
  FORBIDDEN: 'apiErrors.forbidden',
  UNAUTHORIZED: 'apiErrors.unauthorized',
  MEMBERSHIP_ALREADY_ACTIVE: 'apiErrors.membershipAlreadyActive',
  MEMBERSHIP_HAS_PAYMENTS: 'apiErrors.membershipHasPayments',
  CLIENT_PROFILE_MISSING: 'apiErrors.clientProfileMissing',
  ROUTINE_TARGET_NOT_CLIENT: 'apiErrors.routineTargetNotClient',
  NOT_FOUND: 'apiErrors.notFound',
  CONFLICT: 'apiErrors.conflict',
  EMAIL_ALREADY_REGISTERED: 'apiErrors.emailTaken',
  USERNAME_ALREADY_TAKEN: 'apiErrors.usernameTaken',
  VALIDATION_ERROR: 'errors.validation',
} as const;

type CodeKey = (typeof CODE_KEYS)[keyof typeof CODE_KEYS];

function keyForCode(code: string | null): CodeKey | null {
  return code !== null && Object.prototype.hasOwnProperty.call(CODE_KEYS, code) ? CODE_KEYS[code as keyof typeof CODE_KEYS] : null;
}

type RequestOptions = Omit<RequestInit, 'body' | 'headers'> & {
  body?: unknown;
  token?: string | null;
};

// Extrae un mensaje legible de la respuesta de error. La API devuelve JSON
// ({ message, status, timestamp }) en algunos casos y texto plano en otros.
async function readError(response: Response): Promise<{ message: string; code: string | null }> {
  const text = await response.text();
  try {
    const data = JSON.parse(text) as { message?: unknown; code?: unknown };
    return {
      message: typeof data?.message === 'string' ? data.message : text,
      code: typeof data?.code === 'string' ? data.code : null,
    };
  } catch {
    // No es JSON: se usa el texto tal cual, sin código.
    return { message: text, code: null };
  }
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
    const { message, code } = await readError(response);
    throw new ApiError(response.status, message, code);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

// Texto para el usuario: primero por código de la API, luego por estado HTTP, y al final el fallback
// de cada pantalla. El mensaje del back (en inglés o español) no se muestra.
export function errorMessage(error: unknown, fallback?: string): string {
  if (!(error instanceof ApiError)) {
    return fallback ?? i18n.t('common.unexpectedError');
  }
  const key = keyForCode(error.code);
  if (key) {
    return i18n.t(key);
  }
  if (error.status === 403) {
    return i18n.t('apiErrors.forbidden');
  }
  if (error.status === 401) {
    return i18n.t('apiErrors.unauthorized');
  }
  return fallback ?? i18n.t('errors.httpStatus', { status: error.status });
}
