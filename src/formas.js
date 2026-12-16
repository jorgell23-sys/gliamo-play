// Formas de las células hechas de microcubos (etapa 5b; Jorge, 16-12-2026: «disminuir los cubos a microcubos para
// mejorar la definicion y forma de los elementos»). Cálculo puro, sin Three.js.
// Cada forma se describe con esferas y tubos (en unidades de lote: un lote mide 1 × 1) y se convierte en cubitos de
// lado PASO. Solo se guardan los cubitos de la superficie: los del interior no se ven.
// Formas simplificadas de las células reales (TI-0001 neurona, TI-0200 glía); proporciones = diseño.

export const PASO = 0.015;   // lado de un microcubo, en unidades de lote (diseño)

const bola = (c, r, tono = 1) => ({ a: c, b: c, r0: r, r1: r, tono });
const tubo = (a, b, r0, r1 = r0, tono = 0.8) => ({ a, b, r0, r1, tono });

// Neurona de glutamato (piramidal): cuerpo en forma de gota, una dendrita larga hacia arriba que se abre en un
// penacho, dendritas cortas abajo y un axón largo hacia el vaso (z negativo) con botones al final.
const PIRAMIDAL = [
  bola([0, 0.16, 0], 0.1), tubo([0, 0.16, 0], [0, 0.3, 0], 0.09, 0.03, 1),
  tubo([0, 0.3, 0], [0, 0.62, 0.02], 0.03, 0.016),
  tubo([0, 0.6, 0.02], [0.12, 0.74, 0.04], 0.016, 0.008), tubo([0, 0.6, 0.02], [-0.11, 0.72, -0.05], 0.016, 0.008),
  tubo([0, 0.62, 0.02], [0.02, 0.78, 0.1], 0.014, 0.008), tubo([0, 0.45, 0.01], [0.1, 0.52, 0.06], 0.012, 0.007),
  tubo([0, 0.4, 0], [-0.09, 0.47, 0.03], 0.012, 0.007),
  tubo([0.06, 0.12, 0.02], [0.24, 0.05, 0.1], 0.02, 0.008), tubo([-0.06, 0.12, 0], [-0.22, 0.04, -0.06], 0.02, 0.008),
  tubo([0, 0.12, 0.06], [-0.06, 0.04, 0.24], 0.02, 0.008), tubo([0.04, 0.12, 0.05], [0.18, 0.06, 0.2], 0.018, 0.008),
  tubo([0, 0.08, -0.05], [0, 0.04, -0.14], 0.022, 0.014),
  tubo([0, 0.04, -0.14], [0, 0.04, -0.42], 0.014, 0.012, 0.9),
  tubo([0, 0.04, -0.42], [0.08, 0.04, -0.48], 0.01), tubo([0, 0.04, -0.42], [-0.08, 0.04, -0.47], 0.01),
  bola([0.08, 0.04, -0.48], 0.022, 1.1), bola([-0.08, 0.04, -0.47], 0.022, 1.1), bola([0, 0.04, -0.46], 0.022, 1.1),
];

// Neurona de GABA (interneurona en cesta): cuerpo redondo chico, muchas dendritas cortas en todas direcciones y un
// axón que se ramifica cerca, con botones que «abrazan» a las vecinas.
function interneurona() {
  const p = [bola([0, 0.14, 0], 0.075)];
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2, sube = i % 2 ? 0.12 : -0.04;
    p.push(tubo([0, 0.14, 0], [Math.cos(ang) * 0.2, 0.14 + sube, Math.sin(ang) * 0.2], 0.018, 0.007));
  }
  p.push(tubo([0, 0.14, 0], [0, 0.34, 0], 0.016, 0.007));
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + 0.4, fin = [Math.cos(ang) * 0.3, 0.06, Math.sin(ang) * 0.3];
    p.push(tubo([0, 0.08, 0], fin, 0.01, 0.008, 0.9), bola(fin, 0.02, 1.1));
  }
  return p;
}

// Astrocito (glía): estrella con brazos que se afinan; dos brazos bajan al vaso y terminan en «pies» planos.
function astrocito() {
  const p = [bola([0, 0.2, 0], 0.065)];
  const brazos = [[0.24, 0.3, 0.05], [-0.22, 0.32, 0.08], [0.05, 0.42, 0.18], [-0.08, 0.4, -0.16], [0.2, 0.18, 0.2],
    [-0.2, 0.15, 0.18], [0.18, 0.36, -0.12], [-0.25, 0.22, -0.05]];
  for (const b of brazos) p.push(tubo([0, 0.2, 0], b, 0.022, 0.006));
  for (const x of [0.1, -0.1]) {
    p.push(tubo([0, 0.18, -0.03], [x, 0.03, -0.3], 0.02, 0.014));
    p.push({ ...bola([x, 0.025, -0.33], 0.05, 1.1), aplanar: 2.5 });
  }
  return p;
}

const PRIMITIVAS = { exc: PIRAMIDAL, inh: interneurona(), glia: astrocito() };

// Tono del primer trozo que contiene el punto, o 0 si ninguno lo contiene.
function tonoEn(prims, x, y, z) {
  for (const p of prims) {
    const yy = p.aplanar ? p.a[1] + (y - p.a[1]) * p.aplanar : y;
    const ab = [p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]];
    const ap = [x - p.a[0], yy - p.a[1], z - p.a[2]];
    const largo2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
    const t = largo2 ? Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / largo2)) : 0;
    const d2 = (ap[0] - ab[0] * t) ** 2 + (ap[1] - ab[1] * t) ** 2 + (ap[2] - ab[2] * t) ** 2;
    const r = p.r0 + (p.r1 - p.r0) * t;
    if (d2 <= r * r) return p.tono;
  }
  return 0;
}

// Convierte las esferas y tubos en microcubos de superficie: [x, y, z, tono] en unidades de lote.
export function voxelizar(todas, paso = PASO) {
  // Ninguna rama más delgada que un cubito: si no, desaparece entre los puntos de la grilla.
  const prims = todas.map((p) => ({ ...p, r0: Math.max(p.r0, paso * 0.75), r1: Math.max(p.r1, paso * 0.75) }));
  let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of prims) for (const c of [p.a, p.b]) for (let k = 0; k < 3; k++) {
    const r = Math.max(p.r0, p.r1);
    min[k] = Math.min(min[k], c[k] - r); max[k] = Math.max(max[k], c[k] + r);
  }
  min = min.map((v) => Math.floor(v / paso) - 1); max = max.map((v) => Math.ceil(v / paso) + 1);
  const dentro = new Map();
  for (let i = min[0]; i <= max[0]; i++) for (let j = Math.max(0, min[1]); j <= max[1]; j++) for (let k = min[2]; k <= max[2]; k++) {
    const tono = tonoEn(prims, (i + 0.5) * paso, (j + 0.5) * paso, (k + 0.5) * paso);
    if (tono) dentro.set(`${i},${j},${k}`, tono);
  }
  const out = [];
  for (const [clave, tono] of dentro) {
    const [i, j, k] = clave.split(",").map(Number);
    const tapado = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
      .every(([a, b, c]) => dentro.has(`${i + a},${j + b},${k + c}`));
    if (!tapado) out.push([(i + 0.5) * paso, (j + 0.5) * paso, (k + 0.5) * paso, tono]);
  }
  return out;
}

let cache = null;
// Microcubos de cada clase (se calculan una sola vez).
export function formas() {
  if (!cache) cache = Object.fromEntries(Object.entries(PRIMITIVAS).map(([c, p]) => [c, voxelizar(p)]));
  return cache;
}
