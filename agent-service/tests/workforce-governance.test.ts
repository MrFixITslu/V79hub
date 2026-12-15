import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {WORKFORCE_GOVERNANCE,WORKFORCE_GOVERNANCE_VERSION} from '../src/workforce-governance.js';
test('shared governance covers evidence, impartiality, improvement and authority boundaries',()=>{
 assert.equal(WORKFORCE_GOVERNANCE_VERSION,'1.0.0');
 for(const pattern of [/best practices/i,/cross-check/i,/CEO weighs all viewpoints impartially/i,/PDCA/i,/baseline/i,/rollback/i,/founder retains final approval/i,/read-only mode/i,/never self-activate/i]) assert.match(WORKFORCE_GOVERNANCE,pattern);
});
test('all four identified model entry points use the shared policy without editing role pins',()=>{
 for(const file of ['agents.ts','ollama-native.ts','ollama-executive.ts','ollama-development.ts']){
  const s=readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
  assert.match(s,/import \{ WORKFORCE_GOVERNANCE \}/);
  assert.equal(s.split('WORKFORCE_GOVERNANCE').length-1,2,file);
 }
});
