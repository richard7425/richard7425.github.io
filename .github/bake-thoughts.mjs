// Monthly job: copy the published Thoughts from the server into thoughts.html (and a JSON backup),
// so the posts are part of the site itself: readable without the server, findable by search engines,
// and kept in this repository's history.
import fs from "node:fs";
import vm from "node:vm";

const API = process.env.THOUGHTS_API || "https://live.richardsenglish.workers.dev/api/thoughts";
vm.runInThisContext(fs.readFileSync("md.js", "utf8")); // defines md() and mdEsc(), the same formatter the page uses

let posts = null;
for (let i = 0; i < 3 && !posts; i++) {
  try {
    const r = await fetch(API, { headers: { "cache-control": "no-cache" } });
    const j = await r.json();
    if (r.ok && Array.isArray(j.posts)) posts = j.posts;
  } catch (e) { console.log("try", i + 1, "failed:", e.message); }
  if (!posts) await new Promise(r => setTimeout(r, 5000));
}
if (!posts) { console.log("Server not reachable; keeping the current page."); process.exit(0); }

const nice = ts => new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Taipei" });
const art = p => `<article class="thought" id="${p.id}">
  <p class="when"><a href="#${p.id}">${nice(p.ts)}</a></p>
  ${p.title ? `<h3><a href="#${p.id}">${mdEsc(p.title)}</a></h3>` : ""}
  <div class="prose">${md(p.body)}</div></article>`;
const html = posts.length ? posts.map(art).join("\n") : `<p class="note">Nothing here yet.</p>`;
const data = JSON.stringify(posts).replace(/</g, "\\u003c");

const file = "thoughts.html";
let page = fs.readFileSync(file, "utf8");
const block = `<!--thoughts:start-->\n${html}\n<script type="application/json" id="baked">${data}</script>\n<!--thoughts:end-->`;
if (!/<!--thoughts:start-->[\s\S]*<!--thoughts:end-->/.test(page)) { console.log("Markers missing in thoughts.html"); process.exit(1); }
page = page.replace(/<!--thoughts:start-->[\s\S]*<!--thoughts:end-->/, () => block);
fs.writeFileSync(file, page);
fs.mkdirSync("thoughts", { recursive: true });
let prev = null; try { prev = JSON.parse(fs.readFileSync("thoughts/posts.json", "utf8")).posts; } catch {}
if (JSON.stringify(prev) !== JSON.stringify(posts)) // only touch the backup when the posts changed
  fs.writeFileSync("thoughts/posts.json", JSON.stringify({ saved: new Date().toISOString(), posts }, null, 2) + "\n");
console.log(`Saved ${posts.length} posts.`);
