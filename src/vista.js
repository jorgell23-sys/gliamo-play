// Qué se ve en el tejido 3D (etapa 5a). Cálculo puro a partir del estado: sin Three.js ni pantalla, para probarlo.
// La escena tiene lugares fijos; los números grandes se muestran con más casas y casas más altas (escala logarítmica).
import { periodo, enCrisis, durmiendo, presupuesto, corteActivo } from "./sim.js";

export const LUGARES = { exc: 6, inh: 3, glia: 4 };   // diseño: cuántas figuras caben en el tejido de 180 px

// Cuántas figuras se dibujan para n células: 1 a 1 mientras alcancen los lugares; después todos los lugares.
export const figuras = (n, lugares) => Math.min(lugares, Math.max(0, Math.floor(n)));
// Altura de cada casa en pisos: 1 con pocas células, +1 por cada factor 10 sobre los lugares (máximo 8).
export const pisos = (n, lugares) => (n <= lugares ? 1 : Math.min(8, 1 + Math.floor(Math.log10(n / lugares))));

// Fase del ciclo de disparo de un grupo (0 = acaba de disparar). Igual que la pantalla 2D.
const fase = (e, g) => (g.n ? (e.tiempoMs % periodo(g.cargaMs)) / periodo(g.cargaMs) : 1);

export function vistaTejido(e) {
  const crisis = enCrisis(e);
  return {
    exc: { figuras: figuras(e.exc.n, LUGARES.exc), pisos: pisos(e.exc.n, LUGARES.exc),
      dispara: !crisis && fase(e, e.exc) < 0.25 },
    inh: { figuras: figuras(e.inh.n, LUGARES.inh), pisos: pisos(e.inh.n, LUGARES.inh),
      dispara: e.inh.n > 0 && fase(e, e.inh) < 0.25 },
    glia: { figuras: figuras(e.glia, LUGARES.glia) },
    // La sangre corre más rápido cuanto más energía da el presupuesto (TI-0207): se dibuja, no cambia el cálculo.
    // Durante un corte de sangre (TI-0202) la sangre casi se detiene y el vaso se oscurece.
    sangre: corteActivo(e) ? 0.05 : Math.min(3, 0.5 + Math.log10(1 + presupuesto(e)) / 2),
    corte: corteActivo(e),
    crisis,
    durmiendo: durmiendo(e),
    // Parte de los axones con mielina, 0 a 1: se dibuja como tramos blancos y chispas más rápidas (TI-0007).
    mielina: e.mielina,
  };
}
