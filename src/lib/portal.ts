// Lleva un elemento a la cabecera de la lección (junto a la barra de progreso), aunque lo dibuje el ejercicio.
// Así los botones de acción (Empezar, Escuchar) no ocupan alto en la pantalla, que es para la partitura y el teclado.
// El elemento tiene que ser hijo directo de un elemento normal del ejercicio (no el primero ni el último de un
// bloque {#if}/{#each}): Svelte lo sigue controlando y, al salir, se quita de la cabecera.
export const HEADER_ACTIONS_ID = 'lesson-actions';

export function toHeader(node: HTMLElement) {
  const target = document.getElementById(HEADER_ACTIONS_ID);
  if (target) target.appendChild(node);
  return {
    destroy() {
      if (target) node.remove();
    },
  };
}
