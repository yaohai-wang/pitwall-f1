import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {assertPreviewStopped} from './preview-guard.mjs';
await assertPreviewStopped();
const cwd=fileURLToPath(new URL('../',import.meta.url));
function run(args){const r=spawnSync(process.execPath,args,{cwd,stdio:'inherit'});if(r.error)throw r.error;if(r.status)process.exit(r.status);}
// Manifest is compiled into the Worker. Assets are copied again after the
// framework build clears dist/client. The browser uses the same page components.
run(['../scripts/build-public-seed.mjs']);
run(['scripts/run-framework.mjs','build']);
run(['node_modules/vite/bin/vite.js','build','--config','browser/vite.config.ts']);
run(['../scripts/build-public-seed.mjs']);
