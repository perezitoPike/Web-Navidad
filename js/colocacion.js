/* ==========================================================
   Regalo navideño · Fase 2 · Colocación de recuerdos
   - Arrastrar y soltar con Pointer Events (ratón y táctil).
   - Tocar para colocar: se selecciona una foto en la caja y luego
     se toca el lugar donde va.
   - Las posiciones se guardan en % dentro de localStorage.
   ========================================================== */

const CLAVE_ALMACENAMIENTO = "regalo-navidad:colocaciones:v1";
const UMBRAL_ARRASTRE_PX = 8;

// "area" detecta dónde se suelta; "contenedor" recibe las fotos colocadas
const ZONAS = {
  arbol: { area: "#arbol", contenedor: "#zona-arbol", clase: "foto-colocada--arbol" },
  izq: { area: "#perchero-izq", contenedor: "#perchero-izq", clase: "foto-colocada--perchero" },
  der: { area: "#perchero-der", contenedor: "#perchero-der", clase: "foto-colocada--perchero" },
};

const estado = {
  fotosPorId: new Map(),
  colocaciones: [],
  zonasEl: {},
  caja: null,
  lista: null,
  contador: null,
  abrirModal: () => {},
  arrastre: null,
  ignorarClick: false,
};

/* ---------- Persistencia (localStorage) ---------- */
function cargarColocaciones() {
  try {
    const guardado = localStorage.getItem(CLAVE_ALMACENAMIENTO);
    if (!guardado) return [];

    const datos = JSON.parse(guardado);
    if (!datos || !Array.isArray(datos.colocaciones)) return [];

    const idsUsados = new Set();
    return datos.colocaciones.filter((c) => {
      const valida =
        c &&
        typeof c.id === "string" &&
        estado.fotosPorId.has(c.id) &&
        !idsUsados.has(c.id) &&
        Object.hasOwn(ZONAS, c.zona) &&
        Number.isFinite(c.x) &&
        Number.isFinite(c.y) &&
        c.x >= 0 && c.x <= 100 &&
        c.y >= 0 && c.y <= 100;

      if (valida) idsUsados.add(c.id);
      return valida;
    });
  } catch (error) {
    console.warn("No se pudo leer la decoración guardada:", error);
    return [];
  }
}

function guardarColocaciones() {
  try {
    localStorage.setItem(
      CLAVE_ALMACENAMIENTO,
      JSON.stringify({ version: 1, colocaciones: estado.colocaciones })
    );
  } catch (error) {
    console.warn("No se pudo guardar la decoración:", error);
  }
}

/* ---------- Búsquedas en el DOM ---------- */
function buscarCajaItem(id) {
  return estado.lista.querySelector(`.caja__item[data-id="${CSS.escape(id)}"]`);
}

function buscarFotoColocada(id) {
  return document.querySelector(`.foto-colocada[data-id="${CSS.escape(id)}"]`);
}

function ocultarEnCaja(id, oculta) {
  const boton = buscarCajaItem(id);
  if (!boton) return;

  boton.closest("li").hidden = oculta;

  if (oculta) {
    boton.classList.remove("is-seleccionada");
    boton.setAttribute("aria-pressed", "false");
  }
}

function actualizarContador() {
  estado.contador.textContent = String(estado.fotosPorId.size - estado.colocaciones.length);
}

/* ---------- Coordenadas ---------- */
// Convierte el punto de pantalla en % dentro de la zona (así se ve igual en cualquier tamaño)
function posicionEnZona(nombreZona, clientX, clientY) {
  const rect = estado.zonasEl[nombreZona].area.getBoundingClientRect();
  if (!rect.width || !rect.height) return null; // zona oculta (otra pestaña)

  const limitar = (valor) => Math.min(100, Math.max(0, Number(valor.toFixed(2))));

  return {
    x: limitar(((clientX - rect.left) / rect.width) * 100),
    y: limitar(((clientY - rect.top) / rect.height) * 100),
  };
}

// Devuelve "caja", el nombre de una zona o null
function zonaBajo(clientX, clientY) {
  const dentro = (elemento) => {
    const rect = elemento.getBoundingClientRect();
    return (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    );
  };

  if (dentro(estado.caja)) return "caja";
  return Object.keys(ZONAS).find((nombre) => dentro(estado.zonasEl[nombre].area)) ?? null;
}

/* ---------- Fotos colocadas ---------- */
// Giro estable por id: cada foto siempre queda igual de inclinada
function giroEstable(id) {
  const suma = [...id].reduce((total, letra) => total + letra.charCodeAt(0), 0);
  return (suma % 5) - 2;
}

function crearFotoColocada(colocacion) {
  const foto = estado.fotosPorId.get(colocacion.id);
  const boton = document.createElement("button");

  boton.type = "button";
  boton.className = `foto-colocada ${ZONAS[colocacion.zona].clase}`;
  boton.dataset.id = colocacion.id;
  boton.style.setProperty("--x", `${colocacion.x}%`);
  boton.style.setProperty("--y", `${colocacion.y}%`);
  boton.style.setProperty("--giro", `${giroEstable(colocacion.id)}deg`);
  boton.setAttribute("aria-label", `Ver recuerdo: ${foto.etiqueta ?? foto.id}`);

  const imagen = document.createElement("img");
  imagen.src = foto.src;
  imagen.alt = "";
  imagen.draggable = false;
  boton.append(imagen);

  boton.addEventListener("pointerdown", (evento) => iniciarGesto(evento, "colocada", boton));
  boton.addEventListener("keydown", (evento) => {
    if (evento.key === "Enter" || evento.key === " ") {
      evento.preventDefault();
      estado.abrirModal(foto);
    }
  });

  return boton;
}

function dibujarColocada(colocacion) {
  buscarFotoColocada(colocacion.id)?.remove();
  estado.zonasEl[colocacion.zona].contenedor.append(crearFotoColocada(colocacion));
}

function colocarFoto(id, nombreZona, clientX, clientY) {
  const posicion = posicionEnZona(nombreZona, clientX, clientY);
  if (!posicion) return;

  // Si la foto ya estaba colocada, se reemplaza su posición
  estado.colocaciones = estado.colocaciones.filter((c) => c.id !== id);
  const colocacion = { id, zona: nombreZona, x: posicion.x, y: posicion.y };
  estado.colocaciones.push(colocacion);

  guardarColocaciones();
  dibujarColocada(colocacion);
  ocultarEnCaja(id, true);
  actualizarContador();
}

function quitarFoto(id) {
  estado.colocaciones = estado.colocaciones.filter((c) => c.id !== id);

  guardarColocaciones();
  buscarFotoColocada(id)?.remove();
  ocultarEnCaja(id, false);
  actualizarContador();
}

/* ---------- Gestos: arrastrar o tocar ---------- */
function iniciarGesto(evento, origen, elemento) {
  if (estado.arrastre) return;
  if (evento.pointerType === "mouse" && evento.button !== 0) return;

  estado.arrastre = {
    id: elemento.dataset.id,
    origen,
    elemento,
    pointerId: evento.pointerId,
    inicioX: evento.clientX,
    inicioY: evento.clientY,
    activo: false,
    fantasma: null,
  };

  window.addEventListener("pointermove", moverGesto);
  window.addEventListener("pointerup", terminarGesto);
  window.addEventListener("pointercancel", cancelarGesto);
}

function moverGesto(evento) {
  const arrastre = estado.arrastre;
  if (!arrastre || evento.pointerId !== arrastre.pointerId) return;

  if (!arrastre.activo) {
    const distancia = Math.hypot(
      evento.clientX - arrastre.inicioX,
      evento.clientY - arrastre.inicioY
    );
    // Hasta cierto movimiento se considera un toque, no un arrastre
    if (distancia < UMBRAL_ARRASTRE_PX) return;
    activarArrastre(arrastre);
  }

  arrastre.fantasma.style.left = `${evento.clientX}px`;
  arrastre.fantasma.style.top = `${evento.clientY}px`;
  resaltarDestino(zonaBajo(evento.clientX, evento.clientY));
}

function activarArrastre(arrastre) {
  const fantasma = document.createElement("div");
  fantasma.className = "foto-fantasma";

  const imagen = document.createElement("img");
  imagen.src = estado.fotosPorId.get(arrastre.id).src;
  imagen.alt = "";
  fantasma.append(imagen);

  document.body.append(fantasma);
  document.body.classList.add("arrastrando");
  arrastre.elemento.classList.add("is-origen");

  arrastre.fantasma = fantasma;
  arrastre.activo = true;
}

function resaltarDestino(destino) {
  const posibles = [estado.caja, ...Object.values(estado.zonasEl).map((z) => z.area)];
  posibles.forEach((el) => el.classList.remove("zona-destino"));

  if (!destino) return;
  const objetivo = destino === "caja" ? estado.caja : estado.zonasEl[destino].area;
  objetivo.classList.add("zona-destino");
}

function terminarGesto(evento) {
  const arrastre = estado.arrastre;
  if (!arrastre || evento.pointerId !== arrastre.pointerId) return;

  if (!arrastre.activo) {
    // Fue un toque: en una foto colocada, abre la tarjeta Polaroid
    if (arrastre.origen === "colocada") {
      estado.abrirModal(estado.fotosPorId.get(arrastre.id));
    }
    limpiarGesto();
    return;
  }

  // Evita que el "click" que sigue al arrastre coloque una foto sin querer
  estado.ignorarClick = true;
  window.setTimeout(() => {
    estado.ignorarClick = false;
  }, 300);

  const destino = zonaBajo(evento.clientX, evento.clientY);

  if (arrastre.origen === "caja" && destino && destino !== "caja") {
    colocarFoto(arrastre.id, destino, evento.clientX, evento.clientY);
  } else if (arrastre.origen === "colocada") {
    if (destino === "caja") {
      quitarFoto(arrastre.id);
    } else if (destino) {
      colocarFoto(arrastre.id, destino, evento.clientX, evento.clientY);
    }
    // Si se suelta fuera de todo, la foto se queda donde estaba
  }

  limpiarGesto();
}

function cancelarGesto() {
  limpiarGesto();
}

function limpiarGesto() {
  const arrastre = estado.arrastre;

  window.removeEventListener("pointermove", moverGesto);
  window.removeEventListener("pointerup", terminarGesto);
  window.removeEventListener("pointercancel", cancelarGesto);

  if (arrastre) {
    arrastre.fantasma?.remove();
    arrastre.elemento.classList.remove("is-origen");
  }

  document.body.classList.remove("arrastrando");
  resaltarDestino(null);
  estado.arrastre = null;
}

/* ---------- Tocar para colocar ---------- */
function configurarTocarParaColocar() {
  Object.keys(ZONAS).forEach((nombre) => {
    estado.zonasEl[nombre].area.addEventListener("click", (evento) => {
      if (estado.ignorarClick) return;
      // Tocar una foto ya colocada no debe moverla con la foto seleccionada
      if (evento.target.closest(".foto-colocada")) return;

      const seleccionada = estado.lista.querySelector(".caja__item.is-seleccionada");
      if (!seleccionada) return;

      colocarFoto(seleccionada.dataset.id, nombre, evento.clientX, evento.clientY);
    });
  });
}

/* ---------- Inicio ---------- */
export function iniciarColocacion({ fotos, abrirModal }) {
  estado.fotosPorId = new Map(fotos.map((foto) => [foto.id, foto]));
  estado.abrirModal = abrirModal;
  estado.caja = document.querySelector(".caja");
  estado.lista = document.querySelector("#lista-fotos");
  estado.contador = document.querySelector("#contador");

  Object.entries(ZONAS).forEach(([nombre, configuracion]) => {
    estado.zonasEl[nombre] = {
      area: document.querySelector(configuracion.area),
      contenedor: document.querySelector(configuracion.contenedor),
    };
  });

  // Restaura la decoración guardada
  estado.colocaciones = cargarColocaciones();
  estado.colocaciones.forEach((colocacion) => {
    dibujarColocada(colocacion);
    ocultarEnCaja(colocacion.id, true);
  });
  actualizarContador();

  // Arrastrar desde la caja (delegado: la lista se dibuja una sola vez)
  estado.lista.addEventListener("pointerdown", (evento) => {
    const boton = evento.target.closest(".caja__item");
    if (boton) iniciarGesto(evento, "caja", boton);
  });

  configurarTocarParaColocar();

  // Evita que el navegador arrastre imágenes nativas en lugar de nuestras fotos
  document.addEventListener("dragstart", (evento) => evento.preventDefault());
}