/* ==========================================================
   Regalo navideño · Fase 3 · Portada personalizada
   - El nombre viene del enlace: index.html?para=Ana
   - Sin nombre en el enlace, la portada dice "Para ti".
   - El primer toque abre la portada y también inicia la música,
     porque los navegadores solo permiten audio tras un toque.
   ========================================================== */

import { reproducirMusica } from "./musica.js";

const LIMITE_NOMBRE = 30;

export function nombreDesdeEnlace() {
  const valor = new URLSearchParams(window.location.search).get("para") ?? "";
  const limpio = valor.replace(/\s+/g, " ").trim().slice(0, LIMITE_NOMBRE);
  return limpio || "ESDENA";
}

export function iniciarPortada() {
  const portada = document.querySelector("#portada");
  const intro = document.querySelector("#intro");
  const boton = document.querySelector("#btn-portada");
  const nombre = document.querySelector("#portada-nombre");

  // Si falta algún elemento, se salta la portada y se muestra el sobre
  if (!portada || !boton || !nombre) {
    if (intro) intro.hidden = false;
    return;
  }

  // textContent evita que un nombre con símbolos se interprete como HTML
  nombre.textContent = nombreDesdeEnlace();

  boton.addEventListener(
    "click",
    () => {
      reproducirMusica();
      portada.hidden = true;
      if (intro) intro.hidden = false;
    },
    { once: true }
  );
}