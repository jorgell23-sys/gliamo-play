// Sonidos del juego (etapa 5): hechos por código con el sintetizador del navegador (Web Audio), sin archivos de audio.
// Cada sonido es una lista de notas: [frecuencia en Hz, inicio en ms, duración en ms, forma de onda, volumen].
// Todo es diseño (no ciencia): tonos cortos, suaves y que no se repiten solos. El jugador los puede apagar.
// La parte de qué suena y cuándo es cálculo puro (se prueba); la parte que hace sonar usa AudioContext.

export const LIMITE = { volumen: 0.25, duracionMs: 1600 };   // diseño: ningún sonido fuerte ni largo

export const SONIDOS = {
  // compra: dos notas que suben, como una chispa que pasa
  compra: [[660, 0, 70, "square", 0.12], [990, 60, 90, "square", 0.1]],
  // neurona campeona (TI-0006 en el aviso): arpegio corto hacia arriba
  campeona: [[523, 0, 90, "square", 0.12], [659, 80, 90, "square", 0.12], [784, 160, 90, "square", 0.12], [1047, 240, 180, "triangle", 0.14]],
  // regalo abierto (sorpresa gratis): campanita
  regalo: [[1319, 0, 120, "triangle", 0.15], [1760, 90, 220, "triangle", 0.12]],
  // convulsión: zumbido grave y desordenado
  crisis: [[110, 0, 380, "sawtooth", 0.14], [117, 40, 380, "sawtooth", 0.1], [98, 300, 420, "sawtooth", 0.12]],
  // dormir: notas que bajan, suaves
  dormir: [[523, 0, 260, "sine", 0.14], [392, 220, 300, "sine", 0.12], [262, 480, 520, "sine", 0.1]],
  // despertar: notas que suben, suaves
  despertar: [[262, 0, 200, "sine", 0.1], [392, 170, 200, "sine", 0.12], [523, 340, 320, "sine", 0.14]],
  // nueva etapa de la vida: acorde que se abre
  etapa: [[392, 0, 600, "triangle", 0.1], [494, 120, 560, "triangle", 0.1], [587, 240, 520, "triangle", 0.1], [784, 360, 700, "triangle", 0.12]],
  // escena corta: un toque claro para llamar la atención
  escena: [[880, 0, 60, "square", 0.08], [1175, 70, 120, "triangle", 0.1]],
  // corte de sangre (TI-0202): dos notas graves que bajan, como algo que se apaga
  corte: [[330, 0, 220, "triangle", 0.12], [220, 200, 420, "triangle", 0.1]],
};

// Qué sonido corresponde a una compra que salió bien. «campeona» manda sobre «compra».
export function sonidoDeCompra(tipo, { campeona = false } = {}) {
  if (tipo === "dormir" || tipo === "despertar" || tipo === "regalo") return tipo;
  return campeona ? "campeona" : "compra";
}

// Sonidos que dispara el paso del tiempo: comparan lo que había antes con lo que hay ahora.
export function sonidosDeCambio(antes, ahora) {
  const s = [];
  if (!antes.crisis && ahora.crisis) s.push("crisis");
  if (ahora.etapa > antes.etapa) s.push("etapa");
  if (antes.durmiendo && !ahora.durmiendo) s.push("despertar");
  if (!antes.corte && ahora.corte) s.push("corte");
  return s;
}

export const duracionMs = (id) => Math.max(...SONIDOS[id].map(([, ini, dur]) => ini + dur));

export function leerActivo(texto) { return texto !== "0"; }   // por omisión el sonido está encendido

// Reproductor. El AudioContext se crea en el primer sonido: los navegadores solo lo dejan sonar después de un toque.
export function crearSonido({ activo = true } = {}) {
  let ctx = null;
  const registro = [];   // últimos sonidos pedidos, para las pruebas
  function tocar(id) {
    const notas = SONIDOS[id];
    if (!notas) return false;
    registro.push({ id, sono: activo });
    if (registro.length > 12) registro.shift();
    if (!activo) return false;
    try {
      const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Ctx) return false;
      ctx ??= new Ctx();
      if (ctx.state === "suspended") ctx.resume();
      const t0 = ctx.currentTime;
      for (const [hz, ini, dur, onda, vol] of notas) {
        const o = ctx.createOscillator(), g = ctx.createGain(), a = t0 + ini / 1000, b = a + dur / 1000;
        o.type = onda; o.frequency.value = hz;
        g.gain.setValueAtTime(0, a);
        g.gain.linearRampToValueAtTime(Math.min(vol, LIMITE.volumen), a + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, b);   // se apaga sin chasquido
        o.connect(g).connect(ctx.destination);
        o.start(a); o.stop(b + 0.02);
      }
      return true;
    } catch { return false; }
  }
  return {
    tocar,
    get activo() { return activo; },
    alternar() { activo = !activo; return activo; },
    registro: () => registro.slice(),
  };
}
