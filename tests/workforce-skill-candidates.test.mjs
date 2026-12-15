import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {candidateCatalog,candidateDetail} from '../server/workforce-skill-candidates.mjs';
test('four exact advisory candidates, no action grants or activation',()=>{
 const all=candidateCatalog();assert.equal(all.length,4);
 for(const item of all){assert.equal(item.status,'review-only');assert.deepEqual(item.allowedEffects,[]);assert.equal(item.content,undefined);
  const detail=candidateDetail(item.id);assert.equal(createHash('sha256').update(detail.content).digest('hex'),item.sha256);}
});
test('arbitrary paths and prototype names are not candidate IDs',()=>{
 for(const id of ['../SKILL.md','constructor','__proto__','unknown'])assert.throws(()=>candidateDetail(id),{status:404});
});
