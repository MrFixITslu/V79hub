import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const manifestBytes=readFileSync('staging/acceptance-revisions.json');
const refs=JSON.parse(manifestBytes);
const transitionBytes=readFileSync('staging/acceptance-review-transition-20261215.json');
const transition=JSON.parse(transitionBytes);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const workflow=readFileSync(refs.runtime_workflow,'utf8');
test('all eight application revisions are independently pinned',()=>{
  assert.deepEqual(Object.keys(refs.applications).sort(),['academy','ffpro','hub','marketing','pos','sentinel','tiquet','website']);
  for(const app of Object.values(refs.applications))assert.match(app.main_sha,/^[0-9a-f]{40}$/);
});
test('review transition preserves historical manifest and authorises only the exact four reviewed refs',()=>{
  assert.equal(digest(transitionBytes),'5021569073e7e382b89b12290c93189da1d2c11301ca3510d54b4afe0958cd6c');
  assert.equal(digest(manifestBytes),transition.historical_manifest_sha256);
  assert.equal(transition.schema,'v79-review-revision-transition-v1');
  assert.equal(transition.scope,'REVIEW_ONLY');
  assert.equal(transition.historical_manifest,'staging/acceptance-revisions.json');
  assert.equal(transition.workflow,refs.runtime_workflow);
  assert.equal(digest(Buffer.from(workflow)),transition.reviewed_workflow_sha256);
  assert.deepEqual(Object.keys(transition.revisions).sort(),['ffpro','marketing','pos','tiquet']);
  for(const [app,revision] of Object.entries(transition.revisions)){
    assert.equal(revision.historical_main_sha,refs.applications[app].main_sha);
    assert.match(revision.review_sha,/^[0-9a-f]{40}$/);
    assert.notEqual(revision.review_sha,revision.historical_main_sha);
  }
  assert.equal(transition.deployment_authorized,false);
  assert.equal(transition.recovery,'UNKNOWN');
});
test('all five runtime image source refs match the acceptance manifest',()=>{
  for(const app of refs.runtime_scope){
    const revision=refs.applications[app];
    const expectedSha=transition.revisions[app]?.review_sha ?? revision.main_sha;
    assert.ok(workflow.includes('service: '+app+'\n            repo: '+revision.repository+'\n            sha: '+expectedSha),app);
  }
  assert.match(workflow,/matrix\.service == 'hub' && github\.event\.pull_request\.head\.sha \|\| matrix\.sha/);
});
test('untested real runtime coverage and recovery are not promoted to pass',()=>{
  assert.deepEqual(refs.remaining_runtime_acceptance.sort(),['academy','sentinel','website']);
  assert.equal(refs.deployment_authorized,false);
  assert.equal(refs.recovery,'UNKNOWN');
  assert.match(workflow,/contents: read/);
  assert.doesNotMatch(workflow,/docker push|^\s*environment:\s*production|DEPLOY_SSH_KEY/m);
});
