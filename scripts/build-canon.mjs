/**
 * Genera src/data/canonTimeline.json, la base maestra de solo lectura.
 *
 * Entrada: src/data/_sources/marvelTimeline.json (títulos, años, veredictos y
 * errores de continuidad ya curados en el proyecto anterior).
 * Salida: un único archivo con los tres actos, las ramas legacy, los saltos
 * temporales explícitos y el catálogo de títulos. La aplicación no lee nada más.
 *
 * Ejecutar con: npm run data
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * El canon entregado (97 fichas, Doomsday 2028) manda sobre este generador,
 * que aún produce una versión anterior de 91 fichas. Sin --force no se
 * sobrescribe la base publicada.
 */
if (!process.argv.includes("--force")) {
  console.log("canonTimeline.json se conserva tal cual. Este generador produce una versión anterior; usa --force solo si quieres reemplazarla.");
  process.exit(0);
}

const RAW = new Map(
  JSON.parse(readFileSync(resolve(root, "src/data/_sources/marvelTimeline.json"), "utf8")).map((n) => [n.id, n]),
);

/* ------------------------------------------------------------------ actos */

/** Acto I: la línea sagrada, estrictamente cronológica. */
const ACT1 = [
  "first-avenger",
  "captain-marvel",
  "iron-man",
  "iron-man-2",
  "incredible-hulk",
  "thor",
  "avengers",
  "thor-dark-world",
  "iron-man-3",
  "winter-soldier",
  "guardians",
  "gotg-2",
  "age-of-ultron",
  "ant-man",
  "civil-war",
  "black-widow",
  "black-panther",
  "homecoming",
  "doctor-strange",
  "ragnarok",
  "ant-man-wasp",
  "infinity-war",
  "endgame",
];

/**
 * Acto II: el quiebre. Loki rompe el haz y de él se desprenden todos los
 * carriles. Cada carril es una rama física del tablero, no una lista suelta.
 */
const ACT2_LANES = [
  {
    id: "central",
    label: "Loki y el Caos Multiversal",
    caption: "La grieta madre · Tierra-616",
    tone: "gold",
    ids: ["far-from-home", "loki-s1", "wandavision", "no-way-home", "multiverse-of-madness", "loki-s2"],
  },
  {
    id: "raimi",
    label: "Spider-Man · Tierra-96283",
    caption: "Trilogía de Sam Raimi",
    tone: "gold",
    ids: ["spider-man-2002", "spider-man-2", "spider-man-3"],
  },
  {
    id: "webb",
    label: "Amazing Spider-Man · Tierra-120703",
    caption: "Duología de Marc Webb",
    tone: "azure",
    ids: ["amazing-spider-man", "amazing-spider-man-2"],
  },
  {
    id: "sony",
    label: "Sony · Tierra-688",
    caption: "Venom-Verse y derivados",
    tone: "azure",
    ids: ["venom", "venom-carnage", "morbius", "madame-web", "venom-last-dance", "kraven"],
  },
  {
    id: "fox-original",
    label: "X-Men Fox · Línea Original",
    caption: "Tierra-10005 · 1944-2023",
    tone: "violet",
    ids: [
      "first-class",
      "origins-wolverine",
      "x-men",
      "x2",
      "last-stand",
      "the-wolverine",
      "days-of-future-past",
    ],
  },
  {
    id: "fox-alterada",
    label: "X-Men Fox · Línea Alterada",
    caption: "Deadpool, Los Nuevos Mutantes y Logan",
    tone: "violet",
    ids: ["apocalypse", "dark-phoenix", "deadpool", "deadpool-2", "new-mutants", "logan"],
  },
  {
    id: "legacy",
    label: "Clásicos Legacy · El Vacío",
    caption: "Podados por la AVT y rescatados en 2024",
    tone: "emerald",
    ids: [
      "blade",
      "blade-2",
      "blade-trinity",
      "daredevil-2003",
      "elektra-2005",
      "fantastic-four-2005",
      "rise-silver-surfer",
    ],
  },
  {
    id: "convergencia",
    label: "Convergencia",
    caption: "Donde todos los carriles se tocan",
    tone: "gold",
    ids: ["deadpool-wolverine", "avengers-doomsday"],
  },
];

const ACT2 = [...new Set(ACT2_LANES.flatMap((lane) => lane.ids))];

/** Arcos etiquetados entre carriles. Solo se dibujan si ambos extremos existen. */
const JUMPS = [
  ["loki-s1", "spider-man-2002", "Bifurcación 96283", "violet"],
  ["loki-s1", "amazing-spider-man", "Bifurcación 120703", "violet"],
  ["loki-s1", "venom", "Bifurcación 688", "violet"],
  ["loki-s1", "first-class", "Bifurcación 10005", "violet"],
  ["loki-s1", "blade", "Bifurcación al Vacío", "violet"],
  ["days-of-future-past", "x-men", "Reinicio 1973", "violet"],
  ["spider-man-3", "no-way-home", "Salto a No Way Home", "gold"],
  ["amazing-spider-man-2", "no-way-home", "Salto a No Way Home", "gold"],
  ["venom-carnage", "no-way-home", "Simbionte en la 616", "gold"],
  ["last-stand", "deadpool-wolverine", "Podados al Vacío", "emerald"],
  ["logan", "deadpool-wolverine", "Paradoja Ser Ancla 2029", "emerald"],
  ["elektra-2005", "deadpool-wolverine", "Rescate del Vacío", "emerald"],
  ["deadpool-2", "deadpool-wolverine", "Tras el Vacío", "emerald"],
  ["deadpool-wolverine", "avengers-doomsday", "Puerta a Doomsday", "gold"],
  ["loki-s2", "deadpool-wolverine", "El tronco ya sostiene las ramas", "gold"],
];

/* ------------------------------------------------------------------ ramas */

const BRANCHES = {
  ff: {
    label: "4 Fantásticos",
    title: "Los Cuatro Fantásticos",
    caption: "Tierra-828 y el doble intento de Fox",
    ids: ["fantastic-four-first-steps", "fantastic-four-2005", "rise-silver-surfer"],
  },
  spiderman: {
    label: "Spider-Man",
    title: "La Telaraña del Multiverso",
    caption: "Tierra-96283 · Tierra-120703 · Tierra-688 · Tierra-1610B",
    ids: [
      "spider-man-2002",
      "spider-man-2",
      "spider-man-3",
      "amazing-spider-man",
      "amazing-spider-man-2",
      "no-way-home",
      "brand-new-day",
      "venom",
      "venom-carnage",
      "morbius",
      "madame-web",
      "venom-last-dance",
      "kraven",
    ],
  },
  xmen: {
    label: "X-Men",
    title: "Tierra-10005, Partida en Dos",
    caption: "Fox · 1962 — 2029 · Ser Ancla: Logan",
    lanes: [
      {
        id: "original",
        label: "Línea Original",
        caption: "La que la AVT abandonó en 1973",
        ids: [
          "first-class",
          "origins-wolverine",
          "x-men",
          "x2",
          "last-stand",
          "the-wolverine",
          "days-of-future-past",
        ],
      },
      {
        id: "alterada",
        label: "Línea Alterada",
        caption: "La que sobrevive al borrado de Días del Futuro Pasado",
        ids: ["apocalypse", "dark-phoenix", "deadpool", "deadpool-2", "new-mutants", "logan"],
      },
      {
        id: "void",
        label: "El Vacío · 2024",
        caption: "Rescatados por la AVT antes de ser podados",
        ids: ["blade", "blade-2", "blade-trinity", "daredevil-2003", "elektra-2005"],
      },
      {
        id: "ancla",
        label: "Convergencia",
        caption: "Donde las tres líneas se tocan",
        ids: ["deadpool-wolverine"],
      },
    ],
  },
  avengers: {
    label: "Avengers",
    title: "Fases IV, V y VI de Tierra-616",
    caption: "2023 — 2028 · Hacia Doomsday",
    ids: [
      "wandavision",
      "falcon-winter-soldier",
      "hawkeye",
      "eternals",
      "shang-chi",
      "love-and-thunder",
      "wakanda-forever",
      "moon-knight",
      "ms-marvel",
      "she-hulk",
      "werewolf-by-night",
      "gotg-holiday",
      "multiverse-of-madness",
      "secret-invasion",
      "the-marvels",
      "quantumania",
      "gotg-3",
      "echo",
      "agatha-all-along",
      "daredevil-born-again",
      "born-again-s2",
      "punisher-one-last-kill",
      "ironheart",
      "brave-new-world",
      "thunderbolts",
      "wonder-man",
      "visionquest",
      "born-again-s3",
    ],
  },
  doomsday: {
    label: "Doomsday",
    title: "La Convergencia Final",
    caption: "Todas las ramas caen aquí",
    ids: ["avengers-doomsday", "avengers-secret-wars"],
  },
};

/* ---------------------------------------------------- saltos temporales */

/**
 * Aristas explícitas entre universos. Solo se conservan las que apuntan a un
 * título existente; el resto se descarta al montar el archivo.
 */
const CONNECTIONS = [
  // el haz se rompe
  ["endgame", "loki-s1"],
  ["endgame", "far-from-home"],
  ["loki-s1", "loki-s2"],
  ["loki-s2", "avengers-doomsday"],
  // telaraña
  ["far-from-home", "no-way-home"],
  ["spider-man-2002", "no-way-home"],
  ["spider-man-2", "no-way-home"],
  ["spider-man-3", "no-way-home"],
  ["amazing-spider-man", "no-way-home"],
  ["amazing-spider-man-2", "no-way-home"],
  ["venom-carnage", "no-way-home"],
  ["no-way-home", "multiverse-of-madness"],
  ["no-way-home", "brand-new-day"],
  ["brand-new-day", "avengers-doomsday"],
  // fox hacia el vacío
  ["first-class", "days-of-future-past"],
  ["x-men", "deadpool-wolverine"],
  ["x2", "deadpool-wolverine"],
  ["last-stand", "deadpool-wolverine"],
  ["origins-wolverine", "deadpool-2"],
  ["the-wolverine", "deadpool-wolverine"],
  ["days-of-future-past", "deadpool-wolverine"],
  ["apocalypse", "deadpool-wolverine"],
  ["dark-phoenix", "deadpool-wolverine"],
  ["logan", "deadpool-wolverine"],
  ["blade", "deadpool-wolverine"],
  ["blade-2", "deadpool-wolverine"],
  ["blade-trinity", "deadpool-wolverine"],
  ["daredevil-2003", "deadpool-wolverine"],
  ["elektra-2005", "deadpool-wolverine"],
  ["deadpool", "deadpool-2"],
  ["deadpool-2", "deadpool-wolverine"],
  ["deadpool-wolverine", "avengers-doomsday"],
  // cuatro fantásticos
  ["fantastic-four-first-steps", "avengers-doomsday"],
  ["fantastic-four-2005", "avengers-doomsday"],
  ["rise-silver-surfer", "avengers-doomsday"],
  // fases IV-VI
  ["wandavision", "agatha-all-along"],
  ["wandavision", "multiverse-of-madness"],
  ["wandavision", "visionquest"],
  ["daredevil-born-again", "born-again-s2"],
  ["multiverse-of-madness", "avengers-doomsday"],
  ["visionquest", "avengers-doomsday"],
  ["quantumania", "avengers-doomsday"],
  ["thunderbolts", "avengers-doomsday"],
  ["brave-new-world", "avengers-doomsday"],
  ["shang-chi", "avengers-doomsday"],
  ["avengers-doomsday", "avengers-secret-wars"],
];

/* ------------------------------------------------------------ correcciones */

/**
 * Ajustes editoriales sobre los datos crudos. Lo que no aparece aquí conserva
 * el veredicto ya curado en la fuente.
 */
const OVERRIDES = {
  "captain-marvel": {
    importance: "red",
    userVerdict:
      "Prescindible. Su única función real es presentar a Carol antes de Endgame; el resto es relleno de 1995.",
  },
  "what-if-s1": {
    importance: "yellow",
    userVerdict: "Antología animada. Aporta tono y variantes, no trama que sostenga el árbol.",
  },
  "far-from-home": {
    userVerdict: "Epílogo del Blip y primera mentira sobre el multiverso. Puerta del Acto II.",
  },
  "spider-man-2002": {
    userVerdict: "El origen que enseñó a Hollywood a adaptar cómics. Canon por No Way Home.",
  },
  "venom-last-dance": {
    importance: "red",
    userVerdict:
      "Cierre de una trilogía que nunca supo qué tono quería. Solo cuenta el simbionte que queda en la Tierra-616.",
  },
  "daredevil-2003": {
    importance: "red",
    userVerdict: "Evitar. El Matt Murdock de Affleck sobrevive al Vacío por pura obstinación del guion.",
  },
  "elektra-2005": {
    importance: "red",
    userVerdict: "Evitar. Spin-off sin película que lo sostenga.",
  },
  "deadpool-wolverine": {
    userVerdict:
      "La paradoja del Ser Ancla resuelta a golpes. Nodo central del árbol y puerta de Doomsday.",
  },
  "avengers-doomsday": {
    userVerdict: "El cruce que debería reunir el multiverso. Todas las ramas llegan aquí.",
  },
};

/* ------------------------------------------------------------------ montaje */

const toSpanish = (value) =>
  value
    .replace(/Earth-/g, "Tierra-")
    .replace(/\s*\(Línea Original\)/, " · Línea Original")
    .replace(/\s*\(Línea Alterada\)/, " · Línea Alterada")
    .replace(/^Blade \(New Line\)$/, "Tierra-26320 · New Line");

const branchOf = new Map();
const actOf = new Map();
ACT1.forEach((id) => {
  branchOf.set(id, "sacred");
  actOf.set(id, 1);
});
ACT2.forEach((id) => {
  branchOf.set(id, "fracture");
  actOf.set(id, 2);
});

const laneOf = new Map();
for (const [key, spec] of Object.entries(BRANCHES)) {
  if (spec.lanes) {
    for (const lane of spec.lanes) {
      for (const id of lane.ids) {
        branchOf.set(id, key);
        laneOf.set(id, lane.id);
      }
    }
  } else {
    for (const id of spec.ids) branchOf.set(id, key);
  }
}

const allIds = [...ACT1, ...ACT2, ...Object.values(BRANCHES).flatMap((b) => b.ids ?? b.lanes.flatMap((l) => l.ids))];

const missing = allIds.filter((id) => !RAW.has(id));
if (missing.length) throw new Error(`Ids sin datos crudos: ${missing.join(", ")}`);

const known = new Set(allIds);
const connections = new Map();
for (const [from, to] of CONNECTIONS) {
  if (!known.has(from) || !known.has(to)) continue;
  const list = connections.get(from) ?? [];
  if (!list.includes(to)) list.push(to);
  connections.set(from, list);
}

const jumps = JUMPS.filter(([from, to]) => known.has(from) && known.has(to)).map(
  ([from, to, label, tone]) => ({ from, to, label, tone }),
);

const titles = [];
const seen = new Set();

for (const id of allIds) {
  if (seen.has(id)) continue;
  seen.add(id);
  const source = RAW.get(id);
  const override = OVERRIDES[id] ?? {};
  const act = actOf.get(id) ?? 3;
  titles.push({
    id,
    title: source.title,
    timelineYear: source.timelineYear,
    releaseYear: source.releaseYear,
    universe: toSpanish(source.universe),
    branch: branchOf.get(id),
    importance: override.importance ?? source.importance,
    userVerdict: override.userVerdict ?? source.userVerdict,
    continuityErrors: source.continuityErrors ?? [],
    connections: connections.get(id) ?? [],
    poster: existsSync(resolve(root, `public/posters/${id}.webp`)),
    act,
    lane: laneOf.get(id) ?? null,
  });
}

const file = {
  version: "3.0.0",
  generated: new Date().toISOString().slice(0, 10),
  policy:
    "Solo lectura. 100% live-action: Tierra-616 y ramas legacy adoptadas. Sin animación (What If…?, X-Men '97, Spider-Verse, I Am Groot, Marvel Zombies, Your Friendly Neighborhood Spider-Man, Eyes of Wakanda) ni Marvel Television (Agents of S.H.I.E.L.D., Inhumans, Runaways, Cloak & Dagger, Helstrom).",
  legend: {
    green: "Indispensable",
    yellow: "Saltable / Extra",
    red: "Evitar",
  },
  acts: {
    act1: {
      id: "act1",
      numeral: "Acto I",
      title: "La Sagrada Línea del Tiempo",
      caption: "1943 — 2023 · Tierra-616 sin una sola grieta",
      ids: ACT1,
    },
    act2: {
      id: "act2",
      numeral: "Acto II",
      title: "El Quiebre Eléctrico",
      caption: "Loki rompe el haz y de él caen todas las ramas legacy",
      ids: ACT2,
      lanes: ACT2_LANES,
      jumps,
      release: "loki-s2",
      convergence: ["deadpool-wolverine", "avengers-doomsday"],
    },
    act3: {
      id: "act3",
      numeral: "Acto III",
      title: "El Árbol Yggdrasil",
      caption: "Cuatro ramas, un solo tronco, una convergencia",
      emblems: ["ff", "spiderman", "xmen", "avengers"],
      convergence: ["avengers-doomsday", "avengers-secret-wars"],
    },
  },
  branches: BRANCHES,
  titles,
};

writeFileSync(resolve(root, "src/data/canonTimeline.json"), `${JSON.stringify(file, null, 2)}\n`, "utf8");

/* --------------------------------------------------------------- reporte */

const count = (list) => {
  const acc = { green: 0, yellow: 0, red: 0 };
  list.forEach((id) => {
    const title = titles.find((t) => t.id === id);
    if (title) acc[title.importance] += 1;
  });
  return acc;
};
const fmt = (c) => `${c.green}V ${c.yellow}A ${c.red}R`;
const act3Ids = titles.filter((t) => t.act === 3).map((t) => t.id);

console.log(`canonTimeline.json · ${titles.length} títulos · ${titles.filter((t) => t.poster).length} con póster`);
console.log(`  Acto I    ${String(ACT1.length).padStart(2)} · ${fmt(count(ACT1))}`);
console.log(`  Acto II   ${String(ACT2.length).padStart(2)} · ${fmt(count(ACT2))}`);
console.log(`  Acto III  ${String(act3Ids.length).padStart(2)} · ${fmt(count(act3Ids))}`);
for (const [key, spec] of Object.entries(BRANCHES)) {
  const ids = spec.ids ?? spec.lanes.flatMap((l) => l.ids);
  console.log(`    ${key.padEnd(9)} ${String(ids.length).padStart(2)} · ${fmt(count(ids))}`);
}
console.log(
  `  conexiones ${[...connections.values()].reduce((n, l) => n + l.length, 0)} · errores ${titles.reduce((n, t) => n + t.continuityErrors.length, 0)}`,
);
const noPoster = titles.filter((t) => !t.poster).map((t) => t.id);
if (noPoster.length) console.log(`  sin póster: ${noPoster.join(", ")}`);
