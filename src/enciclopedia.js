// Enciclopedia del cerebro (etapa 6): un dato real por ficha científica, en español e inglés, que se desbloquea al
// jugar. Cálculo puro, sin pantalla. Cada cifra del texto debe estar en su ficha (../ciencia/TI-XXXX/FICHA.md):
// lo revisa `node tools/enciclopedia.mjs`. Textos propios: no se copia texto de las fuentes (algunas son NC).
// Sin promesas de salud ni de mejorar la memoria.
import { neuronas, etapaVida, zonaActual, cerebroCompleto, medianaVelocidad, MENSAJES, RAMAS } from "./sim.js";
import { SUENO, CAMPEONAS } from "./datos.js";

// abre: una sola condición { clave: valor }. Ver `cumple`.
export const ENTRADAS = [
  // A · La neurona y su señal
  { id: "TI-0001", tema: "A", abre: { inicio: 1 },
    es: ["Neurona en reposo", "Una neurona quieta no está apagada: su interior está unos 70 milivoltios más negativo que el exterior (−70 mV). Lo mantienen las fugas de iones y una bomba que trabaja sin parar."],
    en: ["Resting neuron", "A quiet neuron is not switched off: its inside is about 70 millivolts more negative than the outside (−70 mV). Ion leaks and a pump that never stops keep it that way."] },
  { id: "TI-0002", tema: "A", abre: { impulsos: 10 },
    es: ["Todo o nada", "Si la neurona sube hasta el umbral, cerca de −55 mV, dispara un potencial de acción que llega a +30 mV. Si no llega al umbral, no pasa nada. El impulso siempre tiene el mismo tamaño: un estímulo más fuerte no lo agranda."],
    en: ["All or nothing", "If the neuron rises to the threshold, about −55 mV, it fires an action potential that peaks at +30 mV. Below the threshold, nothing happens. The spike is always the same size: a stronger stimulus does not make it bigger."] },
  { id: "TI-0003", tema: "A", abre: { compra: "recarga" },
    es: ["Un descanso obligado", "Cada impulso dura cerca de 2 milisegundos. Después la neurona necesita un descanso (el período refractario) antes de volver a disparar. Por eso hay un techo: las neuronas más rápidas de la corteza humana sostienen unos 338 impulsos por segundo."],
    en: ["A forced rest", "Each spike lasts about 2 milliseconds. Then the neuron needs a rest (the refractory period) before it can fire again. That sets a ceiling: the fastest neurons of the human cortex sustain about 338 spikes per second."] },
  { id: "TI-0004", tema: "A", abre: { impulsos: 100 },
    es: ["La bomba de sodio y potasio", "Por cada molécula de ATP (la moneda de energía de la célula) que gasta, la bomba saca 3 iones de sodio y mete 2 de potasio. Así repone lo que entró en cada impulso."],
    en: ["The sodium-potassium pump", "For each ATP molecule (the cell's energy currency) it spends, the pump pushes 3 sodium ions out and brings 2 potassium ions in. That restores what came in during each spike."] },
  { id: "TI-0005", tema: "A", abre: { impulsos: 1000 },
    es: ["Cada impulso cuesta", "Un solo impulso de una neurona piramidal de la corteza gasta como mínimo unos 80 millones de moléculas de ATP. Por eso en el juego cada disparo gasta energía."],
    en: ["Every spike has a cost", "A single spike of a pyramidal neuron in the cortex uses at least about 80 million ATP molecules. That is why every shot costs energy in the game."] },
  { id: "TI-0006", tema: "A", abre: { campeona: 1 },
    es: ["Neuronas campeonas", "Las neuronas de la corteza no disparan igual: la mayoría dispara muy lento y unas pocas disparan rápido. Entre la más lenta y la más rápida puede haber una diferencia de 10 000 veces."],
    en: ["Champion neurons", "Cortical neurons do not fire alike: most fire very slowly and a few fire fast. The slowest and the fastest can differ by 10 000 times."] },
  { id: "TI-0007", tema: "A", abre: { compra: "oligodendrocito" },
    es: ["Mielina, la autopista", "Sin mielina, un axón conduce a menos de 1 metro por segundo. Con mielina, algunos axones del mono llegan a 94 metros por segundo: hasta unas 100 veces más rápido."],
    en: ["Myelin, the highway", "Without myelin, an axon conducts at less than 1 metre per second. With myelin, some monkey axons reach 94 metres per second: up to about 100 times faster."] },
  { id: "TI-0008", tema: "A", abre: { compra: "inhibidora" },
    es: ["Pocas, pero necesarias", "En la corteza de los roedores, las neuronas que frenan (de GABA) son cerca del 15 al 20 % del total. Son pocas, pero mantienen el equilibrio entre acelerar y frenar."],
    en: ["Few, but needed", "In the rodent cortex, the braking neurons (GABA neurons) are about 15 to 20 % of the total. They are few, but they keep the balance between speeding up and slowing down."] },
  { id: "TI-0009", tema: "A", abre: { impulsos: 100000 },
    es: ["Las ecuaciones del calamar", "En 1952, Hodgkin y Huxley explicaron con ecuaciones cómo nace el impulso, midiendo el axón gigante del calamar. Los modelos detallados de neuronas que se usan hoy parten de ese trabajo."],
    en: ["The squid equations", "In 1952, Hodgkin and Huxley explained with equations how a spike is born, measuring the giant axon of the squid. Today's detailed neuron models build on that work."] },
  { id: "TI-0010", tema: "A", abre: { vida: 2 },
    es: ["No todas a la vez", "Cada impulso cuesta tanto que quizás menos del 1 % de las neuronas de la corteza humana puede estar muy activa al mismo tiempo. El cerebro reparte su energía entre zonas según la tarea."],
    en: ["Not all at once", "Each spike is so costly that perhaps less than 1 % of the neurons of the human cortex can be very active at the same time. The brain shares its energy between areas according to the task."] },

  // B · La sinapsis y los mensajeros
  { id: "TI-0100", tema: "B", abre: { compra: "vesicula" },
    es: ["La sinapsis", "Cuando el impulso llega al final del axón, entra calcio y unas bolsitas (vesículas) sueltan el mensajero químico en una ranura muy pequeña. El mensajero cruza, se pega a la neurona de al lado y después se recicla."],
    en: ["The synapse", "When the spike reaches the end of the axon, calcium flows in and tiny bags (vesicles) release the chemical messenger into a very small gap. The messenger crosses, binds to the next neuron and is later recycled."] },
  { id: "TI-0101", tema: "B", abre: { compra: "excitadora" },
    es: ["Glutamato acelera, GABA frena", "El glutamato es el principal mensajero que acelera y el GABA el principal que frena. Cerca del 80 % de las sinapsis de la corteza son de neuronas de glutamato."],
    en: ["Glutamate speeds up, GABA brakes", "Glutamate is the main messenger that speeds things up and GABA the main one that brakes. About 80 % of the synapses of the cortex come from glutamate neurons."] },
  { id: "TI-0102", tema: "B", abre: { glutamato: 0.05 },
    es: ["Demasiado glutamato", "Los astrocitos recogen el glutamato que sobra. Si se suelta demasiado o no se limpia a tiempo, la neurona que lo recibe se sobreexcita y muere. Eso se llama excitotoxicidad."],
    en: ["Too much glutamate", "Astrocytes collect leftover glutamate. If too much is released or it is not cleared in time, the receiving neuron is overexcited and dies. This is called excitotoxicity."] },
  { id: "TI-0103", tema: "B", abre: { compra: "calcio" },
    es: ["Una sinapsis que a veces falla", "Muchas veces llega un impulso y la sinapsis no suelta nada. Cada vesícula lista tiene, en la mediana, un 8 % de probabilidad de soltarse, y cada sinapsis tiene unas 3 listas. Con más calcio la probabilidad sube."],
    en: ["A synapse that sometimes fails", "Often a spike arrives and the synapse releases nothing. Each ready vesicle has a median 8 % chance of being released, and each synapse has about 3 ready. With more calcium the chance goes up."] },
  { id: "TI-0104", tema: "B", abre: { impulsos: 10000 },
    es: ["Un pequeño retraso", "Entre el impulso de una neurona y la respuesta de la neurona conectada pasan cerca de 1 a 5 milisegundos, y ese tiempo es estable."],
    en: ["A small delay", "Between the spike of one neuron and the response of the connected neuron, about 1 to 5 milliseconds go by, and that time is stable."] },
  { id: "TI-0105", tema: "B", abre: { refuerzo: 1.05 },
    es: ["Lo que se usa, se refuerza", "Las neuronas que disparan juntas se conectan juntas (regla de Hebb). Una conexión muy usada agrega receptores y responde más a la misma señal. Esto se llama potenciación a largo plazo."],
    en: ["What is used gets stronger", "Neurons that fire together wire together (Hebb's rule). A heavily used connection adds receptors and responds more to the same signal. This is called long-term potentiation."] },
  { id: "TI-0106", tema: "B", abre: { suenos: 2 },
    es: ["Lo que no se usa, se debilita", "Cuando una conexión se usa poco, la neurona que recibe retira receptores y la conexión se debilita. Debilitar lo que no sirve es tan importante para aprender como reforzar lo que sí."],
    en: ["What is not used gets weaker", "When a connection is rarely used, the receiving neuron removes receptors and the connection weakens. Weakening what is not needed matters as much for learning as strengthening what is."] },
  { id: "TI-0107", tema: "B", abre: { regalos: 1 },
    es: ["La dopamina y la sorpresa", "La mayoría de las neuronas de dopamina no marcan el premio en sí, sino la sorpresa: se activan si llega más de lo esperado, no cambian si llega justo lo esperado y bajan si llega menos."],
    en: ["Dopamine and surprise", "Most dopamine neurons do not signal the reward itself, but the surprise: they fire if more than expected arrives, stay the same if exactly the expected arrives, and drop if less arrives."] },
  { id: "TI-0108", tema: "B", abre: { crisis: 1 },
    es: ["Sin freno", "Si se bloquea el receptor del GABA, aparecen convulsiones. Lo que refuerza el GABA las frena. Por eso en el juego hacen falta neuronas que frenan."],
    en: ["No brakes", "If the GABA receptor is blocked, seizures appear. Whatever strengthens GABA stops them. That is why the game needs braking neurons."] },
  { id: "TI-0109", tema: "B", abre: { mensaje: 1 },
    es: ["Otros mensajeros", "Además del glutamato y el GABA hay mensajeros con papeles generales: la acetilcolina (músculos y memoria), la noradrenalina (alerta), la serotonina (ánimo y sueño), la dopamina (aprendizaje) y la beta-endorfina (dolor y placer)."],
    en: ["Other messengers", "Besides glutamate and GABA there are messengers with broad roles: acetylcholine (muscles and memory), noradrenaline (alertness), serotonin (mood and sleep), dopamine (learning) and beta-endorphin (pain and pleasure)."] },

  // C · La glía y la energía
  { id: "TI-0200", tema: "C", abre: { neuronas: 1e6 },
    es: ["Un órgano gastador", "El cerebro humano es el 2 % del peso del cuerpo, pero usa el 20 % de toda su energía. La saca sobre todo de quemar glucosa."],
    en: ["A hungry organ", "The human brain is 2 % of body weight, but it uses 20 % of all the body's energy. It gets it mostly by burning glucose."] },
  { id: "TI-0201", tema: "C", abre: { sinEnergia: 1 },
    es: ["¿En qué se gasta la energía?", "En la corteza, de la energía que se usa para señalizar, el 50 % va a los receptores de glutamato de la neurona que recibe, el 21 % a los impulsos y el 20 % a mantener el reposo."],
    en: ["Where does the energy go?", "In the cortex, of the energy used for signalling, 50 % goes to the glutamate receptors of the receiving neuron, 21 % to spikes and 20 % to keeping the resting state."] },
  { id: "TI-0202", tema: "C", abre: { compra: "glucosa" },
    es: ["Glucosa y oxígeno", "El cerebro depende de la glucosa y necesita oxígeno sin cortes. Si se corta la sangre de una zona, se pierden funciones precisas de esa zona."],
    en: ["Glucose and oxygen", "The brain depends on glucose and needs oxygen without interruption. If blood to an area is cut off, specific functions of that area are lost."] },
  { id: "TI-0203", tema: "C", abre: { compra: "glia" },
    es: ["Una glía por neurona", "En el cerebro humano hay cerca de 1 célula de glía por cada neurona. Durante medio siglo se repitió que había 10 por neurona, pero era un error."],
    en: ["One glial cell per neuron", "The human brain has about 1 glial cell for each neuron. For half a century people repeated that there were 10 per neuron, but that was wrong."] },
  { id: "TI-0204", tema: "C", abre: { compra: "astrocito" },
    es: ["El astrocito", "El astrocito recoge el glutamato que soltó la neurona y gasta glucosa para hacerlo. La idea clásica dice que además le pasa lactato a la neurona como combustible rápido; hoy eso se debate."],
    en: ["The astrocyte", "The astrocyte collects the glutamate released by the neuron and burns glucose to do it. The classic idea says it also passes lactate to the neuron as quick fuel; today this is debated."] },
  { id: "TI-0205", tema: "C", abre: { compra: "oligodendrocito" },
    es: ["El oligodendrocito", "En el cerebro y la médula, la mielina la pone una glía llamada oligodendrocito. Una sola de estas células envuelve varios tramos de axón."],
    en: ["The oligodendrocyte", "In the brain and spinal cord, myelin is made by a glial cell called the oligodendrocyte. A single one of these cells wraps several stretches of axon."] },
  { id: "TI-0206", tema: "C", abre: { compra: "microglia" },
    es: ["La microglía poda", "La microglía es la glía de defensa. Se come las sinapsis débiles o que sobran, que llevan una marca de «cómeme». Las sinapsis activas llevan una marca de «no me comas»."],
    en: ["Microglia prune", "Microglia are the brain's defence glia. They eat weak or extra synapses, which carry an \"eat me\" tag. Active synapses carry a \"don't eat me\" tag."] },
  { id: "TI-0207", tema: "C", abre: { vasos: 1 },
    es: ["La sangre llega tarde", "Cuando una zona trabaja, sus vasos se abren y llega más sangre. Pero llega tarde: el flujo empieza a subir 1 a 2 segundos después del estímulo, mientras que un impulso dura milisegundos."],
    en: ["Blood arrives late", "When an area works, its vessels widen and more blood arrives. But it arrives late: blood flow starts rising 1 to 2 seconds after the stimulus, while a spike lasts milliseconds."] },
  { id: "TI-0208", tema: "C", abre: { compra: "mitocondria" },
    es: ["Las centrales de energía", "Las mitocondrias fabrican energía y viajan por rieles dentro del axón hasta donde hace falta. Son lentas: van a cerca de 0,4 micrómetros por segundo."],
    en: ["The power plants", "Mitochondria make energy and travel on tracks inside the axon to where it is needed. They are slow: about 0.4 micrometres per second."] },

  // D · Cómo se forma el cerebro
  { id: "TI-0300", tema: "D", abre: { vida: 3 },
    es: ["86 000 millones", "El cerebro humano adulto tiene cerca de 86 000 millones de neuronas. La cifra que se repetía antes, 100 000 millones, no se sostiene."],
    en: ["86 billion", "The adult human brain has about 86 billion neurons. The figure repeated before, 100 billion, does not hold up."] },
  { id: "TI-0301", tema: "D", abre: { zona: 1 },
    es: ["La corteza y el cerebelo", "La corteza es el 82 % del peso del cerebro, pero tiene solo el 19 % de las neuronas: unos 16 000 millones. El cerebelo, mucho más liviano, tiene unos 69 000 millones."],
    en: ["Cortex and cerebellum", "The cortex is 82 % of the brain's weight, but has only 19 % of its neurons: about 16 billion. The much lighter cerebellum has about 69 billion."] },
  { id: "TI-0302", tema: "D", abre: { vida: 2 },
    es: ["Sobran sinapsis", "El cerebro hace al principio más sinapsis de las que va a conservar. En la infancia, la parte de adelante de la corteza tiene de 2 a 3 veces más puntos de sinapsis que en el adulto, y se siguen eliminando pasados los 20 años."],
    en: ["Too many synapses", "At first the brain makes more synapses than it will keep. In childhood, the front of the cortex has 2 to 3 times more synapse sites than in adults, and they keep being removed after age 20."] },
  { id: "TI-0303", tema: "D", abre: { mielina: 0.5 },
    es: ["La mielina crece por años", "La sustancia blanca (los axones con mielina que unen zonas) crece muy rápido en los primeros años y llega a su máximo cerca de los 34 años. Después baja de a poco."],
    en: ["Myelin grows for years", "White matter (the myelinated axons that link areas) grows very fast in the first years and peaks around age 34. Then it slowly declines."] },
  { id: "TI-0304", tema: "D", abre: { compra: "madreExc" },
    es: ["Células madre y viaje", "En el embrión, unas células madre (la glía radial) producen neuronas. Las neuronas nuevas viajan por el andamio de esa glía hasta su lugar en la corteza, y ahí maduran y se conectan."],
    en: ["Stem cells and a journey", "In the embryo, stem cells (radial glia) produce neurons. The new neurons travel along the scaffold of that glia to their place in the cortex, where they mature and connect."] },
  { id: "TI-0305", tema: "D", abre: { compra: "madreInh" },
    es: ["Las que frenan vienen de lejos", "La mayoría de las neuronas que frenan no nace en la corteza: nace en otra zona y viaja hasta ella. En el humano ese viaje sigue hasta los primeros meses después de nacer."],
    en: ["Braking neurons come from afar", "Most braking neurons are not born in the cortex: they are born elsewhere and travel to it. In humans that journey continues into the first months after birth."] },
  { id: "TI-0306", tema: "D", abre: { zona: 2 },
    es: ["Zonas con tareas", "La corteza se divide en lóbulos: el occipital hace la visión, el temporal la audición, el parietal siente el cuerpo y el frontal mueve. La parte de adelante del frontal ayuda a planificar."],
    en: ["Areas with jobs", "The cortex is divided into lobes: the occipital handles vision, the temporal hearing, the parietal body sensations and the frontal movement. The very front of the frontal lobe helps with planning."] },
  { id: "TI-0307", tema: "D", abre: { vida: 3 },
    es: ["¿Neuronas nuevas en el adulto?", "No está resuelto. Un estudio calculó que el hipocampo adulto suma unas 700 neuronas nuevas por día; otro no las encontró en el adulto."],
    en: ["New neurons in adults?", "It is not settled. One study estimated that the adult hippocampus adds about 700 new neurons per day; another did not find them in adults."] },
  { id: "TI-0308", tema: "D", abre: { neuronas: 1e8 },
    es: ["10 000 sinapsis", "Una neurona piramidal de la corteza tiene unas 10 000 sinapsis de salida. Un milímetro cúbico de corteza, del tamaño de un grano de sal, guarda cerca de 3 kilómetros de axones."],
    en: ["10 000 synapses", "A pyramidal neuron of the cortex has about 10 000 output synapses. One cubic millimetre of cortex, the size of a grain of salt, holds about 3 kilometres of axons."] },

  // E · El sueño y la memoria
  { id: "TI-0400", tema: "E", abre: { suenos: 1 },
    es: ["Las fases del sueño", "El sueño tiene dos tipos: el no REM, con 3 etapas que van de liviano a profundo, y el REM, con ondas parecidas a las de despierto y los músculos quietos."],
    en: ["Sleep stages", "Sleep comes in two kinds: non-REM, with 3 stages going from light to deep, and REM, with waves similar to waking and the muscles still."] },
  { id: "TI-0401", tema: "E", abre: { suenos: 5 },
    es: ["¿Se limpia el cerebro al dormir?", "Un estudio en ratones midió que al dormir el espacio entre las células crece un 60 % y los desechos salen más rápido. Otro estudio en ratones midió lo contrario. Todavía se discute."],
    en: ["Does the brain clean itself in sleep?", "A mouse study measured that during sleep the space between cells grows by 60 % and waste leaves faster. Another mouse study measured the opposite. It is still debated."] },
  { id: "TI-0402", tema: "E", abre: { cansancio: 0.5 },
    es: ["La adenosina", "Mientras más tiempo despierto, más ganas de dormir. La adenosina participa: se forma al gastar energía en las sinapsis y frena la liberación de glutamato."],
    en: ["Adenosine", "The longer you are awake, the sleepier you get. Adenosine takes part: it forms when energy is spent at synapses and it slows the release of glutamate."] },
  { id: "TI-0403", tema: "E", abre: { suenos: 3 },
    es: ["Dormir baja el volumen", "Una hipótesis dice que estar despierto refuerza sinapsis, y que el sueño profundo las baja a un nivel que se pueda sostener. Por eso en el juego dormir recorta el refuerzo."],
    en: ["Sleep turns the volume down", "One hypothesis says that being awake strengthens synapses, and deep sleep brings them back to a level that can be sustained. That is why sleeping trims the boost in the game."] },
  { id: "TI-0404", tema: "E", abre: { recuerdos: 1 },
    es: ["El hipocampo", "El hipocampo guarda hechos y vivencias, y ayuda a pasarlos a la memoria de largo plazo. Un paciente al que le quitaron los dos hipocampos ya no pudo formar recuerdos nuevos."],
    en: ["The hippocampus", "The hippocampus stores facts and experiences, and helps move them into long-term memory. A patient who had both hippocampi removed could no longer form new memories."] },
  { id: "TI-0405", tema: "E", abre: { suenos: 2 },
    es: ["El repaso nocturno", "Se piensa que al dormir el cerebro repasa lo vivido: los recuerdos viajan entre el hipocampo y la corteza y pasan de frágiles a duraderos. Ocurre en el sueño no REM."],
    en: ["Night-time replay", "It is thought that during sleep the brain replays the day: memories travel between the hippocampus and the cortex and go from fragile to lasting. It happens in non-REM sleep."] },
  { id: "TI-0406", tema: "E", abre: { cansancio: 1 },
    es: ["Si falta el sueño", "Pasamos cerca de un tercio de la vida durmiendo. Si falta sueño, bajan la atención y la memoria, y después el cuerpo duerme más para recuperar."],
    en: ["When sleep is missing", "We spend about a third of our lives asleep. Without enough sleep, attention and memory drop, and afterwards the body sleeps longer to catch up."] },
  { id: "TI-0407", tema: "E", abre: { reloj: 1 },
    es: ["El reloj del cerebro", "El cerebro tiene un reloj de unas 24 horas en el hipotálamo. Los ojos le avisan cuánta luz hay, y la oscuridad hace soltar melatonina."],
    en: ["The brain's clock", "The brain has a clock of about 24 hours in the hypothalamus. The eyes tell it how much light there is, and darkness triggers the release of melatonin."] },
];

export const TEMAS = ["A", "B", "C", "D", "E"];

// ¿El estado cumple la condición de desbloqueo?
export function cumple(e, abre) {
  const [clave, v] = Object.entries(abre)[0];
  switch (clave) {
    case "inicio": return true;
    case "compra": return (e.comprados[v] || 0) > 0;
    case "mensaje": return MENSAJES.some((m) => e.comprados[m] > 0);
    case "impulsos": return e.impulsosTotales >= v;
    case "neuronas": return neuronas(e) >= v;
    case "vida": return etapaVida(e) >= v;
    case "zona": return cerebroCompleto(e) || zonaActual(e).i >= v;
    case "suenos": return e.suenos >= v;
    case "crisis": return e.crisisTotales >= v;
    case "glutamato": return e.glutamato >= v || e.muertas > 0;   // glutamato que se acumula o ya mató neuronas
    case "campeona": return e.ultimaVelocidad != null && e.ultimaVelocidad / medianaVelocidad() >= CAMPEONAS.avisoVecesMediana;
    case "regalos": return e.sorpresa.abiertas >= v;
    case "sinEnergia": return e.limitadoPorEnergiaMs > 0;
    case "vasos": return e.vasos >= v;
    case "mielina": return e.mielina >= v;
    case "refuerzo": return e.refuerzo >= v;
    case "recuerdos": return e.recuerdos >= v || RAMAS.some((r) => e.memoria[r] > 0);
    case "cansancio": return e.cansancio >= v * SUENO.cansancioMax;
    case "reloj": return e.reloj;
    default: throw new Error(`condición desconocida: ${clave}`);
  }
}

// Ids que el estado desbloquea y que no están en `vistas` (lista de ids ya desbloqueados), en el orden de ENTRADAS.
export function nuevas(e, vistas) {
  const ya = new Set(vistas);
  return ENTRADAS.filter((x) => !ya.has(x.id) && cumple(e, x.abre)).map((x) => x.id);
}

// Lista guardada de ids desbloqueados; ignora lo que no sea una lista de ids conocidos.
export function leerDesbloqueadas(texto) {
  try {
    const d = JSON.parse(texto);
    const ids = new Set(ENTRADAS.map((x) => x.id));
    return Array.isArray(d) ? [...new Set(d.filter((x) => ids.has(x)))] : [];
  } catch {
    return [];
  }
}

export const entrada = (id) => ENTRADAS.find((x) => x.id === id);
