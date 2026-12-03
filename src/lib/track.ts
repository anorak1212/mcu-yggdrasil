import { chronicle, type CanonTitle } from "./canon";
import { clamp } from "./motion";

/** Pista horizontal del Acto I y II. */

export type Side = "up" | "down";

export interface Stop {
  title: CanonTitle;
  x: number;
  side: Side;
}

export interface Track {
  stops: Stop[];
  ctaX: number;
  width: number;
  spacing: number;
  cardW: number;
}

/** Lados forzados del Acto II; el resto alterna. */
const SIDE: Record<string, Side> = {
  "far-from-home": "down",
  "loki-s1": "up",
  "what-if-s1": "down",
  "spider-man-2002": "up",
  "spider-man-2": "up",
  "spider-man-3": "up",
  "amazing-spider-man": "down",
  "amazing-spider-man-2": "down",
  "no-way-home": "down",
  "loki-s2": "up",
};

export function buildTrack(vw: number, vh = 860): Track {
  const spacing = vw < 640 ? 236 : vw < 1080 ? 270 : 302;
  const byWidth = vw < 640 ? 134 : vw < 1080 ? 154 : 174;
  // Cada mitad debe caber entre la barra superior (64) y la navegación inferior (100).
  const half = (vh - 64 - 88) / 2;
  const byHeight = Math.floor((half - 28 - 62 - 10) / 1.5);
  const cardW = Math.max(96, Math.min(byWidth, byHeight));
  const start = Math.round(vw * (vw < 640 ? 0.5 : 0.46));
  const stops = chronicle.map((title, index) => ({
    title,
    x: start + index * spacing,
    side: SIDE[title.id] ?? (index % 2 === 0 ? "up" : "down"),
  }));
  const ctaX = start + (chronicle.length - 1) * spacing + spacing * 1.6;
  const width = ctaX + Math.max(vw * 0.5, 240);
  return { stops, ctaX, width, spacing, cardW };
}

/** Progreso de scroll que centra un punto de la pista. */
export function stopProgress(track: Track, x: number, vw: number) {
  return clamp((x - vw / 2) / Math.max(track.width - vw, 1), 0, 1);
}

/** Punto exacto donde el haz se desgarra: justo después de Endgame. */
export function fractureProgress(track: Track, vw: number) {
  const endgame = track.stops.find((stop) => stop.title.id === "endgame");
  return stopProgress(track, (endgame?.x ?? 0) + track.spacing * 0.45, vw);
}

export interface JumpLink {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Arcos de la telaraña: Tobey y Andrew saltan a No Way Home. */
export function jumpLinks(track: Track): JumpLink[] {
  const target = track.stops.find((stop) => stop.title.id === "no-way-home");
  if (!target) return [];
  const ids = [
    "spider-man-2002",
    "spider-man-2",
    "spider-man-3",
    "amazing-spider-man",
    "amazing-spider-man-2",
  ];
  const links: JumpLink[] = [];
  for (const id of ids) {
    const stop = track.stops.find((item) => item.title.id === id);
    if (!stop) continue;
    links.push({
      x1: stop.x / track.width,
      y1: stop.side === "up" ? 0.45 : 0.55,
      x2: target.x / track.width,
      y2: 0.5,
    });
  }
  return links;
}
