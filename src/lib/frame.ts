/**
 * Geometría compartida por el canvas y la capa DOM del Árbol Yggdrasil.
 * El árbol se dibuja en un espacio virtual de 1000 × 950 y se proyecta con
 * `treeFrame`; los emblemas usan exactamente la misma proyección, de modo que
 * el aura siempre cae sobre la punta de la rama correcta.
 */

export const TREE_W = 1000;
export const TREE_H = 950;

export type EmblemKey = "ff" | "spiderman" | "xmen" | "avengers";

/** Puntas de rama con emblema, en coordenadas virtuales. */
export const TREE_ANCHORS: Record<EmblemKey, { x: number; y: number }> = {
  avengers: { x: 500, y: 150 },
  spiderman: { x: 500, y: 352 },
  ff: { x: 296, y: 470 },
  xmen: { x: 704, y: 470 },
};

export interface Frame {
  scale: number;
  originX: number;
  originY: number;
}

export const isMobile = (w: number) => w < 860;

export function treeFrame(w: number, h: number, mobile = isMobile(w)): Frame {
  const scale = mobile
    ? Math.min((w * 0.96) / TREE_W, (h * 0.62) / TREE_H)
    : Math.min((w * 0.62) / TREE_W, (h * 0.82) / TREE_H);
  const originX = (mobile ? w / 2 : w * 0.44) - (TREE_W / 2) * scale;
  const originY = (mobile ? h * 0.46 : h * 0.5) - (TREE_H / 2) * scale + (mobile ? -12 : 8);
  return { scale, originX, originY };
}

export const toScreen = (frame: Frame, x: number, y: number) => ({
  x: frame.originX + x * frame.scale,
  y: frame.originY + y * frame.scale,
});

export const anchorScreen = (frame: Frame, key: EmblemKey) =>
  toScreen(frame, TREE_ANCHORS[key].x, TREE_ANCHORS[key].y);

/** Centro de la tarjeta de convergencia en escritorio. */
export function convergenceScreen(w: number, h: number, mobile = isMobile(w)) {
  if (mobile) return null;
  const margin = Math.max(24, Math.min(w * 0.05, 92));
  return { x: w - margin - 86, y: h * 0.64 };
}
