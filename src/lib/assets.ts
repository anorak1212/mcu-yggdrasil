import type { SyntheticEvent } from "react";
import type { EmblemKey } from "./frame";
import { asset } from "./asset";

/** Logos reales servidos desde public/assets. */
export const LOGO: Record<EmblemKey, string> = {
  ff: asset("/assets/logo-ff.png"),
  spiderman: asset("/assets/logo-spiderman.png"),
  xmen: asset("/assets/logo-xmen.png"),
  avengers: asset("/assets/logo-avengers.png"),
};

/** Los archivos entregados pueden venir en .png o .webp: se prueba el otro formato. */
export const swapExtension = (event: SyntheticEvent<HTMLImageElement>) => {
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
