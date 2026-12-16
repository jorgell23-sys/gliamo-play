// Núcleo del juego: cálculo puro, sin pantalla ni navegador. Todo número de balance viene de datos.js.
// El cerebro avanza siempre en pasos fijos de MOTOR.pasoMs: avanzar N ms de una vez da lo mismo que en pasos.
import { NEURONA, EQUILIBRIO, ENERGIA, GLIA, COSTOS, RECARGA, AUSENCIA, MOTOR, MADRES, ZONAS, NEURONAS_TOTALES, VIDA,
  SINAPSIS, MIELINA, REFUERZO, PODA, GLUTAMATO, SANGRE, MITOCONDRIA, MENSAJEROS, SUENO, MEMORIA, ETAPA1,
  CAMPEONAS, SORPRESAS, ANUNCIO, VOLVER, CORTE } from "./datos.js";

export const RAMAS = ["hechos", "habilidades", "emociones"];

export const MENSAJES = ["acetilcolina", "noradrenalina", "serotonina", "endorfina"];
export const TIPOS = ["excitadora", "inhibidora", "glia", "glucosa", "recarga", "madreExc", "madreInh",
  "calcio", "vesicula", "oligodendrocito", "microglia", "astrocito", "mitocondria", ...MENSAJES];

export function periodo(cargaMs) {
  // El período nunca baja del techo de frecuencia (TI-0003).
  return Math.max(NEURONA.periodoMinimoMs, cargaMs);
}

export function crearEstado(ahoraMs = 0, semilla = 1) {
  return {
    version: MOTOR.versionGuardado,
    // Etapa 4: azar con semilla (ETAPA4_DISENO.md), campeonas y regalos
    azar: semilla >>> 0,
    ultimaVelocidad: null,      // velocidad de la última neurona de glutamato comprada
    campeonas: 0,               // suma de (v − 1) de las neuronas de glutamato compradas (TI-0006)
    sorpresa: { listaMs: null, pendiente: null, esperado: SORPRESAS.esperadoInicial, abiertas: 0 },
    tiempoMs: 0,
    restoMs: 0,                 // tiempo que todavía no completa un paso
    potenciales: 0,             // la moneda: potenciales de acción
    impulsosTotales: 0,
    exc: { n: 1, cargaMs: NEURONA.cargaInicialMs, acum: 0 },   // neuronas de glutamato (aceleran)
    inh: { n: 0, cargaMs: NEURONA.cargaInicialMs, acum: 0 },   // neuronas de GABA (frenan)
    glia: 1,
    glucosa: 0,                 // compras de glucosa
    comprados: Object.fromEntries(TIPOS.map((t) => [t, 0])),
    // Etapa 2b: sinapsis que fallan (TI-0103), mielina (TI-0007), refuerzo (TI-0105), sobreproducción (TI-0302)
    sinapsis: { p: SINAPSIS.pBase, v: SINAPSIS.vesiculasBase },
    mielina: 0,                 // parte de los axones con mielina, 0 a 1
    refuerzo: 1,                // multiplicador ganado con el uso, de 1 a REFUERZO.max
    sobra: 1,                   // sinapsis que hay sobre las que quedarán en el adulto, de 1 a PODA.sobraMax
    // Etapa 2c: glutamato sin limpiar (TI-0102), sangre que llega tarde (TI-0207), mitocondrias que viajan (TI-0208)
    glutamato: 0,               // 0 a 1
    limpieza: GLUTAMATO.limpiezaInicial,   // disparos por segundo por neurona que la glía alcanza a limpiar
    muertas: 0,                 // neuronas que aceleran perdidas por exceso de glutamato
    flujo: [0, 0],              // energía extra de la sangre: dos esperas seguidas
    mito: { ahorro: 0, viajes: [] },       // ahorro en el costo de cada disparo y llegadas pendientes (ms del juego)
    // Etapa 3: dormir (ETAPA3_DISENO.md)
    reloj: false,               // el reloj del cerebro empieza al cumplir la etapa 1
    cansancio: 0,               // adenosina (TI-0402): 0 a SUENO.cansancioMax
    sueno: null,                // mientras duerme: { inicioMs, finMs, cansancio0, refuerzo0, profundoTotalMs, profundoMs, meta }
    suenos: 0,                  // veces que durmió: «día N del cerebro»
    ganadoDespierto: 0,         // potenciales ganados desde que despertó
    recuerdos: 0,               // memoria de largo plazo: no se pierde (TI-0405)
    memoria: { hechos: 0, habilidades: 0, emociones: 0 },   // tres ramas (TI-0404)
    madres: { exc: 0, inh: 0 },   // células madre (glía radial, TI-0304)
    viaje: { exc: 0, inh: 0 },    // neuronas que nacieron y todavía viajan a su lugar
    vasos: 0,                     // neuronas llegadas que trajeron sus vasos (energía que crece con el cerebro)
    energia: ENERGIA.presupuestoInicial * ENERGIA.depositoSegundos,
    presion: 0,                 // 0 a 1: cuando llega a 1 viene la convulsión
    crisisHastaMs: 0,
    crisisTotales: 0,
    limitadoPorEnergiaMs: 0,    // para medir el balance
    // Etapa 7 (ETAPA7_DISENO.md): anuncio con premio, premio por volver y récord para la tabla de puntajes
    anuncio: { ultimoMs: null, vistos: 0 },          // hora real del último anuncio visto
    volver: { dia: null, racha: 0 },                 // último día (número de día local) en que se cobró
    record: 1,                                       // máximo de neuronas alcanzado
    // Mecánica 31 (TI-0202): corte de sangre en una zona. zona = -1 sin corte; parte = lo que esa zona producía.
    corte: { listaMs: null, zona: -1, hastaMs: 0, parte: 0, veces: 0 },
    guardadoEn: ahoraMs,
  };
}

export const neuronas = (e) => e.exc.n + e.inh.n;
export const fraccionFreno = (e) => (neuronas(e) ? e.inh.n / neuronas(e) : 0);
export const factorGlia = (e) => Math.min(1, e.glia / (neuronas(e) * GLIA.porNeurona));

export function presupuesto(e) {
  const base = ENERGIA.presupuestoInicial + e.glucosa * ENERGIA.glucosaPorCompra;
  const extraAstro = 1 / (1 - ENERGIA.aporteAstrocitos) - 1;      // con glía completa, los astrocitos ponen el 22,5 %
  // Cada neurona llegada desde una célula madre trae vasos que cubren su reposo y sus disparos (diseño).
  const porNeurona = ENERGIA.reposoPorSegundo + ENERGIA.costoImpulso * 1000 / periodo(e.exc.cargaMs);
  return base * (1 + extraAstro * factorGlia(e)) + e.vasos * MADRES.coberturaVasos * porNeurona;
}

// Etapa de la vida: índice en VIDA según las neuronas que hay (TI-0302 a TI-0304; los umbrales son diseño).
export function etapaVida(e) {
  const n = neuronas(e);
  let i = 0;
  while (i + 1 < VIDA.length && n >= VIDA[i + 1].desde) i++;
  return i;
}

// Zona que se está llenando y cuánto le falta (TI-0301).
export function zonaActual(e) {
  let antes = 0;
  for (let i = 0; i < ZONAS.length; i++) {
    if (neuronas(e) < antes + ZONAS[i].max) return { i, lleno: (neuronas(e) - antes) / ZONAS[i].max };
    antes += ZONAS[i].max;
  }
  return { i: ZONAS.length - 1, lleno: 1 };
}

export const cerebroCompleto = (e) => neuronas(e) >= NEURONAS_TOTALES;

// Neuronas que hay en la zona i (las zonas se llenan en orden: tronco, corteza, cerebelo).
export function neuronasEnZona(e, i) {
  let antes = 0;
  for (let k = 0; k < i; k++) antes += ZONAS[k].max;
  return Math.min(ZONAS[i].max, Math.max(0, neuronas(e) - antes));
}

// ---- Mecánica 31: corte de sangre (TI-0202) ----
export const corteActivo = (e) => e.corte.zona >= 0;
// Parte de la producción que sigue: la zona cortada no dispara.
export const factorCorte = (e) => (corteActivo(e) ? 1 - e.corte.parte : 1);
const esperaCorte = (e) => Math.round(CORTE.esperaMinimaMs - Math.log(1 - azar(e)) *
  (CORTE.esperaMediaMs - CORTE.esperaMinimaMs));
function programarCorte(e) {
  const c = e.corte;
  if (corteActivo(e)) {
    if (e.tiempoMs < c.hastaMs) return;
    c.zona = -1; c.parte = 0; c.listaMs = null;     // la sangre vuelve y la zona produce de nuevo
  }
  if (etapaVida(e) < CORTE.desdeEtapa) return;
  if (c.listaMs === null) { c.listaMs = e.tiempoMs + esperaCorte(e); return; }
  if (e.tiempoMs < c.listaMs || enCrisis(e) || durmiendo(e)) return;   // no empieza en una convulsión ni durmiendo
  const conNeuronas = ZONAS.map((_, i) => i).filter((i) => neuronasEnZona(e, i) >= 1);
  // Con una sola zona, cortarla apagaría todo el cerebro: se espera a que haya dos (diseño).
  if (conNeuronas.length < 2) { c.listaMs = e.tiempoMs + esperaCorte(e); return; }
  const zona = conNeuronas[Math.min(conNeuronas.length - 1, Math.floor(azar(e) * conNeuronas.length))];
  c.zona = zona;
  c.parte = neuronasEnZona(e, zona) / neuronas(e);
  c.hastaMs = e.tiempoMs + CORTE.duracionMs;
  c.veces += 1;
}

// Células madre: se dividen solo en el embrión, producen neuronas que viajan y llegan con su glía y sus vasos (TI-0304,
// TI-0305, TI-0203).
function crecer(e, s) {
  if (enCrisis(e)) return;        // la convulsión detiene el viaje y la llegada de neuronas (diseño)
  const v = etapaVida(e);
  if (v === 0) {
    const f = Math.pow(2, MADRES.divisionPorSegundo * s);
    e.madres.exc *= f;
    e.madres.inh *= f;
  }
  const libre = Math.max(0, NEURONAS_TOTALES - neuronas(e) - e.viaje.exc - e.viaje.inh);
  const tasa = MADRES.neuronasPorSegundo * VIDA[v].nacen * s;
  let nExc = e.madres.exc * tasa, nInh = e.madres.inh * tasa;
  if (nExc + nInh > libre) { const k = libre / (nExc + nInh); nExc *= k; nInh *= k; }
  e.viaje.exc += nExc;
  e.viaje.inh += nInh;
  const llegaExc = e.viaje.exc * Math.min(1, s * 1000 / MADRES.viajeMs);
  const llegaInh = e.viaje.inh * Math.min(1, s * 1000 / MADRES.viajeGabaMs);
  e.viaje.exc -= llegaExc;
  e.viaje.inh -= llegaInh;
  e.exc.n += llegaExc;
  e.inh.n += llegaInh;
  e.glia += (llegaExc + llegaInh) * MADRES.gliaPorNeurona;
  e.vasos += llegaExc + llegaInh;
}

export function factorEquilibrio(e) {
  const f = fraccionFreno(e);
  return f > EQUILIBRIO.frenoMaximo ? Math.max(0, 1 - EQUILIBRIO.castigoExcesoFreno * (f - EQUILIBRIO.frenoMaximo)) : 1;
}

export const enCrisis = (e) => e.tiempoMs < e.crisisHastaMs;
export const durmiendo = (e) => e.sueno !== null;
// Sin disparos que den moneda: en convulsión o durmiendo.
const quieto = (e) => enCrisis(e) || durmiendo(e);

// Cansancio (TI-0402): con 1 la producción baja a la mitad; la deuda de sueño baja otro poco, con piso (TI-0406).
export function factorCansancio(e) {
  const c = e.cansancio;
  return 1 - SUENO.frenoCansancio * Math.min(c, 1) - SUENO.frenoDeuda * Math.min(Math.max(c - 1, 0), 1);
}

// Probabilidad de que la sinapsis pase la señal: alguna de sus v vesículas se suelta (TI-0103).
export const pasaSenal = (p, v) => 1 - Math.pow(1 - p, v);
export const factorSinapsis = (e) =>
  pasaSenal(e.sinapsis.p, e.sinapsis.v) / pasaSenal(SINAPSIS.pBase, SINAPSIS.vesiculasBase);
export const factorMielina = (e) => 1 + (MIELINA.produccionMax - 1) * e.mielina;
// Glutamato sin limpiar: baja lo que vale cada disparo (TI-0102).
export const factorGlutamato = (e) => 1 - GLUTAMATO.perdidaProduccion * e.glutamato;
export const nivel = (e, m) => e.comprados[m];
export const refuerzoMax = (e) => REFUERZO.max + MENSAJEROS.acetilcolina.refuerzoExtra * nivel(e, "acetilcolina");
// Lo que vale cada potencial de acción con las mejoras de las etapas 2b y 2c.
export const valorPotencial = (e) => NEURONA.valorImpulso * factorSinapsis(e) * factorMielina(e) * e.refuerzo *
  factorGlutamato(e) * Math.pow(MENSAJEROS.noradrenalina.produccion, nivel(e, "noradrenalina")) *
  factorCansancio(e) * Math.pow(MEMORIA.hechos.produccion, e.memoria.hechos);
// Las sinapsis que sobran gastan sin producir: su parte del gasto de señalizar (TI-0201) crece con ellas.
// Las mitocondrias que llegaron bajan el costo (TI-0208).
export const costoDisparo = (e) =>
  ENERGIA.costoImpulso * (1 + PODA.parteSinaptica * (e.sobra - 1)) * (1 - e.mito.ahorro);
// Disparos por segundo de cada neurona, según su recarga.
export const tasaDisparo = (e) => 1000 / periodo(e.exc.cargaMs);
const TASA_MAX = 1000 / NEURONA.periodoMinimoMs;
export const topeMielina = (e) => MIELINA.topePorEtapa[etapaVida(e)];

// Velocidad media del grupo de glutamato con sus campeonas (TI-0006). El promedio esperado es 1.
export const velocidadExc = (e) => Math.max(0.05, 1 + e.campeonas / Math.max(1, e.exc.n));

// Potenciales de acción por segundo despierto, sin contar el límite de energía.
const produccionDespierto = (e) => (e.exc.n * velocidadExc(e) * 1000 / periodo(e.exc.cargaMs)) *
  factorGlia(e) * factorEquilibrio(e) * valorPotencial(e);
export function produccionPorSegundo(e) {
  if (quieto(e)) return 0;
  return produccionDespierto(e) * factorCorte(e);
}

// ---- Etapa 4: azar con semilla (mulberry32), campeonas y regalos (ETAPA4_DISENO.md) ----
export function azar(e) {
  e.azar = (e.azar + 0x6d2b79f5) >>> 0;
  let t = e.azar;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// Velocidad de una neurona nueva: lognormal con promedio 1 (TI-0006).
export function velocidadNueva(e) {
  const u1 = Math.max(azar(e), 1e-12), u2 = azar(e);
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const s = CAMPEONAS.sigma;
  return Math.exp(s * z - s * s / 2);
}
export const medianaVelocidad = () => Math.exp(-CAMPEONAS.sigma * CAMPEONAS.sigma / 2);

const esperaRegalo = (e) => Math.round(SORPRESAS.esperaMinimaMs - Math.log(1 - azar(e)) *
  (SORPRESAS.esperaMediaMs - SORPRESAS.esperaMinimaMs));
function sortearSegundos(e) {
  let u = azar(e);
  for (let i = 0; i < SORPRESAS.segundos.length; i++) {
    u -= SORPRESAS.probabilidad[i];
    if (u < 0) return SORPRESAS.segundos[i];
  }
  return SORPRESAS.segundos[SORPRESAS.segundos.length - 1];
}
function programarRegalo(e) {
  const z = e.sorpresa;
  if (z.pendiente || neuronas(e) < SORPRESAS.desdeNeuronas) return;
  if (z.listaMs === null) z.listaMs = e.tiempoMs + esperaRegalo(e);
  else if (e.tiempoMs >= z.listaMs) z.pendiente = { segundos: sortearSegundos(e) };
}
// Abre el regalo: da su producción y la dopamina de la sorpresa (TI-0107). Devuelve lo que pasó, o null.
export function abrirRegalo(e) {
  const z = e.sorpresa;
  if (!z.pendiente) return null;
  const seg = z.pendiente.segundos, esperado = z.esperado;
  const ganado = seg * produccionDespierto(e);
  e.potenciales += ganado;
  const sorpresa = seg / esperado - 1;
  const dopamina = Math.min(SORPRESAS.dopaminaTope, Math.max(0, sorpresa * SORPRESAS.dopaminaPorSorpresa));
  e.refuerzo += (refuerzoMax(e) - e.refuerzo) * dopamina;
  z.esperado += SORPRESAS.aprendeEsperado * (seg - esperado);
  z.pendiente = null;
  z.listaMs = e.tiempoMs + esperaRegalo(e);
  z.abiertas += 1;
  return { segundos: seg, esperado, ganado, sorpresa, dopamina };
}

// Refuerzo con el uso y sobreproducción de sinapsis en la niñez (ETAPA2_DISENO §5b).
function madurar(e, dt) {
  if (!quieto(e) && neuronas(e) > 1) {
    e.refuerzo += (refuerzoMax(e) - e.refuerzo) * (1 - Math.pow(0.5, dt / REFUERZO.mitadMs));
  }
  // Glutamato: sube si se dispara más rápido de lo que la glía limpia, baja si no (TI-0102).
  const carga = quieto(e) ? 0 : tasaDisparo(e) * factorEquilibrio(e) / e.limpieza;
  // Si la limpieza alcanza, lo acumulado se limpia en GLUTAMATO.llenadoMs aunque el margen sea chico (diseño).
  const cambio = carga > 1 ? carga - 1 : -1;
  e.glutamato = Math.min(1, Math.max(0, e.glutamato + cambio * dt / GLUTAMATO.llenadoMs));
  if (e.glutamato >= 1 && e.exc.n > 1) {
    const mueren = Math.min(e.exc.n - 1, e.exc.n * GLUTAMATO.muertePorMinuto * dt / 60000);
    e.exc.n -= mueren;
    e.muertas += mueren;
  }
  // Mitocondrias que llegan a las sinapsis (TI-0208).
  while (e.mito.viajes.length && e.mito.viajes[0] <= e.tiempoMs) {
    e.mito.viajes.shift();
    e.mito.ahorro += (MITOCONDRIA.ahorroMax - e.mito.ahorro) * MITOCONDRIA.paso;
  }
  if (etapaVida(e) === 1) {
    e.sobra += (PODA.sobraMax - e.sobra) * (1 - Math.pow(0.5, dt / PODA.subidaMitadMs));
  }
}

// Energía por segundo que piden las neuronas: reposo más disparos.
export function demanda(e) {
  const g = factorGlia(e), disparos = (e.exc.n * g * factorEquilibrio(e) + e.inh.n * g) * tasaDisparo(e);
  return neuronas(e) * ENERGIA.reposoPorSegundo + disparos * costoDisparo(e);
}

// Sangre que llega tarde (TI-0207): busca cubrir lo que falta, con dos esperas seguidas. Devuelve la energía extra.
function sangre(e, base, dt) {
  const objetivo = enCrisis(e) ? 0 : Math.min(Math.max(0, demanda(e) - base), SANGRE.extraMax * base);
  const k = 1 - Math.exp(-dt / SANGRE.esperaMs);
  e.flujo[0] += (objetivo - e.flujo[0]) * k;
  e.flujo[1] += (e.flujo[0] - e.flujo[1]) * k;
  return e.flujo[1];
}

// ---- Etapa 3: dormir (ETAPA3_DISENO.md) ----
const cicloMs = () => SUENO.cicloHoras * SUENO.horaMs;
// Tiempo de sueño profundo dentro de los primeros `ms` del sueño: cada ciclo empieza con el profundo y sigue con REM.
function profundoEn(ms) {
  const c = cicloMs(), p = c * SUENO.parteProfundo;
  return Math.floor(ms / c) * p + Math.min(ms % c, p);
}
// Fase actual del sueño: "profundo" o "REM" (TI-0400); null si está despierto.
export function faseSueno(e) {
  if (!durmiendo(e)) return null;
  return (e.tiempoMs - e.sueno.inicioMs) % cicloMs() < cicloMs() * SUENO.parteProfundo ? "profundo" : "REM";
}
// Recuerdos que daría un sueño completo ahora (TI-0405), con la rama de emociones (TI-0404).
export const recuerdosPorDormir = (e) =>
  MEMORIA.porSueno * Math.log10(1 + e.ganadoDespierto) * Math.pow(MEMORIA.emociones.recuerdos, e.memoria.emociones);
export const puedeDormir = (e) => e.reloj && !durmiendo(e) && e.cansancio >= SUENO.minimoParaDormir;

export function dormir(e) {
  if (!puedeDormir(e)) return false;
  const dur = Math.round(e.cansancio * SUENO.horasPorCansancio * SUENO.horaMs);   // con deuda se duerme más (rebote)
  e.sueno = { inicioMs: e.tiempoMs, finMs: e.tiempoMs + dur, cansancio0: e.cansancio, refuerzo0: e.refuerzo,
    profundoTotalMs: profundoEn(dur), meta: recuerdosPorDormir(e) };
  e.ganadoDespierto = 0;
  return true;
}

// Termina el sueño (al completarse o antes, si el jugador despierta): da los recuerdos del sueño profundo dormido.
export function despertar(e) {
  if (!durmiendo(e)) return false;
  const z = e.sueno, hecho = Math.min(e.tiempoMs, z.finMs) - z.inicioMs;
  if (z.profundoTotalMs > 0) e.recuerdos += z.meta * profundoEn(hecho) / z.profundoTotalMs;
  e.sueno = null;
  e.suenos += 1;
  return true;
}

function relojDelCerebro(e, dt) {
  if (!e.reloj && neuronas(e) >= ETAPA1.neuronasMeta) e.reloj = true;
  if (!e.reloj) return;
  if (durmiendo(e)) {
    const z = e.sueno, parte = Math.min(1, (e.tiempoMs - z.inicioMs) / (z.finMs - z.inicioMs));
    e.cansancio = z.cansancio0 * (1 - parte);
    // El sueño baja la fuerza de las sinapsis hasta lo que queda (hipótesis SHY, TI-0403).
    e.refuerzo = 1 + (z.refuerzo0 - 1) * (1 - (1 - SUENO.refuerzoQueQueda) * parte);
    if (parte >= 1) despertar(e);
    return;
  }
  e.cansancio = Math.min(SUENO.cansancioMax, e.cansancio + dt / (SUENO.vigiliaHoras * SUENO.horaMs));
}

// Ramas de la memoria (TI-0404): se pagan con recuerdos.
export const costoMemoria = (e, rama) => Math.ceil(MEMORIA[rama].base * Math.pow(MEMORIA[rama].crece, e.memoria[rama]));
export function comprarMemoria(e, rama) {
  if (!RAMAS.includes(rama)) throw new Error(`comprarMemoria: rama desconocida (${rama})`);
  const precio = costoMemoria(e, rama);
  if (e.recuerdos < precio) return false;
  e.recuerdos -= precio;
  e.memoria[rama] += 1;
  return true;
}

function disparar(e, grupo, dt, factor) {
  grupo.acum += (grupo.n * dt * factor) / periodo(grupo.cargaMs);
  const quiere = Math.floor(grupo.acum + 1e-9);   // el margen evita que 2,9999… por redondeo cuente como 2
  const c = costoDisparo(e);
  const puede = Math.min(quiere, Math.floor(e.energia / c));
  grupo.acum = Math.min(grupo.acum - puede, grupo.n);   // lo que no se pudo disparar no se acumula sin fin
  e.energia -= puede * c;
  return { quiere, puede };
}

export function paso(e) {
  const dt = MOTOR.pasoMs, s = dt / 1000;
  e.tiempoMs += dt;
  crecer(e, s);
  madurar(e, dt);
  actualizarRecord(e);
  const base = presupuesto(e), llega = base + sangre(e, base, dt);
  const deposito = base * ENERGIA.depositoSegundos;
  e.energia = Math.min(deposito, e.energia + llega * s);
  e.energia = Math.max(0, e.energia - neuronas(e) * ENERGIA.reposoPorSegundo * s);   // reposo (TI-0201)
  relojDelCerebro(e, dt);
  programarRegalo(e);
  programarCorte(e);
  if (quieto(e)) return e;

  // Equilibrio entre acelerar y frenar (TI-0008, TI-0108)
  const f = fraccionFreno(e);
  if (neuronas(e) >= EQUILIBRIO.neuronasParaRiesgo && f < EQUILIBRIO.frenoMinimo) {
    const calma = 1 - MENSAJEROS.serotonina.presionMenos * nivel(e, "serotonina");   // serotonina (TI-0109)
    e.presion += (EQUILIBRIO.frenoMinimo - f) / EQUILIBRIO.frenoMinimo * EQUILIBRIO.presionPorSegundo * calma * s / 60;
  } else {
    e.presion = Math.max(0, e.presion - EQUILIBRIO.presionPorSegundo * s / 60);
  }
  if (e.presion >= EQUILIBRIO.presionCrisis) {
    e.presion = 0;
    // La endorfina acorta la convulsión (TI-0109).
    e.crisisHastaMs = e.tiempoMs + EQUILIBRIO.crisisMs * (1 - MENSAJEROS.endorfina.crisisMenos * nivel(e, "endorfina"));
    e.crisisTotales += 1;
    e.refuerzo = 1 + (e.refuerzo - 1) * (1 - REFUERZO.perdidaCrisis);
    const libre = Math.max(0, NEURONAS_TOTALES - neuronas(e) - e.viaje.exc - e.viaje.inh);
    e.inh.n += Math.min(EQUILIBRIO.regaloFrenoTrasCrisis, libre);
    return e;
  }

  const g = factorGlia(e) * factorCorte(e), m = factorEquilibrio(e);   // la zona cortada no dispara (TI-0202)
  const ex = disparar(e, e.exc, dt, g * m * velocidadExc(e));
  disparar(e, e.inh, dt, g);              // las que frenan también gastan energía, pero no producen moneda
  const ganado = ex.puede * valorPotencial(e);
  e.potenciales += ganado;
  e.ganadoDespierto += ganado;
  e.impulsosTotales += ex.puede;
  if (ex.puede < ex.quiere) e.limitadoPorEnergiaMs += dt;
  return e;
}

export function avanzar(e, ms) {
  if (!Number.isInteger(ms) || ms < 0) throw new Error(`avanzar: ms inválido (${ms})`);
  e.restoMs += ms;
  while (e.restoMs >= MOTOR.pasoMs) { paso(e); e.restoMs -= MOTOR.pasoMs; }
  return e;
}

export function costo(e, tipo) {
  const c = COSTOS[tipo];
  // La rama de habilidades baja todos los precios (TI-0404).
  return Math.ceil(c.base * Math.pow(c.crece, e.comprados[tipo]) * Math.pow(MEMORIA.habilidades.precios, e.memoria.habilidades));
}

// Si una compra sirve ahora: las mejoras de la etapa 2b se abren por etapa de la vida y dejan de servir en su tope.
export function disponible(e, tipo) {
  const v = etapaVida(e);
  if (tipo === "calcio") return e.sinapsis.p < SINAPSIS.pMax - 1e-3;
  if (tipo === "vesicula") return e.sinapsis.v < SINAPSIS.vesiculasMax;
  if (tipo === "oligodendrocito") return v >= 1 && e.mielina < topeMielina(e) - 1e-3;
  if (tipo === "microglia") return v >= PODA.etapaDesde && e.sobra > 1 + 1e-3;
  // El astrocito aparece cuando la limpieza se acerca a lo que se dispara, hasta cubrir el máximo real.
  if (tipo === "astrocito") return e.limpieza < tasaDisparo(e) * 1.1 && e.limpieza < TASA_MAX;
  if (tipo === "mitocondria") return v >= MITOCONDRIA.etapaDesde && e.mito.ahorro < MITOCONDRIA.ahorroMax * 0.99;
  if (MENSAJES.includes(tipo)) return v >= MENSAJEROS.etapaDesde && nivel(e, tipo) < MENSAJEROS[tipo].niveles;
  return true;
}

export function comprar(e, tipo) {
  if (!TIPOS.includes(tipo)) throw new Error(`comprar: tipo desconocido (${tipo})`);
  if (!disponible(e, tipo)) return false;
  const precio = costo(e, tipo);
  if (e.potenciales < precio) return false;
  e.potenciales -= precio;
  e.comprados[tipo] += 1;
  if (tipo === "excitadora") {
    e.exc.n += 1;
    const v = velocidadNueva(e);
    e.campeonas += v - 1;
    e.ultimaVelocidad = v;      // para el aviso de campeona en pantalla
  }
  else if (tipo === "inhibidora") e.inh.n += 1;
  else if (tipo === "glia") e.glia += 1;
  else if (tipo === "glucosa") e.glucosa += 1;
  else if (tipo === "madreExc" || tipo === "madreInh") {
    const k = tipo === "madreExc" ? "exc" : "inh";
    e.madres[k] += Math.max(1, e.madres[k] * MADRES.porCompraFraccion);
  } else if (tipo === "calcio") e.sinapsis.p += (SINAPSIS.pMax - e.sinapsis.p) * SINAPSIS.pasoCalcio;
  else if (tipo === "vesicula") e.sinapsis.v = Math.min(SINAPSIS.vesiculasMax, e.sinapsis.v + SINAPSIS.pasoVesicula);
  else if (tipo === "oligodendrocito") e.mielina += (topeMielina(e) - e.mielina) * MIELINA.paso;
  else if (tipo === "microglia") e.sobra = 1 + (e.sobra - 1) * (1 - PODA.paso);
  else if (tipo === "astrocito") e.limpieza *= GLUTAMATO.pasoAstrocito;
  else if (tipo === "mitocondria") e.mito.viajes.push(e.tiempoMs + MITOCONDRIA.viajeMs);
  else if (MENSAJES.includes(tipo)) { /* el nivel es la cuenta de compras */ }
  else {
    const nueva = Math.max(NEURONA.periodoMinimoMs, Math.round(e.exc.cargaMs * RECARGA.factorPorMejora));
    e.exc.cargaMs = nueva;
    e.inh.cargaMs = nueva;
  }
  return true;
}

// Una compra «recarga» ya no sirve si la recarga llegó al techo de frecuencia.
export const recargaAlTope = (e) => e.exc.cargaMs <= NEURONA.periodoMinimoMs;

// ---- Etapa 7: anuncio con premio y premio por volver (ETAPA7_DISENO.md) ----
// Usan la producción despierto, para que dormir o una convulsión no dejen el premio en cero.
const minutosDeProduccion = (e, segundos, minimo) => Math.max(minimo, Math.round(segundos * produccionDespierto(e)));

export const premioAnuncio = (e) => minutosDeProduccion(e, ANUNCIO.premioSegundos, ANUNCIO.premioMinimo);

// ¿Se puede ofrecer un anuncio ahora? ahoraMs es la hora real (los anuncios se espacian en tiempo real).
export function anuncioListo(e, ahoraMs) {
  return e.anuncio.ultimoMs == null || ahoraMs - e.anuncio.ultimoMs >= ANUNCIO.esperaMs || ahoraMs < e.anuncio.ultimoMs;
}

// Se llama solo cuando el anuncio terminó con premio. Devuelve lo ganado (0 si todavía no tocaba).
export function cobrarAnuncio(e, ahoraMs) {
  if (!anuncioListo(e, ahoraMs)) return 0;
  const premio = premioAnuncio(e);
  e.potenciales += premio;
  e.anuncio.ultimoMs = ahoraMs;
  e.anuncio.vistos++;
  return premio;
}

// Día local de una hora: el número de días desde 1970 en la zona horaria del teléfono (desfase en minutos, como
// Date.getTimezoneOffset()).
export const diaLocal = (ahoraMs, desfaseMin = 0) => Math.floor((ahoraMs - desfaseMin * 60000) / 86400000);

// Mecánica 30 (TI-0505): el primer ingreso de cada día da un premio que crece con los días seguidos. Faltar un día solo
// vuelve la racha a 1: no se pierde nada. Devuelve { premio, racha } o null si hoy ya se cobró.
export function cobrarVuelta(e, dia) {
  const v = e.volver;
  if (v.dia != null && dia <= v.dia) return null;   // hoy ya se cobró (o el reloj retrocedió)
  v.racha = v.dia != null && dia === v.dia + 1 ? v.racha + 1 : 1;
  v.dia = dia;
  const minutos = VOLVER.minutos[Math.min(v.racha, VOLVER.minutos.length) - 1];
  const premio = minutosDeProduccion(e, minutos * 60, VOLVER.premioMinimo);
  e.potenciales += premio;
  return { premio, racha: v.racha };
}

// Para la tabla de puntajes: el cerebro más grande que se tuvo (las neuronas pueden morir, el récord no baja).
export function actualizarRecord(e) {
  e.record = Math.max(e.record, Math.floor(neuronas(e)));
  return e.record;
}

// Suma lo producido con la app cerrada. Si el reloj del teléfono retrocedió, no suma nada.
export function aplicarAusencia(e, ahoraMs) {
  const fuera = Math.min(Math.max(0, Math.floor(ahoraMs - e.guardadoEn)), AUSENCIA.topeMs);
  const antes = e.potenciales, crisis = e.crisisTotales;
  avanzar(e, fuera);
  e.guardadoEn = ahoraMs;
  return { msFuera: fuera, ganado: e.potenciales - antes, crisis: e.crisisTotales - crisis };
}

export function serializar(e, ahoraMs) {
  return JSON.stringify({ ...e, guardadoEn: ahoraMs });
}

export function deserializar(texto, ahoraMs = 0) {
  let d;
  // Partida nueva: la semilla sale de la hora, para que cada jugador tenga su propia suerte.
  const nueva = () => crearEstado(ahoraMs, Math.floor(ahoraMs) >>> 0);
  try { d = JSON.parse(texto); } catch { return nueva(); }
  if (!d || d.version !== MOTOR.versionGuardado || !d.exc || !d.inh || !d.madres || !d.viaje || !d.sinapsis || !d.mito || !d.flujo || !d.memoria || !d.sorpresa || !d.anuncio || !d.volver || !d.corte) return nueva();
  return d;
}
