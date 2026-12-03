import raw from "../data/canonTimeline.json";

/**
 * Única puerta de entrada a la base canónica. El JSON es de solo lectura:
 * no hay almacén de ediciones, ni `localStorage`, ni botón de exportar.
 * Si un título no está aquí, no existe.
 */

export type Importance = "green" | "yellow" | "red";

export type BranchKey = "sacred" | "fracture" | "ff" | "spiderman" | "xmen" | "avengers" | "doomsday";

export interface CanonTitle {
  id: string;
  title: string;
  timelineYear: string;
  releaseYear: number;
  universe: string;
  branch: BranchKey;
  importance: Importance;
  userVerdict: string;
  continuityErrors: string[];
  connections: string[];
  poster: boolean;
  act: 1 | 2 | 3;
  lane: string | null;
}

export interface Lane {
  id: string;
  label: string;
  caption: string;
  ids: string[];
}

export interface Branch {
  label: string;
  title: string;
  caption: string;
  ids?: string[];
  lanes?: Lane[];
}

export interface Act2Jump {
  from: string;
  to: string;
  label: string;
  tone: "violet" | "gold" | "azure" | "emerald";
  style?: "bolt" | "dotted" | "strike";
}

export interface Act2Lane {
  id: string;
  label: string;
  caption: string;
  tone: "violet" | "gold" | "azure" | "emerald";
  ids: string[];
}

export interface ActSpec {
  id: string;
  numeral: string;
  title: string;
  caption: string;
  /** El Acto III no se recorre en línea: se organiza por emblemas. */
  ids?: string[];
  lanes?: Act2Lane[];
  jumps?: Act2Jump[];
  release?: string;
  emblems?: string[];
  convergence?: string[];
}

interface CanonFile {
  version: string;
  generated: string;
  policy: string;
  legend: Record<Importance, string>;
  acts: Record<"act1" | "act2" | "act3", ActSpec>;
  branches: Record<BranchKey, Branch>;
  titles: CanonTitle[];
}

const data = raw as unknown as CanonFile;

export const titles = data.titles;
export const legend = data.legend;
export const acts = data.acts;
export const branches = data.branches;

const byId = new Map(titles.map((title) => [title.id, title]));

export const getTitle = (id: string | null | undefined): CanonTitle | undefined =>
  id ? byId.get(id) : undefined;

const resolve = (ids: string[] | undefined): CanonTitle[] =>
  (ids ?? []).map((id) => byId.get(id)).filter((title): title is CanonTitle => Boolean(title));

export const sacredLine = resolve(acts.act1.ids);
export const fractureTitles = resolve(acts.act2.ids);
export const chronicle = sacredLine;
export const act2Lanes = acts.act2.lanes ?? [];
export const act2Jumps = acts.act2.jumps ?? [];
export const act2Release = acts.act2.release ?? null;
export const act2Convergence = resolve(acts.act2.convergence);

export const branchTitles = (key: BranchKey): CanonTitle[] => {
  const branch = branches[key];
  if (!branch) return [];
  return resolve(branch.lanes ? branch.lanes.flatMap((lane) => lane.ids) : branch.ids);
};

export const laneTitles = (key: BranchKey, laneId: string): CanonTitle[] => {
  const lane = branches[key]?.lanes?.find((item) => item.id === laneId);
  return resolve(lane?.ids);
};

export const convergence = resolve(acts.act3.convergence);
export const emblemKeys = (acts.act3.emblems ?? []) as Array<Exclude<BranchKey, "sacred" | "fracture" | "doomsday">>;

/** Saltos internos de una rama: solo los que unen dos títulos de la misma rama. */
export const edgesIn = (key: BranchKey): Array<[CanonTitle, CanonTitle]> => {
  const list = branchTitles(key);
  const inside = new Set(list.map((title) => title.id));
  const edges: Array<[CanonTitle, CanonTitle]> = [];
  for (const title of list) {
    for (const id of title.connections) {
      if (!inside.has(id)) continue;
      const target = byId.get(id);
      if (target) edges.push([title, target]);
    }
  }
  return edges;
};

export const totalErrors = titles.reduce((sum, title) => sum + title.continuityErrors.length, 0);

export const tally = titles.reduce(
  (acc, title) => {
    acc[title.importance] += 1;
    return acc;
  },
  { green: 0, yellow: 0, red: 0 } as Record<Importance, number>,
);

export const actLabel = (title: CanonTitle) =>
  title.act === 1 ? "Acto I · Sagrada Línea" : title.act === 2 ? "Acto II · Quiebre" : "Acto III · Yggdrasil";
