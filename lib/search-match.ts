const STOPWORDS = new Set(["de", "la", "el", "en", "para", "con", "y", "o", "un", "una", "que", "del", "al", "mi", "me"]);

/** Minúsculas y sin acentos/diacríticos. */
export function normalizeText(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/**
 * Raíz simple en español: "baile", "bailar", "bailarina" -> "bail".
 * Quita terminaciones comunes sin dejar menos de 4 letras.
 */
function stem(word: string): string {
  const stripped = word.replace(/(ando|iendo|arina|arin|ador|adora|ar|er|ir|es|as|os|e|a|o|s)$/, "");
  return stripped.length >= 4 ? stripped : word;
}

/** Parte la búsqueda en términos normalizados (acento/caso-insensible) con raíz. Máx. 6. */
export function buildSearchTerms(query: string | undefined | null): string[] {
  if (!query) return [];
  const words = normalizeText(query)
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t));
  const base = words.length > 0 ? words : [normalizeText(query).trim()].filter(Boolean);
  return Array.from(new Set(base.map(stem))).slice(0, 6);
}

/** true si algún campo contiene algún término (OR), sin importar acentos ni mayúsculas. */
export function matchesTerms(fields: Array<string | null | undefined>, terms: string[]): boolean {
  if (terms.length === 0) return true;
  const haystack = normalizeText(fields.filter(Boolean).join(" \n "));
  return terms.some((t) => haystack.includes(t));
}
