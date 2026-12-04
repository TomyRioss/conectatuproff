/** Abrevia "Ciudad Autónoma de Buenos Aires" a "CABA" solo para mostrar (no toca datos). */
export function formatLocation(zone: string): string {
  return zone.replace(/ciudad\s+aut[oó]noma\s+de\s+buenos\s+aires/gi, "CABA")
}
