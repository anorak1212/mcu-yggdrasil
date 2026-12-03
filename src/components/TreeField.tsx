import { useEffect, useMemo, useState } from "react";
import type { SyntheticEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  branches,
  branchTitles,
  edgesIn,
  getTitle,
  laneTitles,
  type BranchKey,
  type CanonTitle,
} from "../lib/canon";
import {
  anchorScreen,
  isMobile,
  treeFrame,
  type EmblemKey,
} from "../lib/frame";
import { asset } from "../lib/asset";

interface Props {
  focus: EmblemKey | null;
  onFocus: (key: EmblemKey | null) => void;
  onOpen: (title: CanonTitle) => void;
  reduced: boolean;
}

const ACCENT: Record<EmblemKey, string> = {
  ff: "#f2c46a",
  spiderman: "#5b8cff",
  xmen: "#9d6bff",
  avengers: "#34d399",
};

/** Rutas exactas de los logos reales. Se sirven desde public/assets. */
const LOGO: Record<EmblemKey, string> = {
  ff: asset("/assets/logo-ff.png"),
  spiderman: asset("/assets/logo-spiderman.png"),
  xmen: asset("/assets/logo-xmen.png"),
  avengers: asset("/assets/logo-avengers.png"),
};

/** Los archivos entregados pueden venir en .png o .webp: se prueba el otro formato. */
const swapExtension = (event: SyntheticEvent<HTMLImageElement>) => {
  const img = event.currentTarget;
  if (img.dataset.fallback === "1") {
    img.style.visibility = "hidden";
    return;
  }
  img.dataset.fallback = "1";
  img.src = img.src.endsWith(".png")
    ? img.src.replace(/\.png$/, ".webp")
    : img.src.replace(/\.webp$/, ".png");
};

const ORDER: EmblemKey[] = ["avengers", "spiderman", "ff", "xmen"];

const verdictLabel = (title: CanonTitle) =>
  title.importance === "green" ? "Indispensable" : title.importance === "yellow" ? "Saltable" : "Evitar";

export default function TreeField({ focus, onFocus, onOpen, reduced }: Props) {
  const [{ w, h }, setSize] = useState(() => ({
    w: window.innerWidth,
    h: window.innerHeight,
  }));

  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const frame = useMemo(() => treeFrame(w, h, isMobile(w)), [w, h]);
  const mobile = isMobile(w);
  const active = focus ? branches[focus] : null;

  return (
    <div className="tree">
      <p className="tree__caption">
        <span>Acto III</span> El Árbol Yggdrasil · El tronco sostiene todas las ramas, también las que
        la AVT quiso podar.
      </p>

      <div
        className="tree__emblems"
        style={{
          transformOrigin: focus
            ? `${anchorScreen(frame, focus).x}px ${anchorScreen(frame, focus).y}px`
            : "50% 50%",
          transform: focus ? "scale(2.4)" : "scale(1)",
          transitionDuration: reduced ? "0ms" : "1100ms",
        }}
      >
        {ORDER.map((key) => {
          const anchor = anchorScreen(frame, key);
          const branch = branches[key];
          const count = branchTitles(key).length;
          const dim = focus !== null && focus !== key;
          return (
            <button
              key={key}
              type="button"
              className={`emblem${focus === key ? " emblem--active" : ""}${dim ? " emblem--dim" : ""}`}
              style={{
                left: anchor.x,
                top: anchor.y,
                color: ACCENT[key],
                transform: `translate(-50%, -50%) scale(${focus === key ? 1 / 2.4 : 1})`,
                transitionDuration: reduced ? "0ms" : "1100ms",
              }}
              onClick={() => onFocus(focus === key ? null : key)}
              aria-pressed={focus === key}
            >
              <span className="emblem__halo" aria-hidden="true" />
              <span
                className="emblem__mark"
                style={{ filter: `drop-shadow(0 0 14px ${ACCENT[key]}77)` }}
              >
                <img
                  src={LOGO[key]}
                  alt=""
                  loading="eager"
                  decoding="async"
                  draggable={false}
                  onError={swapExtension}
                />
              </span>
              <span className="emblem__label">
                {branch.label}
                <small>{count} títulos</small>
              </span>
            </button>
          );
        })}
      </div>

      <Convergence onOpen={onOpen} mobile={mobile} />

      <AnimatePresence mode="wait">
        {focus && active ? (
          <motion.aside
            key={focus}
            className="branch"
            initial={{ opacity: 0, y: reduced ? 0 : 26 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : 18 }}
            transition={{ duration: reduced ? 0 : 0.36, ease: [0.16, 1, 0.3, 1] }}
          >
            <header className="branch__head">
              <button type="button" className="pill pill--plain" onClick={() => onFocus(null)}>
                ← Volver al Árbol Yggdrasil
              </button>
              <p className="branch__eyebrow" style={{ color: ACCENT[focus] }}>
                {active.label} · {branchTitles(focus).length} títulos
              </p>
              <h2 className="branch__title">{active.title}</h2>
              <p className="branch__caption">{active.caption}</p>
            </header>

            <div className="branch__body">
              {active.lanes ? (
                active.lanes.map((lane) => {
                  const list = laneTitles(focus, lane.id);
                  return (
                    <section key={lane.id} className="lane">
                      <h3 className="lane__title">
                        {lane.label}
                        <span>{lane.caption}</span>
                      </h3>
                      <div className="rows">
                        {list.map((title) => (
                          <Row
                            key={title.id}
                            title={title}
                            onOpen={onOpen}
                            flagged={title.id === "deadpool-wolverine"}
                          />
                        ))}
                      </div>
                      {lane.id !== "ancla" ? (
                        <p className="lane__arrow">↓ converge en Deadpool &amp; Wolverine</p>
                      ) : null}
                    </section>
                  );
                })
              ) : (
                <div className="rows">
                  {branchTitles(focus).map((title) => (
                    <Row key={title.id} title={title} onOpen={onOpen} />
                  ))}
                </div>
              )}

              <Edges keys={focus} onOpen={onOpen} />
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function Edges({ keys, onOpen }: { keys: BranchKey; onOpen: (title: CanonTitle) => void }) {
  const edges = edgesIn(keys);
  if (!edges.length) return null;

  const grouped = new Map<string, { to: CanonTitle; from: CanonTitle[] }>();
  for (const [from, to] of edges) {
    const entry = grouped.get(to.id) ?? { to, from: [] };
    entry.from.push(from);
    grouped.set(to.id, entry);
  }

  return (
    <section className="edges">
      <h3 className="edges__title">Saltos temporales · líneas punteadas</h3>
      <ul>
        {[...grouped.values()].map(({ to, from }) => (
          <li key={to.id}>
            <button type="button" onClick={() => onOpen(to)}>
              <span>
                {from.length > 3
                  ? `${from.length} títulos de la rama`
                  : from.map((item) => item.title).join(" · ")}
              </span>
              <span aria-hidden="true">→</span>
              <strong>{to.title}</strong>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Row({
  title,
  onOpen,
  flagged = false,
}: {
  title: CanonTitle;
  onOpen: (title: CanonTitle) => void;
  flagged?: boolean;
}) {
  const errors = title.continuityErrors.length;
  return (
    <button type="button" className="row" onClick={() => onOpen(title)}>
      <span className={`row__thumb${title.poster ? "" : " row__thumb--empty"}`}>
        {title.poster ? (
          <img src={asset(`/posters/${title.id}.webp`)} alt="" loading="lazy" decoding="async" />
        ) : (
          <span>{title.title.slice(0, 1)}</span>
        )}
      </span>
      <span className="row__text">
        <span className="row__title">
          {flagged ? (
            <span className="row__warn" aria-label="Advertencia de continuidad">
              ⚠️
            </span>
          ) : null}
          {title.title}
        </span>
        <span className="row__meta">
          {title.timelineYear} · {title.universe}
        </span>
      </span>
      <span className={`row__verdict row__verdict--${title.importance}`}>
        <span className={`dot dot--${title.importance}`} />
        {verdictLabel(title)}
        {errors ? <em>· {errors} fallo{errors > 1 ? "s" : ""}</em> : null}
      </span>
    </button>
  );
}

function Convergence({
  onOpen,
  mobile,
}: {
  onOpen: (title: CanonTitle) => void;
  mobile: boolean;
}) {
  const titles = ["avengers-doomsday", "avengers-secret-wars"]
    .map((id) => getTitle(id))
    .filter((title): title is CanonTitle => Boolean(title));

  return (
    <div className={`convergence${mobile ? " convergence--mobile" : ""}`}>
      <p className="convergence__eyebrow">Convergencia final</p>
      <p className="convergence__caption">Todas las ramas caen aquí</p>
      <div className="convergence__row">
        {titles.map((title) => (
          <button
            key={title.id}
            type="button"
            className="convergence__card"
            onClick={() => onOpen(title)}
            aria-label={title.title}
          >
            <span className="convergence__poster">
              {title.poster ? <img src={asset(`/posters/${title.id}.webp`)} alt="" loading="lazy" /> : null}
            </span>
            <span>{title.title}</span>
            <small>{title.timelineYear}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
