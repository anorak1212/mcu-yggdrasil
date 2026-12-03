# MCU // Yggdrasil Timeline

Línea temporal live-action del multiverso Marvel en tres actos: la Sagrada Línea, el quiebre eléctrico y el Árbol Yggdrasil. React + Vite + Three.js.

## Qué contiene

- **Acto I · Sagrada Línea.** 23 títulos de Tierra-616 en orden cronológico in-universe, sobre un haz dorado.
- **Acto II · El Quiebre.** 44 títulos en carriles: tronco multiversal, Saga Defenders de Netflix, ramas Raimi, Webb, Sony, Fox original y alterada, clásicos legacy y convergencia. Los rayos marcan bifurcaciones y saltos.
- **Acto III · Yggdrasil.** Árbol 3D con cuatro emblemas (4 Fantásticos, Spider-Man, X-Men, Avengers) y sus ramas.
- **Acto IV · Doomsday.** Convergencia final y estrenos 2026–2027.

Cada ficha es de solo lectura: importancia (`verde` / `amarillo` / `rojo`), veredicto y fallos de continuidad se generan en `src/data/canonTimeline.json`.

## Datos

La base canónica se regenera desde `src/data/_sources/marvelTimeline.json`:

```bash
npm run data
```

96 títulos. Sin animación ni Marvel Television de ABC. *Daredevil: Born Again T3* queda fuera por decisión editorial. La Saga Defenders se agrupa por serie, no por temporada.

## Desarrollo

```bash
npm install
npm run dev
npm run build
```

## Despliegue

GitHub Pages sirve el sitio bajo `/mcu-yggdrasil/`. El flujo `.github/workflows/deploy.yml` compila y publica en cada push a `main`. En local la base es `/`.
