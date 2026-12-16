// Pantalla, guardado y ganchos de prueba. Sin lógica de juego: todo cálculo está en sim.js (y el mapa en mapa.js).
// Etapa 5b (Jorge, 16-12-2026): el mapa 3D ocupa toda la pantalla; textos y botones son HTML nítido encima.
// Se construye tocando un lote vacío del tejido; se mejora tocando lo que ya está construido.
import {
  crearEstado, paso, aplicarAusencia, serializar, deserializar, comprar, costo, neuronas, fraccionFreno,
  factorGlia, presupuesto, produccionPorSegundo, enCrisis, recargaAlTope, etapaVida, zonaActual, disponible,
  durmiendo, puedeDormir, dormir, despertar, faseSueno, RAMAS, costoMemoria, comprarMemoria,
  abrirRegalo, medianaVelocidad, premioAnuncio, anuncioListo, cobrarAnuncio, diaLocal, cobrarVuelta, corteActivo,
} from "./sim.js";
import { LOGROS, logrosNuevos, leerLogros, logro, puntaje } from "./logros.js";
import { empaquetar, desempaquetar, elegir, descripcion } from "./nube.js";
import { crearServicios } from "./servicios.js";
import { iniciarAnuncios } from "./anuncios.js";
import { CAMPEONAS, MOTOR, ENERGIA, EQUILIBRIO, VIDA, ZONAS, ETAPA1, SUENO } from "./datos.js";
import { TEXTOS, idiomaInicial } from "./textos.js";
import { vistaTejido } from "./vista.js";
import { crearEscena } from "./escena.js";
import { MAPA, crearMapa, leerMapa, abierto, colocar, asegurar } from "./mapa.js";
import { escenaPara, leerVistas, dibujarCorta } from "./cortas.js";
import { crearSonido, leerActivo, sonidoDeCompra, sonidosDeCambio } from "./sonido.js";
import { ENTRADAS, TEMAS, nuevas, leerDesbloqueadas, entrada } from "./enciclopedia.js";
import { FUENTES } from "./fuentes.js";

const CLAVE = "gliamo.guardado", CLAVE_MAPA = "gliamo.mapa", CLAVE_CORTAS = "gliamo.cortas", CLAVE_SONIDO = "gliamo.sonido";
const CLAVE_ENCICLO = "gliamo.enciclopedia", CLAVE_LOGROS = "gliamo.logros";
const COLOR = { exc: "#ff77a8", inh: "#29adff", glia: "#00e436" };
const $ = (id) => document.getElementById(id);
const arriba = $("arriba"), avisoEl = $("aviso"), panel = $("panel");

const prueba = new URLSearchParams(location.search).has("test");
let idioma = idiomaInicial();
// El guardado del navegador puede no existir (ventanas privadas, marcos): sin él, el juego corre sin guardar.
function leer(clave) { try { return localStorage.getItem(clave) ?? ""; } catch { return ""; } }
let estado = deserializar(leer(CLAVE), Date.now());
let mapa = leerMapa(leer(CLAVE_MAPA));
let elegido = null;   // lote tocado [x, z], o null para el panel general
let aviso = "";
{
  const { msFuera, ganado } = aplicarAusencia(estado, Date.now());
  if (ganado > 0) aviso = TEXTOS[idioma].afuera(formatoTiempo(msFuera), ganado);
  reclamarVuelta();
}

// Etapa 7, mecánica 30: el primer ingreso de cada día (según el reloj del teléfono) da un premio.
// En modo de prueba no se cobra solo, para que las capturas no cambien según el día: se usa __prueba.volver.
function reclamarVuelta(ahoraMs = Date.now(), forzado = false) {
  if (prueba && !forzado) return null;
  const r = cobrarVuelta(estado, diaLocal(ahoraMs, new Date(ahoraMs).getTimezoneOffset()));
  if (r) aviso = TEXTOS[idioma].volver(r.premio, r.racha);
  return r;
}

// Etapa 7: anuncio con premio. Solo aparece como botón; se ve únicamente si el jugador lo toca (TI-0503).
let anuncios = { nombre: "cargando", disponible: () => false, mostrar: async () => false, privacidad: null };
let viendoAnuncio = false;
iniciarAnuncios({ prueba }).then((a) => { anuncios = a; firmaPanel = ""; }).catch(() => {});
async function verAnuncio() {
  if (viendoAnuncio || !anuncios.disponible() || !anuncioListo(estado, Date.now())) return false;
  viendoAnuncio = true;
  aviso = TEXTOS[idioma].anuncio.viendo;
  firmaPanel = "";
  let visto = false;
  try { visto = await anuncios.mostrar(); } catch { visto = false; }
  viendoAnuncio = false;
  // Sin anuncio completo no hay premio, y tampoco se pierde nada.
  const premio = visto ? cobrarAnuncio(estado, Date.now()) : 0;
  aviso = premio ? TEXTOS[idioma].anuncio.premio(premio) : TEXTOS[idioma].anuncio.fallo;
  if (premio) { sonido.tocar("regalo"); guardar(); }
  firmaPanel = "";
  return premio > 0;
}

// Etapa 5, sonido: tonos hechos por código; el botón de arriba a la derecha lo apaga y se recuerda.
const sonido = crearSonido({ activo: leerActivo(leer(CLAVE_SONIDO)) });
const sonidoEl = $("sonido");
function pintarSonido(t) {
  const txt = sonido.activo ? t.sonido.si : t.sonido.no;
  if (sonidoEl.textContent !== txt) sonidoEl.textContent = txt;
}
sonidoEl.addEventListener("click", (ev) => {
  ev.stopPropagation();
  const on = sonido.alternar();
  try { localStorage.setItem(CLAVE_SONIDO, on ? "1" : "0"); } catch { /* sin guardado */ }
  if (on) sonido.tocar("compra");
  pintarSonido(TEXTOS[idioma]);
});
// Lo que hace sonar el paso del tiempo (convulsión, nueva etapa de la vida, despertar solo).
const sonoro = () => ({ crisis: enCrisis(estado), etapa: etapaVida(estado), durmiendo: durmiendo(estado),
  corte: corteActivo(estado), zonaCorte: estado.corte.zona });
let previoSonoro = sonoro();
function sonarCambios() {
  const ahora = sonoro(), t = TEXTOS[idioma];
  // Corte de sangre (mecánica 31, TI-0202): avisa cuando empieza y cuando vuelve la sangre.
  if (ahora.corte && !previoSonoro.corte) {
    aviso = t.corte(ZONAS[ahora.zonaCorte].id, Math.max(1, Math.round(estado.corte.parte * 100)));
  } else if (!ahora.corte && previoSonoro.corte) aviso = t.corteFin(ZONAS[previoSonoro.zonaCorte].id);
  for (const id of sonidosDeCambio(previoSonoro, ahora)) sonido.tocar(id);
  previoSonoro = ahora;
}

// Etapa 5c: escena corta la primera vez que se compra algo (se ve una vez; se cierra tocando).
let vistas = leerVistas(leer(CLAVE_CORTAS));
let corta = null, cortaDesde = 0;
const cortaEl = $("corta"), cortaG = $("cortaLienzo").getContext("2d");
function mostrarCorta(id) {
  corta = id; cortaDesde = performance.now();
  if (!vistas.includes(id)) vistas.push(id);
  try { localStorage.setItem(CLAVE_CORTAS, JSON.stringify(vistas)); } catch { /* sin guardado */ }
  $("cortaTexto").textContent = TEXTOS[idioma].cortas[id];
  $("cortaCerrar").textContent = TEXTOS[idioma].cortas.cerrar;
  cortaEl.hidden = false;
}
cortaEl.addEventListener("click", () => { corta = null; cortaEl.hidden = true; });

// Etapa 6: enciclopedia. Cada dato se abre al cumplir su condición jugando; se guarda aparte de la partida.
let sabidos = leerDesbloqueadas(leer(CLAVE_ENCICLO));
let sinLeer = [];   // abiertos desde la última vez que se miró la enciclopedia
const libroEl = $("libro"), encicloEl = $("enciclo");
const escapar = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function revisarEnciclopedia(t) {
  const abiertas = nuevas(estado, sabidos);
  if (abiertas.length) {
    sabidos.push(...abiertas);
    sinLeer.push(...abiertas);
    try { localStorage.setItem(CLAVE_ENCICLO, JSON.stringify(sabidos)); } catch { /* sin guardado */ }
    // Avisa la última; el primer dato (al empezar) no avisa, para no tapar la bienvenida.
    const ultima = abiertas.filter((id) => id !== ENTRADAS[0].id).pop();
    if (ultima) aviso = t.enciclopedia.nueva(entrada(ultima)[idioma][0]);
  }
  const txt = t.enciclopedia.boton(sabidos.length, ENTRADAS.length);
  if (libroEl.textContent !== txt) libroEl.textContent = txt;
  libroEl.classList.toggle("nuevo", sinLeer.length > 0);
}
function pintarEnciclopedia() {
  const t = TEXTOS[idioma], e = t.enciclopedia, ya = new Set(sabidos), recien = new Set(sinLeer);
  let html = `<div class="cab"><h2>${escapar(e.titulo)} · ${sabidos.length}/${ENTRADAS.length}</h2>` +
    `<button class="x" data-cerrar>${escapar(e.cerrar)}</button></div><div class="ayuda">${escapar(e.ayuda)}</div>`;
  // Etapa 7: logros arriba de los datos, con el récord y los botones de Google Play si hay sesión.
  const L = t.logros, hechosSet = new Set(hechos);
  html += `<h3>${escapar(L.titulo)} · ${hechos.length}/${LOGROS.length}</h3><div class="ayuda">${escapar(L.record(puntaje(estado).toLocaleString(idioma)))}</div>`;
  if (servicios.conectado && servicios.verLogros) {
    html += `<div class="google"><button data-google="logros">${escapar(L.verGoogle)}</button>` +
      `<button data-google="tabla">${escapar(L.tabla)}</button></div>`;
  }
  html += `<div class="logros">` + LOGROS.map((l) => `<div class="logro${hechosSet.has(l.id) ? "" : " cerrado"}">` +
    `<b>${escapar(l[idioma][0])}</b><p>${escapar(l[idioma][1])}</p></div>`).join("") + `</div>`;
  // Etapa 9: la política de privacidad y los términos se abren dentro del juego (como en Kalimol).
  html += `<div class="google">` + (anuncios.privacidad ? `<button data-google="privacidad">${escapar(t.privacidad)}</button>` : "") +
    `<a class="boton" href="privacidad.html">${escapar(t.politica)}</a>` +
    `<a class="boton" href="terminos.html">${escapar(t.terminos)}</a></div>`;
  for (const tema of TEMAS) {
    html += `<h3>${escapar(e.temas[tema])}</h3>`;
    for (const x of ENTRADAS.filter((y) => y.tema === tema)) {
      if (!ya.has(x.id)) { html += `<div class="dato cerrado"><b>?</b><p>${escapar(e.bloqueada)}</p></div>`; continue; }
      const [titulo, texto] = x[idioma], f = FUENTES[x.id];
      html += `<div class="dato${recien.has(x.id) ? " recien" : ""}"><b>${escapar(titulo)}</b><p>${escapar(texto)}</p>` +
        `<small>${escapar(e.fuente)}: <a href="${escapar(f.url)}" target="_blank" rel="noopener">${escapar(f.nombre)}</a></small></div>`;
    }
  }
  encicloEl.innerHTML = html;
}
function abrirEnciclopedia() {
  pintarEnciclopedia();
  encicloEl.hidden = false;
  encicloEl.scrollTop = 0;
  sinLeer = [];
}
libroEl.addEventListener("click", (ev) => { ev.stopPropagation(); abrirEnciclopedia(); });
encicloEl.addEventListener("click", (ev) => {
  if (ev.target.closest("[data-cerrar]")) encicloEl.hidden = true;
  const g = ev.target.closest("[data-google]")?.dataset.google;
  if (g === "logros") servicios.verLogros?.();
  else if (g === "tabla") servicios.verTabla?.();
  else if (g === "privacidad") anuncios.privacidad?.();
});

// Etapa 7: logros. Se guardan aparte de la partida y se avisan a Google Play Games si hay sesión.
let hechos = leerLogros(leer(CLAVE_LOGROS));
function revisarLogros(t) {
  const abiertos = logrosNuevos(estado, hechos);
  if (!abiertos.length) return;
  hechos.push(...abiertos);
  try { localStorage.setItem(CLAVE_LOGROS, JSON.stringify(hechos)); } catch { /* sin guardado */ }
  for (const id of abiertos) servicios.logro(id);
  aviso = t.logros.nuevo(logro(abiertos[abiertos.length - 1])[idioma][0]);
  sonido.tocar("escena");   // toque corto; «etapa» ya suena al cambiar de etapa de la vida
}

// Etapa 7: Google Play Games (sesión, puntaje y partida en la nube). Sin la app de Android no hace nada.
const servicios = crearServicios({ prueba });
let puntajeEnviado = 0, nubeLista = false;
const partesLocales = () => ({ guardado: serializar(estado, Date.now()), mapa: JSON.stringify(mapa),
  enciclopedia: JSON.stringify(sabidos), cortas: JSON.stringify(vistas), logros: JSON.stringify(hechos) });
const paqueteLocal = () => empaquetar(partesLocales(), estado.impulsosTotales, Date.now());
// Reemplaza la partida del teléfono por la de la nube (solo si la de la nube tiene más progreso).
function traerDeNube(texto) {
  if (elegir(paqueteLocal(), texto) !== "nube") return false;
  const p = desempaquetar(texto).partes;
  estado = deserializar(p.guardado, Date.now());
  mapa = leerMapa(p.mapa);
  sabidos = leerDesbloqueadas(p.enciclopedia);
  vistas = leerVistas(p.cortas);
  hechos = leerLogros(p.logros);
  sinLeer = [];
  previoSonoro = sonoro();
  aviso = TEXTOS[idioma].nube.traida;
  firmaPanel = "";
  guardar();
  return true;
}
async function subirANube() {
  if (!nubeLista || !servicios.conectado) return;
  const p = puntaje(estado);
  if (p > puntajeEnviado) { puntajeEnviado = p; servicios.puntaje(p); }
  await servicios.guardar(paqueteLocal(), descripcion(Math.floor(neuronas(estado)), idioma));
}
(async () => {
  if (await servicios.iniciar()) {
    const texto = await servicios.leer();
    if (texto) traerDeNube(texto);
    // Los logros que se ganaron sin sesión también se avisan.
    for (const id of hechos) servicios.logro(id);
  }
  nubeLista = true;
})().catch(() => { nubeLista = true; });

let escena3d = null;
try { escena3d = crearEscena($("escena"), { onTocar: tocarLote }); } catch { escena3d = null; }

function formatoTiempo(ms) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${m} min` : m ? `${m} min` : `${s} s`;
}
const SUFIJOS = [[1e12, "T"], [1e9, "G"], [1e6, "M"], [1e4, "k"]];
function corto(x) {
  for (const [v, s] of SUFIJOS) if (x >= v) return `${(x / (s === "k" ? 1e3 : v)).toFixed(1)}${s}`;
  return x < 10 && x % 1 ? x.toFixed(1) : String(Math.floor(x));
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const cantidades = () => ({ exc: estado.exc.n, inh: estado.inh.n, glia: estado.glia });
function guardar() {
  try {
    localStorage.setItem(CLAVE, serializar(estado, Date.now()));
    localStorage.setItem(CLAVE_MAPA, JSON.stringify(mapa));
  } catch { /* sin guardado */ }
}

// --- qué se compra según lo tocado ---
const deshabilitado = (tipo) => tipo === "recarga" && recargaAlTope(estado);
// Agregar células de una clase: al principio neuronas sueltas; después de la etapa 1, células madre (ETAPA2_DISENO).
function compraDe(clase) {
  if (clase === "glia") return "glia";
  const primeras = neuronas(estado) < ETAPA1.neuronasMeta;
  return clase === "exc" ? (primeras ? "excitadora" : "madreExc") : (primeras ? "inhibidora" : "madreInh");
}
const MEJORAS = {
  exc: ["calcio", "vesicula", "oligodendrocito", "mitocondria"],
  inh: [],
  glia: ["astrocito", "microglia"],
};
const GENERALES = ["glucosa", "recarga", "acetilcolina", "noradrenalina", "serotonina", "endorfina"];

// Botones del panel general: regalo, dormir, memoria y compras que no tienen lugar en el mapa.
function visibles() {
  const b = [];
  if (estado.sorpresa.pendiente) b.push("regalo");
  if (viendoAnuncio || (anuncios.disponible() && anuncioListo(estado, Date.now()))) b.push("anuncio");
  if (estado.reloj) b.push(durmiendo(estado) ? "despertar" : "dormir");
  for (const r of RAMAS) if (estado.recuerdos >= costoMemoria(estado, r)) b.push(`mem:${r}`);
  for (const t of GENERALES) if (t === "recarga" ? !recargaAlTope(estado) : disponible(estado, t)) b.push(t);
  // Sin mapa 3D se construye desde aquí y el juego elige el lote.
  if (!escena3d) for (const c of ["exc", "inh", "glia"]) b.push(compraDe(c));
  return b;
}

// Texto, valor y si se puede tocar, para cada botón.
function infoBoton(tipo, t) {
  if (tipo === "dormir") {
    return { etiqueta: t.dormir, valor: `${Math.round(estado.cansancio * SUENO.horasPorCansancio)} h`, puede: puedeDormir(estado) };
  }
  if (tipo === "despertar") return { etiqueta: t.despertar, valor: "", puede: true };
  if (tipo === "regalo") return { etiqueta: t.regalo, valor: t.abrir, puede: true };
  if (tipo === "anuncio") return { etiqueta: t.anuncio.boton, valor: `+${corto(premioAnuncio(estado))}`, puede: !viendoAnuncio };
  if (tipo.startsWith("mem:")) {
    const r = tipo.slice(4), precio = costoMemoria(estado, r);
    return { etiqueta: `${t.ramas[r]} ${estado.memoria[r] + 1}`, valor: String(precio), puede: estado.recuerdos >= precio };
  }
  const precio = costo(estado, tipo);
  return { etiqueta: t.compras[tipo], valor: deshabilitado(tipo) ? t.alTope : corto(precio),
    puede: !deshabilitado(tipo) && estado.potenciales >= precio };
}

// Contenido del panel de abajo según lo tocado: { nombre, info, botones: [{ accion, etiqueta, valor, puede, color }] }.
function contenidoPanel(t) {
  const m = t.mapa, boton = (accion, tipo, color) => ({ accion, ...infoBoton(tipo, t), color });
  if (!elegido) {
    return { nombre: "", info: escena3d ? m.ayuda : m.sinMapa, botones: visibles().map((tipo) => boton(tipo, tipo)) };
  }
  const [x, z] = elegido, etapa = etapaVida(estado), clase = mapa.lotes[`${x},${z}`];
  if (z === MAPA.vaso) return { nombre: m.vaso, info: m.vasoInfo, botones: [] };
  if (clase) {
    const tipos = [compraDe(clase), ...MEJORAS[clase].filter((tp) => disponible(estado, tp))];
    const n = cantidades()[clase];
    return { nombre: `${m.clases[clase]} · ${corto(n)}`, info: m.info[clase], color: COLOR[clase],
      botones: tipos.map((tp) => boton(`lote:${tp}`, tp, tp === compraDe(clase) ? COLOR[clase] : "")) };
  }
  if (!abierto(x, z, etapa)) return { nombre: m.cerrado, info: m.seAbre, botones: [] };
  return { nombre: m.vacio, info: m.construir,
    botones: ["exc", "inh", "glia"].map((c) => ({ ...boton(`construir:${c}`, compraDe(c), COLOR[c]), etiqueta: m.clases[c] })) };
}

let firmaPanel = "", firmaArriba = "";
function pintarPanel(t) {
  const p = contenidoPanel(t), f = JSON.stringify(p);
  if (f === firmaPanel) return p;
  firmaPanel = f;
  const cab = elegido || p.nombre
    ? `<div class="cab"><span class="nombre">${p.color ? `<span class="punto" style="background:${p.color}"></span>` : ""}${esc(p.nombre)}</span>` +
      `<button class="x" data-accion="cerrar">${esc(t.mapa.cerrar)}</button></div>`
    : "";
  panel.innerHTML = cab + `<div class="info">${esc(p.info)}</div>` + (p.botones.length ? `<div class="botones">${p.botones.map((b) =>
    `<button class="boton" data-accion="${esc(b.accion)}" ${b.puede ? "" : "disabled"}><span>${b.color ? `<span class="punto" style="background:${b.color}"></span>` : ""}${esc(b.etiqueta)}</span>` +
    `<span class="precio">${esc(b.valor)}</span></button>`).join("")}</div>` : "");
  return p;
}

function barraHtml(etiqueta, valor, fraccion, color, banda) {
  const pct = Math.round(Math.max(0, Math.min(1, fraccion)) * 100);
  return `<div class="barra"><div class="fila"><span>${esc(etiqueta)}</span><span>${esc(valor)}</span></div>` +
    `<div class="tubo"><div class="lleno" style="width:${pct}%;background:${color}"></div>` +
    (banda ? `<div class="banda" style="left:${banda[0]}%;width:${banda[1]}%"></div>` : "") + `</div></div>`;
}

function pintarArriba(t) {
  const z = zonaActual(estado), deposito = presupuesto(estado) * ENERGIA.depositoSegundos, f = fraccionFreno(estado);
  const colorFreno = f < EQUILIBRIO.frenoMinimo ? "#ff004d" : f > EQUILIBRIO.frenoMaximo ? "#ffec27" : "#00e436";
  const html = `<div class="titulo">${esc(t.titulo.toUpperCase())}</div>` +
    `<div class="grande">${corto(estado.potenciales)}</div>` +
    `<div class="chico">${esc(t.moneda)} · ${corto(produccionPorSegundo(estado))} ${esc(t.porSegundo)}</div>` +
    `<div class="vida">${esc(t.vida[VIDA[etapaVida(estado)].id])} · ${esc(t.zonas[ZONAS[z.i].id])} ${Math.floor(z.lleno * 100)} %</div>` +
    `<div class="barras">` +
    barraHtml(t.energia, `${corto(presupuesto(estado))}/s`, estado.energia / deposito, "#ffa300") +
    // franja verde del 15 al 20 % de freno (TI-0008); la barra muestra de 0 a 40 %
    barraHtml(t.freno, `${Math.round(f * 100)} %`, f / 0.4, colorFreno,
      [EQUILIBRIO.frenoMinimo / 0.4 * 100, (EQUILIBRIO.frenoMaximo - EQUILIBRIO.frenoMinimo) / 0.4 * 100]) +
    barraHtml(t.glia, `${corto(estado.glia)}/${corto(neuronas(estado))}`, factorGlia(estado), "#83769c") +
    barraHtml(durmiendo(estado) ? t.fase[faseSueno(estado)] : t.cansancio, `${t.recuerdos} ${estado.recuerdos.toFixed(1)}`,
      estado.cansancio / SUENO.cansancioMax, durmiendo(estado) ? "#7e2553" : "#a288ee") +
    `</div>`;
  if (html !== firmaArriba) { arriba.innerHTML = html; firmaArriba = html; }
}

function textoAviso(t) {
  if (enCrisis(estado)) return [t.crisis, "#ff004d"];
  if (durmiendo(estado)) return [t.durmiendo, "#a288ee"];
  if (estado.presion > 0.2) return [t.riesgo, "#ffec27"];
  if (estado.cansancio >= 1) return [t.cansado, "#a288ee"];
  return [aviso, "#c2c3c7"];
}

function dibujar() {
  const t = TEXTOS[idioma];
  asegurar(mapa, cantidades(), etapaVida(estado));   // toda clase con células tiene al menos un lote
  revisarEnciclopedia(t);
  revisarLogros(t);
  pintarArriba(t);
  const [texto, color] = textoAviso(t);
  if (avisoEl.textContent !== texto) avisoEl.textContent = texto;
  avisoEl.style.color = color;
  pintarPanel(t);
  pintarSonido(t);
  sonarCambios();
  if (escena3d) {
    escena3d.dibujar({ v: vistaTejido(estado), mapa, cantidades: cantidades(), etapa: etapaVida(estado), elegido,
      tMs: estado.tiempoMs });
  }
}

function tocarLote(x, z) {
  const dentro = x >= 0 && x < MAPA.ancho && z >= 0 && z < MAPA.largo;
  elegido = dentro ? [x, z] : null;
  firmaPanel = "";
}

function tocar(tipo) {
  let ok;
  if (tipo === "anuncio") { verAnuncio(); return true; }
  if (tipo === "regalo") {
    const r = abrirRegalo(estado);
    if (!r) return false;
    aviso = TEXTOS[idioma].abierto(r.segundos, Math.round(r.esperado), Math.round(r.dopamina * 100));
    sonido.tocar("regalo");
    guardar();
    return true;
  }
  if (tipo === "dormir") ok = dormir(estado);
  else if (tipo === "despertar") ok = despertar(estado);
  else if (tipo.startsWith("mem:")) ok = comprarMemoria(estado, tipo.slice(4));
  else if (deshabilitado(tipo)) return false;
  else ok = comprar(estado, tipo);
  if (ok) {
    aviso = "";
    // Etapa 4: aviso de neurona campeona (TI-0006).
    const veces = tipo === "excitadora" ? estado.ultimaVelocidad / medianaVelocidad() : 0;
    if (veces >= CAMPEONAS.avisoVecesMediana) aviso = TEXTOS[idioma].campeona(Math.round(veces));
    const id = prueba ? null : escenaPara(tipo, vistas);   // en pruebas solo con __prueba.corta, para no tapar capturas
    if (id) mostrarCorta(id);
    // Con escena corta suena su toque; si no, el de la compra. Dormir y despertar a mano no suenan dos veces.
    sonido.tocar(id ? "escena" : sonidoDeCompra(tipo, { campeona: veces >= CAMPEONAS.avisoVecesMediana }));
    previoSonoro = sonoro();
    guardar();
  }
  return ok;
}

// Construir en el lote elegido: se paga la compra de la clase y el lote queda tomado.
function construir(clase) {
  if (!elegido) return false;
  const [x, z] = elegido;
  if (!abierto(x, z, etapaVida(estado)) || mapa.lotes[`${x},${z}`]) return false;
  if (!tocar(compraDe(clase))) return false;
  colocar(mapa, x, z, clase, etapaVida(estado));
  guardar();
  return true;
}

function accion(a) {
  if (a === "cerrar") { elegido = null; firmaPanel = ""; return true; }
  if (a.startsWith("construir:")) return construir(a.slice(10));
  if (a.startsWith("lote:")) return tocar(a.slice(5));
  return tocar(a);
}
panel.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-accion]");
  if (b && !b.disabled) { accion(b.dataset.accion); firmaPanel = ""; }
});

// Bucle de tiempo fijo: el cálculo avanza en pasos de MOTOR.pasoMs, la pantalla se dibuja cuando puede.
let acumulado = 0, ultimo = performance.now(), desdeGuardado = 0, desdeNube = 0;
function cuadro(ahora) {
  if (!prueba) {
    acumulado += Math.min(ahora - ultimo, 1000); ultimo = ahora;
    while (acumulado >= MOTOR.pasoMs) { paso(estado); acumulado -= MOTOR.pasoMs; desdeGuardado += MOTOR.pasoMs; }
    if (desdeGuardado >= MOTOR.guardarCadaMs) { guardar(); desdeNube += desdeGuardado; desdeGuardado = 0; }
    if (desdeNube >= MOTOR.nubeCadaMs) { subirANube(); desdeNube = 0; }
  }
  dibujar();
  if (corta) dibujarCorta(cortaG, corta, ahora - cortaDesde);
  requestAnimationFrame(cuadro);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { guardar(); subirANube(); }
  else { aplicarAusencia(estado, Date.now()); reclamarVuelta(); ultimo = performance.now(); acumulado = 0; firmaPanel = ""; }
});
requestAnimationFrame(cuadro);

// Etapa 8: gesto «atrás» de Android (MainActivity lo llama). Cierra lo que esté abierto, de arriba hacia abajo.
// Devuelve false si no había nada abierto: entonces Android manda la app al fondo, sin cerrarla.
function atras() {
  if (!cortaEl.hidden) { corta = null; cortaEl.hidden = true; return true; }
  if (!encicloEl.hidden) { encicloEl.hidden = true; return true; }
  if (elegido) { elegido = null; firmaPanel = ""; return true; }
  return false;
}
window.gliamoAtras = atras;

if (prueba) {
  window.render_game_to_text = () => JSON.stringify({
    idioma, potenciales: estado.potenciales, impulsos: estado.impulsosTotales, excitadoras: estado.exc.n,
    inhibidoras: estado.inh.n, glia: estado.glia, glucosa: estado.glucosa, energia: Math.round(estado.energia),
    freno: Math.round(fraccionFreno(estado) * 100), crisis: estado.crisisTotales, enCrisis: enCrisis(estado), aviso,
    cansancio: Number(estado.cansancio.toFixed(3)), durmiendo: durmiendo(estado), fase: faseSueno(estado),
    recuerdos: Number(estado.recuerdos.toFixed(2)), memoria: estado.memoria, botones: visibles(),
    regalo: estado.sorpresa.pendiente, esperado: Number(estado.sorpresa.esperado.toFixed(1)),
    regalosAbiertos: estado.sorpresa.abiertas, velocidadUltima: estado.ultimaVelocidad,
    tejido3d: Boolean(escena3d), vista: vistaTejido(estado),
    mapa: mapa.lotes, elegido, corta, cortasVistas: vistas, sonidoActivo: sonido.activo, sonidos: sonido.registro(),
    enciclopedia: { sabidos: sabidos.length, total: ENTRADAS.length, sinLeer: sinLeer.length, abierta: !encicloEl.hidden },
    anuncio: { adaptador: anuncios.nombre, listo: anuncioListo(estado, Date.now()), viendo: viendoAnuncio,
      vistos: estado.anuncio.vistos, premio: premioAnuncio(estado) },
    volver: estado.volver, logros: hechos, record: puntaje(estado), corte: estado.corte,
    servicios: { nombre: servicios.nombre, conectado: servicios.conectado, registro: servicios.registro ?? [] }, panel: contenidoPanel(TEXTOS[idioma]).botones.map((b) => b.accion),
  });
  window.advanceTime = (ms) => { for (let i = 0; i < Math.floor(ms / MOTOR.pasoMs); i++) paso(estado); dibujar(); };
  window.__prueba = {
    idioma: (l) => { idioma = l; firmaPanel = ""; },
    reiniciar: () => { estado = crearEstado(Date.now()); mapa = crearMapa(); elegido = null; aviso = ""; vistas = []; previoSonoro = sonoro();
      sabidos = []; sinLeer = []; encicloEl.hidden = true; hechos = []; },
    // Etapa 7: premio por volver en el día pedido (días desde hoy), anuncio, y partida que llega desde la nube.
    volver: (dias = 0) => reclamarVuelta(Date.now() + dias * 86400000, true),
    // Mecánica 31: adelanta el próximo corte de sangre al siguiente paso (necesita la niñez y dos zonas con neuronas).
    // Con nino = true arma antes un cerebro en la niñez (tronco lleno y media corteza), solo para capturas.
    corte: (nino = false) => {
      if (nino) { estado.exc.n = 1.2e9; estado.inh.n = 0.3e9; estado.glia = 3e9; }
      estado.corte.listaMs = estado.tiempoMs;
    },
    anuncio: () => verAnuncio(),
    paquete: () => paqueteLocal(),
    nube: (texto) => traerDeNube(texto),
    subir: () => subirANube(),
    // Etapa 6: abre la enciclopedia, como el botón de arriba a la izquierda.
    enciclopedia: () => abrirEnciclopedia(),
    atras: () => atras(),
    dar: (n) => { estado.potenciales += n; },
    comprar: (tipo) => tocar(tipo),
    // Etapa 5b: tocar un lote y construir en él, como lo haría el dedo.
    tocarLote: (x, z) => tocarLote(x, z),
    construir: (x, z, clase) => { tocarLote(x, z); return construir(clase); },
    aPantalla: (x, z) => escena3d?.aPantalla(x, z) ?? null,
    // Para capturar el sueño sin jugar 16 horas: enciende el reloj, pone el cansancio y da recuerdos.
    // Etapa 4: deja un regalo listo para abrir, de los segundos pedidos.
    regalo: (segundos = 300) => { estado.sorpresa.pendiente = { segundos }; },
    cansar: (c = 1, recuerdos = 0) => { estado.reloj = true; estado.cansancio = c; estado.recuerdos += recuerdos; },
    // Etapa 5b parte 2: fija la parte de axones con mielina (0 a 1) para capturar los tramos blancos.
    mielina: (f = 1) => { estado.mielina = f; },
    // Etapa 5c: abre una escena corta (glutamato, gaba, glia, mielina) en el instante t (ms) de su vuelta.
    corta: (id, t = 1800) => { mostrarCorta(id); cortaDesde = performance.now() - t; dibujarCorta(cortaG, id, t); },
  };
}
