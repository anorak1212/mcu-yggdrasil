import { useEffect, useRef } from "react";
import {
  TREE_ANCHORS,
  TREE_W,
  anchorScreen,
  isMobile,
  treeFrame,
  type EmblemKey,
} from "../lib/frame";
import { scene } from "../lib/scene";
import { buildTrack } from "../lib/track";

type Mode = "line" | "tree";

interface Props {
  mode: Mode;
  focus: EmblemKey | null;
  reduced: boolean;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  warm: boolean;
}

interface Pt {
  x: number;
  y: number;
}

interface Stroke {
  pts: Pt[];
  width: number;
  kind: "trunk" | "limb" | "twig";
}

interface Tree {
  strokes: Stroke[];
  tips: Array<Pt & { phase: number }>;
  crown: Pt;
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

/** Muestreo de una curva cuadrática: el árbol se compone de segmentos cortos. */
function quad(a: Pt, c: Pt, b: Pt, steps = 18): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const u = 1 - t;
    pts.push({
      x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
      y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
    });
  }
  return pts;
}

function buildTree(): Tree {
  const rand = rng(0x5eed1a);
  const strokes: Stroke[] = [];
  const tips: Tree["tips"] = [];
  const base = { x: TREE_W / 2, y: 915 };
  const fork = { x: TREE_W / 2, y: 588 };

  // tres hebras entrelazadas forman el tronco
  [-1, 0, 1].forEach((dir) => {
    strokes.push({
      kind: "trunk",
      width: dir === 0 ? 16 : 9,
      pts: quad(
        { x: base.x + dir * 26, y: base.y },
        { x: base.x + dir * 92 - 30, y: 760 },
        { x: fork.x + dir * 8, y: fork.y },
        26,
      ),
    });
  });

  const limbs: Array<{ key: EmblemKey; ctrl: Pt }> = [
    { key: "avengers", ctrl: { x: 470, y: 330 } },
    { key: "spiderman", ctrl: { x: 528, y: 460 } },
    { key: "ff", ctrl: { x: 330, y: 545 } },
    { key: "xmen", ctrl: { x: 672, y: 545 } },
  ];

  for (const limb of limbs) {
    const tip = TREE_ANCHORS[limb.key];
    const pts = quad(fork, limb.ctrl, tip, 30);
    strokes.push({ kind: "limb", width: 8, pts });

    // ramificaciones menores que nacen a lo largo de la rama principal
    for (let i = 0; i < 2; i += 1) {
      const origin = pts[8 + i * 8] ?? pts[10];
      const angle = Math.atan2(tip.y - origin.y, tip.x - origin.x) + (i === 0 ? -0.62 : 0.62);
      const len = 90 + rand() * 70;
      const end = { x: origin.x + Math.cos(angle) * len, y: origin.y + Math.sin(angle) * len };
      const ctrl = {
        x: origin.x + Math.cos(angle - 0.4) * len * 0.6,
        y: origin.y + Math.sin(angle - 0.4) * len * 0.6,
      };
      strokes.push({ kind: "twig", width: 2.6, pts: quad(origin, ctrl, end, 14) });
      tips.push({ ...end, phase: rand() * Math.PI * 2 });
    }
    tips.push({ ...tip, phase: rand() * Math.PI * 2 });
  }

  // copa: brotes que se abren por encima de las cuatro puntas
  for (let i = 0; i < 22; i += 1) {
    const angle = -Math.PI * (0.16 + rand() * 0.68);
    const origin = { x: TREE_W / 2 + (rand() - 0.5) * 150, y: 560 - rand() * 60 };
    const len = 130 + rand() * 190;
    const end = { x: origin.x + Math.cos(angle) * len, y: origin.y + Math.sin(angle) * len };
    const ctrl = {
      x: origin.x + Math.cos(angle - 0.22) * len * 0.55,
      y: origin.y + Math.sin(angle - 0.22) * len * 0.55,
    };
    strokes.push({ kind: "twig", width: 1.6 + rand() * 1.1, pts: quad(origin, ctrl, end, 12) });
    tips.push({ ...end, phase: rand() * Math.PI * 2 });
  }

  return { strokes, tips, crown: { x: TREE_W / 2, y: 300 } };
}

/** Longitud acumulada, para dibujar el árbol mientras crece. */
function partial(pts: Pt[], reveal: number): Pt[] {
  if (reveal >= 1) return pts;
  const total = pts.length - 1;
  const limit = Math.max(1, Math.ceil(total * reveal));
  return pts.slice(0, limit + 1);
}

function drawBeam(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  tear: number,
) {
  const cy = h * 0.5;
  ctx.globalCompositeOperation = "lighter";

  // halo exterior difuso
  const halo = ctx.createLinearGradient(0, cy - 120, 0, cy + 120);
  halo.addColorStop(0, "rgba(91,140,255,0)");
  halo.addColorStop(0.36, `rgba(91,140,255,${0.1 + tear * 0.12})`);
  halo.addColorStop(0.5, `rgba(255,230,178,${0.2 + tear * 0.1})`);
  halo.addColorStop(0.64, `rgba(157,107,255,${0.1 + tear * 0.14})`);
  halo.addColorStop(1, "rgba(157,107,255,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, cy - 120, w, 240);

  // filamentos ondulantes
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    for (let x = -10; x <= w + 10; x += 12) {
      const amp = 3 + i * 2.6;
      const y = cy + Math.sin(x * 0.012 + t * (0.5 + i * 0.12) + i * 1.7) * amp;
      if (x === -10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 2 === 0 ? `rgba(255,214,140,${0.3 - i * 0.05})` : `rgba(120,180,255,${0.26 - i * 0.04})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // núcleo incandescente
  ctx.shadowBlur = 26;
  ctx.shadowColor = "rgba(255,226,170,0.85)";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, cy);
  ctx.lineTo(w, cy);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // pulso que recorre la línea
  const px = ((t * 90) % (w + 240)) - 120;
  const pulse = ctx.createRadialGradient(px, cy, 0, px, cy, 90);
  pulse.addColorStop(0, "rgba(255,255,255,0.85)");
  pulse.addColorStop(1, "rgba(255,226,170,0)");
  ctx.fillStyle = pulse;
  ctx.fillRect(px - 90, cy - 90, 180, 180);

  if (tear <= 0.01) return;

  // quiebre: ramas fractales hacia arriba y hacia abajo
  const track = buildTrack(w);
  const offset = scene.progress * Math.max(track.width - w, 1);
  const endgame = track.stops.find((stop) => stop.title.id === "endgame");
  const originX = endgame ? endgame.x - offset : w * 0.5;
  const reach = Math.max(w - originX, w * 0.25);

  ctx.globalAlpha = Math.min(1, tear * 1.25);
  const rand = rng(0xbeef);
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 6; i += 1) {
      const drift = (i - 2.5) * 34;
      const start = { x: originX + drift * 0.3, y: cy };
      const end = { x: originX + reach * (0.42 + rand() * 0.62), y: cy + side * (120 + rand() * 230) };
      let pts = quad(start, { x: originX + reach * 0.25, y: cy + side * (40 + rand() * 60) }, end, 26);
      // desplazamiento de punto medio: la grieta no es una curva limpia
      for (let pass = 0; pass < 2; pass += 1) {
        const next: Pt[] = [];
        for (let k = 0; k < pts.length - 1; k += 1) {
          next.push(pts[k]);
          const a = pts[k];
          const b = pts[k + 1];
          next.push({
            x: (a.x + b.x) / 2 + (rand() - 0.5) * 26,
            y: (a.y + b.y) / 2 + (rand() - 0.5) * 34,
          });
        }
        next.push(pts[pts.length - 1]);
        pts = next;
      }
      ctx.beginPath();
      pts.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = i % 2 === 0 ? "rgba(168,85,247,0.5)" : "rgba(56,189,248,0.48)";
      ctx.lineWidth = 1.1 + rand() * 1.3;
      ctx.shadowBlur = 12;
      ctx.shadowColor = "rgba(140,110,255,0.7)";
      ctx.stroke();
    }
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;

  // arcos de salto: Tobey y Andrew caen en No Way Home
  if (tear > 0.25) {
    const target = track.stops.find((stop) => stop.title.id === "no-way-home");
    if (target) {
      const tx = target.x - offset;
      for (const id of [
        "spider-man-2002",
        "spider-man-2",
        "spider-man-3",
        "amazing-spider-man",
        "amazing-spider-man-2",
      ]) {
        const from = track.stops.find((stop) => stop.title.id === id);
        if (!from) continue;
        const fx = from.x - offset;
        if (Math.min(fx, tx) > w + 200 || Math.max(fx, tx) < -200) continue;
        const lift = from.side === "up" ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(fx, cy + lift * 60);
        ctx.bezierCurveTo(
          fx + (tx - fx) * 0.3,
          cy + lift * 240,
          fx + (tx - fx) * 0.7,
          cy + lift * 240,
          tx,
          cy + 34,
        );
        ctx.setLineDash([4, 7]);
        ctx.strokeStyle = `rgba(120,180,255,${0.24 * tear})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
}

function drawTree(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  grow: number,
  focus: EmblemKey | null,
  zoom: number,
) {
  const frame = treeFrame(w, h, isMobile(w));
  const key: EmblemKey | null = focus;
  const pivot = key ? anchorScreen(frame, key) : null;

  ctx.globalCompositeOperation = "lighter";

  // resplandor de copa
  const crown = {
    x: frame.originX + TREE_W / 2 * frame.scale,
    y: frame.originY + 330 * frame.scale,
  };
  const crownGlow = ctx.createRadialGradient(
    crown.x,
    crown.y,
    0,
    crown.x,
    crown.y,
    420 * frame.scale * zoom,
  );
  crownGlow.addColorStop(0, `rgba(16,185,129,${0.22 * grow})`);
  crownGlow.addColorStop(0.45, `rgba(74,222,128,${0.1 * grow})`);
  crownGlow.addColorStop(0.75, `rgba(157,107,255,${0.09 * grow})`);
  crownGlow.addColorStop(1, "rgba(4,7,15,0)");
  ctx.fillStyle = crownGlow;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  if (pivot) {
    ctx.translate(pivot.x, pivot.y);
    ctx.scale(zoom, zoom);
    ctx.translate(-pivot.x, -pivot.y);
  }
  ctx.translate(frame.originX, frame.originY);
  ctx.scale(frame.scale, frame.scale);

  const tree = treeData.current;
  const reveal = Math.max(0.02, grow);

  // pasada de resplandor
  for (const stroke of tree.strokes) {
    if (stroke.kind === "twig") continue;
    const pts = partial(stroke.pts, reveal);
    if (pts.length < 2) continue;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle =
      stroke.kind === "trunk" ? "rgba(16,185,129,0.22)" : "rgba(52,211,153,0.16)";
    ctx.lineWidth = stroke.width + (stroke.kind === "trunk" ? 18 : 12);
    ctx.stroke();
  }

  // trazos nítidos con degradado esmeralda → oro
  for (const stroke of tree.strokes) {
    const pts = partial(stroke.pts, reveal);
    if (pts.length < 2) continue;
    const grad = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[pts.length - 1].x, pts[pts.length - 1].y);
    if (stroke.kind === "trunk") {
      grad.addColorStop(0, "rgba(251,191,36,0.95)");
      grad.addColorStop(0.45, "rgba(52,211,153,0.95)");
      grad.addColorStop(1, "rgba(16,185,129,0.9)");
    } else if (stroke.kind === "limb") {
      grad.addColorStop(0, "rgba(16,185,129,0.9)");
      grad.addColorStop(1, "rgba(125,240,200,0.85)");
    } else {
      grad.addColorStop(0, "rgba(52,211,153,0.5)");
      grad.addColorStop(1, "rgba(140,220,255,0.34)");
    }
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = grad;
    ctx.lineWidth = stroke.width;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  // chispas en las puntas
  if (reveal > 0.55) {
    const sparkle = (reveal - 0.55) / 0.45;
    for (const tip of tree.tips) {
      const pulse = 0.45 + 0.55 * Math.sin(t * 1.6 + tip.phase);
      const r = 2 + pulse * 3.4;
      ctx.beginPath();
      ctx.fillStyle = `rgba(190,255,230,${0.16 + pulse * 0.36})`;
      ctx.arc(tip.x, tip.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const keyLit of ["avengers", "spiderman", "ff", "xmen"] as const) {
      const a = TREE_ANCHORS[keyLit];
      const glow = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, 46);
      glow.addColorStop(0, `rgba(16,185,129,${0.5 * sparkle})`);
      glow.addColorStop(0.6, `rgba(251,191,36,${0.16 * sparkle})`);
      glow.addColorStop(1, "rgba(16,185,129,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(a.x - 46, a.y - 46, 92, 92);
    }
  }

  ctx.restore();
  ctx.globalCompositeOperation = "source-over";
}

const treeData = { current: buildTree() };

export default function CosmicCanvas({ mode, focus, reduced }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const zoom = useRef(1);
  const grow = useRef(0);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let last = performance.now();
    let clock = 0;
    const stars: Star[] = [];
    const blobs = [
      { canvas: nebula("#0b2f63", "#0ea5e9"), x: 0.16, y: 0.24, size: 1.05, dx: 0.7, dy: 0.4 },
      { canvas: nebula("#2b1170", "#6d28d9"), x: 0.76, y: 0.42, size: 0.95, dx: -0.5, dy: 0.6 },
      { canvas: nebula("#053d33", "#10b981"), x: 0.44, y: 0.84, size: 1.1, dx: 0.4, dy: -0.5 },
    ];

    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = Math.round(Math.min(340, Math.max(120, (w * h) / 5200)));
      if (stars.length > target) stars.length = target;
      while (stars.length < target) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.4 + Math.random() * 1.3,
          phase: Math.random() * Math.PI * 2,
          speed: 0.3 + Math.random() * 1.1,
          warm: Math.random() > 0.82,
        });
      }
    };

    const draw = (t: number) => {
      ctx.fillStyle = "#04070f";
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = "lighter";
      for (const blob of blobs) {
        const size = Math.max(w, h) * blob.size;
        const x = w * (blob.x + Math.sin(t * 0.03) * 0.012 * blob.dx);
        const y = h * (blob.y + Math.cos(t * 0.026) * 0.016 * blob.dy);
        ctx.globalAlpha = 0.5;
        ctx.drawImage(blob.canvas, x - size / 2, y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;

      for (const star of stars) {
        const twinkle = reduced ? 0.7 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * star.speed + star.phase));
        ctx.beginPath();
        ctx.fillStyle = star.warm
          ? `rgba(255,232,190,${0.75 * twinkle})`
          : `rgba(214,232,255,${0.7 * twinkle})`;
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      if (grow.current < 0.999) {
        ctx.globalAlpha = 1 - Math.min(1, grow.current * 1.6);
        drawBeam(ctx, w, h, t, scene.tear);
        ctx.globalAlpha = 1;
      }
      if (grow.current > 0.002) {
        ctx.globalAlpha = Math.min(1, grow.current * 1.4);
        drawTree(ctx, w, h, t, grow.current, focus, zoom.current);
        ctx.globalAlpha = 1;
      }
    };

    const animate = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      clock += dt;
      const goal = mode === "tree" ? 1 : 0;
      grow.current += (goal - grow.current) * Math.min(1, dt * 2.2);
      if (Math.abs(goal - grow.current) < 0.001) grow.current = goal;

      const zoomGoal = focus ? 2.4 : 1;
      zoom.current += (zoomGoal - zoom.current) * Math.min(1, dt * 3.4);
      if (Math.abs(zoomGoal - zoom.current) < 0.002) zoom.current = zoomGoal;

      draw(clock);
      raf = requestAnimationFrame(animate);
    };

    const renderStatic = () => {
      grow.current = mode === "tree" ? 1 : 0;
      zoom.current = focus ? 2.4 : 1;
      draw(clock);
    };

    fit();
    if (reduced) {
      renderStatic();
    } else {
      last = performance.now();
      raf = requestAnimationFrame(animate);
    }

    const onResize = () => {
      fit();
      if (reduced) renderStatic();
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [mode, focus, reduced]);

  return <canvas className="dust" ref={ref} aria-hidden="true" />;
}

/** Nube de nebulosa pre-renderizada: dos focos radiales bastan y no cuesta blur en vivo. */
function nebula(outer: string, inner: string): HTMLCanvasElement {
  const size = 320;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.globalCompositeOperation = "lighter";
  const splat = (cx: number, cy: number, r: number, color: string, alpha: number) => {
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, color);
    grad.addColorStop(0.45, color);
    grad.addColorStop(1, "rgba(4,7,15,0)");
    ctx.globalAlpha = alpha;
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  };
  splat(size * 0.46, size * 0.47, size * 0.44, outer, 0.5);
  splat(size * 0.58, size * 0.42, size * 0.3, inner, 0.32);
  splat(size * 0.38, size * 0.58, size * 0.26, inner, 0.2);
  return canvas;
}
