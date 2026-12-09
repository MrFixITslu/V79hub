import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'tsx/esm/api';register();
const {commercialPortfolioRows}=await import('../src/lib/dashboardTruth.ts');
const m={commercialPortfolioStatus:'partial',commercialProjectCount:2,commercialVerifiedProjectCount:1,commercialPendingProjectCount:0,commercialReconciliationRequiredCount:1,commercialVerifiedRevenueXcdMinor:20000,commercialVerifiedCostXcdMinor:7100,commercialVerifiedMarginXcdMinor:12900,commercialVerifiedRevenueUsdMinor:null,commercialVerifiedCostUsdMinor:null,commercialVerifiedMarginUsdMinor:null};
test('verified margins stay currency-labelled, partial coverage is disclosed',()=>{
 const rows=commercialPortfolioRows(m);
 assert.equal(rows[0].value,'1 / 2');assert.equal(rows[1].label,'Needs reconciliation');
 assert.equal(rows[2].label,'Verified margin XCD');assert.match(rows[2].value,/129\.00/);
 assert.equal(rows.some(r=>r.label.includes('USD')),false);
});
test('unknown, contradictory or unverified totals are never displayed as real margin',()=>{
 assert.deepEqual(commercialPortfolioRows({}),[]);
 for(const a of [{...m,commercialPortfolioStatus:'unavailable'},{...m,commercialProjectCount:5},{...m,commercialVerifiedMarginXcdMinor:999},{...m,commercialPortfolioStatus:'complete'}]){
  assert.deepEqual(commercialPortfolioRows(a),[{label:'Verified project margins',value:'—'}]);
 }
});
