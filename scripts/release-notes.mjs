// Adds (or refreshes) the "Download for offline install" table in a plugin
// release's notes, from the .cojudge files already attached to it. Text outside the
// markers is kept as written. Needs `gh` (GH_TOKEN).
//   node scripts/release-notes.mjs <owner/repo> <tag>
import { execFileSync } from "node:child_process";

const [REPO, TAG] = process.argv.slice(2);
if (!REPO || !TAG) throw new Error("usage: release-notes.mjs <owner/repo> <tag>");
const gh = (...args) => execFileSync("gh", args, { encoding: "utf8" });

const rel = JSON.parse(gh("release", "view", TAG, "-R", REPO, "--json", "body,assets"));
const m = JSON.parse(Buffer.from(JSON.parse(gh("api", `repos/${REPO}/contents/cojudge-plugin.json?ref=${TAG}`)).content, "base64").toString());

const START = "<!-- offline-bundles:start -->", END = "<!-- offline-bundles:end -->";
const names = {
  "win32-x64": "Windows (x64)", "win32-arm64": "Windows (ARM)",
  "darwin-arm64": "macOS (Apple Silicon)", "darwin-x64": "macOS (Intel)",
  "linux-x64": "Linux (x64)", "linux-arm64": "Linux (ARM)",
};
const order = Object.keys(names);
const size = (n) => (n < 1048576 ? "< 1 MB" : `${Math.round(n / 1048576)} MB`);
const url = (f) => `https://github.com/${REPO}/releases/download/${TAG}/${f}`;
const prefix = `${m.id}-${m.version}`;
const zips = rel.assets.filter((a) => a.name.startsWith(prefix) && a.name.endsWith(".cojudge"));
if (!zips.length) throw new Error(`no ${prefix}*.cojudge on ${REPO} ${TAG}`);

const lines = [START, "## Download for offline install", ""];
if (m.kind === "runtime") {
  const plat = (f) => f.match(/-((?:linux|darwin|win32)-[a-z0-9]+)\.cojudge$/)?.[1];
  zips.sort((a, b) => order.indexOf(plat(a.name)) - order.indexOf(plat(b.name)));
  lines.push("Pick the file for the computer that will run Cojudge:", "", "| Computer | Download | Size |", "| --- | --- | --- |");
  for (const a of zips) lines.push(`| ${names[plat(a.name)] ?? plat(a.name)} | [${a.name}](${url(a.name)}) | ${size(a.size)} |`);
  for (const r of m.requires ?? []) {
    lines.push("", `**Also needed:** ${r.id}${r.for ? ` (${r.for})` : ""}. Download the file for the same computer from [its latest release](https://github.com/${r.source}/releases/latest) and pick both files together.`);
  }
} else {
  for (const a of zips) lines.push(`**[Download ${m.name} (${size(a.size)})](${url(a.name)})**. Works on Windows, macOS and Linux.`);
}
lines.push("", "Then in Cojudge: **Plugins → Explore → Install from .cojudge file…** (or `cojudge plugin install <file>.cojudge`). No internet needed.");
if (m.kind === "runtime" && rel.assets.some((a) => !zips.includes(a))) {
  lines.push("", "<sub>Other files on this release are raw toolchain builds that Cojudge downloads itself; you do not need them.</sub>");
}
lines.push(END);

let body = (rel.body || "").trim();
const s = body.indexOf(START), e = body.indexOf(END);
if (s !== -1 && e > s) body = (body.slice(0, s) + body.slice(e + END.length)).trim();
execFileSync("gh", ["release", "edit", TAG, "-R", REPO, "--notes-file", "-"], {
  input: (body ? body + "\n\n" : "") + lines.join("\n") + "\n",
});
console.log(`${REPO} ${TAG}: notes updated (${zips.length} file${zips.length === 1 ? "" : "s"})`);
