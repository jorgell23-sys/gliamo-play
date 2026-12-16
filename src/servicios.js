// Etapa 7 (ETAPA7_DISENO.md): adaptador de Google Play Games. El juego no sabe dónde corre.
// - En la app de Android: el complemento propio «PlayGames» (app/, etapa 7b), que envuelve Play Games Services v2.
// - En modo de prueba (?test): un adaptador falso que anota cada llamada, para las capturas y las pruebas.
// - En cualquier otro lugar: nada. Los logros se ven igual dentro del juego.

// Identificadores que da Play Console al crear cada logro y la tabla. Mientras sean null, no se envía nada a Google.
// Se llenan cuando Jorge cree el proyecto de Play Games (ETAPA7_DISENO.md, «Pendiente de Jorge»).
export const ID_PLAY = {
  tabla: null,
  logros: {
    "primer-disparo": null, freno: null, astrocito: null, "diez-mil": null, campeona: null, mielina: null,
    "primer-sueno": null, recuerdo: null, millon: null, ninez: null, corteza: null, adolescencia: null, adulto: null,
  },
};
export const NOMBRE_PARTIDA = "gliamo-partida";

const ninguno = {
  nombre: "ninguno", conectado: false,
  iniciar: async () => false, logro: async () => {}, puntaje: async () => {}, guardar: async () => false,
  leer: async () => null, verLogros: null, verTabla: null,
};

function playGames() {
  const P = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.PlayGames : null;
  if (!P) return null;
  const s = {
    nombre: "playgames", conectado: false,
    // Play Games v2 inicia sesión solo al abrir; si el jugador no quiere, el juego sigue sin Google.
    iniciar: async () => {
      try { s.conectado = !!(await P.signIn())?.conectado; } catch { s.conectado = false; }
      return s.conectado;
    },
    logro: async (id) => { const pid = ID_PLAY.logros[id]; if (s.conectado && pid) await P.unlock({ id: pid }).catch(() => {}); },
    puntaje: async (n) => { if (s.conectado && ID_PLAY.tabla) await P.submitScore({ leaderboardId: ID_PLAY.tabla, score: n }).catch(() => {}); },
    guardar: async (datos, descripcion) => {
      if (!s.conectado) return false;
      try { await P.saveGame({ name: NOMBRE_PARTIDA, data: datos, description: descripcion }); return true; } catch { return false; }
    },
    leer: async () => {
      if (!s.conectado) return null;
      try { return (await P.loadGame({ name: NOMBRE_PARTIDA }))?.data ?? null; } catch { return null; }
    },
    verLogros: () => P.showAchievements().catch(() => {}),
    verTabla: () => (ID_PLAY.tabla ? P.showLeaderboard({ leaderboardId: ID_PLAY.tabla }).catch(() => {}) : undefined),
  };
  return s;
}

// Falso para pruebas: guarda en memoria y anota lo que el juego pidió.
export function falso() {
  const registro = [];
  let nube = null;
  return {
    nombre: "falso", conectado: true, registro,
    iniciar: async () => { registro.push(["iniciar"]); return true; },
    logro: async (id) => { registro.push(["logro", id]); },
    puntaje: async (n) => { registro.push(["puntaje", n]); },
    guardar: async (datos, descripcion) => { registro.push(["guardar", descripcion]); nube = datos; return true; },
    leer: async () => { registro.push(["leer"]); return nube; },
    ponerNube: (datos) => { nube = datos; },
    verLogros: () => registro.push(["verLogros"]),
    verTabla: () => registro.push(["verTabla"]),
  };
}

export function crearServicios({ prueba = false } = {}) {
  return playGames() || (prueba ? falso() : { ...ninguno });
}
