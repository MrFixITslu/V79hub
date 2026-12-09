import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledge,findArticle,searchArticles} from '../server/customer-help.mjs';
import {buildGuide,validateGuide} from '../server/customer-help-guidance.mjs';
test('Academy help differentiates managed and legacy sign-in without promising access',()=>{
 const a=findArticle('manual-6-2');
 assert.match(a.before,/verified Hub session/);
 assert.match(a.before,/legacy Academy/);
 assert.match(a.check,/paid course/);
 assert.match(a.steps.join(' '),/verified account linking/);
 assert.ok(searchArticles('Academy sign in','academy').some(x=>x.article.id===a.id));
 assert.match(findArticle('manual-1-2').steps.join(' '),/when Hub-managed access is enabled/);
});
test('existing help guides safely restart on knowledge version changes',()=>{
 const a=findArticle('manual-6-2');
 const r={articleId:a.id,version:'customer-manual-v2.1-20261105',stage:'step',index:2,action:'next'};
 assert.equal(validateGuide(r,new Map([[a.id,a]]),knowledge.version),null);
 const g=buildGuide(a,knowledge.version,r);
 assert.equal(g.stage,'before');assert.equal(g.changed,true);
});
