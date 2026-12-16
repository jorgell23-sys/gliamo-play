// Números del juego. Cada valor dice de dónde sale:
//   ciencia: TI-XXXX  → dato real de la ficha C:/PROJ/GAME2/ciencia/TI-XXXX_*/FICHA.md
//   diseño            → decisión de juego, sin dato real detrás (se puede ajustar)

// Escala de tiempo: 1 ms del cerebro real = 1 s del juego (diseño).
export const ESCALA_TIEMPO = 1000; // diseño

export const NEURONA = {
  // Duración de un impulso: cerca de 2 ms (ciencia: TI-0003) → 2 s en el juego.
  duracionImpulsoMs: 2 * ESCALA_TIEMPO,
  // Techo de frecuencia: 338 impulsos por segundo en la corteza humana (ciencia: TI-0003).
  // Un impulso cada 1000/338 ≈ 2,96 ms → 2959 ms del juego. Ninguna mejora baja de ahí.
  periodoMinimoMs: Math.ceil((1000 / 338) * ESCALA_TIEMPO),
  // Tiempo que tarda una neurona nueva en llegar al umbral (diseño: lenta al principio).
  cargaInicialMs: 8 * ESCALA_TIEMPO,
  // Todo o nada (ciencia: TI-0002): cada impulso vale siempre lo mismo.
  valorImpulso: 1,
};

export const EQUILIBRIO = {
  // Las neuronas que frenan (GABA) son cerca del 15 a 20 % de la corteza (ciencia: TI-0008).
  frenoMinimo: 0.15,
  frenoMaximo: 0.20,
  // Con pocas neuronas no hay convulsión: hace falta una red (diseño).
  neuronasParaRiesgo: 5,
  // Presión que se junta por segundo, por cada punto que falta de freno; y la que causa la crisis (diseño).
  presionPorSegundo: 1,
  presionCrisis: 1,
  // Tras la crisis la producción se detiene un rato y nunca hay daño permanente (BASE §1, mecánica 5) (diseño).
  // (medido: con 30 s el jugador que nunca compra freno llegaba antes que el cuidadoso).
  crisisMs: 3 * 60 * 1000,
  // Tras una crisis el cerebro fabrica más GABA por sí mismo (ciencia: TI-0108): regala 1 neurona que frena.
  regaloFrenoTrasCrisis: 1,
  // El freno de más también cobra: cada punto sobre el máximo baja la producción (diseño).
  castigoExcesoFreno: 2,
};

export const ENERGIA = {
  // Costo de señalizar con un impulso de glutamato: incluye disparar, recibir en la sinapsis, soltar y reciclar
  // el mensajero (ciencia: TI-0201, 21 + 50 + 5 + 4 = 80 % del gasto de señalización). Unidad del juego (diseño).
  costoImpulso: 8,
  // Mantener el voltaje de reposo es el otro 20 % (ciencia: TI-0201). Para una neurona que dispara al ritmo
  // inicial, reposo/impulsos = 20/80 → costo por segundo = 0,25 × costoImpulso / 8 s.
  reposoPorSegundo: (0.20 / 0.80) * 8 / (8 * ESCALA_TIEMPO / 1000),
  // Energía que llega por segundo al empezar, y cuánto guarda el depósito (diseño).
  presupuestoInicial: 2,
  depositoSegundos: 30,
  // Los astrocitos producen cerca del 15 a 30 % de la energía de la corteza (ciencia: TI-0200); se usa el punto
  // medio, 22,5 %, cuando hay glía completa.
  aporteAstrocitos: 0.225,
  // Cada compra de «glucosa» sube el presupuesto en esta cantidad (diseño).
  glucosaPorCompra: 2,
};

export const GLIA = {
  // Cerca de 1 célula de glía por neurona en el cerebro humano (ciencia: TI-0203).
  porNeurona: 1,
};

export const COSTOS = {
  // Costo base de cada compra, en potenciales de acción, y cuánto crece con cada unidad (diseño;
  // TI-0506: forma de la curva = costo base × crece^cantidad, práctica de diseño con fuente; el número 1,12 es
  // nuestro y se prueba con el bot).
  excitadora: { base: 10, crece: 1.12 },
  inhibidora: { base: 15, crece: 1.12 },
  glia: { base: 8, crece: 1.12 },
  // La glucosa sube de precio al mismo ritmo que las neuronas: cada neurona nueva necesita su energía (diseño,
  // medido con el jugador automático: con ×1,25 la partida se trababa cerca de las 30 neuronas).
  glucosa: { base: 25, crece: 1.12 },
  recarga: { base: 40, crece: 1.6 },
  madreExc: { base: 300, crece: 1.12 },
  madreInh: { base: 450, crece: 1.12 },
  calcio: { base: 1e7, crece: 1.5 },
  vesicula: { base: 3e7, crece: 2.5 },
  oligodendrocito: { base: 5e7, crece: 1.35 },
  microglia: { base: 1e11, crece: 1.3 },
  astrocito: { base: 60, crece: 1.8 },
  mitocondria: { base: 1e15, crece: 1.5 },
  acetilcolina: { base: 5e15, crece: 6 },
  noradrenalina: { base: 3e15, crece: 5 },
  serotonina: { base: 4e15, crece: 6 },
  endorfina: { base: 4e15, crece: 6 },
};

export const RECARGA = {
  // Cada mejora acorta la recarga de todas las neuronas en esta proporción, hasta el techo de 338 Hz
  // (ciencia: TI-0003 para el techo; la proporción es diseño).
  factorPorMejora: 0.85,
};

export const ETAPA1 = {
  // La etapa 1 termina al tener esta cantidad de neuronas (diseño; se mide con el jugador automático).
  neuronasMeta: 40,
};

// Etapa 2a: células madre, zonas y etapas de la vida (ETAPA2_DISENO.md).
export const MADRES = {
  // Las células madre (glía radial) se dividen para aumentar su número y producen neuronas, que viajan a su lugar
  // antes de trabajar (ciencia: TI-0304). Las velocidades son diseño.
  // En el embrión, cada célula madre se duplica cada 3 h (diseño, calibrado con tools/calibrar.mjs para llegar a
  // adulto en cerca de 1 semana; decisión de Jorge del 16-12-2026).
  divisionPorSegundo: 1 / (3 * 3600),
  neuronasPorSegundo: 1 / 20,         // cada célula madre produce 1 neurona cada 20 s (diseño)
  viajeMs: 60 * 1000,                 // tiempo medio de viaje de una neurona excitadora (diseño)
  // Las neuronas de GABA nacen en otra zona y viajan más lejos y por más tiempo (ciencia: TI-0305); el ×3 es diseño.
  viajeGabaMs: 3 * 60 * 1000,
  // Cada compra suma células madre: 1, o el 2 % de las que ya hay si es más (diseño).
  porCompraFraccion: 0.02,
  // Junto con cada neurona llega su célula de glía: 1 por neurona (ciencia: TI-0203); el mecanismo es diseño.
  gliaPorNeurona: 1,
  // Cada neurona que llega trae sus vasos: la energía que llega crece con el cerebro (diseño, ETAPA2_DISENO §7).
  coberturaVasos: 1.0,
};

// Zonas, en el orden en que se llenan. Neuronas máximas: TI-0301 (corteza 16 000 y cerebelo 69 000 millones) y
// TI-0300 (86 000 millones en total); el resto, 1000 millones, es la resta.
export const ZONAS = [
  { id: "tronco", max: 1e9 },
  { id: "corteza", max: 16e9 },
  { id: "cerebelo", max: 69e9 },
];
export const NEURONAS_TOTALES = 86e9; // ciencia: TI-0300

// Etapas de la vida (ciencia: TI-0302, TI-0303, TI-0304). Cada una empieza al llegar a esta cantidad de neuronas
// (diseño). La adulta empieza a mitad del cerebelo.
// `nacen`: cuánto producen las células madre en esa etapa. Las neuronas nacen sobre todo en el embrión (ciencia:
// TI-0304); cuánto baja después es diseño.
export const VIDA = [
  { id: "embrion", desde: 0, nacen: 1 },
  { id: "ninez", desde: 1e9, nacen: 0.7 },
  { id: "adolescencia", desde: 17e9, nacen: 0.7 },
  { id: "adulto", desde: 17e9 + 69e9 / 2, nacen: 0.5 },
];

// Etapa 2b (ETAPA2_DISENO.md §5b). Las mejoras multiplican lo que vale cada potencial de acción.
export const SINAPSIS = {
  // Probabilidad de que una vesícula lista se suelte: mediana 8 %; con más calcio, mediana 79 %. Vesículas listas:
  // unas 3, entre 2 y 4 (ciencia: TI-0103).
  pBase: 0.08,
  pMax: 0.79,
  vesiculasBase: 3,
  vesiculasMax: 4,
  pasoCalcio: 0.10,          // cada compra de calcio cubre el 10 % de lo que falta hasta pMax (diseño)
  pasoVesicula: 0.25,        // cada compra suma un cuarto de vesícula (diseño)
};
export const MIELINA = {
  // Hasta unas 100 veces más velocidad (ciencia: TI-0007); en producción se lleva a ×3 como máximo (diseño).
  produccionMax: 3,
  paso: 0.05,                // cada oligodendrocito cubre el 5 % de lo que falta (diseño; uno envuelve varios axones, TI-0205)
  // Tope de mielina por etapa de la vida: crece rápido al principio y llega al máximo en la adultez (ciencia: TI-0303;
  // las cifras son diseño).
  topePorEtapa: [0, 0.5, 0.9, 1],
};
export const REFUERZO = {
  max: 2,                    // lo que se usa junto se refuerza (ciencia: TI-0105); ×2 es diseño
  mitadMs: 24 * 3600 * 1000, // tiempo de juego para recorrer la mitad del camino (diseño)
  perdidaCrisis: 0.5,        // una convulsión borra la mitad del refuerzo ganado (diseño)
};
export const PODA = {
  // En la infancia hay de 2 a 3 veces más sinapsis que en el adulto (ciencia: TI-0302); se usa 2,5.
  sobraMax: 2.5,
  subidaMitadMs: 6 * 3600 * 1000,  // tiempo para recorrer la mitad de la subida al entrar a la niñez (diseño)
  // Parte del gasto de señalizar que es sináptico: 50 % receptores + 5 % soltar + 4 % reciclar (ciencia: TI-0201).
  parteSinaptica: 0.59,
  paso: 0.15,                // cada compra de microglía poda el 15 % de lo que sobra (ciencia de la poda: TI-0206; paso diseño)
  etapaDesde: 2,             // la poda empieza en la pubertad (ciencia: TI-0302): se abre en la adolescencia
};

// Etapa 2c (ETAPA2_DISENO.md §5c).
export const GLUTAMATO = {
  // El astrocito recoge el glutamato soltado; si no se limpia a tiempo, mata a la neurona (ciencia: TI-0102).
  // Ritmo de limpieza por neurona con glía completa, en disparos por segundo (diseño: menor que el máximo de 0,338).
  limpiezaInicial: 0.2,
  llenadoMs: 2 * 60 * 1000,  // con el doble de disparos que limpieza, g pasa de 0 a 1 en este tiempo (diseño)
  perdidaProduccion: 0.5,    // con g = 1 la producción baja a la mitad (diseño)
  muertePorMinuto: 0.005,    // con g = 1 mueren las neuronas que aceleran a este ritmo (excitotoxicidad, TI-0102; ritmo diseño)
  pasoAstrocito: 1.15,       // cada compra «astrocito» limpia un 15 % más (diseño)
};
export const SANGRE = {
  // El flujo sube 1 a 2 s después, llega al máximo cerca de 4 a 6 s y vuelve de a poco (ciencia: TI-0207).
  // Se imita con dos esperas seguidas de 1 s cada una, en la escala del juego (diseño).
  esperaMs: 1 * ESCALA_TIEMPO * 1000,
  extraMax: 0.5,             // la sangre extra cubre hasta +50 % de la energía que llega (diseño)
};
// Mecánica 31: corte de sangre. Sin oxígeno ni glucosa el tejido no sostiene su actividad eléctrica, y si se corta la
// sangre de una zona se pierden funciones de esa zona (ciencia: TI-0202). En el juego, una zona con neuronas deja de
// producir unos minutos y vuelve. Que sea raro, cuándo empieza, cuánto dura y que vuelva entera es diseño: no se
// enseña cómo se recupera una persona de un accidente cerebrovascular (la ficha no lo respalda).
export const CORTE = {
  desdeEtapa: 1,                  // desde la niñez, cuando ya hay más de una zona (diseño)
  esperaMediaMs: 3 * 60 * 60 * 1000,   // uno cada 3 h de juego en promedio (diseño)
  esperaMinimaMs: 45 * 60 * 1000,      // nunca dos seguidos en menos de 45 min (diseño)
  duracionMs: 2 * 60 * 1000,      // la zona vuelve a producir a los 2 min (diseño)
};
export const MITOCONDRIA = {
  // Viajan por el axón a cerca de 0,4 µm/s (ciencia: TI-0208); distancia de 1 mm (diseño): 1000 / 0,4 = 2500 s.
  viajeMs: (1000 / 0.4) * 1000,
  ahorroMax: 0.3,            // el costo de cada disparo baja hasta 30 % (diseño)
  paso: 0.10,                // cada grupo que llega cubre el 10 % de lo que falta (diseño)
  etapaDesde: 3,             // se abre en la adultez (diseño, ETAPA2_DISENO §4)
};
// Papel general de cada mensajero (ciencia: TI-0109, en términos amplios). Efectos y niveles: diseño.
export const MENSAJEROS = {
  acetilcolina: { niveles: 2, refuerzoExtra: 0.5 },     // memoria: el refuerzo máximo sube
  noradrenalina: { niveles: 3, produccion: 1.25 },      // alerta: más producción
  serotonina: { niveles: 2, presionMenos: 0.25 },       // regula el ánimo: la presión sube más lento
  endorfina: { niveles: 2, crisisMenos: 0.30 },         // menos tensión: la convulsión dura menos
  etapaDesde: 3,
};

// Etapa 3: dormir (ETAPA3_DISENO.md).
export const SUENO = {
  horaMs: 10 * 60 * 1000,      // 1 hora del cerebro = 10 min reales: reloj propio (decisión de Jorge 15-12; cifra diseño)
  vigiliaHoras: 16,            // horas despierto hasta cansancio 1: un tercio de la vida se duerme (ciencia: TI-0406)
  cansancioMax: 2,             // deuda de sueño (ciencia: TI-0406, TI-0407); el tope es diseño
  frenoCansancio: 0.5,         // la adenosina frena el glutamato (ciencia: TI-0402); −50 % con cansancio 1 es diseño
  frenoDeuda: 0.25,            // −25 % más de cansancio 1 a 2, piso 25 % (diseño)
  minimoParaDormir: 0.5,       // diseño
  horasPorCansancio: 8,        // 8 h de sueño por punto de cansancio; con deuda se duerme más: rebote (ciencia: TI-0400, TI-0406)
  cicloHoras: 1.5,             // ciclo de sueño (diseño)
  parteProfundo: 0.75,         // primero sueño profundo, después REM (ciencia: TI-0400); la parte es diseño
  refuerzoQueQueda: 0.2,       // el sueño baja la fuerza de las sinapsis: hipótesis SHY (ciencia: TI-0403); 20 % es diseño
};
export const MEMORIA = {
  // Recuerdos de cada sueño = porSueno × log10(1 + potenciales ganados despierto) (ciencia: TI-0405; fórmula diseño).
  porSueno: 1,
  // Tres ramas permanentes (ciencia: TI-0404); efectos y precios son diseño.
  hechos: { base: 3, crece: 1.6, produccion: 1.15 },
  habilidades: { base: 3, crece: 1.6, precios: 0.9 },
  emociones: { base: 3, crece: 1.6, recuerdos: 1.25 },
};

// Etapa 4 (ETAPA4_DISENO.md §1): velocidad de cada neurona de glutamato comprada.
export const CAMPEONAS = {
  sigma: Math.log(10000) / 6,  // ciencia: TI-0006 (4 órdenes de magnitud, reparto lognormal); ±3σ = 4 órdenes es diseño
  avisoVecesMediana: 10,       // diseño: desde cuántas veces la mediana se anuncia «campeona»
};

// Etapa 4 (ETAPA4_DISENO.md §2): premios sorpresa gratis. La regla de la sorpresa es ciencia (TI-0107); las cifras son diseño.
export const SORPRESAS = {
  desdeNeuronas: 100,          // diseño
  esperaMediaMs: 5 * 60 * 1000, // diseño
  esperaMinimaMs: 60 * 1000,    // diseño
  segundos: [30, 60, 120, 300, 900],       // diseño: premios variados (TI-0507)
  probabilidad: [0.4, 0.3, 0.17, 0.1, 0.03], // diseño
  esperadoInicial: 60,         // diseño
  aprendeEsperado: 0.3,        // diseño
  dopaminaPorSorpresa: 0.1,    // diseño (efecto sobre el refuerzo: TI-0105)
  dopaminaTope: 0.3,           // diseño
};

export const AUSENCIA = {
  // El cerebro produce con la app cerrada (ciencia: TI-0505), con un tope de horas (diseño).
  topeMs: 8 * 60 * 60 * 1000,
};

// Etapa 7 (ETAPA7_DISENO.md). Anuncio con premio que el jugador elige ver (regla: TI-0503); cifras de diseño.
export const ANUNCIO = {
  premioSegundos: 600,         // diseño: el premio vale 10 minutos de la producción actual
  premioMinimo: 50,            // diseño
  esperaMs: 20 * 60 * 1000,    // diseño: tiempo entre un anuncio y el siguiente
};

// Etapa 7, mecánica 30: premio por volver, sin castigo por faltar (ciencia de diseño de juegos idle: TI-0505).
export const VOLVER = {
  minutos: [5, 10, 15, 20, 30], // diseño: según los días seguidos; el último se repite
  premioMinimo: 20,             // diseño
};

export const MOTOR = {
  pasoMs: 100,          // paso fijo del cálculo (diseño)
  guardarCadaMs: 5000,  // cada cuánto se guarda en el teléfono (diseño)
  nubeCadaMs: 5 * 60 * 1000,   // cada cuánto se sube la partida a Google Play Games, además de al salir (diseño)
  versionGuardado: 9,
};
