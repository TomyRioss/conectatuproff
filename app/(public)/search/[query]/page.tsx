import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * "/search/[query]" es un alias de "/buscar?servicio=[query]".
 * Una sola fuente de verdad: /buscar incluye match por profesión, acentos y raíz.
 */
export default async function SearchQueryRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ query: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { query: rawQuery } = await params;
  let query = rawQuery;
  try {
    query = decodeURIComponent(rawQuery);
  } catch (err) {
    console.error("[search/[query]] decode", err);
  }
  const sp = await searchParams;

  const out = new URLSearchParams();
  const kw = typeof sp.kw === "string" ? sp.kw.split(",").join(" ").trim() : "";
  out.set("servicio", kw || query);
  for (const key of ["categoria", "barrio", "precioMin", "precioMax", "sort"]) {
    const v = sp[key];
    if (typeof v === "string" && v) out.set(key, v);
  }
  redirect(`/buscar?${out.toString()}`);
}
