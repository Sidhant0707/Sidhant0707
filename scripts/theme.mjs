// Shared design system for every SVG on the profile.
// Both build scripts import this file, so colours and type stay identical everywhere.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export const C = {
  bg: "#0a0f1c", // card background
  panel: "#0f172a", // raised panel
  line: "#1e293b", // borders, grid
  lineSoft: "#152033",
  text: "#e2e8f0",
  muted: "#94a3b8",
  dim: "#64748b",
  amber: "#f59e0b", // primary accent
  amberSoft: "#fbbf24",
  teal: "#2dd4bf", // secondary accent, used sparingly
  red: "#f87171",
  green: "#4ade80",
};

// Heatmap / intensity scale, from empty to brightest.
export const HEAT = ["#141c2e", "#3d2a0a", "#7a4d06", "#c27a0a", "#f59e0b"];

const font = (file) => readFileSync(join(ROOT, "assets/fonts", file)).toString("base64");

/** <style> block with embedded fonts, so text renders the same on every device. */
export function fontFaces({ mono = true, weights = [400, 600, 800] } = {}) {
  const faces = weights.map(
    (w) =>
      `@font-face{font-family:'I';font-weight:${w};src:url(data:font/woff2;base64,${font(`inter-${w}.woff2`)}) format('woff2')}`,
  );
  if (mono) {
    faces.push(
      `@font-face{font-family:'M';font-weight:400;src:url(data:font/woff2;base64,${font("mono-400.woff2")}) format('woff2')}`,
      `@font-face{font-family:'M';font-weight:700;src:url(data:font/woff2;base64,${font("mono-700.woff2")}) format('woff2')}`,
    );
  }
  return faces.join("");
}

export const SANS = "I,'Segoe UI',Helvetica,Arial,sans-serif";
export const MONO = "M,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

/** Escape text for SVG. */
export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Wraps content in an <svg> with the card frame (rounded, bordered, dotted grid). */
export function frame({ w, h, title, body, css = "", fonts = {}, grid = true, glow = null }) {
  const glowDef = glow
    ? `<radialGradient id="glow" cx="${glow.cx}" cy="${glow.cy}" r="${glow.r ?? 0.6}"><stop offset="0" stop-color="${glow.color ?? C.amber}" stop-opacity="${glow.o ?? 0.16}"/><stop offset="1" stop-color="${glow.color ?? C.amber}" stop-opacity="0"/></radialGradient>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<defs>
<pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.2" fill="${C.line}"/></pattern>
<clipPath id="card"><rect width="${w}" height="${h}" rx="20"/></clipPath>
${glowDef}
</defs>
<style>${fontFaces(fonts)}
.sans{font-family:${SANS}}.mono{font-family:${MONO}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
${css}</style>
<g clip-path="url(#card)">
<rect width="${w}" height="${h}" fill="${C.bg}"/>
${grid ? `<rect width="${w}" height="${h}" fill="url(#dots)" opacity=".55"/>` : ""}
${glow ? `<rect width="${w}" height="${h}" fill="url(#glow)"/>` : ""}
${body}
</g>
<rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="19.5" fill="none" stroke="${C.line}" stroke-width="1.5"/>
</svg>
`;
}

/** A rounded tag chip. Returns { svg, width }. Width is estimated from the text. */
export function chip(x, y, label, { size = 20, color = C.muted, border = C.line, fill = C.panel, mono = true } = {}) {
  const cw = mono ? size * 0.6 : size * 0.56;
  const padX = size * 0.75;
  const width = Math.round(label.length * cw + padX * 2);
  const height = Math.round(size * 1.9);
  return {
    width,
    svg: `<g><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${height / 2}" fill="${fill}" stroke="${border}"/><text x="${x + width / 2}" y="${y + height / 2 + size * 0.36}" text-anchor="middle" class="${mono ? "mono" : "sans"}" font-size="${size}" fill="${color}">${esc(label)}</text></g>`,
  };
}

/** A row of chips starting at x. */
export function chipRow(x, y, labels, opts = {}, gap = 12) {
  let cx = x;
  const parts = [];
  for (const l of labels) {
    const c = chip(cx, y, l, opts);
    parts.push(c.svg);
    cx += c.width + gap;
  }
  return parts.join("");
}

export { ROOT };
