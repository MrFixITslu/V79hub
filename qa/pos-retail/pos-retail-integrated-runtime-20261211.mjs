// Runs inside the disposable new POS image only, after real Hub provisioning.
// Native database fixtures and real delivery/receiver HTTP; no public DNS or providers.
import assert from 'node:assert/strict';
import {request as httpRequest} from 'node:http';
import {prisma} from './dist/lib/prisma.js';
import {captureRetailSale,captureRetailRefund,processRetailDeliveryBatch} from './dist/lib/retail-integration.js';
assert.equal(process.env.V79_RETAIL_QA,'disposable');
assert.equal(process.env.GITHUB_ACTIONS,'true');
const db=new URL(process.env.DATABASE_URL);
assert.equal(db.hostname,'pos-db');assert.equal(db.pathname,'/v79commerce');
const tenantId='synthetic-customer-a';
const config=JSON.parse(process.env.V79_POS_RETAIL_TENANTS_JSON);
assert.equal(config.length,1);assert.equal(config[0].tenantId,tenantId);
const fUrl='https://ffpro.v79sl.com/api/platform/pos/retail-finance',mUrl='https://marketing.v79sl.com/api/platform/pos/retail-summary';
assert.equal(config[0].finance.url,fUrl);assert.equal(config[0].marketing.url,mUrl);
const at=new Date(),fixture='retail-qa-fixture';
async function actualTransport(url,options){
 assert.ok(url===fUrl||url===mUrl,'No other destination permitted');
 const target=url===fUrl?'http://ffpro:3010/api/platform/pos/retail-finance':'http://marketing:3070/api/platform/pos/retail-summary';
 if(url===mUrl)return fetch(target,options);
 return new Promise((resolve,reject)=>{
  const r=httpRequest(target,{method:'POST',headers:{...options.headers,host:'ffpro.v79sl.com','x-forwarded-proto':'https','x-forwarded-host':'ffpro.v79sl.com'},signal:options.signal},resp=>{
   const chunks=[];resp.on('data',b=>chunks.push(b));resp.on('error',reject);resp.on('end',()=>{const headers=new Headers();for(const [k,v] of Object.entries(resp.headers))if(typeof v==='string')headers.set(k,v);resolve(new Response(Buffer.concat(chunks),{status:resp.statusCode||500,headers}))});
  });r.on('error',reject);r.end(options.body);
 });
}
const delivery=()=>prisma.$queryRaw`SELECT recipient,event_id,payload,attempts,delivered_at,last_error FROM pos_retail_delivery WHERE tenant_id=${tenantId} ORDER BY id`;
const captures=()=>prisma.$queryRaw`SELECT kind,source_id,finance_state,finance_reason,marketing_state FROM pos_retail_source_capture WHERE tenant_id=${tenantId} ORDER BY created_at,source_id`;
try{
 assert.equal((await prisma.tenant.findUnique({where:{id:tenantId}}))?.active,true);
 await prisma.location.create({data:{id:fixture+'-store',tenantId,name:'Synthetic store',code:'RETAILQA',type:'STORE'}});
 await prisma.product.create({data:{id:fixture+'-product',tenantId,name:'Synthetic item',productType:'STANDARD'}});
 await prisma.productVariant.create({data:{id:fixture+'-variant',tenantId,productId:fixture+'-product',sku:'RETAILQA-SKU',name:'Synthetic variant',sellPrice:'50',baseCost:'22.50',trackStock:true}});
 const makeSale=async(tx,suffix,partial=false)=>{
  const id=fixture+'-'+suffix,amount=partial?'50':'110';
  const sale=await tx.sale.create({data:{id,tenantId,locationId:fixture+'-store',number:'QA-'+suffix,status:'COMPLETED',currency:'XCD',subtotal:'100',discount:'10',tax:'11.25',total:'101.25',amountPaid:amount,changeDue:partial?'0':'8.75',createdBy:'synthetic-owner',completedAt:at}});
  const line=await tx.saleLine.create({data:{id:id+'-line',saleId:id,productVariantId:fixture+'-variant',sku:'RETAILQA-SKU',description:'Synthetic item',quantity:'2',unitPrice:'50',discount:'10',taxAmount:'11.25',lineTotal:'101.25',unitCostSnapshot:'22.50'}});
  await tx.payment.create({data:{tenantId,saleId:id,method:'CASH',status:'COMPLETED',amount:partial?'50':'60'}});
  if(!partial)await tx.payment.create({data:{tenantId,saleId:id,method:'CARD',status:'COMPLETED',amount:'50',providerRef:'fixture-private-payment-reference'}});
  await captureRetailSale(tx,tenantId,sale.id);return {sale,line};
 };
 await assert.rejects(prisma.$transaction(async tx=>{await makeSale(tx,'rollback');throw Error('synthetic rollback after capture')}));
 assert.equal(await prisma.sale.count({where:{id:fixture+'-rollback'}}),0);assert.equal((await captures()).length,0);assert.equal((await delivery()).length,0);
 const {sale,line}=await prisma.$transaction(tx=>makeSale(tx,'completed'),{isolationLevel:'Serializable'});
 await prisma.$transaction(async tx=>{
  const ret=await tx.saleReturn.create({data:{id:fixture+'-return',tenantId,saleId:sale.id,number:'QA-RET',reason:'fixture-private-refund-reason',total:'50.63',createdBy:'synthetic-owner',createdAt:at}});
  await tx.saleReturnLine.create({data:{saleReturnId:ret.id,saleLineId:line.id,productVariantId:fixture+'-variant',quantity:'1',refundAmount:'50.63',unitCostSnapshot:'22.50',restocked:true}});
  await tx.refund.create({data:{tenantId,saleReturnId:ret.id,method:'CARD',amount:'50.63',providerRef:'fixture-private-payment-reference'}});
  await tx.sale.update({where:{id:sale.id},data:{status:'PARTIALLY_REFUNDED'}});
  await captureRetailRefund(tx,tenantId,ret.id);
 },{isolationLevel:'Serializable'});
 await prisma.$transaction(tx=>captureRetailSale(tx,'synthetic-customer-b','foreign-fixture'));
 let rows=await delivery();assert.equal(rows.length,4);assert.equal((await captures()).length,2);
 for(const r of rows){assert.ok(!r.payload.includes('fixture-private'));if(r.recipient==='marketing-retail'){const e=JSON.parse(r.payload);assert.deepEqual(Object.keys(e.data).sort(),['businessDate','currency','grossSalesMinor','refundCount','refundsMinor','revision','saleCount']);assert.ok(!r.payload.includes(sale.id))}}
 // Simulate a finance receiver commit whose acknowledgement is lost, and a
 // generic Marketing 2xx that is NOT a committed receipt.
 const lost=await processRetailDeliveryBatch(8,async(url,req)=>{
  if(url===fUrl){const response=await actualTransport(url,req);assert.equal(response.status,201);await response.text();return new Response('{}',{status:503})}
  return new Response('{"ok":true}',{status:200});
 });
 assert.equal(lost.delivered,0);assert.equal(lost.failed,2);
 rows=await delivery();assert.equal(rows.filter(r=>r.delivered_at).length,0);
 assert.ok(rows.some(r=>r.last_error==='ACK_UNVERIFIED'));
 // Test-only advance of the disposable queue's retry time.
 await prisma.$executeRaw`UPDATE pos_retail_delivery SET next_attempt_at=now() WHERE tenant_id=${tenantId}`;
 for(let i=0;i<4;i++)await processRetailDeliveryBatch(8,actualTransport);
 rows=await delivery();assert.equal(rows.filter(r=>r.delivered_at).length,4);
 assert.equal(rows.filter(r=>r.recipient==='ffpro-retail').length,2);
 console.log('POS_RETAIL_NATIVE_CAPTURE_DELIVERY_SIGNED_ACK_RETRY_PASS');
 // Partial-payment orders require an explicit receivable/deposit mapping.
 // Native sale is preserved; finance held, Marketing independent.
 await prisma.$transaction(tx=>makeSale(tx,'partial',true));
 const held=(await captures()).find(x=>x.source_id===fixture+'-partial');
 assert.equal(held.finance_state,'held');assert.equal(held.finance_reason,'PARTIAL_PAYMENT_OR_RECEIVABLE_REQUIRES_POLICY');assert.equal(held.marketing_state,'queued');
 await processRetailDeliveryBatch(8,actualTransport);
 rows=await delivery();assert.equal(rows.length,5);assert.equal(rows.filter(r=>r.delivered_at).length,5);
 console.log('POS_RETAIL_PARTIAL_PAYMENT_HOLD_MARKETING_INDEPENDENT_PASS');
 console.log('POS_RETAIL_NATIVE_TRANSACTION_AND_THREE_RUNTIME_INTEGRATION_PASS');
}finally{await prisma.$disconnect()}
