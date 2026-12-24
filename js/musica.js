/* ==========================================================
   Regalo navideño · Fase 3 · Música de fondo
   - Empieza con el primer toque (los navegadores bloquean el
     audio que suena sin interacción del usuario).
   - Sube el volumen poco a poco y se repite en bucle.
   - El silencio se recuerda entre visitas.
   ========================================================== */

const RUTA_AUDIO = "assets/audio/navidad.mp3";
const CLAVE_SILENCIO = "regalo-navidad:musica-silenciada";
const VOLUMEN_FINAL = 0.35;
const DURACION_SUBIDA_MS = 3000;

const audio = new Audio(RUTA_AUDIO);
audio.loop = true;
audio.preload = "auto";
audio.volume = 0;

const estado = {
  silenciada: leerSilencio(),
  quiereSonar: false,
  boton: null,
};

function leerSilencio() {
  try {
    return localStorage.getItem(CLAVE_SILENCIO) === "1";
  } catch (error) {
    return false;
  }
}

function guardarSilencio() {
  try {
    localStorage.setItem(CLAVE_SILENCIO, estado.silenciada ? "1" : "0");
  } catch (error) {
    console.warn("No se pudo guardar la preferencia de música:", error);
  }
}

function actualizarBoton() {
  const boton = estado.boton;
  if (!boton) return;

  boton.setAttribute("aria-pressed", String(!estado.silenciada));
  boton.setAttribute(
    "aria-label",
    estado.silenciada ? "Activar la música" : "Silenciar la música"
  );
  boton.classList.toggle("is-silenciada", estado.silenciada);
}

function subirVolumen() {
  const inicio = performance.now();

  const paso = (ahora) => {
    const avance = Math.min(1, (ahora - inicio) / DURACION_SUBIDA_MS);
    audio.volume = VOLUMEN_FINAL * avance;
    if (avance < 1) requestAnimationFrame(paso);
  };

  requestAnimationFrame(paso);
}

export async function reproducirMusica() {
  estado.quiereSonar = true;
  audio.muted = estado.silenciada;

  try {
    await audio.play();
    subirVolumen();
  } catch (error) {
    console.warn("La música no pudo empezar:", error);
  }
}

function alternarSilencio() {
  estado.silenciada = !estado.silenciada;
  guardarSilencio();
  audio.muted = estado.silenciada;
  actualizarBoton();

  // Si nunca empezó (por ejemplo, el usuario la activa antes de la portada)
  if (!estado.silenciada && audio.paused) reproducirMusica();
}

export function iniciarMusica() {
  estado.boton = document.querySelector("#btn-musica");
  if (!estado.boton) return;

  // Si falta el archivo de audio, el botón se oculta en lugar de fallar
  audio.addEventListener("error", () => {
    console.warn(`No se encontró el audio en ${RUTA_AUDIO}. Agrégalo en assets/audio/.`);
    estado.boton.hidden = true;
  });

  estado.boton.addEventListener("click", alternarSilencio);

  // Se pausa al salir de la pestaña y se retoma al volver
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      audio.pause();
    } else if (estado.quiereSonar && !estado.silenciada) {
      audio.play().catch(() => {});
    }
  });

  actualizarBoton();
}