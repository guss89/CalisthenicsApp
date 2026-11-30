// Nombre completo para mostrar. Omite partes nulas o vacías (p. ej. apellido sin capturar).
export function fullName(user: { name?: string | null; lastName?: string | null }): string {
  return [user.name, user.lastName]
    .filter((part): part is string => typeof part === 'string' && part.trim() !== '')
    .map((part) => part.trim())
    .join(' ');
}
