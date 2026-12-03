import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";
import {
  act2Convergence,
  act2Jumps,
  act2Lanes,
  act2Release,
  getTitle,
  type CanonTitle,
} from "../lib/canon";
import { buildBolt, labelSpot, type Rect } from "../lib/bolt";
import { asset } from "../lib/asset";

interface Props {
  onOpen: (title: CanonTitle) => void;
  onRelease: () => void;
  reduced: boolean;
}

const CARD_W = 116;
const CARD_H = 174;
const GAP_X = 36;
const LANE_H = 228;
const PAD_L = 232;
const PAD_TOP = 186;
const CTA_W = 250;

/** Columnas de desfase por carril: las ramas caen en cascada desde Loki. */
const LANE_COL: Record<string, number> = {
  central: 0,
  raimi: 1,
  webb: 2,
  sony: 3,
  "fox-original": 4,
  "fox-alterada": 4,
  legacy: 5,
  convergencia: 11,
};

const CORE: Record<string, string> = {
  gold: "#fff3c4",
  violet: "#f3e8ff",
  azure: "#e0f2fe",
  emerald: "#d1fae5",
};

const TONE: Record<string, string> = {
  gold: "#fbbf24",
  violet: "#a855f7",
  azure: "#38bdf8",
  emerald: "#10b981",
};

const VERDICT =
  {
    green: "Indispensable",
    yellow: "Saltable",
    red: "Evitar",
  } as const;

interface Node {
  id: string;
  x: number;
  y: number;
  title: CanonTitle;
}


export default function FractureBoard({ onOpen, onRelease, reduced }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, x: 0, y: 0, left: 0, top: 0, moved: false });
  const [dragging, setDragging] = useState(false);

  const { lanes, nodes, width, height } = useMemo(() => {
    const map = new Map<string, Node>();
    const built = act2Lanes.map((lane, laneIndex) => {
      const top = PAD_TOP + laneIndex * LANE_H;
      const items: Node[] = [];
      lane.ids.forEach((id, index) => {
        const title = getTitle(id);
        if (!title) return;
        const node: Node = {
          id,
          x: PAD_L + ((LANE_COL[lane.id] ?? 0) + index) * (CARD_W + GAP_X),
          y: top,
          title,
        };
        items.push(node);
        map.set(id, node);
      });
      return { lane, top, items };
    });

    const longest = Math.max(...built.map((entry) => (LANE_COL[entry.lane.id] ?? 0) + entry.items.length), 1);
    return {
      lanes: built,
      nodes: map,
      width: PAD_L + longest * (CARD_W + GAP_X) + CTA_W + 120,
      height: PAD_TOP + built.length * LANE_H + 90,
    };
  }, []);

  const jumps = useMemo(() => {
    const cards: Rect[] = [...nodes.values()].map((n) => ({ x: n.x, y: n.y, w: CARD_W, h: CARD_H }));
    return act2Jumps
      .map((jump, index) => {
        const from = nodes.get(jump.from);
        const to = nodes.get(jump.to);
        if (!from || !to) return null;
        const style = jump.style ?? (jump.tone === "violet" ? "bolt" : "strike");
        const bolt = buildBolt(
          { x: from.x, y: from.y, w: CARD_W, h: CARD_H },
          { x: to.x, y: to.y, w: CARD_W, h: CARD_H },
          style,
          0x9e37 + index * 7919,
        );
        const w = jump.label.length * 5.4 + 16;
        const spot = labelSpot(bolt.samples, w, 16, cards);
        return { ...jump, style, bolt, spot, labelW: w };
      })
      .filter((jump): jump is NonNullable<typeof jump> => Boolean(jump));
  }, [nodes]);

  const release = act2Release ? nodes.get(act2Release) : undefined;
  const total = nodes.size;

  const goTo = useCallback(
    (direction: 1 | -1) => {
      scroller.current?.scrollBy({
        left: (CARD_W + GAP_X) * 2 * direction,
        behavior: reduced ? "auto" : "smooth",
      });
    },
    [reduced],
  );

  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goTo(1);
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(-1);
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        element.scrollBy({ top: LANE_H / 2, behavior: reduced ? "auto" : "smooth" });
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        element.scrollBy({ top: -LANE_H / 2, behavior: reduced ? "auto" : "smooth" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, reduced]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const element = scroller.current;
    if (!element) return;
    drag.current = {
      active: true,
      x: event.clientX,
      y: event.clientY,
      left: element.scrollLeft,
      top: element.scrollTop,
      moved: false,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const element = scroller.current;
    const state = drag.current;
    if (!element || !state.active) return;
    const dx = event.clientX - state.x;
    const dy = event.clientY - state.y;
    if (!state.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
    state.moved = true;
    setDragging(true);
    element.scrollLeft = state.left - dx;
    element.scrollTop = state.top - dy;
  };

  const endDrag = () => {
    drag.current.active = false;
    setDragging(false);
  };

  const guardClick = (event: ReactMouseEvent, title: CanonTitle) => {
    if (drag.current.moved) {
      event.preventDefault();
      return;
    }
    onOpen(title);
  };

  return (
    <div className="fracture">
      <header className="fracture__head">
        <p className="fracture__eyebrow">Acto II · El quiebre eléctrico</p>
        <h1 className="fracture__title">Loki rompe el haz</h1>
        <p className="fracture__note">
          {total} títulos · {lanes.length} carriles · los rayos violetas son bifurcaciones, los dorados son saltos
          a <em>No Way Home</em> y los esmeralda caen al Vacío. Arrastra para explorar.
        </p>
      </header>

      <div
        className={`fracture__scroller${dragging ? " is-dragging" : ""}`}
        ref={scroller}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
      >
        <div className="fracture__board" style={{ width, height }}>
          <svg
            className="fracture__wires"
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            aria-hidden="true"
          >
            <defs>
              <filter id="bolt-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="4" />
              </filter>
            </defs>

            {lanes.map(({ lane, items, top }) => {
              if (items.length < 2) return null;
              const [first] = items;
              const last = items[items.length - 1];
              const y = top + CARD_H / 2;
              return (
                <path
                  key={lane.id}
                  className="wire wire--spine"
                  d={`M ${first.x + CARD_W / 2} ${y} L ${last.x + CARD_W / 2} ${y}`}
                  stroke={TONE[lane.tone] ?? TONE.gold}
                />
              );
            })}

            {jumps.map((jump, index) => {
              const tone = TONE[jump.tone] ?? TONE.gold;
              const dotted = jump.style === "dotted";
              return (
                <g
                  key={`${jump.from}-${jump.to}-${index}`}
                  className={`bolt bolt--${jump.style}`}
                  style={{ animationDelay: `${(index % 7) * 0.23}s` }}
                >
                  <path d={jump.bolt.d} className="wire" stroke={tone} strokeWidth={dotted ? 8 : 11} opacity={0.3} filter="url(#bolt-glow)" />
                  {dotted ? (
                    <path d={jump.bolt.d} className="wire bolt__dots" stroke={CORE[jump.tone]} strokeWidth={3} strokeDasharray="1 9" />
                  ) : (
                    <>
                      <path d={jump.bolt.d} className="wire" stroke={tone} strokeWidth={3.4} opacity={0.75} />
                      <path d={jump.bolt.d} className="wire bolt__core" stroke={CORE[jump.tone]} strokeWidth={1.3} />
                      {jump.bolt.forks.map((fork, k) => (
                        <path key={k} d={fork} className="wire bolt__fork" stroke={tone} strokeWidth={1.4} />
                      ))}
                    </>
                  )}
                  <circle cx={jump.bolt.start[0]} cy={jump.bolt.start[1]} r={3} fill={tone} opacity={0.8} />
                  <circle cx={jump.bolt.end[0]} cy={jump.bolt.end[1]} r={5} fill={CORE[jump.tone]} stroke={tone} strokeWidth={2} />
                </g>
              );
            })}
          </svg>

          {lanes.map(({ lane, top, items }) => (
            <div key={lane.id} className="fracture__lane" style={{ top, height: CARD_H, left: Math.max(20, (items[0]?.x ?? PAD_L) - 212) }}>
              <div className="lane-label" style={{ borderColor: TONE[lane.tone] }}>
                <p className="lane-label__name" style={{ color: TONE[lane.tone] }}>
                  {lane.label}
                </p>
                <p className="lane-label__caption">{lane.caption}</p>
                <p className="lane-label__count">
                  {items.length} títulos · {items.filter((node) => node.title.continuityErrors.length).length}{" "}
                  con alertas
                </p>
              </div>
            </div>
          ))}

          {[...nodes.values()].map((node) => (
            <button
              key={node.id}
              type="button"
              className={`lane-card lane-card--${node.title.importance}`}
              style={{ left: node.x, top: node.y }}
              onClick={(event) => guardClick(event, node.title)}
              aria-label={`${node.title.title}, ${node.title.timelineYear}`}
            >
              <span className="lane-card__poster">
                {node.title.poster ? (
                  <img src={asset(`/posters/${node.id}.webp`)} alt="" loading="lazy" decoding="async" />
                ) : (
                  <span className="lane-card__fallback">{node.title.title.slice(0, 1)}</span>
                )}
              </span>
              <span className="lane-card__year">{node.title.timelineYear}</span>
              <span className="lane-card__title">{node.title.title}</span>
              <span className="lane-card__verdict">
                <span className={`dot dot--${node.title.importance}`} />
                {VERDICT[node.title.importance]}
              </span>
              {node.title.continuityErrors.length ? (
                <span className="lane-card__warn" title={`${node.title.continuityErrors.length} fallos`}>
                  ⚠️
                </span>
              ) : null}
            </button>
          ))}

          <svg className="fracture__wires fracture__wires--top" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
            {jumps.map((jump, index) => (
              <g key={`l-${index}`} transform={`translate(${jump.spot[0]} ${jump.spot[1]})`}>
                <rect x={-jump.labelW / 2} y={-8} width={jump.labelW} height={16} rx={8} className="bolt__pill" stroke={TONE[jump.tone]} />
                <text className="bolt__text" y={3} fill={TONE[jump.tone]}>{jump.label}</text>
              </g>
            ))}
          </svg>

          {release ? (
            <div
              className="fracture__cta"
              style={{ left: release.x + CARD_W + 38, top: release.y - 14 }}
            >
              <p>Loki T2 · El trono del fin del tiempo</p>
              <button type="button" className="release__button" onClick={onRelease}>
                <span className="release__ring" aria-hidden="true" />
                Liberar el Multiverso
                <small>Formar Yggdrasil</small>
              </button>
            </div>
          ) : null}

          {act2Convergence.length ? (
            <div
              className="fracture__convergence"
              style={{
                left: (nodes.get(act2Convergence[0].id)?.x ?? PAD_L) - 4,
                top: (nodes.get(act2Convergence[0].id)?.y ?? PAD_TOP) + CARD_H + 26,
              }}
            >
              Convergencia final
            </div>
          ) : null}
        </div>
      </div>

      <div className="fracture__nav">
        <button type="button" onClick={() => goTo(-1)} aria-label="Carril anterior">
          ←
        </button>
        <button type="button" onClick={() => goTo(1)} aria-label="Carril siguiente">
          →
        </button>
      </div>
    </div>
  );
}
