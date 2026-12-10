"use client";

import Link from "next/link";

// Error inesperado en una página: no se muestran detalles técnicos al usuario.
export default function ErrorPagina({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold">Algo salió mal</h1>
      <p className="text-gris mt-2">No pudimos cargar esta página. Probá de nuevo en unos segundos.</p>
      <div className="mt-6 flex justify-center gap-3">
        <button onClick={reset} className="btn-primario">Reintentar</button>
        <Link href="/" className="btn-secundario">Ir al inicio</Link>
      </div>
    </main>
  );
}
