"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import "./globals.css";
import "./brand.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app/global-error]", error);
  }, [error]);

  return (
    <html lang="es">
      <body className="bg-brand-bg">
        <main className="flex min-h-screen items-center justify-center px-4 py-16">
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
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a href="/">Ir al inicio</a>
              </Button>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
