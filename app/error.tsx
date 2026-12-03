"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app/error]", error);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-brand-bg px-4 py-16">
      <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 text-center sm:p-10">
        <h1 className="text-2xl font-bold text-brand-dark sm:text-3xl">
          Algo salió mal
        </h1>
        <p className="mt-3 text-base text-brand-gray">
          Ocurrió un error inesperado. Probá de nuevo o volvé al inicio.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button onClick={() => reset()}>Reintentar</Button>
          <Button asChild variant="outline">
            <Link href="/">Ir al inicio</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
