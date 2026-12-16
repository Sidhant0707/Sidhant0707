// Builds the hand-designed SVGs in assets/: hero, project banners, stack, links, divider.
// Run after editing any text below:  node scripts/build-static.mjs
// No dependencies; needs Node 18+.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { C, MONO, ROOT, chipRow, esc, frame } from "./theme.mjs";

const ICONS = JSON.parse(readFileSync(join(ROOT, "scripts/icons.json"), "utf8"));
const out = (file, svg) => {
  const p = join(ROOT, "assets", file);
  mkdirSync(join(p, ".."), { recursive: true });
  writeFileSync(p, svg);
  console.log(`${file.padEnd(28)} ${(svg.length / 1024).toFixed(1)} KB`);
};

/* ------------------------------------------------------------------ */
/* HERO                                                                 */
/* ------------------------------------------------------------------ */
// Each phrase is typed out while the matching project node lights up in the graph.
const PHRASES = [
  ["dependency graphs", "CodeAutopsy"],
  ["road networks", "FleetSync"],
  ["foreign-key graphs", "MockMorph"],
  ["prompt diffs", "0xtrace"],
];
const CYCLE = 16; // seconds for all phrases
const SLOT = CYCLE / PHRASES.length;

/** SMIL width animation that types and erases `n` characters inside slot i. */
function typingAnim(i, n, charW) {
  const t0 = i * SLOT;
  const keys = [0];
  const vals = [0];
  const typeDur = Math.min(1.6, n * 0.06);
  for (let c = 1; c <= n; c++) {
    keys.push(t0 + (typeDur * c) / n);
    vals.push(c * charW);
  }
  const eraseStart = t0 + SLOT - 0.7;
  for (let c = n - 1; c >= 0; c--) {
    keys.push(eraseStart + (0.45 * (n - c)) / n);
    vals.push(c * charW);
  }
  keys.push(CYCLE);
  vals.push(0);
  return `<animate attributeName="width" dur="${CYCLE}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${keys
    .map((k) => (k / CYCLE).toFixed(4))
    .join(";")}" values="${vals.map((v) => v.toFixed(1)).join(";")}"/>`;
}

/** SMIL animation that switches an attribute to `on` during slot i, `off` otherwise. */
function slotAnim(i, attr, off, on) {
  const a = (i * SLOT) / CYCLE;
  const b = ((i + 1) * SLOT - 0.4) / CYCLE;
  const keys = [0, a, b, 1].map((k) => Math.min(1, Math.max(0, k)).toFixed(4));
  return `<animate attributeName="${attr}" dur="${CYCLE}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${keys.join(";")}" values="${off};${on};${off};${off}"/>`;
}

function hero() {
  const W = 1200, H = 470;
  const fs = 27, charW = fs * 0.6;
  const lineY = 300;
  const prefix = "▸";

  // typed phrase + project, one group per phrase
  const typed = PHRASES.map(([what, project], i) => {
    const text = `${what}  →  ${project}`;
    return `<clipPath id="tc${i}"><rect x="78" y="${lineY - 30}" height="44" width="0">${typingAnim(i, text.length, charW)}</rect></clipPath>
<text x="78" y="${lineY}" class="mono" font-size="${fs}" clip-path="url(#tc${i})"><tspan fill="${C.text}">${esc(what)}</tspan><tspan fill="${C.dim}">  →  </tspan><tspan fill="${C.amber}" font-weight="700">${esc(project)}</tspan></text>`;
  }).join("\n");

  // graph on the right; project nodes light up with their phrase
  const N = {
    hub: [1003, 240],
    CodeAutopsy: [912, 122],
    FleetSync: [1112, 142],
    MockMorph: [885, 336],
    "0xtrace": [1100, 338],
    OfferVault: [990, 418],
    s1: [852, 222], s2: [1020, 62], s3: [1172, 252], s4: [858, 432], s5: [1168, 432], s6: [955, 182], s7: [1055, 292],
  };
  const E = [
    ["hub", "s6"], ["s6", "CodeAutopsy"], ["hub", "FleetSync"], ["hub", "s7"], ["s7", "0xtrace"], ["hub", "MockMorph"],
    ["CodeAutopsy", "s2"], ["s2", "FleetSync"], ["CodeAutopsy", "s1"], ["s1", "MockMorph"], ["FleetSync", "s3"],
    ["s3", "0xtrace"], ["MockMorph", "s4"], ["MockMorph", "OfferVault"], ["0xtrace", "OfferVault"], ["0xtrace", "s5"], ["s6", "s1"],
  ];
  const edges = E.map(([a, b], k) => {
    const [x1, y1] = N[a], [x2, y2] = N[b];
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.line}" stroke-width="2"/>
<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" pathLength="100" class="pulse" style="animation-delay:${(k * 0.37) % 4}s;animation-duration:${3 + (k % 4) * 0.6}s"/>`;
  }).join("\n");

  const labelPos = {
    CodeAutopsy: ["middle", 0, -26], FleetSync: ["middle", 0, -26], MockMorph: ["middle", 0, 40],
    "0xtrace": ["middle", 0, 40], OfferVault: ["start", 22, 7],
  };
  const nodes = Object.entries(N).map(([name, [x, y]]) => {
    if (name === "hub") {
      return `<circle cx="${x}" cy="${y}" r="30" fill="${C.panel}" stroke="${C.amber}" stroke-width="2"/>
<circle cx="${x}" cy="${y}" r="30" fill="none" stroke="${C.amber}" class="ring"/>
<text x="${x}" y="${y + 8}" text-anchor="middle" class="mono" font-weight="700" font-size="22" fill="${C.amber}">SK</text>`;
    }
    if (name.startsWith("s")) return `<circle cx="${x}" cy="${y}" r="6" fill="${C.line}" stroke="#334155"/>`;
    const i = PHRASES.findIndex(([, p]) => p === name);
    const [anchor, dx, dy] = labelPos[name];
    const anim = (attr, off, on) => (i >= 0 ? slotAnim(i, attr, off, on) : "");
    return `<circle cx="${x}" cy="${y}" r="13" fill="${C.amber}" opacity="0">${anim("opacity", 0, 0.22)}${anim("r", 13, 26)}</circle>
<circle cx="${x}" cy="${y}" r="11" fill="${C.panel}" stroke="${C.muted}" stroke-width="2.5">${anim("stroke", C.muted, C.amber)}${anim("fill", C.panel, C.amber)}</circle>
<text x="${x + dx}" y="${y + dy}" text-anchor="${anchor}" class="mono" font-size="19" fill="${C.muted}">${anim("fill", C.muted, C.amber)}${esc(name)}</text>`;
  }).join("\n");

  const chips = chipRow(78, 372, ["Greater Noida, India", "GL Bajaj Institute of Technology & Management"], { size: 17 });
  const chips2 = chipRow(78, 418, ["C++", "TypeScript", "Next.js", "PostgreSQL", "graph algorithms"], { size: 17, color: C.amberSoft, border: "#3d2a0a", fill: "#1a1406" });

  const body = `
<text x="78" y="84" class="mono" font-size="20" fill="${C.dim}"><tspan fill="${C.amber}">$</tspan> whoami</text>
<text x="74" y="170" class="sans" font-weight="800" font-size="84" letter-spacing="-2.5" fill="${C.text}">Sidhant Kumar</text>
<text x="78" y="216" class="sans" font-size="27" fill="${C.muted}">Full-stack developer <tspan fill="${C.dim}">·</tspan> CS &amp; Data Science undergraduate</text>
<text x="78" y="258" class="sans" font-weight="600" font-size="23" fill="${C.text}">I build software that runs on graphs:</text>
<text x="56" y="${lineY}" class="mono" font-size="${fs}" fill="${C.amber}">${prefix.trim()}</text>
${typed}
${chips}
${chips2}
<g>${edges}</g>
<g>${nodes}</g>`;

  const css = `
.pulse{stroke:${C.amber};stroke-width:2.5;stroke-linecap:round;stroke-dasharray:10 90;stroke-dashoffset:100;animation:flow 3.4s linear infinite;opacity:.9}
@keyframes flow{to{stroke-dashoffset:0}}
.ring{stroke-width:2;transform-origin:1003px 240px;animation:ring 3s ease-out infinite}
@keyframes ring{0%{transform:scale(1);opacity:.7}100%{transform:scale(1.9);opacity:0}}`;
  return frame({
    w: W, h: H, title: "Sidhant Kumar: full-stack developer and CS & Data Science undergraduate who builds software on graphs",
    body, css, glow: { cx: 0.82, cy: 0.45, r: 0.55, o: 0.13 },
  });
}

/* ------------------------------------------------------------------ */
/* PROJECT BANNERS                                                      */
/* ------------------------------------------------------------------ */
const BW = 1200, BH = 360;
const PX = 640, PY = 30, PW = 530, PH = 300; // diagram panel

function bannerShell({ index, kind, name, lines, chips, diagram, caption, css = "", title }) {
  const text = lines
    .map((l, i) => `<text x="56" y="${190 + i * 34}" class="sans" font-size="24" fill="${C.muted}">${esc(l)}</text>`)
    .join("");
  const body = `
<text x="56" y="76" class="mono" font-size="18" fill="${C.amber}" letter-spacing="2">${esc(index)} / ${esc(kind)}</text>
<text x="52" y="142" class="sans" font-weight="800" font-size="58" letter-spacing="-1.6" fill="${C.text}" style="font-feature-settings:'zero'">${esc(name)}</text>
${text}
${chipRow(56, 284, chips, { size: 16 })}
<rect x="${PX}" y="${PY}" width="${PW}" height="${PH}" rx="16" fill="${C.panel}" stroke="${C.line}"/>
${diagram}
<text x="${PX + PW / 2}" y="${PY + PH - 18}" text-anchor="middle" class="mono" font-size="15" fill="${C.dim}">${caption}</text>`;
  const baseCss = `
.flow{stroke:${C.amber};stroke-width:2.5;fill:none;stroke-linecap:round;stroke-dasharray:6 94;stroke-dashoffset:100;animation:flow 2.6s linear infinite}
@keyframes flow{to{stroke-dashoffset:0}}${css}`;
  return frame({ w: BW, h: BH, title, body, css: baseCss, glow: { cx: 0.78, cy: 0.5, r: 0.5, o: 0.08 } });
}

/** Box node with a mono label. */
const box = (x, y, w, h, label, { stroke = C.line, color = C.text, fill = C.bg, size = 15, cls = "" } = {}) =>
  `<g class="${cls}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/><text x="${x + w / 2}" y="${y + h / 2 + size * 0.35}" text-anchor="middle" class="mono" font-size="${size}" fill="${color}">${esc(label)}</text></g>`;

function codeautopsy() {
  // a small file-level dependency graph; size ~ rank, one articulation point
  const F = {
    "page.tsx": [700, 78, 0], "route.ts": [850, 70, 0], "ui.tsx": [1010, 82, 0],
    "fetcher.ts": [760, 160, 1], "graph.ts": [905, 168, 2], "chat.ts": [1065, 160, 0],
    "parser.ts": [745, 240, 1], "pagerank.ts": [905, 248, 1], "cache.ts": [1060, 238, 0],
  };
  const E = [
    ["page.tsx", "fetcher.ts"], ["route.ts", "graph.ts"], ["route.ts", "fetcher.ts"], ["ui.tsx", "graph.ts"], ["ui.tsx", "chat.ts"],
    ["fetcher.ts", "parser.ts"], ["graph.ts", "parser.ts"], ["graph.ts", "pagerank.ts"], ["graph.ts", "cache.ts"], ["chat.ts", "cache.ts"],
  ];
  const nodeW = (r) => 104 + r * 10;
  const edges = E.map(([a, b], k) => {
    const [x1, y1] = F[a], [x2, y2] = F[b];
    return `<line x1="${x1}" y1="${y1 + 14}" x2="${x2}" y2="${y2 - 14}" stroke="#2a3a55" stroke-width="1.6"/><line x1="${x1}" y1="${y1 + 14}" x2="${x2}" y2="${y2 - 14}" pathLength="100" class="flow" style="animation-delay:${(k * 0.29).toFixed(2)}s"/>`;
  }).join("");
  const nodes = Object.entries(F).map(([n, [x, y, r]]) => {
    const w = nodeW(r);
    const art = n === "graph.ts";
    return `${art ? `<rect x="${x - w / 2 - 6}" y="${y - 20}" width="${w + 12}" height="40" rx="12" fill="none" stroke="${C.red}" stroke-width="2" class="alarm"/>` : ""}${box(x - w / 2, y - 14, w, 28, n, { stroke: r === 2 ? C.amber : r === 1 ? "#5b4a1e" : C.line, color: r ? C.text : C.muted, size: 14 })}`;
  }).join("");
  const legend = `<g class="mono" font-size="13"><rect x="${PX + 18}" y="${PY + 238}" width="10" height="10" rx="2" fill="none" stroke="${C.red}" stroke-width="2"/><text x="${PX + 34}" y="${PY + 248}" fill="${C.muted}">articulation point</text><rect x="${PX + 180}" y="${PY + 238}" width="10" height="10" rx="2" fill="none" stroke="${C.amber}" stroke-width="2"/><text x="${PX + 196}" y="${PY + 248}" fill="${C.muted}">highest PageRank</text></g>`;
  return bannerShell({
    index: "01", kind: "FLAGSHIP · DEVELOPER TOOL", name: "CodeAutopsy",
    title: "CodeAutopsy: maps a GitHub repo's dependency graph, ranks its critical files and predicts what a PR can break",
    lines: ["Maps any GitHub repo as a dependency graph,", "ranks its critical files with graph algorithms,", "then lets an LLM explain what it found."],
    chips: ["Next.js 16", "TypeScript", "Supabase", "E2B"],
    diagram: edges + nodes + legend,
    caption: "parse imports → graph → Tarjan · Brandes · PageRank → LLM",
    css: `.alarm{animation:alarm 2s ease-in-out infinite}@keyframes alarm{50%{opacity:.25}}`,
  });
}

function fleetsync() {
  // 4x3 road grid; a closed edge; the vehicle follows the repaired route
  const gx = (c) => PX + 70 + c * 128, gy = (r) => PY + 50 + r * 78;
  const roads = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    if (c < 3) roads.push([gx(c), gy(r), gx(c + 1), gy(r)]);
    if (r < 2) roads.push([gx(c), gy(r), gx(c), gy(r + 1)]);
  }
  const roadSvg = roads.map(([a, b, c, d]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#22304a" stroke-width="6" stroke-linecap="round"/>`).join("");
  const inter = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) inter.push(`<circle cx="${gx(c)}" cy="${gy(r)}" r="5" fill="#334155"/>`);
  // planned route: depot (0,2) -> (0,1)->(1,1)->(2,1)->(3,1)->(3,0)   ; closure on (1,1)-(2,1)
  const planned = `M${gx(0)} ${gy(2)} L${gx(0)} ${gy(1)} L${gx(3)} ${gy(1)} L${gx(3)} ${gy(0)}`;
  const repaired = `M${gx(0)} ${gy(2)} L${gx(0)} ${gy(1)} L${gx(1)} ${gy(1)} L${gx(1)} ${gy(0)} L${gx(3)} ${gy(0)}`;
  const cx = (gx(1) + gx(2)) / 2, cy = gy(1);
  const stops = [[gx(1), gy(1)], [gx(3), gy(0)]];
  const body = `${roadSvg}${inter.join("")}
<path d="${planned}" fill="none" stroke="${C.dim}" stroke-width="2.5" stroke-dasharray="6 7"/>
<path d="${repaired}" fill="none" stroke="${C.amber}" stroke-width="4" stroke-linejoin="round" opacity=".9"/>
<g class="closed"><circle cx="${cx}" cy="${cy}" r="15" fill="${C.bg}" stroke="${C.red}" stroke-width="2.5"/><path d="M${cx - 6} ${cy - 6}L${cx + 6} ${cy + 6}M${cx + 6} ${cy - 6}L${cx - 6} ${cy + 6}" stroke="${C.red}" stroke-width="3" stroke-linecap="round"/></g>
<rect x="${gx(0) - 13}" y="${gy(2) - 13}" width="26" height="26" rx="5" fill="${C.panel}" stroke="${C.teal}" stroke-width="2.5"/>
<text x="${gx(0) + 22}" y="${gy(2) + 6}" class="mono" font-size="14" fill="${C.teal}">depot</text>
${stops.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${C.bg}" stroke="${C.text}" stroke-width="2.5"/>`).join("")}
<g><circle r="9" fill="${C.amber}"/><circle r="9" fill="none" stroke="${C.amber}" class="ping"/>
<animateMotion dur="6s" repeatCount="indefinite" path="${repaired}" keyPoints="0;1;1" keyTimes="0;.8;1" calcMode="linear"/></g>
<g class="mono" font-size="13"><line x1="${PX + 330}" y1="${PY + 215}" x2="${PX + 356}" y2="${PY + 215}" stroke="${C.dim}" stroke-width="2.5" stroke-dasharray="5 5"/><text x="${PX + 364}" y="${PY + 219}" fill="${C.muted}">planned</text>
<line x1="${PX + 330}" y1="${PY + 240}" x2="${PX + 356}" y2="${PY + 240}" stroke="${C.amber}" stroke-width="4"/><text x="${PX + 364}" y="${PY + 244}" fill="${C.muted}">repaired</text></g>`;
  return bannerShell({
    index: "02", kind: "RESEARCH · ALGORITHMS", name: "FleetSync",
    title: "FleetSync: repairs live vehicle routes when roads close, instead of re-planning the whole fleet",
    lines: ["Real-time vehicle routing: when a road closes,", "repair only the routes it affects, never the", "work a vehicle has already done."],
    chips: ["TypeScript", "Dijkstra", "Clarke-Wright", "2-opt"],
    diagram: body,
    caption: "road event → affected routes → local repair → 2-opt",
    css: `.closed{animation:alarm 1.6s ease-in-out infinite}@keyframes alarm{50%{opacity:.35}}.ping{animation:ping 1.5s ease-out infinite;transform-box:fill-box;transform-origin:center}@keyframes ping{to{transform:scale(2.2);opacity:0}}`,
  });
}

function mockmorph() {
  // tables laid out left to right in topological order; FK arrows point child -> parent
  const tw = 148, th = 62;
  const T = {
    users: [PX + 26, PY + 34], products: [PX + 26, PY + 132],
    orders: [PX + 198, PY + 34], order_items: [PX + 362, PY + 96],
  };
  const order = ["users", "products", "orders", "order_items"];
  const cols = { users: "id PK", products: "id PK", orders: "user_id → users", order_items: "order_id, product_id" };
  const fk = [["orders", "users"], ["order_items", "orders"], ["order_items", "products"]];
  const arrows = fk.map(([from, to]) => {
    const [x1, y1] = T[from], [x2, y2] = T[to];
    const a = [x1, y1 + th / 2], b = [x2 + tw + 2, y2 + th / 2];
    const mx = (a[0] + b[0]) / 2;
    return `<path d="M${a[0]} ${a[1]} C${mx} ${a[1]} ${mx} ${b[1]} ${b[0]} ${b[1]}" fill="none" stroke="#3b4d6b" stroke-width="2" marker-end="url(#ah)"/>`;
  }).join("");
  const tables = order.map((t, i) => {
    const [x, y] = T[t];
    const d = (0.4 + i * 0.6).toFixed(1);
    return `<rect x="${x}" y="${y}" width="${tw}" height="${th}" rx="9" fill="${C.bg}" stroke="${C.line}" stroke-width="1.5"/>
<text x="${x + 14}" y="${y + 26}" class="mono" font-size="15" font-weight="700" fill="${C.text}">${t}</text>
<text x="${x + 14}" y="${y + 47}" class="mono" font-size="11.5" fill="${C.dim}">${esc(cols[t])}</text>
<g class="pop" style="animation-delay:${d}s"><circle cx="${x + tw - 2}" cy="${y + 2}" r="14" fill="${C.amber}"/><text x="${x + tw - 2}" y="${y + 7}" text-anchor="middle" class="mono" font-weight="700" font-size="15" fill="${C.bg}">${i + 1}</text></g>`;
  }).join("");
  const insert = `<text x="${PX + 26}" y="${PY + 236}" class="mono" font-size="14" fill="${C.dim}">INSERT order:</text>` +
    order.map((t, i) => `<text x="${PX + 150 + [0, 64, 160, 236][i]}" y="${PY + 236}" class="mono pop" font-size="14" fill="${C.amber}" style="animation-delay:${(0.4 + i * 0.6).toFixed(1)}s">${t}${i < 3 ? "," : ""}</text>`).join("");
  return bannerShell({
    index: "03", kind: "DEVELOPER TOOL", name: "MockMorph",
    title: "MockMorph: turns CREATE TABLE statements into valid INSERT data with foreign keys that point at real rows",
    lines: ["Paste CREATE TABLE statements, get INSERT", "data for Postgres or MySQL whose foreign", "keys point at rows that really exist."],
    chips: ["Next.js 16", "TypeScript", "Prisma", "PostgreSQL", "Vitest"],
    diagram: `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#3b4d6b"/></marker></defs>${arrows}${tables}${insert}`,
    caption: "parse DDL → Kahn's topological sort → type-correct rows",
    css: `.pop{opacity:0;animation:pop 6s ease-out infinite}@keyframes pop{0%,6%{opacity:0}12%,90%{opacity:1}100%{opacity:0}}`,
  });
}

function oxtrace() {
  // agent steps: step 1 is a full snapshot, later steps store only diffs
  const steps = [
    { base: 120, add: 0, rem: 0 }, { base: 120, add: 46, rem: 0 }, { base: 150, add: 70, rem: 18 },
    { base: 200, add: 34, rem: 52 }, { base: 182, add: 96, rem: 0 },
  ];
  const x0 = PX + 120, y0 = PY + 40, rowH = 38, unit = 1.1;
  const rows = steps.map((s, i) => {
    const y = y0 + i * rowH;
    const d = (i * 0.45).toFixed(2);
    const full = i === 0;
    return `<text x="${PX + 28}" y="${y + 19}" class="mono" font-size="14" fill="${C.muted}">step ${i + 1}</text>
<g class="grow" style="animation-delay:${d}s">
<rect x="${x0}" y="${y + 4}" width="${s.base * unit}" height="20" rx="4" fill="${full ? C.amber : "#273449"}"/>
${s.rem ? `<rect x="${x0 + (s.base - s.rem) * unit}" y="${y + 4}" width="${s.rem * unit}" height="20" rx="0" fill="${C.red}" opacity=".75"/>` : ""}
${s.add ? `<rect x="${x0 + s.base * unit}" y="${y + 4}" width="${s.add * unit}" height="20" rx="4" fill="${C.green}" opacity=".8"/>` : ""}
</g>
<text x="${PX + PW - 24}" y="${y + 19}" text-anchor="end" class="mono" font-size="13" fill="${full ? C.amber : C.dim}">${full ? "keyframe" : "diff"}</text>`;
  }).join("");
  return bannerShell({
    index: "04", kind: "OBSERVABILITY · NPM SDK", name: "0xtrace",
    title: "0xtrace: LLM observability that stores prompt snapshots as diffs and replays what changed between agent steps",
    lines: ["See exactly what changed in an LLM prompt", "between one agent step and the next.", "SDK published on npm."],
    chips: ["Next.js 16", "TypeScript", "Supabase", "Redis"],
    diagram: `${rows}<g class="mono" font-size="13"><rect x="${PX + 28}" y="${PY + 238}" width="12" height="12" rx="2" fill="${C.green}"/><text x="${PX + 46}" y="${PY + 249}" fill="${C.muted}">added</text><rect x="${PX + 110}" y="${PY + 238}" width="12" height="12" rx="2" fill="${C.red}"/><text x="${PX + 128}" y="${PY + 249}" fill="${C.muted}">removed</text></g>`,
    caption: "wrapOpenAI → Redis → Postgres → diff replay",
    css: `.grow{transform-box:fill-box;transform-origin:left;animation:grow 5s ease-out infinite}@keyframes grow{0%{transform:scaleX(0)}18%,88%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}`,
  });
}

/* ------------------------------------------------------------------ */
/* STACK                                                                */
/* ------------------------------------------------------------------ */
function stack() {
  const rows = [
    ["LANGUAGES", ["cplusplus", "typescript", "javascript", "python"]],
    ["FRONTEND", ["react", "nextdotjs", "tailwindcss", "threedotjs", "d3"]],
    ["BACKEND & DATA", ["nodedotjs", "postgresql", "supabase", "prisma", "redis"]],
    ["TOOLING", ["githubactions", "vercel", "vitest", "git", "linux"]],
  ];
  const W = 1200, rowH = 74, top = 34;
  const H = top + rows.length * rowH + 18;
  const body = rows.map(([label, keys], r) => {
    const y = top + r * rowH;
    let x = 270;
    const items = keys.map((k) => {
      const { name, path } = ICONS[k];
      const w = 62 + name.length * 11.2;
      const g = `<g><rect x="${x}" y="${y}" width="${w}" height="52" rx="12" fill="${C.panel}" stroke="${C.line}"/>
<g transform="translate(${x + 16} ${y + 14}) scale(1)"><path d="${path}" fill="${C.text}"/></g>
<text x="${x + 50}" y="${y + 33}" class="sans" font-weight="600" font-size="19" fill="${C.text}">${esc(name)}</text></g>`;
      x += w + 12;
      return g;
    }).join("");
    return `<text x="48" y="${y + 33}" class="mono" font-size="16" letter-spacing="2" fill="${C.amber}">${esc(label)}</text>${items}`;
  }).join("\n");
  return frame({ w: W, h: H, title: "Tech stack: C++, TypeScript, JavaScript, Python, React, Next.js, Tailwind CSS, Three.js, D3, Node.js, PostgreSQL, Supabase, Prisma, Redis, GitHub Actions, Vercel, Vitest, Git, Linux", body, fonts: { weights: [400, 600] } });
}

/* ------------------------------------------------------------------ */
/* LINK BUTTONS + DIVIDER                                               */
/* ------------------------------------------------------------------ */
const GLYPH = {
  web: `<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 12h19M12 2.5c3 3.2 3 15.8 0 19M12 2.5c-3 3.2-3 15.8 0 19" fill="none" stroke="currentColor" stroke-width="2"/>`,
  linkedin: `<rect x="2" y="2" width="20" height="20" rx="4" fill="currentColor"/><path d="M7 10v7M7 7v.01M11 17v-7M11 13c0-2 1.2-3 2.7-3S16.5 11 16.5 13v4" stroke="#0a0f1c" stroke-width="2.2" stroke-linecap="round" fill="none"/>`,
  mail: `<rect x="2" y="5" width="20" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 7l9 6.5L21 7" fill="none" stroke="currentColor" stroke-width="2"/>`,
  leetcode: `<path d="${ICONS.leetcode.path}" fill="currentColor"/>`,
  github: `<path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.7 5.4-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" fill="currentColor"/>`,
};
function linkButton(glyph, label) {
  const h = 52, w = Math.round(76 + label.length * 9.6);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>
<style>@font-face{font-family:'I';font-weight:600;src:url(data:font/woff2;base64,${readFileSync(join(ROOT, "assets/fonts/inter-600.woff2")).toString("base64")}) format('woff2')}</style>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${(h - 2) / 2}" fill="${C.bg}" stroke="${C.line}" stroke-width="1.5"/>
<g transform="translate(20 14)" color="${C.amber}">${GLYPH[glyph]}</g>
<text x="54" y="${h / 2 + 6.5}" font-family="I,'Segoe UI',Helvetica,Arial,sans-serif" font-weight="600" font-size="18" fill="${C.text}">${esc(label)}</text></svg>
`;
}

function divider() {
  const W = 1200, H = 22;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="divider"><title>divider</title>
<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0"><stop offset="0" stop-color="${C.amber}" stop-opacity="0"/><stop offset=".5" stop-color="${C.amber}" stop-opacity=".55"/><stop offset="1" stop-color="${C.amber}" stop-opacity="0"/></linearGradient></defs>
<style>.d{animation:m 7s ease-in-out infinite}@keyframes m{0%{transform:translateX(0)}50%{transform:translateX(1080px)}100%{transform:translateX(0)}}@media (prefers-reduced-motion:reduce){.d{animation:none}}</style>
<line x1="0" y1="11" x2="${W}" y2="11" stroke="url(#g)" stroke-width="1.5"/>
<g class="d"><circle cx="60" cy="11" r="4" fill="${C.amber}"/><circle cx="60" cy="11" r="9" fill="${C.amber}" opacity=".18"/></g></svg>
`;
}

out("hero.svg", hero());
out("projects/codeautopsy.svg", codeautopsy());
out("projects/fleetsync.svg", fleetsync());
out("projects/mockmorph.svg", mockmorph());
out("projects/0xtrace.svg", oxtrace());
out("stack.svg", stack());
out("divider.svg", divider());
for (const [file, glyph, label] of [
  ["portfolio", "web", "sidcore.in"],
  ["linkedin", "linkedin", "LinkedIn"],
  ["email", "mail", "Email"],
  ["leetcode", "leetcode", "LeetCode"],
]) out(`links/${file}.svg`, linkButton(glyph, label));
