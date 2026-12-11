// Staged receiver core. No route registration or production DB access.
// Uses the previously tested versioned POS wire contract.
import {createHmac} from 'node:crypto';
import {validateFinance,validateMarketing,projectJournal,checkRefundBounds,verifyWire,digest,compareReceipt,acceptMarketingRevision,exactAcknowledgement} from './pos-retail-wire-contract-draft-20261211.mjs';
const identifier=v=>typeof v==='string'&&/^[A-Za-z0-9:._-]{1,180}$/.test(v);
const fail=(code)=>{const e=new Error(code);e.code=code;throw e};
const need=(condition,code)=>{if(!condition)fail(code)};
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
export function authenticateRetail(raw,signature,credentialFor,recipient){
 need(typeof raw==='string'&&Buffer.byteLength(raw)<=65536,'INVALID_BODY');
 let e;try{e=JSON.parse(raw)}catch{fail('INVALID_BODY')}
 need(obj(e)&&identifier(e.tenantId),'INVALID_IDENTITY');
 // Trusted, receiver-specific lookup; no organization chosen by the caller.
 const c=credentialFor(e.tenantId,recipient);
 need(c&&c.enabled===true&&c.tenantId===e.tenantId&&c.recipient===recipient&&identifier(c.organizationId)&&verifyWire(raw,signature,c.secret),'DENIED');
 if(recipient==='ffpro-retail')validateFinance(e);else if(recipient==='marketing-retail')validateMarketing(e);else fail('DENIED');
 return {e,c};
}
function ack(e,raw,c,disposition){
 const body={version:1,accepted:true,tenantId:e.tenantId,recipient:c.recipient,eventId:e.eventId,sha256:digest(raw),disposition};
 exactAcknowledgement(body,e,raw,c.recipient);
 // Domain separation: event signing and acknowledgement signing do not share a message format.
 return {body,signature:createHmac('sha256',c.secret).update('v79-retail-ack-v1\n'+JSON.stringify(body)).digest('hex')};
}
export const MARKETING_SCHEMA=`
CREATE TABLE IF NOT EXISTS pos_retail_summary_receipts(
 tenant_id TEXT NOT NULL, event_id TEXT NOT NULL, business_id TEXT NOT NULL,
 organization_id TEXT NOT NULL, sha256 TEXT NOT NULL, business_date TEXT NOT NULL,
 currency TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision>0),
 PRIMARY KEY(tenant_id,event_id),
 UNIQUE(business_id,business_date,currency,revision)
);
CREATE TABLE IF NOT EXISTS pos_retail_daily_summaries(
 business_id TEXT NOT NULL, tenant_id TEXT NOT NULL, organization_id TEXT NOT NULL,
 business_date TEXT NOT NULL, currency TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision>0),
 sale_count INTEGER NOT NULL CHECK(sale_count>=0), refund_count INTEGER NOT NULL CHECK(refund_count>=0),
 gross_sales_minor TEXT NOT NULL, refunds_minor TEXT NOT NULL, sha256 TEXT NOT NULL,
 PRIMARY KEY(business_id,business_date,currency)
);
`;
// Supported synchronous SQLite interfaces: better-sqlite3 and node:sqlite.
// Schema installation is a separate, reviewed migration; never auto-run it here.
export function receiveMarketing(db,{raw,signature,credentialFor}){
 const {e,c}=authenticateRetail(raw,signature,credentialFor,'marketing-retail'),d=e.data,h=digest(raw);
 db.exec('BEGIN IMMEDIATE');
 try{
  const rows=db.prepare('SELECT id FROM businesses WHERE hub_organization_id=? LIMIT 2').all(c.organizationId);
  need(rows.length===1&&identifier(rows[0].id),'BUSINESS_MAPPING_MISSING_OR_AMBIGUOUS');
  const b=rows[0].id;
  // A new credential must not silently rebind a previously posted tenant or business.
  const drift=db.prepare('SELECT 1 AS conflict FROM pos_retail_summary_receipts WHERE (tenant_id=? AND (business_id<>? OR organization_id<>?)) OR (business_id=? AND tenant_id<>?) LIMIT 1').get(e.tenantId,b,c.organizationId,b,e.tenantId);
  need(!drift,'MAPPING_CHANGED');
  const prior=db.prepare('SELECT * FROM pos_retail_summary_receipts WHERE tenant_id=? AND event_id=?').get(e.tenantId,e.eventId);
  if(prior){
   need(prior.business_id===b&&prior.organization_id===c.organizationId,'MAPPING_CHANGED');
   compareReceipt({tenantId:prior.tenant_id,eventId:prior.event_id,sha256:prior.sha256},raw,e);
   db.exec('COMMIT');return ack(e,raw,c,'duplicate');
  }
  const prev=db.prepare('SELECT * FROM pos_retail_daily_summaries WHERE business_id=? AND business_date=? AND currency=?').get(b,d.businessDate,d.currency);
  if(prev){
   need(prev.tenant_id===e.tenantId&&prev.organization_id===c.organizationId,'MAPPING_CHANGED');
   const decision=acceptMarketingRevision({tenantId:prev.tenant_id,businessDate:prev.business_date,currency:prev.currency,revision:prev.revision,sha256:prev.sha256},e,raw);
   need(decision==='replace','RECEIPT_INCONSISTENT');
  }
  db.prepare('INSERT INTO pos_retail_summary_receipts(tenant_id,event_id,business_id,organization_id,sha256,business_date,currency,revision) VALUES(?,?,?,?,?,?,?,?)').run(e.tenantId,e.eventId,b,c.organizationId,h,d.businessDate,d.currency,d.revision);
  db.prepare(`INSERT INTO pos_retail_daily_summaries(business_id,tenant_id,organization_id,business_date,currency,revision,sale_count,refund_count,gross_sales_minor,refunds_minor,sha256) VALUES(?,?,?,?,?,?,?,?,?,?,?)
   ON CONFLICT(business_id,business_date,currency) DO UPDATE SET revision=excluded.revision,sale_count=excluded.sale_count,refund_count=excluded.refund_count,gross_sales_minor=excluded.gross_sales_minor,refunds_minor=excluded.refunds_minor,sha256=excluded.sha256`).run(b,e.tenantId,c.organizationId,d.businessDate,d.currency,d.revision,d.saleCount,d.refundCount,d.grossSalesMinor,d.refundsMinor,h);
  db.exec('COMMIT');return ack(e,raw,c,'updated');
 }catch(err){try{db.exec('ROLLBACK')}catch{}throw err}
}
export const FINANCE_SCHEMA=`
CREATE TABLE IF NOT EXISTS pos_retail_finance_receipts(
 tenant_id TEXT NOT NULL, event_id TEXT NOT NULL, organization_id TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('pos.retail.sale.v1','pos.retail.refund.v1')),
 source_id TEXT NOT NULL, original_sale_id TEXT,
 currency TEXT NOT NULL CHECK(currency IN ('XCD','USD')), business_date DATE NOT NULL,
 sha256 TEXT NOT NULL CHECK(length(sha256)=64), wire JSONB NOT NULL,
 account_policy JSONB NOT NULL, journal JSONB NOT NULL, posted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(tenant_id,event_id), UNIQUE(tenant_id,kind,source_id),
 CHECK((kind='pos.retail.sale.v1' AND original_sale_id IS NULL) OR (kind='pos.retail.refund.v1' AND original_sale_id IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS pos_retail_finance_original_idx ON pos_retail_finance_receipts(tenant_id,original_sale_id);
`;
// Pool is existing application PostgreSQL pool. A trusted policy callback must
// return a versioned tenant/currency mapping approved by the organisation.
// The receiver never fabricates accounts, settlement or historical entries.
export async function receiveFinance(pool,{raw,signature,credentialFor,policyFor,organizationExists}){
 const {e,c}=authenticateRetail(raw,signature,credentialFor,'ffpro-retail'),d=e.data,h=digest(raw);
 need(typeof organizationExists==='function'&&typeof policyFor==='function','CONFIGURATION_REQUIRED');
 const db=await pool.connect();
 try{
  await db.query('BEGIN');
  await db.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['pos-retail-finance-v1:'+e.tenantId]);
  need(await organizationExists(db,c.organizationId)===true,'ORGANIZATION_UNVERIFIED');
  const drift=(await db.query('SELECT 1 AS conflict FROM pos_retail_finance_receipts WHERE tenant_id=$1 AND organization_id<>$2 LIMIT 1',[e.tenantId,c.organizationId])).rows;
  need(drift.length===0,'MAPPING_CHANGED');
  const prior=(await db.query('SELECT * FROM pos_retail_finance_receipts WHERE tenant_id=$1 AND (event_id=$2 OR (kind=$3 AND source_id=$4)) FOR UPDATE',[e.tenantId,e.eventId,e.kind,d.sourceId])).rows;
  if(prior.length){
   need(prior.length===1&&prior[0].organization_id===c.organizationId,'MAPPING_CHANGED');
   compareReceipt({tenantId:prior[0].tenant_id,eventId:prior[0].event_id,sha256:prior[0].sha256},raw,e);
   await db.query('COMMIT');return ack(e,raw,c,'duplicate');
  }
  const supplied=await policyFor(db,c.organizationId,e.tenantId,d.currency);
  need(obj(supplied)&&supplied.approved===true&&supplied.tenantId===e.tenantId&&supplied.organizationId===c.organizationId&&supplied.currency===d.currency&&identifier(supplied.version),'APPROVED_POLICY_REQUIRED');
  // Persist only the explicit non-secret approved accounting mapping.
  const policy={approved:true,tenantId:supplied.tenantId,organizationId:supplied.organizationId,version:supplied.version,currency:supplied.currency,sales:supplied.sales,returns:supplied.returns,taxLiability:supplied.taxLiability,cogs:supplied.cogs,inventory:supplied.inventory,tenders:{}};
  for(const k of ['sales','returns','taxLiability','cogs','inventory'])need(identifier(policy[k]),'ACCOUNT_POLICY_INVALID');
  const allowedTenders=new Set(['CASH','CARD','EXTERNAL_TERMINAL','BANK_TRANSFER','MOBILE_WALLET','STORE_CREDIT','GIFT_CARD','LOYALTY_POINTS','OTHER']);
  need(obj(supplied.tenders)&&Object.keys(supplied.tenders).length>0,'ACCOUNT_POLICY_INVALID');
  for(const [k,v] of Object.entries(supplied.tenders)){need(allowedTenders.has(k)&&identifier(v),'ACCOUNT_POLICY_INVALID');policy.tenders[k]=v;}
  if(e.kind==='pos.retail.refund.v1'){
   const sale=(await db.query("SELECT * FROM pos_retail_finance_receipts WHERE tenant_id=$1 AND kind='pos.retail.sale.v1' AND source_id=$2 FOR UPDATE",[e.tenantId,d.originalSaleId])).rows;
   need(sale.length===1&&sale[0].organization_id===c.organizationId,'ORIGINAL_POSTING_REQUIRED');
   const priorRefunds=(await db.query("SELECT wire,organization_id FROM pos_retail_finance_receipts WHERE tenant_id=$1 AND kind='pos.retail.refund.v1' AND original_sale_id=$2 FOR UPDATE",[e.tenantId,d.originalSaleId])).rows;
   need(priorRefunds.every(x=>x.organization_id===c.organizationId),'MAPPING_CHANGED');
   checkRefundBounds(sale[0].wire,priorRefunds.map(x=>x.wire),e);
   // Reversal accounts must match the original posting; policy drift requires
   // explicit accounting reconciliation, not silently switching accounts.
   const original=sale[0].account_policy;
   for(const k of ['version','sales','returns','taxLiability','cogs','inventory'])need(original[k]===policy[k],'ACCOUNT_POLICY_DRIFT');
   need(JSON.stringify(Object.entries(original.tenders).sort())===JSON.stringify(Object.entries(policy.tenders).sort()),'ACCOUNT_POLICY_DRIFT');
  }
  const journal=projectJournal(e,policy);
  await db.query('INSERT INTO pos_retail_finance_receipts(tenant_id,event_id,organization_id,kind,source_id,original_sale_id,currency,business_date,sha256,wire,account_policy,journal) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11::jsonb,$12::jsonb)',[e.tenantId,e.eventId,c.organizationId,e.kind,d.sourceId,d.originalSaleId??null,d.currency,d.businessDate,h,JSON.stringify(e),JSON.stringify(policy),JSON.stringify(journal)]);
  await db.query('COMMIT');return ack(e,raw,c,'posted');
 }catch(err){try{await db.query('ROLLBACK')}catch{}throw err}finally{db.release()}
}
