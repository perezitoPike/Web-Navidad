/* ==========================================================
   Regalo navideño · Fase 3 · Generador de enlace
   Construye index.html?para=Nombre y lo copia o lo comparte.
   ========================================================== */

const LIMITE_NOMBRE = 30;

const formulario = document.querySelector("#form-enlace");
const entrada = document.querySelector("#nombre");
const vistaPrevia = document.querySelector("#vista-previa");
const salida = document.querySelector("#enlace-salida");
const btnCopiar = document.querySelector("#btn-copiar");
const btnCompartir = document.querySelector("#btn-compartir");
const aviso = document.querySelector("#aviso-enlace");
const verRegalo = document.querySelector("#ver-regalo");

function limpiarNombre(valor) {
  return valor.replace(/\s+/g, " ").trim().slice(0, LIMITE_NOMBRE);
}

// index.html queda en la misma carpeta que esta página, así funciona en GitHub Pages
function construirEnlace(nombre) {
  const enlace = new URL("index.html", window.location.href);
  enlace.search = "";
  if (nombre) enlace.searchParams.set("para", nombre);
  return enlace.toString();
}

function mostrarAviso(texto) {
  aviso.textContent = texto;
}

function actualizar() {
  const nombre = limpiarNombre(entrada.value);
  const enlace = construirEnlace(nombre);

  vistaPrevia.textContent = nombre || "ti";
  salida.value = enlace;
  verRegalo.href = enlace;
  mostrarAviso("");
}

async function copiarEnlace() {
  try {
    await navigator.clipboard.writeText(salida.value);
    mostrarAviso("Enlace copiado. Ya puedes pegarlo en WhatsApp.");
  } catch (error) {
    // Plan B si el navegador no permite el portapapeles
    salida.select();
    mostrarAviso("Selecciona el enlace y cópialo manualmente.");
  }
}

async function compartirEnlace() {
  try {
    await navigator.share({
      title: "Feliz Navidad, para ti",
      text: "Preparé un regalo con nuestros recuerdos.",
      url: salida.value,
    });
  } catch (error) {
    if (error.name !== "AbortError") {
      mostrarAviso("No se pudo abrir el menú para compartir.");
    }
  }
}

entrada.addEventListener("input", actualizar);
formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  copiarEnlace();
});
btnCopiar.addEventListener("click", copiarEnlace);
btnCompartir.addEventListener("click", compartirEnlace);

// Solo se muestra "Compartir" en dispositivos que lo soportan (sobre todo celulares)
btnCompartir.hidden = !navigator.share;

actualizar();