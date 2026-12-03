/**
 * Genera src/data/canonTimeline.json, la base maestra de solo lectura.
 *
 * Entrada: src/data/_sources/marvelTimeline.json más la Saga Defenders agrupada.
 * Salida: un único archivo con los tres actos, los carriles del quiebre, las
 * ramas legacy, los saltos temporales explícitos y el catálogo de títulos.
 *
 * La clasificación (verde / amarillo / rojo), el año in-universe y el orden de
 * la lista maestra son la autoridad. Ningún otro dato los sobrescribe.
 *
 * Ejecutar con: npm run data
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RAW = new Map(
  JSON.parse(readFileSync(resolve(root, "src/data/_sources/marvelTimeline.json"), "utf8")).map((n) => [n.id, n]),
);

/** Sagas de Netflix agrupadas: una ficha por serie, no por temporada. */
const SYNTHETIC = [
  {
    id: "daredevil-nf",
    title: "Daredevil (Temporadas 1–3)",
    releaseYear: 2015,
    universe: "Earth-616",
    continuityErrors: [],
  },
  {
    id: "jessica-jones",
    title: "Jessica Jones (Temporadas 1–3)",
    releaseYear: 2015,
    universe: "Earth-616",
    continuityErrors: [],
  },
  {
    id: "luke-cage",
    title: "Luke Cage (Temporadas 1–2)",
    releaseYear: 2016,
    universe: "Earth-616",
    continuityErrors: [],
  },
  {
    id: "iron-fist",
    title: "Iron Fist (Temporadas 1–2)",
    releaseYear: 2016,
    universe: "Earth-616",
    continuityErrors: [],
  },
  {
    id: "punisher-nf",
    title: "The Punisher (Temporadas 1–2)",
    releaseYear: 2016,
    universe: "Earth-616",
    continuityErrors: [],
  },
];
SYNTHETIC.forEach((entry) => RAW.set(entry.id, entry));

/* ------------------------------------------------------ lista maestra */

const G = "green";
const Y = "yellow";
const R = "red";

/** 96 fichas en el orden exacto de la lista maestra. */
const MASTER = [
  // Acto I · Sagrada Línea
  ["first-avenger", "1943–1945", G],
  ["captain-marvel", "1995", R],
  ["iron-man", "2008", G],
  ["iron-man-2", "2010", Y],
  ["incredible-hulk", "2010", G],
  ["thor", "2010", G],
  ["avengers", "2012", G],
  ["thor-dark-world", "2013", R],
  ["iron-man-3", "2013", R],
  ["winter-soldier", "2014", G],
  ["guardians", "2014", G],
  ["gotg-2", "2014", G],
  ["age-of-ultron", "2015", G],
  ["ant-man", "2015", Y],
  ["civil-war", "2016", G],
  ["black-widow", "2016", Y],
  ["black-panther", "2016", G],
  ["homecoming", "2016", Y],
  ["doctor-strange", "2016–2017", G],
  ["ragnarok", "2017", G],
  ["ant-man-wasp", "2018", Y],
  ["infinity-war", "2018", G],
  ["endgame", "2023", G],

  // Acto II · tronco multiversal y Saga Defenders
  ["loki-s1", "Fuera del tiempo · 2012", G],
  ["daredevil-nf", "2015–2017", G],
  ["jessica-jones", "2015–2018", Y],
  ["luke-cage", "2016–2017", Y],
  ["iron-fist", "2016–2017", Y],
  ["defenders", "2016", Y],
  ["punisher-nf", "2016–2018", Y],
  ["wandavision", "2023", G],
  ["no-way-home", "2024", G],
  ["multiverse-of-madness", "2024", G],
  ["loki-s2", "Fuera del tiempo", G],

  // Acto II · ramas
  ["spider-man-2002", "2002", Y],
  ["spider-man-2", "2004", Y],
  ["spider-man-3", "2007", R],
  ["amazing-spider-man", "2012", Y],
  ["amazing-spider-man-2", "2014", Y],
  ["venom", "2018", R],
  ["venom-carnage", "2021", R],
  ["morbius", "2022", R],
  ["madame-web", "2003", R],
  ["venom-last-dance", "2024", R],
  ["kraven", "2024", R],
  ["first-class", "1962", G],
  ["origins-wolverine", "1845–1980", R],
  ["x-men", "2003", G],
  ["x2", "2003", G],
  ["last-stand", "2006", G],
  ["the-wolverine", "2013", Y],
  ["days-of-future-past", "2023 · Reinicio 1973", G],
  ["apocalypse", "1983", R],
  ["dark-phoenix", "1992", R],
  ["deadpool", "2016", Y],
  ["deadpool-2", "2018", Y],
  ["new-mutants", "2020", R],
  ["logan", "2029 · Futuro", G],
  ["blade", "1998", Y],
  ["blade-2", "2002", R],
  ["blade-trinity", "2004", R],
  ["daredevil-2003", "2003", Y],
  ["elektra-2005", "2005", R],
  ["fantastic-four-2005", "2005", Y],
  ["rise-silver-surfer", "2007", Y],
  ["deadpool-wolverine", "2024 · El Vacío", G],

  // Actos III-IV · copa del árbol y convergencia
  ["fantastic-four-first-steps", "1960s · Tierra-828", G],
  ["far-from-home", "2024", G],
  ["brand-new-day", "2026", G],
  ["falcon-winter-soldier", "2024", Y],
  ["hawkeye", "2024", Y],
  ["eternals", "2024", Y],
  ["shang-chi", "2024", R],
  ["love-and-thunder", "2024", Y],
  ["wakanda-forever", "2025", G],
  ["moon-knight", "2025", Y],
  ["ms-marvel", "2025", R],
  ["she-hulk", "2025", R],
  ["werewolf-by-night", "2025", Y],
  ["gotg-holiday", "2025", Y],
  ["secret-invasion", "2026", R],
  ["the-marvels", "2026", R],
  ["quantumania", "2026", Y],
  ["gotg-3", "2026", Y],
  ["echo", "2025", R],
  ["agatha-all-along", "2026", G],
  ["daredevil-born-again", "2026", G],
  ["born-again-s2", "2027", G],
  ["punisher-one-last-kill", "2027", Y],
  ["ironheart", "2026", R],
  ["brave-new-world", "2027", Y],
  ["thunderbolts", "2027", G],
  ["wonder-man", "2027", Y],
  ["visionquest", "2027", G],
  ["avengers-doomsday", "2027", G],
  ["avengers-secret-wars", "2028", G],
];

const MASTER_MAP = new Map(MASTER.map(([id, year, importance]) => [id, { year, importance }]));

/** Matices que la lista añade a la etiqueta base. */
const NOTES = {
  endgame: "Indispensable. Punto de quiebre de la Sagrada Línea.",
  "thor-dark-world": "No ver para nada. Resumen por curiosidad.",
  "iron-man-3": "No ver para nada. Resumen por curiosidad.",
  "daredevil-nf": "Indispensable. Conecta directamente con Born Again.",
  "loki-s2": "Indispensable. Nace el Árbol Yggdrasil.",
  logan: "Indispensable. Ser Ancla de la Tierra-10005.",
  "deadpool-wolverine": "Indispensable. Triple conexión desde Loki T2, Deadpool 2 y el eco de Logan 2029.",
  "secret-invasion": "No ver para nada. Resumen por curiosidad.",
  "the-marvels": "No ver para nada. Buscar resumen.",
};

const BASE_VERDICT = {
  green: "Indispensable.",
  yellow: "Buscar resumen.",
  red: "No ver para nada.",
};

/* ------------------------------------------------------------------ actos */

const ACT1 = MASTER.slice(0, 23).map(([id]) => id);

const ACT2_LANES = [
  {
    id: "central",
    label: "Tronco Multiversal",
    caption: "Loki, Wanda y la grieta madre · Tierra-616",
    tone: "gold",
    ids: ["loki-s1", "wandavision", "no-way-home", "multiverse-of-madness", "loki-s2"],
  },
  {
    id: "defenders",
    label: "Saga Defenders · Netflix",
    caption: "Daredevil, Jessica, Luke, Danny y Frank",
    tone: "emerald",
    ids: ["daredevil-nf", "jessica-jones", "luke-cage", "iron-fist", "defenders", "punisher-nf"],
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
    caption: "Tierra-10005 · 1845-2023",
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
  ["loki-s1", "daredevil-nf", "Bifurcación Netflix 616", "violet"],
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
    caption: "Tierra-96283 · Tierra-120703 · Tierra-688 · Tierra-616",
    ids: [
      "spider-man-2002",
      "spider-man-2",
      "spider-man-3",
      "amazing-spider-man",
      "amazing-spider-man-2",
      "no-way-home",
      "far-from-home",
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

const CONNECTIONS = [
  // el haz se rompe
  ["endgame", "loki-s1"],
  ["endgame", "far-from-home"],
  ["loki-s1", "loki-s2"],
  ["loki-s2", "avengers-doomsday"],
  // saga defenders
  ["loki-s1", "daredevil-nf"],
  ["daredevil-nf", "jessica-jones"],
  ["jessica-jones", "luke-cage"],
  ["luke-cage", "iron-fist"],
  ["iron-fist", "defenders"],
  ["defenders", "punisher-nf"],
  ["punisher-nf", "daredevil-born-again"],
  ["defenders", "daredevil-born-again"],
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
  ["born-again-s2", "punisher-one-last-kill"],
  ["multiverse-of-madness", "avengers-doomsday"],
  ["visionquest", "avengers-doomsday"],
  ["quantumania", "avengers-doomsday"],
  ["thunderbolts", "avengers-doomsday"],
  ["brave-new-world", "avengers-doomsday"],
  ["shang-chi", "avengers-doomsday"],
  ["avengers-doomsday", "avengers-secret-wars"],
];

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

const masterOrder = MASTER.map(([id]) => id);
const branchIds = Object.values(BRANCHES).flatMap((b) => b.ids ?? b.lanes.flatMap((l) => l.ids));
const allIds = [...new Set([...masterOrder, ...branchIds])];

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
  const master = MASTER_MAP.get(id);
  const importance = master?.importance ?? source.importance ?? "yellow";
  const timelineYear = master?.year ?? source.timelineYear;
  titles.push({
    id,
    title: source.title,
    timelineYear,
    releaseYear: source.releaseYear,
    universe: toSpanish(source.universe ?? "Earth-616"),
    branch: branchOf.get(id),
    importance,
    userVerdict: NOTES[id] ?? BASE_VERDICT[importance],
    continuityErrors: source.continuityErrors ?? [],
    connections: connections.get(id) ?? [],
    poster: existsSync(resolve(root, `public/posters/${id}.webp`)),
    act: actOf.get(id) ?? 3,
    lane: laneOf.get(id) ?? null,
  });
}

const file = {
  version: "4.0.0",
  generated: new Date().toISOString().slice(0, 10),
  policy:
    "Solo lectura. 100% live-action: Tierra-616, Saga Defenders de Netflix y ramas legacy adoptadas. Sin animación ni Marvel Television de ABC (Agents of S.H.I.E.L.D., Inhumans, Runaways, Cloak & Dagger, Helstrom). Daredevil: Born Again T3 excluida por decisión editorial.",
  legend: {
    green: "Indispensable",
    yellow: "Buscar resumen",
    red: "No ver para nada",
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
      caption: "Loki rompe el haz: tronco, Defenders y todas las ramas legacy",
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
