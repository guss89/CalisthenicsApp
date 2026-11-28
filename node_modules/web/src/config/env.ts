// URL base de la API Spring Boot. Se puede sobrescribir con VITE_API_URL en un archivo .env.local.
// Por defecto usa el puerto 8080 de Spring Boot, que es el que usa la API si no se configura otro.
export const env = {
  apiUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:8080',
};
