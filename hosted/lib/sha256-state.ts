import module from '../vendor/hash-wasm/sha256.wasm';
import {createResumableSha256} from './sha256-state-core';
export type {HashState} from './sha256-state-core';
export const {newHashState,updateHash,finishHash}=createResumableSha256(module);
