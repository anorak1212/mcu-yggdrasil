import type { EmblemKey } from "./frame";

/**
 * Coordenadas del Acto III en el espacio 3D.
 * El árbol vive alrededor del origen: base en y = -3.35 y copa hasta y ≈ 3.2.
 * Los emblemas se anclan a las puntas de las cuatro ramas mayores.
 */
export const EMBLEM_3D: Record<EmblemKey, [number, number, number]> = {
  ff: [-2.9, 1.7, 0.6],
  spiderman: [-1.15, 3.3, 0.8],
  avengers: [1.15, 3.3, 0.8],
  xmen: [2.9, 1.7, 0.6],
};

/** Monolito final de Avengers: Doomsday, a la derecha del árbol. */
export const MONOLITH: [number, number, number] = [5.3, 1.6, 0];

export const CAMERA_LINE = {
  position: [0, 0.2, 12] as [number, number, number],
  target: [0, 0, -1.5] as [number, number, number],
};

export const CAMERA_TREE = {
  position: [0.7, 1.5, 17] as [number, number, number],
  target: [1.0, 1.3, 0] as [number, number, number],
};

/** Desplazamiento de cámara al enfocar una rama: leve y cinematográfico. */
export const FOCUS_OFFSET: [number, number, number] = [0, 0.22, 3.9];
