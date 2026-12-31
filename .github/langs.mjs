// Gera langs.svg: as linguagens mais usadas nos repositórios públicos do perfil, somadas pelo GitHub.
// Corre no GitHub Actions (langs.yml) todos os dias; também corre local: node .github/langs.mjs
import { writeFileSync } from "node:fs";

const USER = "dropeo";
const TOP = 6;
// Notebooks contam as saídas (gráficos, tabelas) como código e distorcem a soma
const IGNORE = new Set(["Jupyter Notebook"]);
const COLORS = {
  Java: "#b07219", TypeScript: "#3178c6", Python: "#3572A5", JavaScript: "#f1e05a", CSS: "#663399",
  HTML: "#e34c26", C: "#555555", PLpgSQL: "#336790", Shell: "#89e051", Dockerfile: "#384d54", PLSQL: "#c74634", "C#": "#178600", PowerShell: "#012456", Kotlin: "#A97BFF", Go: "#00ADD8",
};

const headers = { Accept: "application/vnd.github+json", "User-Agent": "profile-langs" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
const get = async (url) => {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
};

const repos = (await get(`https://api.github.com/users/${USER}/repos?per_page=100&type=owner`))
  .filter((r) => !r.fork && !r.archived && r.name !== USER);
const total = {};
for (const r of repos) {
  for (const [lang, bytes] of Object.entries(await get(r.languages_url))) {
    if (!IGNORE.has(lang)) total[lang] = (total[lang] || 0) + bytes;
  }
}
const sum = Object.values(total).reduce((a, b) => a + b, 0);
if (!sum) throw new Error("no language data"); // nunca apagar o gráfico por falta de dados
const top = Object.entries(total).sort((a, b) => b[1] - a[1]).slice(0, TOP)
  .map(([name, bytes]) => ({ name, pct: (bytes / sum) * 100, color: COLORS[name] || "#c9a66a" }));

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const W = 460, BAR = 300;
let x = 0;
const bar = top.map((l) => {
  const w = (l.pct / top.reduce((a, b) => a + b.pct, 0)) * BAR;
  const rect = `<rect x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="10" fill="${l.color}"/>`;
  x += w;
  return rect;
}).join("");
const legend = top.map((l, i) => {
  const cx = (i % 2) * 170, cy = 34 + Math.floor(i / 2) * 26;
  return `<g transform="translate(${cx} ${cy})"><circle cx="5" cy="-4" r="5" fill="${l.color}"/>`
    + `<text x="16" y="0" class="n">${esc(l.name)}</text><text x="150" y="0" class="p" text-anchor="end">${l.pct.toFixed(1)}%</text></g>`;
}).join("");
const H = 34 + Math.ceil(top.length / 2) * 26;

writeFileSync("langs.svg", `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Most used languages">
<style>text{font:600 13px -apple-system,'Segoe UI',Helvetica,Arial,sans-serif}.n{fill:#57606a}.p{fill:#8a6a2f;font-weight:500}@media(prefers-color-scheme:dark){.n{fill:#adbac7}.p{fill:#c9a66a}}</style>
<clipPath id="r"><rect width="${BAR}" height="10" rx="5"/></clipPath>
<g transform="translate(${(W - BAR) / 2} 0)" clip-path="url(#r)">${bar}</g>
<g transform="translate(${(W - 320) / 2} 0)">${legend}</g>
</svg>
`);
console.log(top.map((l) => `${l.name} ${l.pct.toFixed(1)}%`).join(" · "));
