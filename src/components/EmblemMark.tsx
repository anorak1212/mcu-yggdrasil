import type { EmblemKey } from "../lib/frame";

/**
 * Cuatro marcas vectoriales estilizadas. No son logotipos oficiales: son
 * emblemas de navegación, monocromos, para que el color lo ponga la rama.
 */
export default function EmblemMark({ kind }: { kind: EmblemKey }) {
  if (kind === "ff") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.85" />
        <circle cx="32" cy="32" r="21" fill="none" stroke="currentColor" strokeWidth="0.9" opacity="0.4" />
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontFamily="Palatino Linotype, Georgia, serif"
          fontSize="34"
          fontWeight="700"
          fill="currentColor"
        >
          4
        </text>
      </svg>
    );
  }

  if (kind === "spiderman") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none">
          <path d="M32 24c-4 0-7 3.4-7 8s3 9 7 9 7-4.4 7-9-3-8-7-8Z" />
          <path d="M32 21v-8M32 41v9" />
          <path d="M25 26c-4-4-8-6-12-6M25 34c-4 2-9 2-13 1M39 26c4-4 8-6 12-6M39 34c4 2 9 2 13 1" />
          <path d="M26 38c-3 4-7 6-11 7M38 38c3 4 7 6 11 7" />
          <path d="M27 30c-6-1-11-1-16 0M37 30c6-1 11-1 16 0" opacity="0.65" />
        </g>
        <circle cx="32" cy="31" r="2.6" fill="currentColor" />
      </svg>
    );
  }

  if (kind === "xmen") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.8" />
        <g fill="currentColor">
          <path d="M32 12c3 8 7 14 14 19-7 1-12 3-16 8-2-7-5-11-11-15 6-2 10-5 13-12Z" opacity="0.55" />
          <path d="M32 52c-3-8-7-14-14-19 7-1 12-3 16-8 2 7 5 11 11 15-6 2-10 5-13 12Z" opacity="0.9" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.7" />
      <path d="M32 11v9M14 52h36" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      <path
        d="M32 14 19 50M32 14l13 36M24 38h16"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path d="M38 20 56 12 48 30" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.8" />
      <circle cx="56" cy="12" r="2" fill="currentColor" />
    </svg>
  );
}
