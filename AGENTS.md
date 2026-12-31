# v-essentials

Collection of 31 core GTAC/MafiaC utility resources (chat, admin, fixes, spawn, sandbox, audio, etc.).

## Context Rules (read this first)
- Never read whole large files (`v-sandbox/*`, `v-fixes/client.js`, `v-spawn/shared.js`, `v-chat/server.js`).
- Open `INDEX.md` first to find the resource file and its linked `symbols/*.md` map, then read only the exact line range you need.
- Engine is SpiderMonkey 60: no `?.`, `??`, class fields, `globalThis`, or ES module `import`/`export`.
- Indent with tabs. Keep opening braces `{` inline.
- Put configurable values (timings, sizes, colors, positions, limits, text, keys, toggles) in globals at the top of each script.

## Layout
- Each subfolder is a standalone GTAC/MafiaC resource with its own `meta.xml`.
- `INDEX.md`: full list of JS files across all sub-resources with line counts and links to `symbols/*.md`.
- `symbols/`: per-file function/class/event/command/export maps with exact line ranges.

## Sub-Resources
`cheatkeys`, `mousecam`, `v-admin`, `v-afk`, `v-audio`, `v-chat`, `v-cursor`, `v-deathmessages`, `v-extracontent`, `v-fixes`, `v-help`, `v-hudtoggle`, `v-interiors`, `v-joinquit`, `v-logo`, `v-lookat`, `v-nametags`, `v-passenger`, `v-playerblips`, `v-playercolours`, `v-randomtips`, `v-runcode`, `v-sandbox`, `v-scoreboard`, `v-servernames`, `v-spawn`, `v-spawnprotect`, `v-time`, `v-trafficdensity`, `v-translate`, `v-weather`

## Adding or Modifying Features
1. Identify the sub-resource folder (e.g. `v-chat`, `v-fixes`, `v-admin`, `v-audio`).
2. Look up its script in `INDEX.md` and open its `symbols/*.md` if linked.
3. Read only the relevant function/handler range plus top-of-file config globals.
4. If adding a new script file, register it in that sub-resource's `meta.xml`.
5. Verify syntax with `node --check <file>` (and keep SpiderMonkey 60 compatibility).
- `INDEX.md` and `symbols/` auto-refresh on git commit via `.githooks/pre-commit` and `tools/update-ai-index.py`.
