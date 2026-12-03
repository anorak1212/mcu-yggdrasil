import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BranchPanel, Convergence, DoomsdayPanel } from "./components/BranchPanel";
import Chronicle, { type ChronicleHandle } from "./components/Chronicle";
import FractureBoard from "./components/FractureBoard";
import CosmicScene from "./three/CosmicScene";
import PosterModal from "./components/PosterModal";
import {
  fractureTitles,
  titles,
  tally,
  totalErrors,
  type CanonTitle,
} from "./lib/canon";
import type { EmblemKey } from "./lib/frame";
import { usePrefersReducedMotion } from "./lib/motion";
import { asset } from "./lib/asset";

type View = "line" | "fracture" | "tree";

const LEGEND = [
  { tone: "green", label: "Indispensable" },
  { tone: "yellow", label: "Saltable / Extra" },
  { tone: "red", label: "Evitar" },
] as const;

export default function App() {
  const reduced = usePrefersReducedMotion();
  const chronicleRef = useRef<ChronicleHandle>(null);
  const [view, setView] = useState<View>("line");
  const [progress, setProgress] = useState(0);
  const [focus, setFocus] = useState<EmblemKey | null>(null);
  const [selected, setSelected] = useState<CanonTitle | null>(null);
  const [warp, setWarp] = useState(false);
  const [help, setHelp] = useState(false);
  const [doom, setDoom] = useState(false);
  const [vw, setVw] = useState(() => window.innerWidth);

  useEffect(() => {
    const onResize = () => setVw(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const openTitle = useCallback((title: CanonTitle) => setSelected(title), []);
  const closeTitle = useCallback(() => setSelected(null), []);

  const release = useCallback(() => {
    setHelp(false);
    setDoom(false);
    setFocus(null);
    setWarp(true);
    setView("tree");
    window.setTimeout(() => setWarp(false), 1400);
  }, []);

  const breakLine = useCallback(() => {
    setHelp(false);
    setDoom(false);
    setView("fracture");
  }, []);

  const goLine = useCallback(
    (ratio: number) => {
      setHelp(false);
      setDoom(false);
      setView("line");
      setFocus(null);
      requestAnimationFrame(() => chronicleRef.current?.goTo(ratio, !reduced));
    },
    [reduced],
  );

  const focusEmblem = useCallback((key: EmblemKey) => {
    setDoom(false);
    setFocus((current) => (current === key ? null : key));
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (help) {
        setHelp(false);
        return;
      }
      if (selected) return;
      if (doom) {
        setDoom(false);
        return;
      }
      if (focus) setFocus(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doom, focus, help, selected]);

  const stage =
    view === "tree"
      ? doom
        ? "Acto IV · Doomsday"
        : "Acto III · Árbol Yggdrasil"
      : view === "fracture"
        ? "Acto II · El quiebre"
        : "Acto I · La Sagrada Línea";

  return (
    <div className="app">
      <div className="scene">
        <CosmicScene
          mode={view === "tree" ? "tree" : "line"}
          doom={view === "tree" && doom}
          paused={view === "fracture"}
          focus={focus}
          progress={view === "fracture" ? 0.82 : progress}
          tear={view === "fracture"}
          reduced={reduced}
          onFocus={focusEmblem}
        />
      </div>
      <div className="vignette" aria-hidden="true" />

      <header className="topbar">
        <div className="brand">
          <img
            className="brand__mark"
            src={asset("/assets/miss-minutes.png")}
            alt=""
            width={40}
            height={40}
            onError={(event) => {
              event.currentTarget.style.visibility = "hidden";
            }}
          />
          <div>
            <p className="brand__name">MCU // Yggdrasil Timeline</p>
            <p className="brand__stage">
              {stage} · {titles.length} títulos · {tally.green} indispensables
            </p>
          </div>
        </div>

        <div className="topbar__tools">
          <p className="topbar__count">
            {view === "fracture"
              ? `${fractureTitles.length} títulos · 5 carriles`
              : `${totalErrors} fallos de continuidad`}
          </p>
          <div className="help">
            <button
              type="button"
              className="pill"
              aria-expanded={help}
              onClick={() => setHelp((value) => !value)}
            >
              Cómo ver / Leyenda
            </button>
            {help ? (
              <div className="help__panel">
                <p className="legend__title">Veredicto fijo</p>
                <ul className="legend__list">
                  {LEGEND.map((item) => (
                    <li key={item.tone} className="legend__item">
                      <span className={`dot dot--${item.tone}`} />
                      {item.label}
                    </li>
                  ))}
                </ul>
                <p>
                  <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> recorren la línea y el
                  tablero. Un póster abre su ficha con año cronológico y fallos de continuidad.
                </p>
                <p>
                  El Acto II se arrastra con el ratón: cinco carriles horizontales, rayos violetas de bifurcación y
                  saltos dorados. En el árbol, un emblema acerca la cámara a su rama.
                </p>
                <p>Los veredictos son de solo lectura.</p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="progress" aria-hidden="true">
          <div
            className="progress__fill"
            style={{
              width:
                view === "line"
                  ? `${Math.round(progress * 100)}%`
                  : view === "fracture"
                    ? "62%"
                    : "100%",
            }}
          />
        </div>
      </header>

      <div className={view === "line" ? "layer" : "layer layer--out"} aria-hidden={view !== "line"}>
        <Chronicle
          ref={chronicleRef}
          onOpen={openTitle}
          onProgress={setProgress}
          onBreak={breakLine}
          reduced={reduced}
        />
      </div>

      {view === "fracture" ? (
        <div className="layer layer--fracture">
          <FractureBoard onOpen={openTitle} onRelease={release} reduced={reduced} />
        </div>
      ) : null}

      {view === "tree" ? (
        <>
          {!doom ? (
            <p className="tree__caption">
              <span>Acto III</span> El tronco sostiene todas las ramas, también las que la AVT quiso
              podar. Pulsa un emblema.
            </p>
          ) : null}
          {!doom ? <Convergence onOpen={openTitle} mobile={vw < 820} /> : null}
          {!doom ? <BranchPanel focus={focus} onFocus={setFocus} onOpen={openTitle} reduced={reduced} /> : null}
          <AnimatePresence>
            {doom ? (
              <DoomsdayPanel onOpen={openTitle} onClose={() => setDoom(false)} reduced={reduced} />
            ) : null}
          </AnimatePresence>
        </>
      ) : null}

      <nav className="actnav" aria-label="Navegación entre actos">
        <button
          type="button"
          className={view === "line" ? "actnav__item actnav__item--on" : "actnav__item"}
          onClick={() => goLine(0)}
        >
          <span>1</span> Sagrada Línea
        </button>
        <button
          type="button"
          className={view === "fracture" ? "actnav__item actnav__item--on" : "actnav__item"}
          onClick={breakLine}
        >
          <span>2</span> Quiebre
        </button>
        <button
          type="button"
          className={view === "tree" && !doom ? "actnav__item actnav__item--on" : "actnav__item"}
          onClick={() => {
            setDoom(false);
            if (view === "tree") {
              setFocus(null);
              return;
            }
            release();
          }}
        >
          <span>3</span> Árbol Yggdrasil
        </button>
        <button
          type="button"
          className={view === "tree" && doom ? "actnav__item actnav__item--on" : "actnav__item"}
          onClick={() => {
            setFocus(null);
            setView("tree");
            setDoom(true);
          }}
        >
          <span>4</span> Doomsday
        </button>
      </nav>

      <AnimatePresence>
        {warp ? (
          <motion.div
            className="warp"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.5 }}
          >
            <motion.span
              className="warp__ring"
              initial={{ scale: reduced ? 1 : 0.1, opacity: 0.9 }}
              animate={{ scale: reduced ? 1 : 3.4, opacity: 0 }}
              transition={{ duration: reduced ? 0 : 1.25, ease: [0.16, 1, 0.3, 1] }}
            />
            <p className="warp__text">Formando Yggdrasil…</p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <PosterModal title={selected} onClose={closeTitle} onOpen={openTitle} reduced={reduced} />
    </div>
  );
}
