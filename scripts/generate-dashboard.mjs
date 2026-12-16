// Generates assets/generated/dashboard.svg from live GitHub and LeetCode data.
// Runs daily in .github/workflows/profile-dashboard.yml. No dependencies; Node 20+.
//
//   GITHUB_TOKEN   required. The workflow's built-in token is enough for public data.
//                  A personal token in the METRICS_TOKEN secret also counts private work.
//   GH_USER        GitHub login        (default: Sidhant0707)
//   LEETCODE_USER  LeetCode username   (default: Sidhant_07; set to "" to hide the panel)
//
// If a source is unreachable, the last good data in assets/generated/data.json is used,
// so the image never breaks and never shows invented numbers.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { C, HEAT, ROOT, esc, frame } from "./theme.mjs";

const GH_USER = process.env.GH_USER || "Sidhant0707";
const LC_USER = process.env.LEETCODE_USER ?? "Sidhant_07";
const TOKEN = process.env.GITHUB_TOKEN;
const OUT_DIR = join(ROOT, "assets/generated");
const CACHE = join(OUT_DIR, "data.json");

/* --------------------------------- data --------------------------------- */

const GH_QUERY = `query($login:String!,$cursor:String){user(login:$login){
  contributionsCollection{totalCommitContributions totalPullRequestContributions restrictedContributionsCount
    contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}
  repositories(first:100,after:$cursor,ownerAffiliations:OWNER,isFork:false,privacy:PUBLIC){
    totalCount pageInfo{hasNextPage endCursor}
    nodes{stargazerCount languages(first:10,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}}}}`;

async function github() {
  if (!TOKEN) throw new Error("GITHUB_TOKEN is not set");
  let cursor = null, user = null;
  const repos = [];
  do {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: { Authorization: `bearer ${TOKEN}`, "Content-Type": "application/json", "User-Agent": "profile-dashboard" },
      body: JSON.stringify({ query: GH_QUERY, variables: { login: GH_USER, cursor } }),
    });
    const json = await res.json();
    if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json).slice(0, 300));
    user = json.data.user;
    repos.push(...user.repositories.nodes);
    cursor = user.repositories.pageInfo.hasNextPage ? user.repositories.pageInfo.endCursor : null;
  } while (cursor);

  const cc = user.contributionsCollection;
  const days = cc.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
  const langs = {};
  for (const r of repos) for (const e of r.languages.edges) langs[e.node.name] = (langs[e.node.name] ?? 0) + e.size;
  return {
    fetchedAt: new Date().toISOString(),
    contributions: cc.contributionCalendar.totalContributions,
    commits: cc.totalCommitContributions,
    pullRequests: cc.totalPullRequestContributions,
    privateContributions: cc.restrictedContributionsCount,
    stars: repos.reduce((s, r) => s + r.stargazerCount, 0),
    repos: user.repositories.totalCount,
    weeks: cc.contributionCalendar.weeks.map((w) => w.contributionDays.map((d) => [d.date, d.contributionCount])),
    ...streaks(days),
    languages: Object.entries(langs).sort((a, b) => b[1] - a[1]),
  };
}

function streaks(days) {
  let longest = 0, run = 0;
  for (const d of days) {
    run = d.contributionCount > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // current streak: today may still be empty, so start from yesterday in that case
  let i = days.length - 1;
  if (i >= 0 && days[i].contributionCount === 0) i--;
  let current = 0;
  while (i >= 0 && days[i].contributionCount > 0) { current++; i--; }
  return { currentStreak: current, longestStreak: longest };
}

const LC_QUERY = `query($u:String!){allQuestionsCount{difficulty count}
  matchedUser(username:$u){profile{ranking} submitStatsGlobal{acSubmissionNum{difficulty count}}}
  userContestRanking(username:$u){rating attendedContestsCount topPercentage}}`;

async function leetcode() {
  const res = await fetch("https://leetcode.com/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Referer: `https://leetcode.com/u/${LC_USER}/`,
      "User-Agent": "Mozilla/5.0 (profile-dashboard; +https://github.com/" + GH_USER + ")",
    },
    body: JSON.stringify({ query: LC_QUERY, variables: { u: LC_USER } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors || !json.data?.matchedUser) throw new Error(JSON.stringify(json.errors ?? res.status).slice(0, 300));
  const d = json.data;
  const solved = Object.fromEntries(d.matchedUser.submitStatsGlobal.acSubmissionNum.map((x) => [x.difficulty, x.count]));
  const total = Object.fromEntries(d.allQuestionsCount.map((x) => [x.difficulty, x.count]));
  const contest = d.userContestRanking;
  return {
    fetchedAt: new Date().toISOString(),
    solved, total,
    ranking: d.matchedUser.profile.ranking,
    contest: contest && contest.attendedContestsCount > 0
      ? { rating: Math.round(contest.rating), attended: contest.attendedContestsCount, top: contest.topPercentage }
      : null,
  };
}

/* -------------------------------- render -------------------------------- */

const fmt = (n) => Number(n).toLocaleString("en-US");
const W = 1200;
const LANG_COLORS = [C.amber, C.amberSoft, C.teal, "#38bdf8", "#a78bfa", "#475569"];

function tiles(gh, y) {
  const items = [
    [fmt(gh.contributions), "contributions", "last 12 months"],
    [fmt(gh.commits), "commits", "last 12 months"],
    [`${gh.currentStreak}d`, "current streak", `longest ${gh.longestStreak} days`],
    [fmt(gh.stars), "stars earned", `across ${gh.repos} public repos`],
  ];
  const gap = 18, x0 = 48, tw = (W - 96 - 3 * gap) / 4;
  return items.map(([value, label, sub], i) => {
    const x = x0 + i * (tw + gap);
    return `<g class="up" style="animation-delay:${0.1 + i * 0.12}s">
<rect x="${x}" y="${y}" width="${tw}" height="118" rx="14" fill="${C.panel}" stroke="${C.line}"/>
<text x="${x + 22}" y="${y + 58}" class="sans" font-weight="800" font-size="46" letter-spacing="-1" fill="${i === 0 ? C.amber : C.text}" style="font-feature-settings:'tnum'">${esc(value)}</text>
<text x="${x + 22}" y="${y + 86}" class="sans" font-weight="600" font-size="17" fill="${C.text}">${esc(label)}</text>
<text x="${x + 22}" y="${y + 106}" class="mono" font-size="13" fill="${C.dim}">${esc(sub)}</text></g>`;
  }).join("");
}

function heatmap(gh, y) {
  const weeks = gh.weeks.slice(-53);
  const max = Math.max(1, ...weeks.flat().map(([, c]) => c));
  const level = (c) => (c === 0 ? 0 : Math.min(4, Math.ceil((c / max) * 4)));
  const cell = 16, gap = 4, x0 = W - 48 - 53 * (cell + gap) + gap;
  const parts = [];
  let lastMonth = "";
  weeks.forEach((week, wi) => {
    const x = x0 + wi * (cell + gap);
    const m = new Date(week[0][0] + "T00:00:00Z").toLocaleString("en-US", { month: "short", timeZone: "UTC" });
    if (m !== lastMonth && wi < weeks.length - 2) {
      parts.push(`<text x="${x}" y="${y - 10}" class="mono" font-size="13" fill="${C.dim}">${m}</text>`);
      lastMonth = m;
    }
    const delay = (0.3 + wi * 0.018).toFixed(3);
    parts.push(`<g class="fade" style="animation-delay:${delay}s">` + week.map(([date, c]) => {
      const dow = new Date(date + "T00:00:00Z").getUTCDay();
      return `<rect x="${x}" y="${y + dow * (cell + gap)}" width="${cell}" height="${cell}" rx="4" fill="${HEAT[level(c)]}"><title>${date}: ${c}</title></rect>`;
    }).join("") + `</g>`);
  });
  const days = [[1, "Mon"], [3, "Wed"], [5, "Fri"]].map(([d, l]) => `<text x="48" y="${y + d * (cell + gap) + 13}" class="mono" font-size="13" fill="${C.dim}">${l}</text>`).join("");
  const lx = W - 48 - 5 * (cell + gap) - 90;
  const legend = `<text x="${lx}" y="${y + 7 * (cell + gap) + 22}" class="mono" font-size="13" fill="${C.dim}">less</text>` +
    HEAT.map((c, i) => `<rect x="${lx + 40 + i * (cell + gap)}" y="${y + 7 * (cell + gap) + 9}" width="${cell}" height="${cell}" rx="4" fill="${c}"/>`).join("") +
    `<text x="${lx + 46 + 5 * (cell + gap)}" y="${y + 7 * (cell + gap) + 22}" class="mono" font-size="13" fill="${C.dim}">more</text>`;
  return parts.join("") + days + legend;
}

function languages(gh, x, y, w) {
  const total = gh.languages.reduce((s, [, v]) => s + v, 0) || 1;
  let top = gh.languages.slice(0, 5);
  const rest = gh.languages.slice(5).reduce((s, [, v]) => s + v, 0);
  if (rest > 0) top = [...top, ["Other", rest]];
  let bx = x;
  const bar = top.map(([name, v], i) => {
    const bw = (v / total) * w;
    const r = `<rect x="${bx.toFixed(1)}" y="${y + 40}" width="${Math.max(bw - 2, 1).toFixed(1)}" height="14" fill="${LANG_COLORS[i]}"/>`;
    bx += bw;
    return r;
  }).join("");
  const list = top.map(([name, v], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const lx = x + col * (w / 2), ly = y + 92 + row * 34;
    return `<circle cx="${lx + 6}" cy="${ly - 5}" r="6" fill="${LANG_COLORS[i]}"/><text x="${lx + 20}" y="${ly}" class="sans" font-weight="600" font-size="17" fill="${C.text}">${esc(name)}</text><text x="${lx + w / 2 - 24}" y="${ly}" text-anchor="end" class="mono" font-size="15" fill="${C.muted}">${((v / total) * 100).toFixed(1)}%</text>`;
  }).join("");
  return `<text x="${x}" y="${y + 14}" class="mono" font-size="15" letter-spacing="2" fill="${C.amber}">LANGUAGES</text>
<text x="${x + w}" y="${y + 14}" text-anchor="end" class="mono" font-size="13" fill="${C.dim}">by bytes, own public repos</text>
<clipPath id="lb"><rect x="${x}" y="${y + 40}" width="${w}" height="14" rx="7"/></clipPath>
<g clip-path="url(#lb)"><g class="grow">${bar}</g></g>${list}`;
}

function leetcodePanel(lc, x, y, w) {
  const rows = [["Easy", C.teal], ["Medium", C.amber], ["Hard", C.red]];
  const all = lc.solved.All ?? 0;
  const bx = x + 236, bw = w - 236;
  const bars = rows.map(([d, color], i) => {
    const s = lc.solved[d] ?? 0, t = lc.total[d] || 1;
    const by = y + 66 + i * 44;
    return `<text x="${bx}" y="${by}" class="sans" font-weight="600" font-size="16" fill="${C.text}">${d}</text>
<text x="${x + w}" y="${by}" text-anchor="end" class="mono" font-size="14" fill="${C.muted}">${fmt(s)} / ${fmt(t)}</text>
<rect x="${bx}" y="${by + 10}" width="${bw}" height="8" rx="4" fill="${C.line}"/>
<rect x="${bx}" y="${by + 10}" width="${Math.max((bw * s) / t, 4).toFixed(1)}" height="8" rx="4" fill="${color}" class="grow" style="animation-delay:${0.6 + i * 0.15}s"/>`;
  }).join("");
  const meta = [
    lc.ranking ? `global rank #${fmt(lc.ranking)}` : null,
    lc.contest ? `contest rating ${lc.contest.rating} · top ${lc.contest.top}%` : null,
  ].filter(Boolean).map((m, i) => `<text x="${x}" y="${y + 172 + i * 22}" class="mono" font-size="13" fill="${C.dim}">${esc(m)}</text>`).join("");
  return `<text x="${x}" y="${y + 14}" class="mono" font-size="15" letter-spacing="2" fill="${C.amber}">LEETCODE</text>
<text x="${x + w}" y="${y + 14}" text-anchor="end" class="mono" font-size="13" fill="${C.dim}">@${esc(LC_USER)}</text>
<text x="${x}" y="${y + 104}" class="sans" font-weight="800" font-size="64" letter-spacing="-2" fill="${C.text}" style="font-feature-settings:'tnum'">${fmt(all)}</text>
<text x="${x}" y="${y + 134}" class="sans" font-weight="600" font-size="17" fill="${C.muted}">problems solved</text>
${meta}
${bars}`;
}

export function render(gh, lc) {
  const H = lc ? 712 : 640;
  const updated = new Date(gh.fetchedAt).toISOString().slice(0, 10);
  const half = (W - 96 - 40) / 2;
  const bottomY = 470;
  const body = `
<text x="48" y="58" class="mono" font-size="15" letter-spacing="2" fill="${C.amber}">ACTIVITY</text>
<text x="${W - 48}" y="58" text-anchor="end" class="mono" font-size="13" fill="${C.dim}">updated ${updated} · generated by GitHub Actions</text>
${tiles(gh, 82)}
${heatmap(gh, 260)}
<line x1="48" y1="${bottomY - 26}" x2="${W - 48}" y2="${bottomY - 26}" stroke="${C.line}"/>
${lc
    ? languages(gh, 48, bottomY, half) + `<line x1="${48 + half + 20}" y1="${bottomY}" x2="${48 + half + 20}" y2="${H - 40}" stroke="${C.line}"/>` + leetcodePanel(lc, 48 + half + 40, bottomY, half)
    : languages(gh, 48, bottomY, W - 96)}`;
  const css = `
.up{opacity:0;animation:up .7s ease-out forwards}@keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.fade{opacity:0;animation:fade .5s ease-out forwards}@keyframes fade{to{opacity:1}}
.grow{transform-box:fill-box;transform-origin:left;animation:grow 1.1s cubic-bezier(.2,.7,.2,1) .4s both}@keyframes grow{from{transform:scaleX(0)}}`;
  return frame({
    w: W, h: H, body, css, fonts: { weights: [400, 600, 800] },
    title: `GitHub activity for ${GH_USER}: ${gh.contributions} contributions and ${gh.commits} commits in the last 12 months` + (lc ? `; ${lc.solved.All} LeetCode problems solved` : ""),
    glow: { cx: 0.1, cy: 0.05, r: 0.5, o: 0.08 },
  });
}

/** Shown only until the workflow has run once. */
export function renderPending() {
  const body = `<text x="48" y="58" class="mono" font-size="15" letter-spacing="2" fill="${C.amber}">ACTIVITY</text>
<text x="600" y="130" text-anchor="middle" class="sans" font-weight="600" font-size="24" fill="${C.text}">Live activity dashboard</text>
<text x="600" y="166" text-anchor="middle" class="mono" font-size="15" fill="${C.dim}">generated daily by GitHub Actions \u00b7 run "Profile dashboard" once to fill it in</text>`;
  return frame({ w: W, h: 220, body, title: "Activity dashboard, generated daily by GitHub Actions", fonts: { weights: [600] } });
}

/* --------------------------------- main --------------------------------- */

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  if (process.argv.includes("--pending")) {
    writeFileSync(join(OUT_DIR, "dashboard.svg"), renderPending());
    return console.log("wrote placeholder dashboard.svg");
  }
  const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};
  let gh = cache.github ?? null, lc = cache.leetcode ?? null;
  try { gh = await github(); console.log("GitHub: ok"); } catch (e) { console.warn("GitHub: using cached data:", e.message); }
  if (LC_USER) {
    try { lc = await leetcode(); console.log("LeetCode: ok"); } catch (e) { console.warn("LeetCode: using cached data:", e.message); }
  } else lc = null;
  if (!gh) { console.error("No GitHub data and no cache; leaving the existing image untouched."); process.exit(1); }
  writeFileSync(CACHE, JSON.stringify({ github: gh, leetcode: lc }, null, 1));
  writeFileSync(join(OUT_DIR, "dashboard.svg"), render(gh, lc));
  console.log("wrote assets/generated/dashboard.svg");
}

if (import.meta.url === `file://${process.argv[1]}`) main();
