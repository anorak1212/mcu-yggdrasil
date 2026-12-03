/**
 * Geometría de los rayos del Acto II.
 * Parte de una curva suave entre dos tarjetas, la recorta en el borde de
 * cada tarjeta y la quiebra con ruido determinista para que parezca un arco
 * eléctrico. La misma semilla produce siempre el mismo rayo.
 */

export type Pt = [number, number];

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type BoltStyle = "bolt" | "dotted" | "strike";

export interface Bolt {
  d: string;
  forks: string[];
  start: Pt;
  end: Pt;
  samples: Pt[];
}

const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const inside = (p: Pt, r: Rect, margin = 3) =>
  p[0] > r.x - margin && p[0] < r.x + r.w + margin && p[1] > r.y - margin && p[1] < r.y + r.h + margin;

const cubic = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt => {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
};

const fmt = (p: Pt) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

export const rectCenter = (r: Rect): Pt => [r.x + r.w / 2, r.y + r.h / 2];

export function buildBolt(from: Rect, to: Rect, style: BoltStyle, seed: number, flat = false): Bolt {
  const a = rectCenter(from);
  const b = rectCenter(to);
  const dy = b[1] - a[1];
  const dx = b[0] - a[0];
  const sameRow = Math.abs(dy) < 12;

  let c1: Pt;
  let c2: Pt;
  if (sameRow) {
    const lift = (from.h / 2 + 18) / 0.75;
    c1 = [a[0] + dx * 0.08, a[1] - lift];
    c2 = [b[0] - dx * 0.08, b[1] - lift];
  } else if (flat) {
    // Abanico horizontal: sale en horizontal y llega en horizontal.
    c1 = [a[0] + Math.abs(dx) * 0.55, a[1]];
    c2 = [b[0] - Math.abs(dx) * 0.55, b[1]];
  } else {
    c1 = [a[0] + dx * 0.04, a[1] + dy * 0.58];
    c2 = [b[0] - dx * 0.04, b[1] - dy * 0.58];
  }

  const raw: Pt[] = [];
  const N = 120;
  for (let i = 0; i <= N; i += 1) raw.push(cubic(a, c1, c2, b, i / N));

  let first = 0;
  while (first < raw.length && inside(raw[first], from)) first += 1;
  let last = raw.length - 1;
  while (last > first && inside(raw[last], to)) last -= 1;
  const trimmed = raw.slice(first, last + 1);
  if (trimmed.length < 2) {
    return { d: `M ${fmt(a)} L ${fmt(b)}`, forks: [], start: a, end: b, samples: [a, b] };
  }

  if (style === "dotted") {
    return {
      d: trimmed.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p)}`).join(" "),
      forks: [],
      start: trimmed[0],
      end: trimmed[trimmed.length - 1],
      samples: trimmed,
    };
  }

  // Longitud acumulada para remuestrear cada ~22 px.
  const lengths = [0];
  for (let i = 1; i < trimmed.length; i += 1) {
    lengths.push(
      lengths[i - 1] + Math.hypot(trimmed[i][0] - trimmed[i - 1][0], trimmed[i][1] - trimmed[i - 1][1]),
    );
  }
  const total = lengths[lengths.length - 1];
  const step = 22;
  const count = Math.max(4, Math.round(total / step));
  const rand = rng(seed);
  const amp = style === "strike" ? 5.5 : 9.5;

  const points: Pt[] = [];
  const tangents: Pt[] = [];
  let cursor = 0;
  for (let i = 0; i <= count; i += 1) {
    const target = (i / count) * total;
    while (cursor < lengths.length - 2 && lengths[cursor + 1] < target) cursor += 1;
    const span = lengths[cursor + 1] - lengths[cursor] || 1;
    const k = (target - lengths[cursor]) / span;
    const p0 = trimmed[cursor];
    const p1 = trimmed[cursor + 1];
    const px = p0[0] + (p1[0] - p0[0]) * k;
    const py = p0[1] + (p1[1] - p0[1]) * k;
    const tx = p1[0] - p0[0];
    const ty = p1[1] - p0[1];
    const tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl;
    const ny = tx / tl;
    const u = i / count;
    const env = Math.pow(Math.sin(Math.PI * u), 0.6);
    const off = i === 0 || i === count ? 0 : (rand() - 0.5) * 2 * amp * env;
    points.push([px + nx * off, py + ny * off]);
    tangents.push([tx / tl, ty / tl]);
  }

  const forks: string[] = [];
  if (style === "bolt") {
    for (const frac of [0.32, 0.64]) {
      const idx = Math.max(1, Math.min(points.length - 2, Math.round(points.length * frac)));
      const [px, py] = points[idx];
      const [tx, ty] = tangents[idx];
      const sign = rand() > 0.5 ? 1 : -1;
      const ang = sign * (0.55 + rand() * 0.4);
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const dirx = tx * cos - ty * sin;
      const diry = tx * sin + ty * cos;
      let fx = px;
      let fy = py;
      let path = `M ${fmt([fx, fy])}`;
      for (let s = 0; s < 3; s += 1) {
        const len = 13 + rand() * 9;
        const jitter = (rand() - 0.5) * 9;
        fx += dirx * len - diry * jitter;
        fy += diry * len + dirx * jitter;
        path += ` L ${fmt([fx, fy])}`;
      }
      forks.push(path);
    }
  }

  return {
    d: points.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p)}`).join(" "),
    forks,
    start: points[0],
    end: points[points.length - 1],
    samples: points,
  };
}

/** Busca un punto del rayo donde la etiqueta no pise ninguna tarjeta. */
export function labelSpot(samples: Pt[], width: number, height: number, cards: Rect[]): Pt {
  const hits = (cx: number, cy: number) =>
    cards.some(
      (r) =>
        cx + width / 2 > r.x - 4 &&
        cx - width / 2 < r.x + r.w + 4 &&
        cy + height / 2 > r.y - 4 &&
        cy - height / 2 < r.y + r.h + 4,
    );
  const order = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82];
  for (const frac of order) {
    const p = samples[Math.min(samples.length - 1, Math.max(0, Math.round(samples.length * frac)))];
    if (!hits(p[0], p[1])) return p;
  }
  return samples[Math.floor(samples.length / 2)];
}
