// Shared drawing helpers: extruded blocks and text drawn as outlines,
// so the pictures look the same everywhere without loading a font.
import { readFileSync } from "node:fs";

const glyphs = JSON.parse(readFileSync(new URL("./glyphs.json", import.meta.url)));
const r = (n) => Math.round(n * 10) / 10;

export function mix(hex, other, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [p(hex), p(other)];
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

export function textWidth(str, size, face = "text") {
  return [...str].reduce((w, c) => w + (glyphs[face][c] ?? glyphs[face]["?"])[0], 0) * (size / 1000);
}

export function text(str, x, y, size, fill, face = "text", track = 0) {
  let cx = 0;
  const parts = [];
  for (const c of str) {
    const [adv, d] = glyphs[face][c] ?? glyphs[face]["?"];
    if (d) parts.push(`<path transform="translate(${r(cx)})" d="${d}"/>`);
    cx += adv + track;
  }
  return `<g fill="${fill}" transform="translate(${r(x)} ${r(y)}) scale(${size / 1000})">${parts.join("")}</g>`;
}

// A projection maps ground coordinates (u, v) and height to the page.
// u runs away from the viewer, v runs towards the viewer.
export function projection({ x, y, u, v }) {
  const at = (a, b, h = 0) => [x + a * u[0] + b * v[0], y + a * u[1] + b * v[1] - h];
  const poly = (pts, fill, extra = "") =>
    `<path fill="${fill}"${extra} d="M${pts.map((p) => p.map(r).join(" ")).join("L")}Z"/>`;

  // Solid block. base lifts it off the ground.
  function block(a, b, w, d, h, color, { base = 0, opacity } = {}) {
    const o = opacity ? ` opacity="${opacity}"` : "";
    const t = base + h;
    const top = [at(a, b, t), at(a + w, b, t), at(a + w, b + d, t), at(a, b + d, t)];
    const front = [at(a, b + d, base), at(a + w, b + d, base), at(a + w, b + d, t), at(a, b + d, t)];
    const left = [at(a, b, base), at(a, b + d, base), at(a, b + d, t), at(a, b, t)];
    return `<g${o}>${h ? poly(front, mix(color, "#000000", 0.17)) + poly(left, mix(color, "#000000", 0.38)) : ""}${poly(top, color)}</g>`;
  }

  // Same block, but it grows out of the ground when the picture loads.
  function growing(a, b, w, d, h, color, delay) {
    const f0 = at(a, b + d), l0 = at(a, b);
    const s = ` style="animation-delay:${Math.round(delay)}ms"`;
    const wall = (o, e, len, fill) =>
      `<g transform="matrix(${r(e[0] * len)} ${r(e[1] * len)} 0 1 ${r(o[0])} ${r(o[1])})"><rect class="w"${s} y="${r(-h)}" width="1" height="${r(h)}" fill="${fill}"/></g>`;
    const top = [at(a, b, h), at(a + w, b, h), at(a + w, b + d, h), at(a, b + d, h)];
    return (
      wall(f0, u, w, mix(color, "#000000", 0.17)) +
      wall(l0, v, d, mix(color, "#000000", 0.38)) +
      poly(top, color, ` class="t" style="--h:${r(h)}px;animation-delay:${Math.round(delay)}ms"`)
    );
  }
  return { at, poly, block, growing };
}
