// Draws the last 12 months of contributions as a street of towers.
// Usage: node scripts/draw-year.mjs   (set GITHUB_TOKEN to fetch fresh data)
import { readFileSync, writeFileSync } from "node:fs";
import { projection, text, textWidth } from "./lib.mjs";

const LOGIN = "keremeskici";
const root = new URL("../", import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, root)));

async function fetchDays() {
  const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({ query, variables: { login: LOGIN } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub API: ${res.status} ${JSON.stringify(json.errors ?? json)}`);
  const weeks = json.data.user.contributionsCollection.contributionCalendar.weeks;
  return Object.fromEntries(weeks.flatMap((w) => w.contributionDays).map((d) => [d.date, d.contributionCount]));
}

const themes = {
  light: { ink: "#1a2233", soft: "#55607a", ground: "#e4e9f3", line: "#9aa5bd", other: "#8fa0c4", hackathon: "#2a50cf", prize: "#d63a24", club: "#14918f" },
  dark: { ink: "#f2f5fb", soft: "#a3aec6", ground: "#1c2433", line: "#59657f", other: "#6f80a8", hackathon: "#5b86ff", prize: "#ff5c42", club: "#2fc0b8" },
};

function draw(days, milestones, c) {
  const W = 1200, H = 610, u = [19.6, -4.6], v = [10.4, 7.6];
  const p = projection({ x: 34, y: 412, u, v });
  const dates = Object.keys(days).sort();
  const start = new Date(dates[0] + "T00:00:00Z");
  const cell = (date) => {
    const n = Math.round((new Date(date + "T00:00:00Z") - start) / 864e5) + start.getUTCDay();
    return [Math.floor(n / 7), n % 7];
  };
  const kindOf = (date) => milestones.find((m) => date >= m.from && date <= m.to)?.kind ?? "other";
  const height = (n) => (n ? 5 + Math.sqrt(n) * 15.5 : 0);

  // Paint from the back of the street to the front.
  const blocks = dates
    .map((d) => ({ d, n: days[d], c: cell(d) }))
    .sort((a, b) => b.c[0] - a.c[0] || a.c[1] - b.c[1])
    .map(({ d, n, c: [w, day] }) =>
      n ? p.growing(w + 0.08, day + 0.08, 0.84, 0.84, height(n), c[kindOf(d)], 150 + w * 22)
        : p.block(w + 0.08, day + 0.08, 0.84, 0.84, 0, c.ground));

  // Labels hang below the street. Text sits right of its line, or left of it
  // when it would run off the page. Each side is stacked so no line crosses text.
  const items = milestones
    .filter((m) => m.title)
    .map((m) => ({ ...m, peak: dates.filter((d) => d >= m.from && d <= m.to).sort((a, b) => days[b] - days[a])[0] }))
    .filter((m) => m.peak && days[m.peak])
    .map((m) => {
      const [x, y] = p.at(cell(m.peak)[0] + 0.5, 7);
      const w = Math.max(textWidth(m.title, 27), textWidth(m.note, 22));
      return { ...m, x, y, w, flip: x + 10 + w > W };
    })
    .sort((a, b) => a.x - b.x);
  const stack = (list, first) => {
    let prev;
    for (const m of list) {
      m.ty = first(m);
      const [l, r] = m.flip ? [m.x - 10 - m.w, m.x] : [m.x, m.x + 10 + m.w];
      if (prev && l < prev.r + 14 && r > prev.l - 14) m.ty = Math.max(m.ty, prev.ty + 66);
      prev = { l, r, ty: m.ty };
    }
  };
  stack(items.filter((m) => !m.flip).reverse(), (m) => m.y + 46);
  stack(items.filter((m) => m.flip), (m) => m.y + 46 + ((m.w + 10) * -u[1]) / u[0]);
  const labels = items.map((m) => {
    const put = (str, dy, size, fill) => text(str, m.flip ? m.x - 10 - textWidth(str, size) : m.x + 10, m.ty + dy, size, fill);
    return `<path d="M${m.x.toFixed(1)} ${(m.y + 5).toFixed(1)}V${(m.ty + 28).toFixed(1)}" stroke="${c.line}" stroke-width="2"/>` +
      put(m.title, 0, 27, c[m.kind]) + put(m.note, 28, 22, c.soft);
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" fill="none"><title>Kerem Eskici</title>
<style>
.w{animation:g .7s cubic-bezier(.2,.8,.3,1) backwards}.t{animation:l .7s cubic-bezier(.2,.8,.3,1) backwards}
@keyframes g{from{transform:scaleY(0)}}@keyframes l{from{transform:translateY(var(--h))}}
@media (prefers-reduced-motion:reduce){.w,.t{animation:none}}
</style>
${text("Kerem Eskici", 28, 112, 128, c.ink, "display", -12)}
${blocks.join("\n")}
${labels.join("\n")}
</svg>
`;
}

const cache = new URL("data/contributions.json", root);
if (process.env.GITHUB_TOKEN && !process.env.OFFLINE) {
  writeFileSync(cache, JSON.stringify(await fetchDays()) + "\n");
}
const days = JSON.parse(readFileSync(cache));
const milestones = read("data/milestones.json");
for (const [name, colors] of Object.entries(themes)) {
  writeFileSync(new URL(`art/year-${name}.svg`, root), draw(days, milestones, colors));
}
