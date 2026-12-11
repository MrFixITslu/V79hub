// P0 scoped integration design candidate; synthetic tests only.
// No runtime connection, DB writes, production route, or activation.
import {createHash, createHmac, timingSafeEqual} from 'node:crypto';
const id=v=>typeof v==='string'&&/^[A-Za-z0-9:._-]{1,180}$/.test(v);
const currencies=new Set(['XCD','USD']);
const tenders=new Set(['CASH','CARD','EXTERNAL_TERMINAL','BANK_TRANSFER','MOBILE_WALLET','STORE_CREDIT','GIFT_CARD','LOYALTY_POINTS','OTHER']);
const need=(b,m)=>{if(!b)throw Error(m)};
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
function keys(o,required,optional=[]){need(plain(o),'Object required');for(const k of required)need(Object.hasOwn(o,k),'Missing '+k);for(const k of Object.keys(o))need(required.includes(k)||optional.includes(k),'Unexpected field '+k)}
function minor(v){need(typeof v==='string'&&/^(0|[1-9][0-9]{0,14})$/.test(v),'Exact non-negative minor-unit string required');return BigInt(v)}
function count(v){need(Number.isSafeInteger(v)&&v>=0,'Invalid count');return v}
function day(v){need(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00.000Z'))&&new Date(v+'T00:00:00.000Z').toISOString().slice(0,10)===v,'Invalid business date');return v}
function date(v){need(typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v,'Canonical UTC timestamp required')}
function header(e,kind){keys(e,['version','kind','eventId','tenantId','occurredAt','data']);need(e.version===1&&e.kind===kind&&id(e.eventId)&&id(e.tenantId),'Invalid event identity');date(e.occurredAt)}
function tenderRows(rows,total){need(Array.isArray(rows)&&rows.length<=9,'Invalid tender collection');const seen=new Set();let sum=0n;for(const row of rows){keys(row,['method','amountMinor']);need(tenders.has(row.method)&&!seen.has(row.method),'Invalid or repeated tender');seen.add(row.method);const amount=minor(row.amountMinor);need(amount>0n,'Zero tender row');sum+=amount}need(sum===total,'Tender amount does not reconcile')}
export function validateFinance(e){
 need(plain(e)&&['pos.retail.sale.v1','pos.retail.refund.v1'].includes(e.kind),'Invalid finance kind');header(e,e.kind);
 const sale=e.kind==='pos.retail.sale.v1',d=e.data;
 keys(d,sale?['sourceId','businessDate','currency','subtotalMinor','discountMinor','taxMinor','totalMinor','inventoryCostMinor','tenders']:['sourceId','originalSaleId','businessDate','currency','netMinor','taxMinor','totalMinor','restockedCostMinor','tenders']);
 need(id(d.sourceId)&&currencies.has(d.currency),'Invalid source/currency');day(d.businessDate);
 if(!sale)need(id(d.originalSaleId)&&d.originalSaleId!==d.sourceId,'Invalid original sale');
 const total=minor(d.totalMinor),tax=minor(d.taxMinor);
 let net,cost;
 if(sale){const sub=minor(d.subtotalMinor),discount=minor(d.discountMinor);need(discount<=sub,'Discount exceeds subtotal');net=sub-discount;cost=minor(d.inventoryCostMinor)}
 else{net=minor(d.netMinor);cost=minor(d.restockedCostMinor);need(total>0n,'Refund must be positive')}
 need(net+tax===total,'Tax/net/total mismatch');tenderRows(d.tenders,total);
 return {sale,net,tax,total,cost};
}
// Mapping MUST be provisioned from an approved tenant/currency accounting policy.
// No automatic guessing of tender clearing, liabilities, tax, inventory or chart accounts.
export function projectJournal(e,map){
 const f=validateFinance(e);
 need(plain(map)&&map.approved===true&&map.tenantId===e.tenantId&&map.currency===e.data.currency,'Approved exact tenant/currency account mapping required');
 const out=[];
 const line=(account,side,amount)=>{if(!amount)return;need(id(account),'Missing approved account mapping');out.push({account,side,amountMinor:amount.toString()})};
 for(const t of e.data.tenders){need(plain(map.tenders)&&Object.hasOwn(map.tenders,t.method),'Tender mapping missing');line(map.tenders[t.method],f.sale?'debit':'credit',minor(t.amountMinor))}
 line(f.sale?map.sales:map.returns,f.sale?'credit':'debit',f.net);
 line(map.taxLiability,f.sale?'credit':'debit',f.tax);
 line(map.cogs,f.sale?'debit':'credit',f.cost);
 line(map.inventory,f.sale?'credit':'debit',f.cost);
 const sum=s=>out.filter(r=>r.side===s).reduce((a,r)=>a+minor(r.amountMinor),0n);
 need(sum('debit')===sum('credit'),'Journal not balanced');return out;
}
// Call under a locked transaction against the original exact posted sale and
// prior accepted refunds; do not infer an allocation from old generic events.
export function checkRefundBounds(sale,prior,refund){
 const s=validateFinance(sale),r=validateFinance(refund);
 need(s.sale&&!r.sale&&sale.tenantId===refund.tenantId&&sale.data.currency===refund.data.currency&&sale.data.sourceId===refund.data.originalSaleId,'Refund original sale mismatch');
 need(Array.isArray(prior),'Prior refund list required');
 const used={net:r.net,tax:r.tax,total:r.total,cost:r.cost};const ids=new Set([refund.data.sourceId]);
 for(const p of prior){const f=validateFinance(p);need(!f.sale&&p.tenantId===sale.tenantId&&p.data.currency===sale.data.currency&&p.data.originalSaleId===sale.data.sourceId&&!ids.has(p.data.sourceId),'Duplicate or wrong prior refund');ids.add(p.data.sourceId);for(const k of Object.keys(used))used[k]+=f[k]}
 for(const k of Object.keys(used))need(used[k]<=s[k],'Refund exceeds original '+k);return true;
}
// Aggregate-only marketing: no customer, contact, receipt, line, payment,
// device or sale identifiers; no auto-broadcast or audience creation.
export function validateMarketing(e){
 header(e,'pos.retail.daily-summary.v1');const d=e.data;keys(d,['businessDate','currency','revision','saleCount','refundCount','grossSalesMinor','refundsMinor']);day(d.businessDate);need(currencies.has(d.currency),'Unsupported currency');need(count(d.revision)>0,'Revision required');count(d.saleCount);count(d.refundCount);minor(d.grossSalesMinor);minor(d.refundsMinor);return d;
}
export const digest=raw=>createHash('sha256').update(raw).digest('hex');
export function verifyWire(raw,sig,secret){
 if(typeof raw!=='string'||Buffer.byteLength(raw)>64*1024||typeof sig!=='string'||!/^[a-f0-9]{64}$/i.test(sig)||typeof secret!=='string'||secret.length<32)return false;
 return timingSafeEqual(Buffer.from(sig,'hex'),createHmac('sha256',secret).update(raw).digest());
}
// Receipt comparison must take place after tenant-specific authentication.
// Use a DB unique key (tenant, source namespace, source ID) in integration.
export function compareReceipt(prior,raw,e){
 need(typeof raw==='string'&&JSON.stringify(JSON.parse(raw))===JSON.stringify(e),'Raw event mismatch');if(!prior)return 'new';
 need(prior.tenantId===e.tenantId&&prior.eventId===e.eventId&&prior.sha256===digest(raw),'Changed/foreign replay');return 'duplicate';
}
export function acceptMarketingRevision(previous,e,raw){
 const d=validateMarketing(e);need(typeof raw==='string'&&JSON.stringify(JSON.parse(raw))===JSON.stringify(e),'Raw event mismatch');if(!previous)return 'new';
 need(previous.tenantId===e.tenantId&&previous.businessDate===d.businessDate&&previous.currency===d.currency,'Wrong aggregate scope');
 need(d.revision>=previous.revision,'Stale aggregate revision');
 if(d.revision===previous.revision){need(previous.sha256===digest(raw),'Changed same-revision aggregate');return 'duplicate'}return 'replace';
}
export function exactAcknowledgement(ack,e,raw,recipient){
 keys(ack,['version','accepted','tenantId','recipient','eventId','sha256','disposition']);
 need(ack.version===1&&ack.accepted===true&&ack.tenantId===e.tenantId&&ack.recipient===recipient&&ack.eventId===e.eventId&&ack.sha256===digest(raw)&&['posted','updated','duplicate'].includes(ack.disposition),'Exact committed acknowledgement required');return true;
}
