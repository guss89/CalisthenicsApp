// Respuesta de GET/POST/PUT /api/v1/clients.
export interface ClientProfile {
  id: number;
  userId: number;
  birthDate: string | null;
  initialWeight: number | null;
  initialHeight: number | null;
  createdAt: string | null;
}

// Cuerpo de POST y PUT /api/v1/clients. En PUT el userId debe ser el mismo del perfil.
export interface ClientProfileRequest {
  userId: number;
  birthDate: string | null;
  initialWeight: number | null;
  initialHeight: number | null;
}
