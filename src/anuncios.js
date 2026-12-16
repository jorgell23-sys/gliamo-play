// Etapa 7 (ETAPA7_DISENO.md): adaptador de anuncios con premio. Basado en el de Kalimol (C:\PROJ\GAME\juego\src\anuncios.js).
// El anuncio solo se muestra cuando el jugador toca el botón (TI-0503). Nunca al abrir, al empezar ni al salir.
// - En la app de Android: AdMob con el formulario oficial de consentimiento de Google (UMP).
// - En modo de prueba (?test) o con ?demoanuncios en el computador: anuncio simulado de 2 segundos.
// - En cualquier otro lugar: sin anuncios (el botón no aparece).
const params = new URLSearchParams(location.search);

// Identificadores de PRUEBA oficiales de Google: no generan dinero. Se reemplazan por los de la cuenta AdMob de Jorge
// (y el de la app en app/android/app/src/main/AndroidManifest.xml) antes de subir a Google Play.
export const ADMOB = {
  recompensado: "ca-app-pub-3940256099942544/5224354917",
  esPrueba: true,
};

const ninguno = { nombre: "ninguno", disponible: () => false, mostrar: async () => false, privacidad: null };

async function crearAdmob() {
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform?.() || !cap.Plugins?.AdMob) return null;
  const AdMob = cap.Plugins.AdMob;
  let cargado = false, opciones = false;
  try {
    // Público de 13 años o más sin pantalla de edad: en Europa la edad de consentimiento digital llega a 16, así que
    // se pide tratar a todos como menores de esa edad (ETAPA7_DISENO.md, «Reglas»).
    const consulta = { tagForUnderAgeOfConsent: true };
    if (ADMOB.esPrueba && params.has("europa")) consulta.debugGeography = 1;
    let info = await AdMob.requestConsentInfo(consulta);
    if (info.isConsentFormAvailable && info.status === "REQUIRED") info = await AdMob.showConsentForm();
    opciones = info.privacyOptionsRequirementStatus === "REQUIRED";
    const privacidad = opciones ? () => AdMob.showPrivacyOptionsForm() : null;
    if (!info.canRequestAds) return { ...ninguno, nombre: "admob-sin-consentimiento", privacidad };
    await AdMob.initialize({
      initializeForTesting: ADMOB.esPrueba,
      tagForChildDirectedTreatment: false,   // el juego no es para niños (13 años o más)
      tagForUnderAgeOfConsent: true,
      maxAdContentRating: "General",         // aptos para todo público
    });
  } catch { return null; }
  // npa: anuncios no personalizados (Google no arma un perfil de intereses del jugador).
  const cargar = () => AdMob.prepareRewardVideoAd({ adId: ADMOB.recompensado, isTesting: ADMOB.esPrueba, npa: true })
    .then(() => { cargado = true; }).catch(() => { cargado = false; });
  cargar();
  return {
    nombre: "admob",
    disponible: () => cargado,
    // true solo si Google confirma que el anuncio se vio hasta el premio.
    mostrar: async () => {
      try { const r = await AdMob.showRewardVideoAd(); return !!r; } catch { return false; } finally { cargado = false; cargar(); }
    },
    privacidad: opciones ? () => AdMob.showPrivacyOptionsForm() : null,
  };
}

function demo() {
  return { nombre: "demo", disponible: () => true, mostrar: () => new Promise((r) => setTimeout(() => r(true), 2000)), privacidad: null };
}

const desarrollo = ["127.0.0.1", "localhost"].includes(location.hostname) && !window.Capacitor?.isNativePlatform?.();

export async function iniciarAnuncios({ prueba = false } = {}) {
  return (await crearAdmob()) || (prueba || (desarrollo && params.has("demoanuncios")) ? demo() : ninguno);
}
