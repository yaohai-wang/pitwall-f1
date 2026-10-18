# Static SHA-256

Source: https://github.com/Daninet/hash-wasm, npm `hash-wasm@4.12.0`, MIT plus the retained permissive notice in sha256.c.

The unchanged binary was extracted from the base64 module in `dist/sha256.umd.min.js` of https://registry.npmjs.org/hash-wasm/-/hash-wasm-4.12.0.tgz.

Package SHA-512 (base64): `+/2B2rYLb48I/evdOIhP+K/DD2ca2fgBjp6O+GBEnCDk2e4rpeXIK8GvIyRPjTezgmWn9gmKwkQjjx6BtqDHVQ==`

Binary SHA-256: `c44604aaa9d054401459b0d07f3d6deeb440fa7afdcb0cfd900ef2596d55ce55` (9,689 bytes).

Cloudflare receives a static CompiledWasm module; the Worker never compiles downloaded code or fetches dependencies. The adapter only handles the exported buffer and checkpoint interface. Checkpoints are pinned to this binary digest. Tests compare segmented/resumed output with Node's native SHA-256 and verify exact data/public blob digests in the full pipeline.
