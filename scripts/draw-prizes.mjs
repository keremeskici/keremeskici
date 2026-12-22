// Draws the three prize posters. Run it by hand after changing one.
import { writeFileSync } from "node:fs";
import { projection, text } from "./lib.mjs";

const W = 540, H = 560;
const iso = (x, y, s) => projection({ x, y, u: [s, -s * 0.5], v: [s, s * 0.5] });
const WHITE = "#ffffff";

function poster(file, bg, name, lines, art) {
  const body = lines.map((l, i) => text(l, 36, 486 + i * 36, 27, WHITE)).join("");
  writeFileSync(new URL(`../art/${file}.svg`, import.meta.url),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" fill="none"><rect width="${W}" height="${H}" rx="14" fill="${bg}"/>${art}${text(name, 35, 436, 53, WHITE, "display", -10)}${body}</svg>\n`);
}

// Genie: a chat message that turns into a stack of money.
{
  const p = iso(96, 246, 42);
  let a = p.block(0, 0, 5.2, 3.4, 30, "#ffffff");
  a += p.poly([p.at(0, 3.4, 0), p.at(-0.9, 3.4, 0), p.at(-0.9, 3.4, 30), p.at(0, 3.4, 30)], "#d4d4d4");
  a += p.poly([p.at(0, 2.2, 30), p.at(0.1, 2.2, 30), p.at(0.1, 3.4, 30), p.at(-0.9, 3.4, 30)], "#ffffff");
  const dot = (x, n) => Array.from({ length: n }, (_, i) => p.block(x, 1.2, 1, 1, 15, i % 2 ? "#ffd9a0" : "#ffb648", { base: 30 + i * 17 })).join("");
  a += dot(3.7, 7) + dot(2.1, 4) + dot(0.5, 1);
  poster("genie", "#cf3823", "Genie", ["2nd place, Best use of MiniKit", "ETHGlobal Cannes 2026"], a);
}

// Hypertick: candles, and the price line that triggers the order.
{
  const p = iso(66, 300, 45);
  // [body start, body height, closed higher]
  const candles = [[26, 46, 1], [36, 40, 0], [20, 56, 1], [36, 46, 1], [52, 40, 0], [30, 104, 1]];
  const parts = candles.map(([b, h, up], i) => {
    const x = i * 1.0, c = up ? "#ffffff" : "#7fb0ff", w = 0.7, m = 0.29;
    return p.block(x + m, 0.8 + m, 0.12, 0.12, b - 10, c, { base: 10 }) + p.block(x, 0.8, w, w, h, c, { base: b }) + p.block(x + m, 0.8 + m, 0.12, 0.12, 16, c, { base: b + h });
  });
  const floor = p.block(-0.4, 0, 6.6, 2.3, 0, "#1b3a9c");
  const at = 108; // the price that fires the order
  const line = p.poly([p.at(-0.4, 1.5, at), p.at(6.2, 1.5, at), p.at(6.2, 1.5, at + 5), p.at(-0.4, 1.5, at + 5)], "#ffb648");
  const fired = p.block(4.94, 0.74, 0.82, 0.82, 6, "#ffb648", { base: 30 + 104 + 1 });
  const last = parts.pop();
  const art = floor + last + fired + parts.reverse().join("") + line;
  poster("hypertick", "#2449bd", "Hypertick", ["Best use of GlueX API", "Hyperliquid hackathon 2025"], art);
}

// Proofs of Inference: a sealed cube of blocks with a check on top.
{
  const p = iso(126, 238, 48);
  let a = "";
  for (let z = 0; z < 3; z++) for (let x = 2; x >= 0; x--) for (let y = 0; y < 3; y++) {
    const pulled = z === 1 && x === 0 && y === 2;
    a += p.block(x + 0.03, y + 0.03 + (pulled ? 0.55 : 0), 0.94, 0.94, 47, pulled ? "#ffb648" : (x + y + z) % 2 ? "#d6f3ef" : "#ffffff", { base: z * 50 });
  }
  const pt = (x, y) => p.at(x, y, 147).map((n) => n.toFixed(1)).join(" ");
  a += `<path d="M${pt(0.95, 0.95)}L${pt(0.88, 1.78)}L${pt(2.5, 1.5)}" stroke="#0b5f5d" stroke-width="17"/>`;
  poster("proofs-of-inference", "#0f8583", "Proofs of Inference", ["1st place, Hedera", "1st place, Protocol Labs"], a);
}
