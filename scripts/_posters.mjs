import { writeFileSync, mkdirSync } from "node:fs";
const tree = await (await fetch("https://api.github.com/repos/claritise/mcu-map/git/trees/main?recursive=1", { headers: { "User-Agent": "j" } })).json();
const posters = tree.tree.filter(t => t.path.startsWith("public/posters/") && t.path.endsWith(".webp"));
const titles = JSON.parse((await import("node:fs")).readFileSync("src/data/_sources/titles.json", "utf8"));
const ids = new Set(titles.map(t => t.id));
const found = new Map();
for (const p of posters) {
  const base = p.path.split("/").pop();
  const id = base.replace(/\.[a-f0-9]{8}\.webp$/, "").replace(/\.webp$/, "");
  if (ids.has(id)) found.set(id, p.path);
}
mkdirSync("public/posters", { recursive: true });
let ok = 0, fail = 0;
const entries = [...found.entries()];
for (let i = 0; i < entries.length; i += 8) {
  await Promise.all(entries.slice(i, i + 8).map(async ([id, path]) => {
    const r = await fetch(`https://raw.githubusercontent.com/claritise/mcu-map/main/${path}`);
    if (!r.ok) { fail++; return; }
    writeFileSync(`public/posters/${id}.webp`, Buffer.from(await r.arrayBuffer())); ok++;
  }));
}
writeFileSync("src/data/_sources/poster-map.json", JSON.stringify(Object.fromEntries(entries), null, 1));
console.log({ postersInRepo: posters.length, matched: found.size, ok, fail, missing: titles.filter(t => !found.has(t.id)).map(t => t.id) });
