import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { CanonTitle } from "../lib/canon";
import { scene } from "../lib/scene";
import { buildTrack } from "../lib/track";
import { asset } from "../lib/asset";

interface Props {
  onOpen: (title: CanonTitle) => void;
  onProgress: (value: number) => void;
  onBreak: () => void;
  reduced: boolean;
}

const posterFor = (id: string) => asset(`/posters/${id}.webp`);

export interface ChronicleHandle {
  goTo: (ratio: number, smooth?: boolean) => void;
}

const Chronicle = forwardRef<ChronicleHandle, Props>(function Chronicle(
  { onOpen, onProgress, onBreak, reduced },
  ref,
) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [vw, setVw] = useState(() => window.innerWidth);
  const [vh, setVh] = useState(() => window.innerHeight);
  const track = useMemo(() => buildTrack(vw, vh), [vw, vh]);

  useImperativeHandle(
    ref,
    () => ({
      goTo: (ratio: number, smooth = true) => {
        const element = trackRef.current;
        if (!element) return;
        const max = Math.max(element.scrollWidth - element.clientWidth, 0);
        element.scrollTo({
          left: max * Math.min(1, Math.max(0, ratio)),
          behavior: smooth ? "smooth" : "auto",
        });
      },
    }),
    [],
  );

  useEffect(() => {
    const onResize = () => {
      setVw(window.innerWidth);
      setVh(window.innerHeight);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const element = trackRef.current;
    if (!element) return;
    let frame = 0;

    const sync = () => {
      frame = 0;
      const max = Math.max(element.scrollWidth - element.clientWidth, 1);
      const value = Math.min(1, Math.max(0, element.scrollLeft / max));
      scene.progress = value;
      onProgress(value);
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(sync);
    };

    element.addEventListener("scroll", onScroll, { passive: true });
    sync();
    return () => {
      element.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [onProgress, track.width]);

  useEffect(() => {
    const element = trackRef.current;
    if (!element) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement) return;
      const step = track.spacing * (event.shiftKey ? 2 : 1);
      if (event.key === "ArrowRight") {
        event.preventDefault();
        element.scrollBy({ left: step, behavior: reduced ? "auto" : "smooth" });
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        element.scrollBy({ left: -step, behavior: reduced ? "auto" : "smooth" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reduced, track.spacing]);

  const nudge = (direction: 1 | -1) => {
    trackRef.current?.scrollBy({
      left: track.spacing * direction,
      behavior: reduced ? "auto" : "smooth",
    });
  };

  return (
    <div className="chronicle" ref={trackRef}>
      <div className="chronicle__track" style={{ width: track.width }}>
        {track.stops.map((stop, index) => {
          const { title, x, side } = stop;
          return (
            <button
              key={title.id}
              type="button"
              className={`stop stop--${side}`}
              style={{
                left: x,
                width: track.cardW,
                animationDelay: `${Math.min(index * 26, 420)}ms`,
              }}
              onClick={() => onOpen(title)}
              aria-label={`${title.title}, ${title.timelineYear}`}
            >
              <span className="stop__tick" aria-hidden="true" />
              <span className="stop__poster">
                <span className="stop__frame">
                  {title.poster ? (
                    <img src={posterFor(title.id)} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <span className="stop__fallback">{title.title.slice(0, 1)}</span>
                  )}
                </span>
                <span className={`stop__glow stop__glow--${title.importance}`} aria-hidden="true" />
              </span>
              <span className="stop__meta">
                <span className="stop__year">{title.timelineYear}</span>
                <span className="stop__title">{title.title}</span>
                <span className="stop__verdict">
                  <span className={`dot dot--${title.importance}`} />
                  {title.importance === "green"
                    ? "Indispensable"
                    : title.importance === "yellow"
                      ? "Saltable"
                      : "Evitar"}
                </span>
              </span>
            </button>
          );
        })}

        <div className="release" style={{ left: track.ctaX }}>
          <p className="release__eyebrow">Endgame · 2023 · el haz se agrieta</p>
          <button type="button" className="release__button" onClick={onBreak}>
            <span className="release__ring" aria-hidden="true" />
            Romper la Sagrada Línea
            <small>Entrar al Acto II</small>
          </button>
          <p className="release__note">
            39 títulos esperan al otro lado: Loki, Sony, Fox, Blade y el Vacío.
          </p>
        </div>
      </div>

      <div className="nav-arrows" aria-hidden={false}>
        <button type="button" onClick={() => nudge(-1)} aria-label="Título anterior">
          ←
        </button>
        <button type="button" onClick={() => nudge(1)} aria-label="Título siguiente">
          →
        </button>
      </div>
    </div>
  );
});

export default Chronicle;
