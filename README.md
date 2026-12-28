# Cojudge plugins

Plugins extend [Cojudge](https://github.com/cojudge/cojudge). There are three
kinds:

- **Problem packs** add problems and courses.
- **Runtimes** add a language toolchain so code runs on your computer without
  Docker.
- **Themes** restyle the app and its code editor.

A plugin is just a GitHub repo, public or private. This repo holds the catalog
of public plugins (`index.json`: packs under `plugins`, runtimes under
`runtimes`, themes under `themes`), which Cojudge shows on its
**Plugins → Explore** page and in `cojudge plugin search`.

## Official problem packs

| Pack | Install | Problems |
|---|---|---|
| [Basic 50](https://github.com/cojudge/basic-50) | `cojudge plugin install basic-50` | 50 beginner problems: if/else, loops, arrays, strings, recursion |
| [NeetCode 250](https://github.com/cojudge/neetcode-250) | `cojudge plugin install neetcode-250` | NeetCode 150 plus 100 more |
| [LeetCode 1000](https://github.com/cojudge/leetcode-1000) | `cojudge plugin install leetcode-1000` | 950-problem archive grouped by pattern |
| [CSES Problem Set](https://github.com/cojudge/cses) | `cojudge plugin install cses` | 394 stdin/stdout problems from the CSES Problem Set |
| [SQL 50](https://github.com/cojudge/sql-50) | `cojudge plugin install sql-50` | 50 SQLite problems for Cojudge 0.17.0 or newer |

## Official runtimes

Without a runtime plugin, Cojudge runs code in Docker. With one installed and
enabled, that language runs directly on your computer using the toolchain the
plugin downloads. Nothing needs to be installed beforehand: no JDK, compiler
or Python.

| Runtime | Install | Toolchain |
|---|---|---|
| [Java](https://github.com/cojudge/runtime-java) | `cojudge plugin install runtime-java` | Eclipse Temurin JDK 25 (about 130 MB download) |
| [C++](https://github.com/cojudge/runtime-cpp) | `cojudge plugin install runtime-cpp` | Zig 0.17.1 as a self-contained Clang (about 55 MB) |
| [Python](https://github.com/cojudge/runtime-python) | `cojudge plugin install runtime-python` | Portable CPython 3.11 (about 30 MB) |
| [PHP](https://github.com/cojudge/runtime-php) | `cojudge plugin install runtime-php` | Standalone PHP 8.4 CLI (about 14 MB) |
| [TypeScript](https://github.com/cojudge/runtime-typescript) | `cojudge plugin install runtime-typescript` | Bun 1.4 (about 45 MB) |
| [Go](https://github.com/cojudge/runtime-go) | `cojudge plugin install runtime-go` | Official Go 1.27 toolchain (about 70 MB) |
| [C#](https://github.com/cojudge/runtime-csharp) | `cojudge plugin install runtime-csharp` | Official .NET 10 SDK (about 230 MB) |
| [Rust](https://github.com/cojudge/runtime-rust) | `cojudge plugin install runtime-rust` | Official Rust 1.100 toolchain with a bundled linker (about 140 MB) |

- Java, C++ and Python need Cojudge 0.13.0 or newer (older versions install
  them but keep using Docker); PHP and TypeScript need 0.14.0 or newer;
  Go needs 0.14.10 or newer; C# and Rust need 0.14.11 or newer.
- Answers are checked by Java code, so the other runtimes also install
  `runtime-java`.
- Each language has a Local/Docker switch in the editor. Local runs aren't
  sandboxed and don't report memory use, and the debugger still needs Docker.

Runtime plugins are built into Cojudge per language, so they aren't something
you can create for a new language yourself. See
[`docs/PLUGINS.md`](https://github.com/cojudge/cojudge/blob/main/docs/PLUGINS.md#runtime-plugins-run-code-without-docker)
for the format.

## Official themes

A theme plugin carries no code: `theme.json` holds CSS variable overrides and
a Monaco editor theme, and Cojudge validates every value before anything
reaches the page. Themes apply immediately, with no restart, and can be
disabled or uninstalled like any other plugin.

| Theme | Install | Look |
|---|---|---|
| [Neon](https://github.com/cojudge/theme-neon) | `cojudge plugin install theme-neon` | Cyan, magenta and electric green on near-black |
| [Dark High Contrast](https://github.com/cojudge/theme-dark-high-contrast) | `cojudge plugin install theme-dark-high-contrast` | White category headings, counts and secondary text on dark backgrounds |

Theme packs need a Cojudge version that supports them (0.15.0 or newer); update
Cojudge first. To write your own, see
[`docs/PLUGINS.md`](https://github.com/cojudge/cojudge/blob/main/docs/PLUGINS.md#theme-plugins)
— a theme is a manifest plus one `theme.json`, and it can be tested by
installing the folder directly.

## Managing plugins

You can also install from the **Plugins** page in Cojudge (plug icon next to
the Playground button). Installed plugins work offline.

```bash
cojudge plugin list                 # what's installed
cojudge plugin disable <id>         # turn a plugin off, keep its files
cojudge plugin enable <id>
cojudge plugin upgrade [id]         # update to the latest release
cojudge plugin uninstall <id>       # your progress on a pack's problems is kept
```

## Create your own problem set

Any problems you write can become a pack: for yourself, your class, your
team, or everyone.

### 1. Lay out a repo

```
my-pack/
├── cojudge-plugin.json
├── courses/
│   └── my-course/
│       └── courseinfo.json
└── problems/
    ├── two-sum-variant/
    │   ├── statement.md
    │   ├── metadata.json
    │   ├── official-tests.json
    │   ├── Marker.java
    │   └── solution.md          (optional)
    └── ...
```

`cojudge-plugin.json`:

```json
{
  "id": "my-pack",
  "name": "My Pack",
  "version": "1.0.0",
  "description": "One or two sentences about the problems."
}
```

- `id`: lowercase letters, digits and dashes.
- `version`: semver; bump it on every release.

`courses/my-course/courseinfo.json` lists the problems in each category, in
order:

```json
{
  "title": "My Course",
  "description": "What this course covers.",
  "category-order": ["warm-up", "arrays"],
  "problems-of-category": {
    "warm-up": ["two-sum-variant"],
    "arrays": ["rotate-grid", "two-sum"]
  }
}
```

A plain slug means your pack's own problem if the pack has one; otherwise it
means the built-in Cojudge problem with that slug. In the example above,
`two-sum` reuses Cojudge's own Two Sum, so you don't need to copy it.

### 2. Write the problems

Each problem folder has the same files as a built-in Cojudge problem. The
format (statement, function signature, test cases, reference solution and
checker) is in
[`docs/ADD_PROBLEMS.md`](https://github.com/cojudge/cojudge/blob/main/docs/ADD_PROBLEMS.md).
The easiest start is to copy a problem from
[Basic 50](https://github.com/cojudge/basic-50/tree/main/problems) and edit it.

### 3. Try it locally

```bash
cojudge plugin install ./my-pack                     # install from the folder
cojudge init two-sum-variant --lang python           # starter code
cojudge run two-sum-variant solution.py              # sample tests
cojudge submit two-sum-variant solution.py           # all tests
```

Run `cojudge plugin install ./my-pack` again after edits, then refresh the
browser.

Pack problems get ids like `my-pack/two-sum-variant`, so they never clash with
other packs that use the same slug. In the CLI you can type the bare slug as
long as only one installed pack has it.

### 4. Publish on GitHub

Push the folder to a GitHub repo and create a release (for example `v1.0.0`).
Cojudge installs the latest release; if the repo has no releases, it installs
the default branch.

```bash
cojudge plugin install your-name/my-pack
```

**Public repo:** anyone can install it with the command above.

**Private repo:** works the same for anyone with access to the repo, once
they're logged in to GitHub on that machine:

```bash
gh auth login                       # once; or set GH_TOKEN / GITHUB_TOKEN
cojudge plugin install your-org/private-pack
```

The Plugins page works too, as long as the token is available to the machine
running the Cojudge server. Without credentials, GitHub reports a private repo
as "not found", and Cojudge tells you to log in.

To ship an update, bump `version` in `cojudge-plugin.json`, create a new
release, and run `cojudge plugin upgrade my-pack`.

### 5. List it in the catalog (public packs)

To have your pack show up in **Plugins → Explore** and install by id
(`cojudge plugin install my-pack`), open a PR here that adds an entry to
`index.json`:

```json
{
  "id": "my-pack",
  "name": "My Pack",
  "description": "One or two sentences.",
  "source": "your-name/my-pack",
  "version": "1.0.0",
  "problems": 42,
  "thumbnail": "https://raw.githubusercontent.com/cojudge/plugins/main/thumbnails/my-pack.png"
}
```

`thumbnail` is optional: a square (256×256) PNG shown on the pack's card in
Explore and Installed. Keep it under `thumbnails/` in this repo by that URL.

`id` must match `cojudge-plugin.json`. Private packs don't need a catalog
entry; share the `owner/repo` with your team instead.

## More

- Full reference (id rules, lookup order, editing installed problems):
  [`docs/PLUGINS.md`](https://github.com/cojudge/cojudge/blob/main/docs/PLUGINS.md)
- To use a different catalog, set `COJUDGE_PLUGIN_INDEX` to a URL or a local
  file path.

## Offline bundles

Each plugin release gets install-without-internet `.cojudge` files (zips with their own extension, so browsers do not unpack them), built by
`.github/workflows/offline-bundles.yml` here. A plugin repo opts in with
`.github/workflows/offline-bundles.yml`:

```yaml
name: Offline bundles
on:
  release:
    types: [published]
  workflow_dispatch:
    inputs:
      tag:
        description: Release tag to (re)build
        required: true
permissions:
  contents: write
jobs:
  bundles:
    uses: cojudge/plugins/.github/workflows/offline-bundles.yml@main
    with:
      tag: ${{ github.event.release.tag_name || inputs.tag }}
```

The release tag must match the catalog version (`v<version>`): the Explore
page's "Offline download" link points at `releases/tag/v<version>`.
