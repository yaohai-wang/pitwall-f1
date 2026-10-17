# Interior page studies · 2026-10-18 · phase one

Run from the repository root with Node 24 (existing repository dependencies):

```sh
node design/prototypes/ui-refresh-pages-2026-10-18/server.mjs
```

Open http://127.0.0.1:4186/index.html. Individual studies: `study.html?p=P0` through `P10`. Use `lang=en`, `surface=paper` on P3, or filters saved in the URL. No build or API key is required. The server binds only to loopback and serves an allowlist of local prototype/review assets, not the application or secrets.

`build-data.mjs` reads the existing snapshots, rules, media manifests and shared visual/name configuration. `prototype-data.json` is a derived prototype bundle; no input is modified. The theme adapter deliberately drops every DEMO statistic. Official images remain their existing remote URLs. The assistant has deterministic evidence previews and an explicit unavailable web-search state, with no model/network API implementation.

The supplied `claude-draft/` files remain untouched, and are only design references. The formal application, A3 entrance and B1–B6 integration are not imported or changed. Review videos and screenshots are in `docs/screenshots/ui-refresh-pages-prototypes/`; validation records and source hashes are in `docs/validation/ui-refresh-pages-prototypes/`.
