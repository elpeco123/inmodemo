// Listas fijas del dominio. Sin imports de servidor: se usa también en el cliente.

export const OPERACIONES = [
  { valor: "venta", label: "Venta" },
  { valor: "alquiler", label: "Alquiler" },
] as const;

export const TIPOS = [
  { valor: "casa", label: "Casa" },
  { valor: "departamento", label: "Departamento" },
  { valor: "ph", label: "PH" },
  { valor: "terreno", label: "Terreno" },
  { valor: "local", label: "Local" },
  { valor: "oficina", label: "Oficina" },
  { valor: "cochera", label: "Cochera" },
] as const;

export const CARACTERISTICAS = [
  { clave: "pileta", label: "Pileta" },
  { clave: "patio", label: "Patio" },
  { clave: "jardin", label: "Jardín" },
  { clave: "terraza", label: "Terraza" },
  { clave: "balcon", label: "Balcón" },
  { clave: "parrilla", label: "Parrilla" },
  { clave: "quincho", label: "Quincho" },
  { clave: "lavadero", label: "Lavadero" },
  { clave: "sum", label: "SUM" },
  { clave: "gimnasio", label: "Gimnasio" },
  { clave: "seguridad", label: "Seguridad 24 h" },
  { clave: "ascensor", label: "Ascensor" },
  { clave: "aire", label: "Aire acondicionado" },
  { clave: "calefaccion", label: "Calefacción" },
  { clave: "amoblado", label: "Amoblado" },
  { clave: "cochera_cubierta", label: "Cochera cubierta" },
] as const;

export const ESTADOS = [
  { valor: "activa", label: "Publicada" },
  { valor: "reservada", label: "Reservada" },
  { valor: "cerrada", label: "Vendida / alquilada" },
  { valor: "pausada", label: "Pausada" },
] as const;

export const PROVINCIAS = [
  "Buenos Aires", "CABA", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes", "Entre Ríos", "Formosa", "Jujuy",
  "La Pampa", "La Rioja", "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta", "San Juan", "San Luis", "Santa Cruz",
  "Santa Fe", "Santiago del Estero", "Tierra del Fuego", "Tucumán",
];

export const ORIENTACIONES = ["Norte", "Noreste", "Este", "Sudeste", "Sur", "Sudoeste", "Oeste", "Noroeste"];
export const DISPOSICIONES = ["Frente", "Contrafrente", "Interno", "Lateral"];
export const CONSERVACION = ["A estrenar", "Excelente", "Muy bueno", "Bueno", "A refaccionar"];

const etiqueta = (lista: readonly { valor: string; label: string }[], v: string) =>
  lista.find((x) => x.valor === v)?.label ?? v;

export const labelTipo = (v: string) => etiqueta(TIPOS, v);
export const labelOperacion = (v: string) => etiqueta(OPERACIONES, v);
export const labelCaracteristica = (c: string) => CARACTERISTICAS.find((x) => x.clave === c)?.label ?? c;
export function labelEstado(estado: string, operacion?: string) {
  if (estado === "cerrada") return operacion === "alquiler" ? "Alquilada" : "Vendida";
  return etiqueta(ESTADOS, estado);
}

const num = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

export function formatPrecio(precio: number, moneda: string) {
  return `${moneda === "USD" ? "USD" : "$"} ${num.format(precio)}`;
}

// Versión corta para los pines del mapa: USD 185 mil, $ 1,2 M.
export function formatPrecioCorto(precio: number, moneda: string) {
  const pre = moneda === "USD" ? "USD" : "$";
  if (precio >= 1_000_000) return `${pre} ${(precio / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M`;
  if (precio >= 1_000) return `${pre} ${Math.round(precio / 1_000)} mil`;
  return `${pre} ${precio}`;
}

export const formatNumero = (n: number) => num.format(n);
