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
import type { EmblemKey } from "../lib/frame";
import { asset } from "../lib/asset";

interface Props {
  focus: EmblemKey | null;
  onFocus: (key: EmblemKey | null) => void;
  onOpen: (title: CanonTitle) => void;
  reduced: boolean;
}

const ACCENT: Record<EmblemKey, string> = {
  ff: "#fbbf24",
  spiderman: "#38bdf8",
  xmen: "#a855f7",
  avengers: "#10b981",
};

const verdictLabel = (title: CanonTitle) =>
  title.importance === "green" ? "Indispensable" : title.importance === "yellow" ? "Saltable" : "Evitar";

export function BranchPanel({ focus, onFocus, onOpen, reduced }: Props) {
  const active = focus ? branches[focus] : null;

  return (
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
              ← Volver al Árbol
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
    <button type="button" className={`row row--${title.importance}`} onClick={() => onOpen(title)}>
      <span className={`row__thumb${title.poster ? "" : " row__thumb--empty"}`}>
        {title.poster ? (
          <img src={asset(`/posters/${title.id}.webp`)} alt="" loading="lazy" decoding="async" />
        ) : (
          <span>{title.title.slice(0, 1)}</span>
        )}
        {errors ? <i className="row__badge" title={`${errors} error(es) de continuidad`}>⚠️</i> : null}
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
        {errors ? (
          <em>
            · {errors} fallo{errors > 1 ? "s" : ""}
          </em>
        ) : null}
      </span>
    </button>
  );
}

export function Convergence({
  onOpen,
  mobile,
}: {
  onOpen: (title: CanonTitle) => void;
  mobile: boolean;
}) {
  const titles = ["avengers-doomsday", "avengers-secret-wars"]
    .map((id) => getTitle(id))
    .filter((title): title is CanonTitle => Boolean(title));

  const upcoming = ["brand-new-day", "visionquest", "wonder-man", "born-again-s2", "born-again-s3"]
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
      <p className="convergence__sub">Estrenos 2027 – 2028</p>
      <ul className="convergence__upcoming">
        {upcoming.map((title) => (
          <li key={title.id}>
            <button type="button" onClick={() => onOpen(title)}>
              <span className={`dot dot--${title.importance}`} />
              <span>{title.title}</span>
              <small>{title.timelineYear}</small>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const FOUR = [
  { key: "ff" as const, tone: "#fbbf24" },
  { key: "spiderman" as const, tone: "#38bdf8" },
  { key: "xmen" as const, tone: "#a855f7" },
  { key: "avengers" as const, tone: "#10b981" },
];

export function DoomsdayPanel({
  onOpen,
  onClose,
  reduced,
}: {
  onOpen: (title: CanonTitle) => void;
  onClose: () => void;
  reduced: boolean;
}) {
  const doom = getTitle("avengers-doomsday");
  const secrets = getTitle("avengers-secret-wars");
  const releases = ["brand-new-day", "visionquest", "wonder-man", "born-again-s2", "punisher-one-last-kill", "born-again-s3"]
    .map((id) => getTitle(id))
    .filter((title): title is CanonTitle => Boolean(title));

  return (
    <motion.aside
      className="doom"
      initial={{ opacity: 0, y: reduced ? 0 : 22 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reduced ? 0 : 16 }}
      transition={{ duration: reduced ? 0 : 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      <header className="doom__head">
        <button type="button" className="pill pill--plain" onClick={onClose}>
          ← Volver al Árbol
        </button>
        <p className="doom__eyebrow">Acto IV · La convergencia final</p>
        <h2 className="doom__title">Avengers: Doomsday</h2>
        <p className="doom__caption">
          Los cuatro emblemas vierten su energía en un solo monolito. 2028.
        </p>
      </header>

      <div className="doom__branches">
        {FOUR.map(({ key, tone }) => {
          const branch = branches[key];
          return (
            <button
              key={key}
              type="button"
              className="doom__branch"
              style={{ borderColor: tone, color: tone }}
              onClick={() => onOpen(branchTitles(key)[0])}
            >
              <span>{branch.label}</span>
              <small>{branchTitles(key).length} títulos</small>
            </button>
          );
        })}
      </div>

      <div className="doom__posts">
        {[doom, secrets].filter((title): title is CanonTitle => Boolean(title)).map((title) => (
          <button key={title.id} type="button" className="doom__post" onClick={() => onOpen(title)}>
            <span className="doom__poster">
              {title.poster ? <img src={asset(`/posters/${title.id}.webp`)} alt="" loading="lazy" /> : null}
            </span>
            <span>{title.title}</span>
            <small>{title.timelineYear}</small>
          </button>
        ))}
      </div>

      <p className="doom__sub">Estrenos live-action 2027 – 2029</p>
      <div className="rows">
        {releases.map((title) => (
          <Row key={title.id} title={title} onOpen={onOpen} />
        ))}
      </div>
    </motion.aside>
  );
}
