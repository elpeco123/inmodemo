"use client";

import { useActionState, startTransition, type FormEvent } from "react";
import Link from "next/link";
import { ingresar, registrar } from "@/app/acciones";

// Envío manual: con <form action> React vacía el formulario al volver y ante un error habría que reescribir el email.
const enviarSinVaciar = (accion: (fd: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  startTransition(() => accion(fd));
};

function AvisoError({ mensaje }: { mensaje?: string }) {
  if (!mensaje) return null;
  return (
    <p role="alert" className="rounded-md border border-error/30 bg-error/5 px-3 py-2 text-sm text-error">
      {mensaje}
    </p>
  );
}

export function FormIngreso({ next }: { next?: string }) {
  const [estado, accion, enviando] = useActionState(ingresar, undefined);
  return (
    <form onSubmit={enviarSinVaciar(accion)} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label htmlFor="email" className="etiqueta">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="campo" />
      </div>
      <div>
        <label htmlFor="password" className="etiqueta">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="campo" />
      </div>
      <AvisoError mensaje={estado?.error} />
      <button className="btn-primario w-full" disabled={enviando}>{enviando ? "Ingresando…" : "Ingresar"}</button>
      <p className="text-sm text-gris text-center">
        ¿No tenés cuenta? <Link href={`/registro${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-marca underline">Creá una</Link>
      </p>
    </form>
  );
}

export function FormRegistro({ next }: { next?: string }) {
  const [estado, accion, enviando] = useActionState(registrar, undefined);
  return (
    <form onSubmit={enviarSinVaciar(accion)} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label htmlFor="nombre" className="etiqueta">Nombre y apellido</label>
        <input id="nombre" name="nombre" autoComplete="name" required className="campo" />
      </div>
      <div>
        <label htmlFor="email" className="etiqueta">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="campo" />
      </div>
      <div>
        <label htmlFor="telefono" className="etiqueta">Teléfono <span className="font-normal text-gris">(opcional)</span></label>
        <input id="telefono" name="telefono" type="tel" autoComplete="tel" className="campo" />
      </div>
      <div>
        <label htmlFor="password" className="etiqueta">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={6} required className="campo" />
        <p className="ayuda">Al menos 6 caracteres.</p>
      </div>
      <AvisoError mensaje={estado?.error} />
      <button className="btn-primario w-full" disabled={enviando}>{enviando ? "Creando cuenta…" : "Crear cuenta"}</button>
      <p className="text-sm text-gris text-center">
        ¿Ya tenés cuenta? <Link href={`/ingresar${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-marca underline">Ingresá</Link>
      </p>
    </form>
  );
}
