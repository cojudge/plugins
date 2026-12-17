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
  "win32-x64": "Windows (x64 and ARM)", "win32-arm64": "Windows (ARM)",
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
  // Cojudge for Windows is an x64 app; on ARM PCs it runs emulated and asks
  // for win32-x64 files, so the arm64 ones would be rejected. They stay on
  // the release (a native arm64 Node CLI can use them) but not in the table.
  if (zips.some((a) => plat(a.name) === "win32-x64")) {
    for (let i = zips.length - 1; i >= 0; i--) if (plat(zips[i].name) === "win32-arm64") zips.splice(i, 1);
  }
  // Required runtimes (the Java grader): link the matching file from their
  // latest release in the same row, so nobody leaves with half the set.
  const reqs = (m.requires ?? []).map((r) => {
    const latest = JSON.parse(gh("release", "view", "-R", r.source, "--json", "assets,tagName"));
    const files = new Map();
    for (const a of latest.assets) {
      const p = a.name.startsWith(`${r.id}-`) && plat(a.name);
      if (p) files.set(p, { ...a, url: `https://github.com/${r.source}/releases/download/${latest.tagName}/${a.name}` });
    }
    return { ...r, files };
  });
  if (reqs.length) {
    const what = reqs.map((r) => `**${r.id}**${r.for ? ` (${r.for})` : ""}`).join(" and ");
    lines.push(
      "> [!IMPORTANT]",
      `> Download **both files in your row**: this runtime needs ${what}. With only the first file, code runs but answers cannot be checked on a computer without internet.`,
      "",
    );
  }
  lines.push("Pick the row for the computer that will run Cojudge:", "");
  if (reqs.length) {
    lines.push("| Computer | Download | Also download | Total |", "| --- | --- | --- | --- |");
  } else {
    lines.push("| Computer | Download | Size |", "| --- | --- | --- |");
  }
  for (const a of zips) {
    const p = plat(a.name);
    const main = `[${a.name}](${url(a.name)})`;
    if (!reqs.length) {
      lines.push(`| ${names[p] ?? p} | ${main} | ${size(a.size)} |`);
      continue;
    }
    const extra = reqs.map((r) => r.files.get(p));
    const also = extra.map((f, i) => (f ? `[${f.name}](${f.url})` : `no ${reqs[i].id} build for ${names[p] ?? p} yet, so answers cannot be checked offline here`)).join("<br>");
    const total = a.size + extra.reduce((n, f) => n + (f?.size ?? 0), 0);
    lines.push(`| ${names[p] ?? p} | ${main} | ${also} | ${size(total)} |`);
  }
  if (reqs.length) lines.push("", "Select both files together in the file picker (or keep them in one folder for the CLI).");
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
