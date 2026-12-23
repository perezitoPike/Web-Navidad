/* ==========================================================
   Regalo navideño · Fase 3 · Navegación de la caja por tandas
   - Las flechas avanzan una tanda completa de fotos.
   - El tamaño de la tanda se calcula según el ancho disponible,
     así se adapta solo al celular y al escritorio.
   - Las flechas se desactivan en los extremos y se ocultan
     (sin mover el diseño) si todas las fotos caben a la vez.
   ========================================================== */

export function iniciarNavegacionCaja() {
  const carrusel = document.querySelector(".caja__carrusel");
  const lista = document.querySelector("#lista-fotos");
  const btnIzq = document.querySelector("#caja-izq");
  const btnDer = document.querySelector("#caja-der");

  if (!carrusel || !lista || !btnIzq || !btnDer) return;

  // Medidas actuales: ancho de un paso (foto + separación) y fotos por tanda
  const medidas = () => {
    const primera = lista.querySelector("li:not([hidden])");
    if (!primera) return null;

    const separacion = parseFloat(getComputedStyle(lista).columnGap) || 0;
    const paso = primera.offsetWidth + separacion;
    const porTanda = Math.max(1, Math.floor((lista.clientWidth + separacion) / paso));

    return { paso, porTanda };
  };

  const maximoDesplazamiento = () => lista.scrollWidth - lista.clientWidth;

  const actualizarEstado = () => {
    const maximo = maximoDesplazamiento();
    const hayDesplazamiento = maximo > 2;

    carrusel.classList.toggle("caja__carrusel--fijo", !hayDesplazamiento);
    btnIzq.disabled = !hayDesplazamiento || lista.scrollLeft <= 1;
    btnDer.disabled = !hayDesplazamiento || lista.scrollLeft >= maximo - 1;
  };

  const desplazarTanda = (direccion) => {
    const medida = medidas();
    if (!medida) return;

    // Se parte del paso más cercano para que la tanda siempre quede alineada
    const indiceActual = Math.round(lista.scrollLeft / medida.paso);
    const indiceDestino = indiceActual + direccion * medida.porTanda;
    const destino = Math.min(
      Math.max(0, indiceDestino * medida.paso),
      maximoDesplazamiento()
    );

    lista.scrollTo({ left: destino, behavior: "smooth" });
  };

  btnIzq.addEventListener("click", () => desplazarTanda(-1));
  btnDer.addEventListener("click", () => desplazarTanda(1));

  lista.addEventListener("scroll", actualizarEstado, { passive: true });
  window.addEventListener("resize", actualizarEstado);

  // Recalcula cuando cambia el tamaño de la lista o cuando una foto
  // se coloca o se quita (la colocación cambia el atributo "hidden")
  new ResizeObserver(actualizarEstado).observe(lista);
  new MutationObserver(actualizarEstado).observe(lista, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["hidden"],
  });

  actualizarEstado();
}