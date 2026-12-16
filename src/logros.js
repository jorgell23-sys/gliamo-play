// Etapa 7 (ETAPA7_DISENO.md): logros y tabla de puntajes. Cálculo puro: la pantalla y Google Play Games van aparte
// (src/servicios.js). Las condiciones usan el mismo lenguaje que la enciclopedia (`cumple`).
import { cumple } from "./enciclopedia.js";

// id: nombre propio del juego. Play Games da otro identificador a cada logro; la tabla ID_PLAY de servicios.js los une.
export const LOGROS = [
  { id: "primer-disparo", abre: { impulsos: 100 }, es: ["Primer disparo", "Llega a 100 potenciales de acción."], en: ["First spike", "Reach 100 action potentials."] },
  { id: "freno", abre: { compra: "inhibidora" }, es: ["El freno", "Pon tu primera neurona de GABA."], en: ["The brake", "Place your first GABA neuron."] },
  { id: "astrocito", abre: { compra: "astrocito" }, es: ["Limpieza", "Pon un astrocito que limpie el glutamato."], en: ["Clean-up", "Place an astrocyte to clear glutamate."] },
  { id: "diez-mil", abre: { impulsos: 10000 }, es: ["Diez mil", "Llega a 10 000 potenciales de acción."], en: ["Ten thousand", "Reach 10,000 action potentials."] },
  { id: "campeona", abre: { campeona: 1 }, es: ["Campeona", "Consigue una neurona 10 veces más rápida que la mediana."], en: ["Champion", "Get a neuron 10 times faster than the median."] },
  { id: "mielina", abre: { mielina: 0.5 }, es: ["Cables aislados", "Cubre con mielina la mitad de los axones."], en: ["Insulated wires", "Wrap half of the axons in myelin."] },
  { id: "primer-sueno", abre: { suenos: 1 }, es: ["Buenas noches", "Duerme por primera vez."], en: ["Good night", "Sleep for the first time."] },
  { id: "recuerdo", abre: { recuerdos: 1 }, es: ["Un recuerdo", "Guarda tu primer recuerdo al dormir."], en: ["A memory", "Store your first memory while asleep."] },
  { id: "millon", abre: { neuronas: 1e6 }, es: ["Un millón", "Ten un millón de neuronas."], en: ["One million", "Have one million neurons."] },
  { id: "ninez", abre: { vida: 1 }, es: ["Niñez", "Llega a la niñez."], en: ["Childhood", "Reach childhood."] },
  { id: "corteza", abre: { zona: 1 }, es: ["Corteza", "Empieza a llenar la corteza."], en: ["Cortex", "Start filling the cortex."] },
  { id: "adolescencia", abre: { vida: 2 }, es: ["Adolescencia", "Llega a la adolescencia."], en: ["Adolescence", "Reach adolescence."] },
  { id: "adulto", abre: { vida: 3 }, es: ["Adulto", "Llega a la etapa adulta."], en: ["Adult", "Reach adulthood."] },
];

// Ids de los logros que el estado ya cumple y que no estaban en `hechos`, en el orden de LOGROS.
export function logrosNuevos(e, hechos) {
  const ya = new Set(hechos);
  return LOGROS.filter((l) => !ya.has(l.id) && cumple(e, l.abre)).map((l) => l.id);
}

export const logro = (id) => LOGROS.find((l) => l.id === id);

// Lo guardado: lista de ids conocidos, sin repetidos. Cualquier otra cosa vale como lista vacía.
export function leerLogros(texto) {
  let d;
  try { d = JSON.parse(texto); } catch { return []; }
  if (!Array.isArray(d)) return [];
  return [...new Set(d.filter((id) => LOGROS.some((l) => l.id === id)))];
}

// Tabla de puntajes «Cerebro más grande»: el récord de neuronas (entero; no baja si mueren neuronas).
export const puntaje = (e) => Math.max(1, Math.floor(e.record));
