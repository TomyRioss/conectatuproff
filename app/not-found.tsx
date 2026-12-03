import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-brand-bg px-4 py-16">
      <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 text-center sm:p-10">
        <p className="text-sm font-semibold text-brand-gray">Error 404</p>
        <h1 className="mt-2 text-2xl font-bold text-brand-dark sm:text-3xl">
          Página no encontrada
        </h1>
        <p className="mt-3 text-base text-brand-gray">
          La página que buscás no existe o fue movida.
        </p>
        <div className="mt-6 flex justify-center">
          <Button asChild>
            <Link href="/">Ir al inicio</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
