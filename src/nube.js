// Etapa 7 (ETAPA7_DISENO.md): paquete de la partida para Saved Games de Google Play Games. Cálculo puro.
// Un solo paquete con todo lo que el jugador pierde si cambia de teléfono: partida, mapa, enciclopedia, escenas vistas y
// logros. El ajuste del sonido no viaja: es del teléfono.
export const FORMATO_NUBE = 1;
const PARTES = ["guardado", "mapa", "enciclopedia", "cortas", "logros"];

// partes: { guardado, mapa, enciclopedia, cortas, logros }, cada una el texto que se guarda en el teléfono.
// progreso: potenciales de acción totales (sirve para elegir entre dos partidas).
export function empaquetar(partes, progreso, ahoraMs) {
  const p = {};
  for (const k of PARTES) p[k] = typeof partes[k] === "string" ? partes[k] : "";
  return JSON.stringify({ formato: FORMATO_NUBE, progreso: Number(progreso) || 0, fecha: ahoraMs, partes: p });
}

// Devuelve el paquete leído o null si no es un paquete válido de este juego.
export function desempaquetar(texto) {
  let d;
  try { d = JSON.parse(texto); } catch { return null; }
  if (!d || d.formato !== FORMATO_NUBE || typeof d.partes !== "object" || !d.partes) return null;
  if (!Number.isFinite(d.progreso) || typeof d.partes.guardado !== "string" || !d.partes.guardado) return null;
  for (const k of PARTES) if (typeof d.partes[k] !== "string") d.partes[k] = "";
  return d;
}

// Entre la partida del teléfono y la de la nube gana la de más progreso. Si empatan, la del teléfono.
// Devuelve "local", "nube" o "igual" (no hay nube válida o es la misma partida).
export function elegir(textoLocal, textoNube) {
  const nube = desempaquetar(textoNube);
  if (!nube) return "local";
  const local = desempaquetar(textoLocal);
  if (!local) return "nube";
  if (nube.progreso > local.progreso) return "nube";
  return nube.progreso === local.progreso ? "igual" : "local";
}

// Descripción corta que Play Games muestra junto a la partida guardada.
export const descripcion = (neuronas, idioma) =>
  idioma === "en" ? `Brain with ${neuronas.toLocaleString("en")} neurons` : `Cerebro de ${neuronas.toLocaleString("es")} neuronas`;
