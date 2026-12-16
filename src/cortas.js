// Escenas cortas (etapa 5c, boceto C de ETAPA5_PROPUESTA.md): la primera vez que se compra algo, una escena de pocos
// segundos muestra qué hace, para aprender mirando. Se ven una sola vez por partida guardada; se cierran tocando.
// La parte de qué escena toca es cálculo puro (se prueba); el dibujo usa un lienzo 2D chico agrandado con píxeles.

// Qué escena explica cada compra. Las mejoras sin escena propia no muestran nada.
export const ESCENA_DE = {
  excitadora: "glutamato", madreExc: "glutamato", calcio: "glutamato", vesicula: "glutamato",
  inhibidora: "gaba", madreInh: "gaba",
  glia: "glia", astrocito: "glia", glucosa: "glia",
  oligodendrocito: "mielina",
};
export const ESCENAS = ["glutamato", "gaba", "glia", "mielina"];

// La escena que hay que mostrar después de comprar «tipo», o null si no tiene o ya se vio.
export function escenaPara(tipo, vistas) {
  const id = ESCENA_DE[tipo];
  return id && !vistas.includes(id) ? id : null;
}
export function leerVistas(texto) {
  try { const v = JSON.parse(texto); return Array.isArray(v) ? v.filter((x) => ESCENAS.includes(x)) : []; } catch { return []; }
}

// --- dibujo ---
export const LIENZO = { ancho: 160, alto: 120, ciclo: 2600 };   // píxeles del arte y ms por vuelta (diseño)
const COL = {
  fondo: "#0b0f1e", glu: ["#ffb3cf", "#ff77a8", "#b0436f"], gaba: ["#8fd6ff", "#29adff", "#1a6fa8"],
  glia: ["#7dff9b", "#00e436", "#008a24"], gris: ["#8a86a3", "#5f5a7a", "#3a3656"], vaso: ["#b0325e", "#6a1f48", "#3d1029"],
  chispa: "#ffec27", glucosa: "#ffa300", globulo: "#ff004d", mielina: ["#ffffff", "#fff1e8", "#c2b8b0"],
};
const iso = (ox, oy, s, gx, gy, gz) => [ox + (gx - gy) * s, oy + (gx + gy) * s / 2 - gz * s];
function cubo(g, x, y, s, [claro, medio, oscuro]) {   // (x, y) = punta de arriba de la cara superior
  x = Math.round(x); y = Math.round(y);
  g.fillStyle = claro; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + s / 2); g.lineTo(x, y + s); g.lineTo(x - s, y + s / 2); g.fill();
  g.fillStyle = medio; g.beginPath(); g.moveTo(x - s, y + s / 2); g.lineTo(x, y + s); g.lineTo(x, y + 2 * s); g.lineTo(x - s, y + 1.5 * s); g.fill();
  g.fillStyle = oscuro; g.beginPath(); g.moveTo(x + s, y + s / 2); g.lineTo(x, y + s); g.lineTo(x, y + 2 * s); g.lineTo(x + s, y + 1.5 * s); g.fill();
}
const punto = (g, x, y, t, c) => { g.fillStyle = c; g.fillRect(Math.round(x - t / 2), Math.round(y - t / 2), t, t); };
const mezcla = (a, b, f) => (f > 0.5 ? b : a);

// Glutamato o GABA: la chispa baja por el axón, algunas vesículas sueltan su mensajero (no todas: TI-0103) y la neurona
// de abajo se enciende (glutamato) o se queda apagada aunque le llegue otra señal (GABA frena). Ciencia: TI-0100, TI-0101.
function sinapsis(g, c, frena) {
  const s = 8, ox = 80, oy = 62, propia = frena ? COL.gaba : COL.glu;
  for (let z = 8; z >= 4; z--) {
    const [x, y] = iso(ox, oy, s, 1, 1, z); cubo(g, x, y, s, propia);
    if (c < 0.35 && Math.abs(z - (8 - c / 0.35 * 4)) < 0.6) punto(g, x, y + s, 4, COL.chispa);
  }
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const [x, y] = iso(ox, oy, s, 0.6 + dx * 0.8, 0.6 + dy * 0.8, 3); cubo(g, x, y, s, propia); }
  const enc = !frena && c > 0.6 ? Math.sin((c - 0.6) * Math.PI / 0.4) : 0;
  const recibe = frena ? COL.gris : mezcla(COL.gris, COL.glu, enc);
  for (let gx = 0; gx < 4; gx++) for (let gy = 0; gy < 4; gy++) { const [x, y] = iso(ox, oy, s, gx, gy, 0); cubo(g, x, y, s, recibe); }
  const msj = frena ? COL.gaba[0] : COL.chispa, sueltan = [0, 2, 3];
  for (let k = 0; k < 5; k++) {
    const [bx, by] = iso(ox, oy, s, 1.4, 1.4, 3); let x = bx - 8 + k * 4, y = by + 2 * s + (k % 2) * 3;
    if (sueltan.includes(k) && c > 0.35 && c < 0.6) y += (c - 0.35) / 0.25 * 12;
    if (!(sueltan.includes(k) && c >= 0.6)) punto(g, x, y, 2, msj);
  }
  if (frena) {   // otra señal llega por la derecha y se apaga al tocar la neurona frenada
    const f = (c + 0.5) % 1, [x0, y0] = iso(ox, oy, s, 5, 1.5, 0.5), [x1, y1] = iso(ox, oy, s, 3.2, 1.5, 0.5);
    if (f < 0.7) punto(g, x0 + (x1 - x0) * f / 0.7, y0 + (y1 - y0) * f / 0.7, 3, COL.chispa);
  } else if (enc > 0.3) {
    const [x, y] = iso(ox, oy, s, 3.5, 2, 1); punto(g, x + (c - 0.6) * 50, y + s, 3, COL.chispa);
  }
}

// El astrocito toma glucosa de la sangre con sus pies y la pasa a la neurona (ciencia: TI-0204, TI-0207).
function glia(g, c, t) {
  const s = 7, O = 64;   // origen corrido a la derecha para que el vaso entre entero en el lienzo
  for (let gx = -1; gx < 9; gx++) { const [x, y] = iso(O, 30, s, gx, 6, 0); cubo(g, x, y, s, COL.vaso); }
  for (let k = 0; k < 4; k++) { const [x, y] = iso(O, 30, s, ((t / 400 + k * 2.7) % 10) - 1, 6, 0.4); punto(g, x, y, 3, COL.globulo); }
  const [ax, ay] = iso(O, 30, s, 3, 3.5, 1); cubo(g, ax, ay, s, COL.glia);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1.4]]) { const [x, y] = iso(O, 30, s, 3 + dx, 3.5 + dy, 0.6); cubo(g, x, y, s / 2, COL.glia); }
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const [x, y] = iso(O, 30, s, 6 + dx * 0.8, dy * 0.8, 1); cubo(g, x, y, s, c > 0.85 ? COL.glu : COL.gris); }
  const [vx, vy] = iso(O, 30, s, 3, 6, 0.6), [gx2, gy2] = iso(O, 30, s, 3, 3.5, 1.5), [nx, ny] = iso(O, 30, s, 6.4, 0.4, 1.8);
  if (c < 0.45) { const f = c / 0.45; punto(g, vx + (gx2 - vx) * f, vy + (gy2 - vy) * f, 3, COL.glucosa); }
  else if (c < 0.85) { const f = (c - 0.45) / 0.4; punto(g, gx2 + (nx - gx2) * f, gy2 + (ny - gy2) * f - Math.sin(f * Math.PI) * 6, 3, COL.glucosa); }
}

// Dos axones: sin mielina la chispa avanza despacio; con mielina salta de hueco en hueco y llega antes (TI-0007).
function mielina(g, c) {
  const s = 6;
  for (const [fila, con] of [[0, false], [3, true]]) {
    for (let k = 0; k < 14; k++) {
      const [x, y] = iso(30, 20, s, k, fila, 0);
      cubo(g, x, y, s, con && k % 3 !== 0 ? COL.mielina : COL.glu);
    }
    let p;
    if (con) { const salto = Math.min(4, Math.floor(c * 9)); p = salto * 3 + Math.min(1, (c * 9) % 1 * 4) * 3 * (salto < 4 ? 1 : 0); }
    else p = c * 6;
    const [x, y] = iso(30, 20, s, Math.min(13, p), fila, 1); punto(g, x, y, 4, COL.chispa);
  }
}

export function dibujarCorta(g, id, tMs) {
  const { ancho, alto, ciclo } = LIENZO, c = (tMs % ciclo) / ciclo;
  g.fillStyle = COL.fondo; g.fillRect(0, 0, ancho, alto);
  if (id === "glutamato") sinapsis(g, c, false);
  else if (id === "gaba") sinapsis(g, c, true);
  else if (id === "glia") glia(g, c, tMs);
  else if (id === "mielina") mielina(g, c);
}
