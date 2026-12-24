import { iniciarColocacion } from "./colocacion.js";
import { iniciarNavegacionCaja } from "./caja-navegacion.js";
import { iniciarPortada } from "./portada.js";
import { iniciarMusica } from "./musica.js";

/* ==========================================================
   Regalo navideño · Fase 1 · Lógica base
   ========================================================== */

const CONFIG = Object.freeze({
  rutaDatos: "data/fotos.json",
  duracionAperturaMs: 1000,
  cantidadCopos: 40,
  cantidadMinFotos: 20,
  cantidadMaxFotos: 60,
});

const elementos = {
  nieve: document.querySelector("#nieve"),
  intro: document.querySelector("#intro"),
  btnSobre: document.querySelector("#btn-sobre"),
  escena: document.querySelector("#escena"),
  btnLuces: document.querySelector("#btn-luces"),
  pestanas: document.querySelectorAll(".pestana"),
  vista: document.querySelector("#vista"),
  lista: document.querySelector("#lista-fotos"),
  contador: document.querySelector("#contador"),
  estado: document.querySelector("#estado-carga"),
  modal: document.querySelector("#modal"),
  modalPolaroid: document.querySelector("#modal-polaroid"),
  modalImg: document.querySelector("#modal-img"),
  modalTexto: document.querySelector("#modal-dedicatoria"),
};

/* ---------- Nieve ---------- */
function generarNieve(contenedor, cantidad) {
  const fragmento = document.createDocumentFragment();

  for (let i = 0; i < cantidad; i++) {
    const copo = document.createElement("span");
    copo.className = "copo";
    copo.style.setProperty("--x", `${Math.random() * 100}%`);
    copo.style.setProperty("--tamano", `${3 + Math.random() * 5}px`);
    copo.style.setProperty("--duracion", `${8 + Math.random() * 10}s`);
    // Retraso negativo: los copos ya empiezan repartidos por la pantalla
    copo.style.setProperty("--retraso", `${-Math.random() * 15}s`);
    fragmento.append(copo);
  }

  contenedor.append(fragmento);
}

/* ---------- Intro: sobre ---------- */
function abrirSobre() {
  elementos.btnSobre.classList.add("is-abriendo");
  elementos.btnSobre.disabled = true;

  window.setTimeout(() => {
    elementos.intro.hidden = true;
    elementos.escena.hidden = false;
  }, CONFIG.duracionAperturaMs);
}

/* ---------- Escena: luces y pestañas (celular) ---------- */
function configurarLuces() {
  elementos.btnLuces.addEventListener("click", () => {
    const apagadas = document.body.classList.toggle("luces-apagadas");
    elementos.btnLuces.setAttribute("aria-pressed", String(!apagadas));
  });
}

function actualizarPestanaActiva() {
  const ancho = elementos.vista.clientWidth;
  if (!ancho) return;

  const indice = Math.round(elementos.vista.scrollLeft / ancho);
  const panel = elementos.vista.querySelectorAll(".panel")[indice];
  if (!panel) return;

  elementos.pestanas.forEach((pestana) => {
    const activa = pestana.dataset.vista === panel.dataset.vista;
    pestana.classList.toggle("is-activa", activa);
    if (activa) {
      pestana.setAttribute("aria-current", "true");
    } else {
      pestana.removeAttribute("aria-current");
    }
  });
}

function configurarPestanas() {
  elementos.pestanas.forEach((pestana) => {
    pestana.addEventListener("click", () => {
      const panel = elementos.vista.querySelector(
        `.panel[data-vista="${pestana.dataset.vista}"]`
      );
      if (!panel) return;
      // offsetLeft es relativo a #vista porque tiene position: relative
      elementos.vista.scrollTo({ left: panel.offsetLeft, behavior: "smooth" });
    });
  });

  elementos.vista.addEventListener("scroll", actualizarPestanaActiva, { passive: true });
}

/* ---------- Datos: carga y validación de fotos.json ---------- */
function normalizarFotos(datos) {
  if (!datos || !Array.isArray(datos.fotos)) {
    throw new Error('El archivo no tiene una lista llamada "fotos".');
  }

  const idsUsados = new Set();
  const fotos = datos.fotos.filter((foto) => {
    const valida =
      foto &&
      typeof foto.id === "string" &&
      typeof foto.src === "string" &&
      foto.src.trim() !== "" &&
      !idsUsados.has(foto.id);

    if (valida) idsUsados.add(foto.id);
    return valida;
  });

  const descartadas = datos.fotos.length - fotos.length;
  if (descartadas > 0) {
    console.warn(`Se omitieron ${descartadas} recuerdo(s) con datos incompletos o id repetido.`);
  }

  if (fotos.length < CONFIG.cantidadMinFotos || fotos.length > CONFIG.cantidadMaxFotos) {
    console.warn(
      `Hay ${fotos.length} recuerdos. Lo previsto es entre ${CONFIG.cantidadMinFotos} y ${CONFIG.cantidadMaxFotos}.`
    );
  }

  return fotos;
}

async function cargarFotos() {
  const respuesta = await fetch(CONFIG.rutaDatos, { cache: "no-cache" });
  if (!respuesta.ok) {
    throw new Error(`No se pudo leer ${CONFIG.rutaDatos} (HTTP ${respuesta.status}).`);
  }
  return normalizarFotos(await respuesta.json());
}

/* ---------- Caja de recuerdos ---------- */
function mostrarEstado(texto) {
  elementos.estado.textContent = texto;
  elementos.estado.hidden = false;
}

function ocultarEstado() {
  elementos.estado.textContent = "";
  elementos.estado.hidden = true;
}

function seleccionarFoto(boton) {
  const yaSeleccionada = boton.classList.contains("is-seleccionada");

  elementos.lista.querySelectorAll(".caja__item").forEach((item) => {
    item.classList.remove("is-seleccionada");
    item.setAttribute("aria-pressed", "false");
  });

  if (!yaSeleccionada) {
    boton.classList.add("is-seleccionada");
    boton.setAttribute("aria-pressed", "true");
  }
}

function renderizarCaja(fotos) {
  const fragmento = document.createDocumentFragment();

  fotos.forEach((foto) => {
    const item = document.createElement("li");
    const boton = document.createElement("button");

    boton.type = "button";
    boton.className = "caja__item";
    boton.dataset.id = foto.id;
    boton.setAttribute("aria-label", `Recuerdo: ${foto.etiqueta ?? foto.id}`);
    boton.setAttribute("aria-pressed", "false");

    const imagen = document.createElement("img");
    imagen.src = foto.src;
    imagen.alt = "";
    imagen.loading = "lazy";
    imagen.decoding = "async";
    imagen.addEventListener(
      "error",
      () => boton.classList.add("caja__item--sin-foto"),
      { once: true }
    );

    boton.append(imagen);
    boton.addEventListener("click", () => seleccionarFoto(boton));
    item.append(boton);
    fragmento.append(item);
  });

  elementos.lista.replaceChildren(fragmento);
  elementos.contador.textContent = String(fotos.length);
}

/* ---------- Modal Polaroid ---------- */
// Fase 2 la usará al tocar una foto ya colocada en el árbol o en los percheros
function abrirModal(foto) {
  elementos.modalPolaroid.classList.remove("polaroid--sin-foto");
  elementos.modalImg.src = foto.src;
  elementos.modalImg.alt = foto.etiqueta ?? "";
  elementos.modalTexto.textContent = foto.dedicatoria ?? "";
  elementos.modal.hidden = false;
}

function cerrarModal() {
  elementos.modal.hidden = true;
  elementos.modalImg.removeAttribute("src");
}

function configurarModal() {
  elementos.modalImg.addEventListener("error", () => {
    elementos.modalPolaroid.classList.add("polaroid--sin-foto");
  });

  // Cerrar al tocar fuera de la tarjeta
  elementos.modal.addEventListener("click", (evento) => {
    if (evento.target === elementos.modal) cerrarModal();
  });

  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && !elementos.modal.hidden) cerrarModal();
  });
}

/* ---------- Inicio ---------- */
async function iniciar() {
  generarNieve(elementos.nieve, CONFIG.cantidadCopos);
  iniciarPortada();
  iniciarMusica();

  elementos.btnSobre.addEventListener("click", abrirSobre, { once: true });
  configurarLuces();
  configurarPestanas();
  configurarModal();

  mostrarEstado("Cargando recuerdos…");

  try {
    const fotos = await cargarFotos();

    if (fotos.length === 0) {
      mostrarEstado("Todavía no hay recuerdos. Agrégalos en data/fotos.json.");
      return;
    }

    renderizarCaja(fotos);
    iniciarColocacion({ fotos, abrirModal });
    iniciarNavegacionCaja();
    ocultarEstado();
  } catch (error) {
    console.error("No se pudieron cargar los recuerdos:", error);
    mostrarEstado("No pudimos cargar los recuerdos. Revisa data/fotos.json y recarga la página.");
  }
}

iniciar();