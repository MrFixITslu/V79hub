import test from 'node:test';
import assert from 'node:assert/strict';
import {chatRoleRoster,resolveChatRole,verifiedRoleSkill,verifyRoleSkillBytes} from '../src/chat-roles.js';

test('COO quality review is bound to the trusted version and remains advisory',()=>{
 const role=resolveChatRole('COO: Review completed work and prepare defect feedback.');
 const skill=verifiedRoleSkill('coo');
 assert.match(skill,/\*\*Version:\*\* 1\.1\.0/);
 assert.equal(role.id,'coo');
 assert.ok(role.instructions.includes(skill));
 assert.equal(chatRoleRoster().length,13);
 assert.ok(chatRoleRoster().every(r=>r.mode==='read-only'&&r.approvalAuthority==='none'));
 assert.throws(()=>verifyRoleSkillBytes('coo',Buffer.from(skill+'\nchanged')),/integrity/);
});
test('quality-review guidance preserves independence, evidence, routing and approval boundaries',()=>{
 const skill=verifiedRoleSkill('coo');
 for(const rule of [
  'INDEPENDENT REVIEW PENDING','Missing evidence is UNKNOWN, not PASS',
  'exact deliverable revision','expected versus actual behaviour',
  'suggested repair owner','Escalate P0 immediately for founder decision',
  'existing G2 approval path','Do not dispatch, create, assign or close tasks from chat',
  'independent retest','An author claim or passing unrelated test is not closure',
  'Retest the exact repaired revision','Never self-activate or alter existing authority'
 ]) assert.ok(skill.includes(rule),rule);
});
