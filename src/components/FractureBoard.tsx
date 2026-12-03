import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";
import {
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

/** Geometría del tablero: cinco carriles que caben en la altura de la pantalla. */
interface Geo {
  cardW: number;
  cardH: number;
  gapX: number;
  rowH: number;
  padTop: number;
  fanW: number;
  padL: number;
}

const LANE_ORDER = ["sony", "spider", "central", "fox", "vacio"];

function geometry(vh: number): Geo {
  const avail = vh - 64 - 128;
  const rowH = Math.max(140, Math.min(210, avail / 5));
  const cardH = rowH - 28;
  return {
    cardW: Math.round(cardH * 0.68),
    cardH,
    gapX: Math.max(22, Math.round(cardH * 0.2)),
    rowH,
    padTop: 12,
    fanW: 190,
    padL: 250,
  };
}

const FAN_LABEL: Record<string, string> = {
  sony: "Tierra-688",
  spider: "Tierras 96283 · 120703",
  fox: "Tierra-10005",
  vacio: "El Vacío",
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

  const [vh, setVh] = useState(() => window.innerHeight);
  useEffect(() => {
    const onResize = () => setVh(window.innerHeight);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const geo = useMemo(() => geometry(vh), [vh]);
  const { cardW: CARD_W, cardH: CARD_H, gapX: GAP_X, rowH: LANE_H, padTop: PAD_TOP, padL: PAD_L } = geo;
  const CTA_W = 250;

  const { lanes, nodes, width, height } = useMemo(() => {
    const map = new Map<string, Node>();
    const ordered = LANE_ORDER.map((id) => act2Lanes.find((lane) => lane.id === id)).filter(
      (lane): lane is NonNullable<typeof lane> => Boolean(lane),
    );
    const built = ordered.map((lane, laneIndex) => {
      const top = PAD_TOP + laneIndex * LANE_H + 20;
      const items: Node[] = [];
      lane.ids.forEach((id, index) => {
        const title = getTitle(id);
        if (!title) return;
        const node: Node = {
          id,
          x: PAD_L + index * (CARD_W + GAP_X),
          y: top,
          title,
        };
        items.push(node);
        map.set(id, node);
      });
      return { lane, top, items };
    });

    const longest = Math.max(...built.map((entry) => entry.items.length), 1);
    return {
      lanes: built,
      nodes: map,
      width: PAD_L + longest * (CARD_W + GAP_X) + CTA_W + 120,
      height: PAD_TOP + built.length * LANE_H + 8,
    };
  }, [CARD_W, CARD_H, GAP_X, LANE_H, PAD_TOP, PAD_L]);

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
  }, [nodes, CARD_W, CARD_H]);

  const fan = useMemo(() => {
    const central = lanes.find((entry) => entry.lane.id === "central");
    if (!central) return [];
    const cy = central.top + CARD_H / 2;
    const origin: Rect = { x: 34, y: cy - 5, w: 10, h: 10 };
    const cards: Rect[] = [...nodes.values()].map((n) => ({ x: n.x, y: n.y, w: CARD_W, h: CARD_H }));
    return lanes
      .filter((entry) => entry.lane.id !== "central" && entry.items[0])
      .map((entry, index) => {
        const first = entry.items[0];
        const bolt = buildBolt(origin, { x: first.x, y: first.y, w: CARD_W, h: CARD_H }, "bolt", 0x51ed + index * 4099, true);
        const label = FAN_LABEL[entry.lane.id] ?? entry.lane.label;
        const w = label.length * 5.4 + 16;
        return { id: entry.lane.id, tone: entry.lane.tone, bolt, label, w, spot: labelSpot(bolt.samples, w, 16, cards) };
      });
  }, [lanes, nodes, CARD_W, CARD_H]);

  const release = act2Release ? nodes.get(act2Release) : undefined;
  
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
        element.scrollBy({ top: 0, behavior: reduced ? "auto" : "smooth" });
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        element.scrollBy({ top: 0, behavior: reduced ? "auto" : "smooth" });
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

            {lanes.find((entry) => entry.lane.id === "central") ? (
              <g>
                <path
                  d={`M 0 ${(lanes.find((entry) => entry.lane.id === "central")?.top ?? 0) + CARD_H / 2} L 40 ${(lanes.find((entry) => entry.lane.id === "central")?.top ?? 0) + CARD_H / 2}`}
                  className="wire"
                  stroke="#fbbf24"
                  strokeWidth={12}
                  opacity={0.3}
                  filter="url(#bolt-glow)"
                />
                <path
                  d={`M 0 ${(lanes.find((entry) => entry.lane.id === "central")?.top ?? 0) + CARD_H / 2} L 40 ${(lanes.find((entry) => entry.lane.id === "central")?.top ?? 0) + CARD_H / 2}`}
                  className="wire"
                  stroke="#ffffff"
                  strokeWidth={3}
                />
                {fan.map((wire, index) => (
                  <g key={wire.id} className="bolt bolt--bolt" style={{ animationDelay: `${index * 0.2}s` }}>
                    <path d={wire.bolt.d} className="wire" stroke={TONE[wire.tone]} strokeWidth={10} opacity={0.3} filter="url(#bolt-glow)" />
                    <path d={wire.bolt.d} className="wire" stroke={TONE[wire.tone]} strokeWidth={3.2} opacity={0.8} />
                    <path d={wire.bolt.d} className="wire bolt__core" stroke={CORE[wire.tone]} strokeWidth={1.3} />
                  </g>
                ))}
              </g>
            ) : null}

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
            <div
              key={lane.id}
              className="fracture__lane"
              style={{ top: top - 20, left: (items[0]?.x ?? PAD_L) - 2 }}
            >
              <p className="lane-label__name" style={{ color: TONE[lane.tone] }}>
                {lane.label}
                <span> · {lane.caption} · {items.length} títulos</span>
              </p>
            </div>
          ))}

          {[...nodes.values()].map((node) => (
            <button
              key={node.id}
              type="button"
              className={`lane-card lane-card--${node.title.importance}`}
              style={{ left: node.x, top: node.y, width: CARD_W, height: CARD_H }}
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
            {fan.map((wire) => (
              <g key={`f-${wire.id}`} transform={`translate(${wire.spot[0]} ${wire.spot[1]})`}>
                <rect x={-wire.w / 2} y={-8} width={wire.w} height={16} rx={8} className="bolt__pill" stroke={TONE[wire.tone]} />
                <text className="bolt__text" y={3} fill={TONE[wire.tone]}>{wire.label}</text>
              </g>
            ))}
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
