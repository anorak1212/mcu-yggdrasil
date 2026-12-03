import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { actLabel, getTitle, type CanonTitle } from "../lib/canon";
import { asset } from "../lib/asset";

interface Props {
  title: CanonTitle | null;
  onClose: () => void;
  onOpen: (title: CanonTitle) => void;
  reduced: boolean;
}

const verdictCopy = (title: CanonTitle) =>
  title.importance === "green"
    ? { label: "Indispensable", text: "Sin este título, el árbol no se sostiene." }
    : title.importance === "yellow"
      ? { label: "Saltable / Extra", text: "Aporta contexto, no estructura. Se puede omitir." }
      : { label: "Evitar", text: "Prescindible. Consume tiempo sin devolver trama." };

export default function PosterModal({ title, onClose, onOpen, reduced }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!title) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [title, onClose]);

  const links = title
    ? title.connections.map((id) => getTitle(id)).filter((item): item is CanonTitle => Boolean(item))
    : [];

  return (
    <AnimatePresence>
      {title ? (
        <motion.div
          className="modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.22 }}
          onClick={onClose}
          role="presentation"
        >
          <motion.div
            className="modal__panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            initial={{ opacity: 0, scale: reduced ? 1 : 0.96, y: reduced ? 0 : 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: reduced ? 1 : 0.98, y: reduced ? 0 : 10 }}
            transition={{ duration: reduced ? 0 : 0.32, ease: [0.16, 1, 0.3, 1] }}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="modal__close"
              onClick={onClose}
              ref={closeRef}
              aria-label="Cerrar ficha"
            >
              ✕
            </button>

            <div className="modal__media">
              {title.poster ? (
                <img src={asset(`/posters/${title.id}.webp`)} alt={`Póster de ${title.title}`} />
              ) : (
                <div className="modal__fallback">
                  <span>{title.title}</span>
                  <small>Sin póster en el archivo</small>
                </div>
              )}
              <span className={`modal__seal modal__seal--${title.importance}`}>
                <span className={`dot dot--${title.importance}`} />
                {verdictCopy(title).label}
              </span>
            </div>

            <div className="modal__body">
              <p className="modal__eyebrow">
                {actLabel(title)} · {title.universe}
              </p>
              <h2 id="modal-title" className="modal__title">
                {title.title}
              </h2>

              <dl className="modal__facts">
                <div>
                  <dt>Cronología</dt>
                  <dd>{title.timelineYear}</dd>
                </div>
                <div>
                  <dt>Estreno</dt>
                  <dd>{title.releaseYear}</dd>
                </div>
                <div>
                  <dt>Rama</dt>
                  <dd>{title.branch === "sacred" ? "Sagrada Línea" : title.lane ?? title.branch}</dd>
                </div>
              </dl>

              <p className="modal__verdict">{title.userVerdict}</p>
              <p className="modal__hintline">{verdictCopy(title).text}</p>

              <section className="modal__errors">
                <h3>
                  {title.continuityErrors.length
                    ? `⚠️ Errores de continuidad · ${title.continuityErrors.length}`
                    : "Errores de continuidad"}
                </h3>
                {title.continuityErrors.length ? (
                  <ul>
                    {title.continuityErrors.map((error) => (
                      <li key={error}>{error}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="modal__clean">Ninguno registrado. Esta pieza encaja sin grietas.</p>
                )}
              </section>

              {links.length ? (
                <section className="modal__links">
                  <h3>Saltos temporales</h3>
                  <div>
                    {links.map((link) => (
                      <button
                        key={link.id}
                        type="button"
                        className="pill pill--plain"
                        onClick={() => onOpen(link)}
                      >
                        {link.title} →
                      </button>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
