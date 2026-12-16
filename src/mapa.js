// Mapa del tejido (etapa 5b, decisión de Jorge del 16-12-2026: «Tocar el terreno»). Cálculo puro, sin pantalla.
// Cada lote guarda qué clase de célula se construyó ahí. Las cantidades siguen viviendo en sim.js: el mapa solo dice
// dónde se ven. Un lote representa un grupo de células de su clase.
export const MAPA = {
  ancho: 9, largo: 15,   // lotes (diseño: vertical, como la pantalla)
  vaso: 7,               // fila del vaso sanguíneo, que cruza el tejido como un río (no se construye encima)
  abiertoBase: 2,        // filas abiertas a cada lado del vaso en la etapa embrión (diseño)
  abiertoPorEtapa: 2,    // filas que se abren con cada etapa de la vida (diseño)
  figurasMax: 4,         // figuras por lote: 1 a 4, según cuántas células representa (diseño)
};
export const CLASES = ["exc", "inh", "glia"];
export const clave = (x, z) => `${x},${z}`;

export function crearMapa() { return { lotes: {} }; }

export function leerMapa(texto) {
  try {
    const m = JSON.parse(texto);
    if (!m || typeof m.lotes !== "object") return crearMapa();
    const lotes = {};
    for (const [k, c] of Object.entries(m.lotes)) {
      const [x, z] = k.split(",").map(Number);
      if (CLASES.includes(c) && dentro(x, z) && z !== MAPA.vaso) lotes[clave(x, z)] = c;
    }
    return { lotes };
  } catch { return crearMapa(); }
}

const dentro = (x, z) => Number.isInteger(x) && Number.isInteger(z) && x >= 0 && z >= 0 && x < MAPA.ancho && z < MAPA.largo;

// Lote abierto: dentro del mapa, fuera del vaso y a la distancia que permite la etapa de la vida.
export function abierto(x, z, etapa) {
  return dentro(x, z) && z !== MAPA.vaso && Math.abs(z - MAPA.vaso) <= MAPA.abiertoBase + MAPA.abiertoPorEtapa * etapa;
}
export const libre = (m, x, z, etapa) => abierto(x, z, etapa) && !m.lotes[clave(x, z)];

export function colocar(m, x, z, clase, etapa) {
  if (!CLASES.includes(clase) || !libre(m, x, z, etapa)) return false;
  m.lotes[clave(x, z)] = clase;
  return true;
}

export const lotesDe = (m, clase) => Object.entries(m.lotes).filter(([, c]) => c === clase).map(([k]) => k);

// Lotes libres ordenados del más cercano al centro del vaso al más lejano (orden fijo, sin azar).
export function libresCercanos(m, etapa) {
  const out = [];
  for (let z = 0; z < MAPA.largo; z++) for (let x = 0; x < MAPA.ancho; x++) if (libre(m, x, z, etapa)) out.push([x, z]);
  const cx = (MAPA.ancho - 1) / 2;
  return out.sort((a, b) => (Math.abs(a[1] - MAPA.vaso) + Math.abs(a[0] - cx)) - (Math.abs(b[1] - MAPA.vaso) + Math.abs(b[0] - cx))
    || a[1] - b[1] || a[0] - b[0]);
}

// Si una clase tiene células pero ningún lote (partida antigua, células nacidas de células madre), se le da uno.
export function asegurar(m, cantidades, etapa) {
  for (const c of CLASES) {
    if (cantidades[c] > 0 && !lotesDe(m, c).length) {
      const l = libresCercanos(m, etapa)[0];
      if (l) m.lotes[clave(l[0], l[1])] = c;
    }
  }
  return m;
}

// Rutas por donde se ven viajar los recursos (etapa 5b, parte 2). Solo dibujo: el cálculo sigue en sim.js.
// glucosa: la sangre entrega energía; el astrocito la toma del vaso con sus pies y la reparte a las neuronas cercanas
//   (ciencia: TI-0204, TI-0207). Una neurona sin astrocito cerca la toma directo del vaso.
// axones: cada neurona manda su señal a la neurona más cercana (glutamato a cualquiera, GABA a una de glutamato).
// Cada ruta es [x0, z0, x1, z1]. Orden fijo, sin azar.
export const RUTAS = { alcanceGlia: 2, alcanceAxon: 3, porGlia: 3 };   // en lotes (diseño)
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const pos = (k) => k.split(",").map(Number);
function cercanos(desde, lista, alcance) {
  return lista.filter((p) => cheb(desde, p) <= alcance && (p[0] !== desde[0] || p[1] !== desde[1]))
    .sort((a, b) => cheb(desde, a) - cheb(desde, b) || Math.hypot(a[0] - desde[0], a[1] - desde[1]) - Math.hypot(b[0] - desde[0], b[1] - desde[1])
      || a[1] - b[1] || a[0] - b[0]);
}
export function rutas(m) {
  const glia = lotesDe(m, "glia").map(pos), exc = lotesDe(m, "exc").map(pos), inh = lotesDe(m, "inh").map(pos);
  const neuronas = [...exc, ...inh];
  const glucosa = [], axones = [], servidas = new Set();
  for (const g of glia) {
    glucosa.push([g[0], MAPA.vaso, g[0], g[1]]);
    for (const n of cercanos(g, neuronas, RUTAS.alcanceGlia).slice(0, RUTAS.porGlia)) {
      glucosa.push([g[0], g[1], n[0], n[1]]); servidas.add(clave(n[0], n[1]));
    }
  }
  for (const n of neuronas) if (!servidas.has(clave(n[0], n[1]))) glucosa.push([n[0], MAPA.vaso, n[0], n[1]]);
  for (const n of exc) { const d = cercanos(n, neuronas, RUTAS.alcanceAxon)[0]; if (d) axones.push([n[0], n[1], d[0], d[1], 0]); }
  for (const n of inh) { const d = cercanos(n, exc, RUTAS.alcanceAxon)[0]; if (d) axones.push([n[0], n[1], d[0], d[1], 1]); }
  return { glucosa, axones };
}

// Cuántas figuras se dibujan en cada lote de una clase: crece con el logaritmo de las células por lote.
export function figurasLote(n, lotes) {
  if (n <= 0 || lotes <= 0) return 0;
  return Math.min(MAPA.figurasMax, 1 + Math.floor(Math.log10(Math.max(1, n / lotes))));
}
