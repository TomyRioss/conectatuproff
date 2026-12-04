/**
 * Normalización de username — función ÚNICA compartida cliente/servidor.
 * Sin dependencias: se puede importar desde componentes "use client" y route handlers.
 *
 * Reglas (alineadas con los usernames existentes tipo "ana_lopez"):
 *  1. Quitar tildes/diacríticos (NFD) y pasar a minúsculas.
 *  2. Espacios y guiones (uno o varios) -> un solo "_".
 *  3. Eliminar todo lo que no sea [a-z0-9_].
 *  4. Colapsar "_" repetidos y quitar "_" al inicio/final.
 */
export const USERNAME_MIN_LENGTH = 3;

export function normalizeUsername(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
}
