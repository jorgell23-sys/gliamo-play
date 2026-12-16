// Mapa del tejido en 3D (etapa 5b). Decisiones de Jorge del 16-12-2026: «Solo A», «3D real pixelado», luego «Hechos de
// cubitos» y «Tocar el terreno»: cada célula se arma con cubitos chicos y se dibuja a la resolución real del teléfono.
// El mapa es más grande que la pantalla: se arrastra con un dedo y se acerca o aleja con dos (o la rueda del ratón).
// Solo dibuja y avisa qué lote se tocó; no decide nada del juego.
import {
  WebGLRenderer, Scene, OrthographicCamera, AmbientLight, DirectionalLight, BoxGeometry, MeshLambertMaterial, Mesh,
  Color, Vector3, InstancedMesh, Object3D,
} from "../lib/three.min.js";
import { MAPA, CLASES, abierto, figurasLote, lotesDe, rutas } from "./mapa.js";
import { formas, PASO } from "./formas.js";

// Colores con significado fijo en todo el juego (ETAPA5_PROPUESTA.md §3).
const C = {
  tejido: [0x2a2350, 0x312a5c], cerrado: 0x120f24, elegido: 0x5a4f9a, vaso: 0x6a1f48, vasoCortado: 0x2a2436, globulo: 0xff004d,
  exc: 0xff77a8, inh: 0x29adff, glia: 0x00e436, chispa: 0xffec27, glucosa: 0xffa300, mielina: 0xfff1e8,
};
// Recursos que viajan (parte 2). Velocidades solo de dibujo, en lotes por segundo (diseño).
const VIAJE = { glucosaPorRuta: 3, chispaBase: 0.8, chispaMielina: 3.2, tramosMielina: 6, alturaRuta: 0.05 };
// Microcubos de cada célula (src/formas.js): [x, y, z, tono] en unidades de lote.
const FORMA = formas();
const MAX_CUBOS = 150000;   // tope por clase para no llenar la memoria de un teléfono barato (diseño)
// Lugar de cada figura dentro de su lote (1 a 4 figuras).
const SITIOS = [[[0, 0]], [[-0.2, 0.15], [0.2, -0.15]], [[-0.22, 0.2], [0.22, 0.2], [0, -0.2]],
  [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]];

export function crearEscena(canvas, { onTocar } = {}) {
  // Sin WebGL (teléfono viejo o navegador sin tarjeta gráfica) no hay mapa; main.js muestra el aviso.
  if (!canvas || !canvas.getContext("webgl2")) return null;
  const render = new WebGLRenderer({ canvas, antialias: true });
  render.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  render.setClearColor(0x0b0f1e);

  const escena = new Scene();
  const camara = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const DIR = new Vector3(10, 11, 10).normalize();
  const centro = new Vector3((MAPA.ancho - 1) / 2, 0, MAPA.vaso);
  let alto = 5;                                // lotes visibles de alto: menos = más cerca
  const ALTO_MIN = 2.5, ALTO_MAX = 16;
  const ambiente = new AmbientLight(0xffffff, 1.3);
  const sol = new DirectionalLight(0xffffff, 1.8);
  sol.position.set(-4, 10, 6);
  escena.add(ambiente, sol);

  const ayuda = new Object3D();
  // Piso: una baldosa por lote; su color dice si está abierto, cerrado o elegido.
  const piso = new InstancedMesh(new BoxGeometry(0.96, 0.1, 0.96), new MeshLambertMaterial({ color: 0xffffff }),
    MAPA.ancho * MAPA.largo);
  for (let z = 0, i = 0; z < MAPA.largo; z++) for (let x = 0; x < MAPA.ancho; x++, i++) {
    ayuda.position.set(x, -0.05, z); ayuda.updateMatrix(); piso.setMatrixAt(i, ayuda.matrix);
  }
  escena.add(piso);
  const materialVaso = new MeshLambertMaterial({ color: C.vaso });
  const vaso = new Mesh(new BoxGeometry(MAPA.ancho + 2, 0.14, 0.8), materialVaso);
  vaso.position.set((MAPA.ancho - 1) / 2, -0.03, MAPA.vaso);
  escena.add(vaso);
  const globulos = new InstancedMesh(new BoxGeometry(0.09, 0.04, 0.11), new MeshLambertMaterial({ color: C.globulo }), 14);
  globulos.frustumCulled = false;
  escena.add(globulos);

  // Células: un grupo de cubitos repetidos por clase; un material por clase para que brillen juntas al disparar.
  const material = Object.fromEntries(CLASES.map((c) => [c, new MeshLambertMaterial({ color: C[c] })]));
  const cubito = new BoxGeometry(PASO * 0.92, PASO * 0.92, PASO * 0.92);
  const celulas = Object.fromEntries(CLASES.map((c) => {
    // Sin recorte por cámara: el volumen de un InstancedMesh se calcula una vez y no sigue a las células nuevas.
    const m = new InstancedMesh(cubito, material[c], Math.min(MAX_CUBOS, FORMA[c].length * 4 * MAPA.ancho * MAPA.largo));
    m.count = 0; m.frustumCulled = false;
    escena.add(m); return [c, m];
  }));
  const tonoTmp = new Color();
  let firma = "";

  // Caminos (axones), tramos de mielina, glucosa y chispas: cubos repetidos, armados una vez con el tope del mapa.
  const LOTES = MAPA.ancho * MAPA.largo;
  const nuevo = (geo, color, max) => {
    const m = new InstancedMesh(geo, new MeshLambertMaterial({ color }), max);
    m.count = 0; m.frustumCulled = false; escena.add(m); return m;
  };
  const caminos = nuevo(new BoxGeometry(1, 0.012, 0.02), 0xffffff, LOTES * 2);
  const mielina = nuevo(new BoxGeometry(1, 0.03, 0.04), C.mielina, LOTES * 2 * VIAJE.tramosMielina);
  const glucosa = nuevo(new BoxGeometry(0.05, 0.05, 0.05), C.glucosa, LOTES * 4 * VIAJE.glucosaPorRuta);
  const chispas = nuevo(new BoxGeometry(0.06, 0.06, 0.06), 0xffffff, LOTES * 2);
  chispas.material.emissive.setHex(0x555555);
  let ruta = { glucosa: [], axones: [] }, firmaRutas = "", tramosHechos = -1;

  // Pone un cubo a lo largo del tramo [x0,z0]→[x1,z1], desde la fracción a hasta la b.
  function tramo(m, i, [x0, z0, x1, z1], a, b) {
    const dx = x1 - x0, dz = z1 - z0, largo = Math.hypot(dx, dz) * (b - a), t = (a + b) / 2;
    ayuda.position.set(x0 + dx * t, VIAJE.alturaRuta, z0 + dz * t);
    ayuda.rotation.set(0, -Math.atan2(dz, dx), 0); ayuda.scale.set(largo, 1, 1);
    ayuda.updateMatrix(); m.setMatrixAt(i, ayuda.matrix);
    ayuda.rotation.set(0, 0, 0); ayuda.scale.set(1, 1, 1);
  }
  function armarRutas(mapa, v) {
    const f = JSON.stringify(mapa.lotes);
    const tramos = Math.round(v.mielina * VIAJE.tramosMielina);
    if (f === firmaRutas && tramos === tramosHechos) return;
    if (f !== firmaRutas) {
      firmaRutas = f; ruta = rutas(mapa);
      ruta.axones.forEach((r, i) => { tramo(caminos, i, r, 0.15, 0.85); caminos.setColorAt(i, colTmp.setHex(r[4] ? C.inh : C.exc).multiplyScalar(0.55)); });
      caminos.count = ruta.axones.length; caminos.instanceMatrix.needsUpdate = true;
      if (caminos.instanceColor) caminos.instanceColor.needsUpdate = true;
    }
    // Mielina: tramos blancos con huecos entre ellos (los nodos de Ranvier), solo en axones de glutamato.
    tramosHechos = tramos;
    let i = 0;
    for (const r of ruta.axones) {
      if (r[4]) continue;
      for (let k = 0; k < tramos; k++) {
        const a = 0.15 + 0.7 * k / VIAJE.tramosMielina;
        tramo(mielina, i++, r, a + 0.01, a + 0.7 / VIAJE.tramosMielina - 0.02);
      }
    }
    mielina.count = i; mielina.instanceMatrix.needsUpdate = true;
  }

  function moverRecursos(v, s) {
    const g = ruta.glucosa, n = VIAJE.glucosaPorRuta, vel = 0.25 * v.sangre;
    let i = 0;
    g.forEach(([x0, z0, x1, z1], r) => {
      for (let k = 0; k < n; k++) {
        const t = (s * vel + k / n + r * 0.37) % 1;
        ayuda.position.set(x0 + (x1 - x0) * t, VIAJE.alturaRuta + 0.04 + Math.sin(t * Math.PI) * 0.08, z0 + (z1 - z0) * t);
        ayuda.updateMatrix(); glucosa.setMatrixAt(i++, ayuda.matrix);
      }
    });
    glucosa.count = i; glucosa.instanceMatrix.needsUpdate = true;
    // Chispas: la mielina las hace correr más rápido; en la crisis corren todas desordenadas y rojas.
    const velChispa = (VIAJE.chispaBase + VIAJE.chispaMielina * v.mielina) * (v.crisis ? 2.5 : 1);
    let j = 0;
    ruta.axones.forEach(([x0, z0, x1, z1, gaba], r) => {
      const t = 0.15 + 0.7 * ((s * velChispa / Math.max(1, Math.hypot(x1 - x0, z1 - z0)) + r * 0.29) % 1);
      ayuda.position.set(x0 + (x1 - x0) * t, VIAJE.alturaRuta + 0.05, z0 + (z1 - z0) * t);
      ayuda.updateMatrix(); chispas.setMatrixAt(j, ayuda.matrix);
      chispas.setColorAt(j++, colTmp.setHex(v.crisis ? C.globulo : gaba ? C.inh : C.chispa));
    });
    chispas.count = j; chispas.instanceMatrix.needsUpdate = true;
    if (chispas.instanceColor) chispas.instanceColor.needsUpdate = true;
  }

  function armarCelulas(mapa, cantidades) {
    const f = JSON.stringify([mapa.lotes, CLASES.map((c) => figurasLote(cantidades[c], lotesDe(mapa, c).length))]);
    if (f === firma) return;
    firma = f;
    for (const c of CLASES) {
      const lotes = lotesDe(mapa, c), n = figurasLote(cantidades[c], lotes.length), m = celulas[c];
      let i = 0;
      const escala = [1, 1, 0.6, 0.5, 0.5][n], cupo = m.instanceMatrix.count;
      for (const k of lotes) {
        const [lx, lz] = k.split(",").map(Number);
        const haciaVaso = lz > MAPA.vaso ? -1 : 1;   // el axón y los pies del astrocito apuntan al vaso
        for (const [sx, sz] of n ? SITIOS[n - 1] : []) {
          for (const [x, y, z, tono] of FORMA[c]) {
            if (i >= cupo) break;
            ayuda.position.set(lx + sx + x * escala, y * escala, lz + sz - haciaVaso * z * escala);
            ayuda.scale.setScalar(escala); ayuda.updateMatrix(); m.setMatrixAt(i, ayuda.matrix);
            m.setColorAt(i++, tonoTmp.setScalar(tono));   // cuerpo más claro, ramas algo más oscuras
          }
        }
      }
      ayuda.scale.setScalar(1);
      m.count = i; m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  const colTmp = new Color();
  function pintarPiso(etapa, elegido) {
    for (let z = 0, i = 0; z < MAPA.largo; z++) for (let x = 0; x < MAPA.ancho; x++, i++) {
      const sel = elegido && elegido[0] === x && elegido[1] === z;
      piso.setColorAt(i, colTmp.setHex(sel ? C.elegido : abierto(x, z, etapa) ? C.tejido[(x + z) % 2] : C.cerrado));
    }
    piso.instanceColor.needsUpdate = true;
  }

  // --- cámara: tamaño de pantalla, arrastre y acercamiento ---
  let ancho = 0, altoPx = 0;
  function ajustarTamano() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w === ancho && h === altoPx) return;
    ancho = w; altoPx = h; render.setSize(w, h, false);
  }
  function ponerCamara() {
    const a = ancho / Math.max(1, altoPx);
    camara.left = -alto * a / 2; camara.right = alto * a / 2; camara.top = alto / 2; camara.bottom = -alto / 2;
    camara.position.copy(centro).addScaledVector(DIR, 40);
    camara.lookAt(centro); camara.updateProjectionMatrix(); camara.updateMatrixWorld();
  }
  const adelante = new Vector3();
  function sueloEn(cx, cy) {
    const caja = canvas.getBoundingClientRect();
    const p = new Vector3(((cx - caja.left) / caja.width) * 2 - 1, -((cy - caja.top) / caja.height) * 2 + 1, -1).unproject(camara);
    camara.getWorldDirection(adelante);
    return p.addScaledVector(adelante, -p.y / adelante.y);
  }
  const limitar = () => {
    centro.x = Math.max(-0.5, Math.min(MAPA.ancho - 0.5, centro.x));
    centro.z = Math.max(-0.5, Math.min(MAPA.largo - 0.5, centro.z));
  };
  const dedos = new Map();
  let movido = 0, distancia = 0;
  canvas.addEventListener("pointerdown", (ev) => {
    canvas.setPointerCapture(ev.pointerId);
    dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (dedos.size === 1) movido = 0;
    if (dedos.size === 2) { const [a, b] = [...dedos.values()]; distancia = Math.hypot(a.x - b.x, a.y - b.y); movido = 99; }
  });
  canvas.addEventListener("pointermove", (ev) => {
    const d = dedos.get(ev.pointerId);
    if (!d) return;
    if (dedos.size === 1) {
      const antes = sueloEn(d.x, d.y), ahora = sueloEn(ev.clientX, ev.clientY);
      centro.add(antes.sub(ahora)); limitar(); ponerCamara();
      movido += Math.hypot(ev.clientX - d.x, ev.clientY - d.y);
    }
    d.x = ev.clientX; d.y = ev.clientY;
    if (dedos.size === 2) {
      const [a, b] = [...dedos.values()], nueva = Math.hypot(a.x - b.x, a.y - b.y);
      if (distancia > 0 && nueva > 0) alto = Math.max(ALTO_MIN, Math.min(ALTO_MAX, alto * distancia / nueva));
      distancia = nueva; ponerCamara();
    }
  });
  const soltar = (ev) => {
    const d = dedos.get(ev.pointerId);
    dedos.delete(ev.pointerId);
    if (d && dedos.size === 0 && movido < 10 && onTocar) {
      const p = sueloEn(ev.clientX, ev.clientY);
      onTocar(Math.round(p.x), Math.round(p.z));
    }
  };
  canvas.addEventListener("pointerup", soltar);
  canvas.addEventListener("pointercancel", (ev) => { dedos.delete(ev.pointerId); movido = 99; });
  canvas.addEventListener("wheel", (ev) => {
    ev.preventDefault();
    alto = Math.max(ALTO_MIN, Math.min(ALTO_MAX, alto * (ev.deltaY > 0 ? 1.12 : 1 / 1.12))); ponerCamara();
  }, { passive: false });

  const brilloDisparo = new Color(C.chispa), brilloCrisis = new Color(C.globulo), apagado = new Color(0x000000);
  const PULSO_CRISIS_HZ = 1;
  const quieto = () => !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  // v: vistaTejido(estado); mapa: lotes; cantidades: células por clase; elegido: [x, z] o null.
  function dibujar({ v, mapa, cantidades, etapa, elegido, tMs }) {
    ajustarTamano(); ponerCamara();
    armarCelulas(mapa, cantidades);
    pintarPiso(etapa, elegido);
    armarRutas(mapa, v);
    // Etapa 8: con «quitar animaciones» del teléfono (prefers-reduced-motion) todo se mueve al 30 % y la crisis no pulsa.
    const s = (tMs / 1000) * (quieto() ? 0.3 : 1);
    moverRecursos(v, s);
    // La crisis pulsa suave 1 vez por segundo: nunca más de 3 destellos por segundo (WCAG 2.3.1; antes eran 3,2).
    const pulso = quieto() ? 1 : 0.5 + 0.5 * Math.sin(s * 2 * Math.PI * PULSO_CRISIS_HZ);
    for (const c of ["exc", "inh"]) {
      const dispara = v[c].dispara;
      material[c].emissive.copy(v.crisis ? brilloCrisis : dispara ? brilloDisparo : apagado);
      material[c].emissiveIntensity = v.crisis ? 0.2 + 0.6 * pulso : 0.45;
    }
    for (let k = 0; k < 14; k++) {
      const x = ((s * v.sangre * 0.25 + k / 14) % 1) * (MAPA.ancho + 2) - 1.5;
      ayuda.position.set(x, 0.08, MAPA.vaso + (k % 2 ? 0.18 : -0.18)); ayuda.updateMatrix(); globulos.setMatrixAt(k, ayuda.matrix);
    }
    globulos.instanceMatrix.needsUpdate = true;
    materialVaso.color.setHex(v.corte ? C.vasoCortado : C.vaso);   // corte de sangre (TI-0202): el vaso se apaga
    ambiente.intensity = v.durmiendo ? 0.55 : 1.3;   // de noche el tejido se oscurece
    render.render(escena, camara);
  }
  return {
    dibujar,
    // Para pruebas: dónde queda un lote en la pantalla (píxeles de la página).
    aPantalla(x, z) {
      const p = new Vector3(x, 0, z).project(camara), caja = canvas.getBoundingClientRect();
      return { x: caja.left + (p.x + 1) / 2 * caja.width, y: caja.top + (1 - p.y) / 2 * caja.height };
    },
  };
}
