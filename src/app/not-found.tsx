import Link from "next/link";

export const metadata = { title: "Página no encontrada" };

export default function NoEncontrada() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold">No encontramos esta página</h1>
      <p className="text-gris mt-2">Puede que la propiedad ya no esté publicada o que el enlace tenga un error.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/buscar" className="btn-primario">Ver propiedades</Link>
        <Link href="/" className="btn-secundario">Ir al inicio</Link>
      </div>
    </main>
  );
}
