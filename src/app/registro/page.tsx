import { FormRegistro } from "@/components/FormsSesion";
import { gestorAlPanel } from "@/lib/auth";

export const metadata = { title: "Crear cuenta" };

export default async function Page({ searchParams }: PageProps<"/registro">) {
  await gestorAlPanel();
  const { next } = await searchParams;
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-12">
      <h1 className="text-2xl font-semibold mb-1">Crear cuenta</h1>
      <p className="text-sm text-gris mb-6">Te mostramos propiedades cerca de tu zona y podés escribirle al gestor.</p>
      <FormRegistro next={typeof next === "string" ? next : undefined} />
    </main>
  );
}
