// Staging-only email delivery. Does not issue or read recovery tokens.
const ORIGIN="https://hub-gateway:4443";
const DESTINATION="https://api.resend.com/emails";
export function createStagingRecoverySender({env,ownerEmail,fetchImpl=fetch}){
 if(env.V79_STAGING_RECOVERY_EMAIL_ENABLED!=="1")return null;
 const db=new URL(env.DATABASE_URL||"");
 const owner=String(ownerEmail||"").trim().toLowerCase();
 const from=String(env.V79_STAGING_RECOVERY_FROM||"").trim();
 const key=String(env.V79_STAGING_RECOVERY_RESEND_KEY||"").trim();
 if(env.V79_HUB_STORE_BACKEND!=="postgres"||db.hostname!=="hub-db"||db.pathname!=="/hubqa"||
    String(env.APP_URL||"").replace(/\/$/,"")!==ORIGIN||env.V79_REQUIRE_ADMIN_MFA!=="1"||
    !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(owner)||
    owner!==String(env.V79_HUB_ADMIN_EMAIL||"").trim().toLowerCase()||
    from!=="staging-recovery@v79sl.com"||!/^re_[A-Za-z0-9_-]{9,}$/.test(key)||
    key===String(env.RESEND_API_KEY||"").trim())throw Error("Invalid isolated recovery email configuration");
 return Object.freeze({
  async sendPasswordReset(to,resetUrl){
   if(String(to||"").trim().toLowerCase()!==owner)throw Error("Staging recovery recipient not authorised");
   const u=new URL(resetUrl);
   if(u.origin!==ORIGIN||u.pathname!=="/"||u.username||u.password||u.hash||
      [...u.searchParams.keys()].length!==1||! /^[A-Za-z0-9_-]{30,180}$/.test(u.searchParams.get("reset")||""))
     throw Error("Invalid staging recovery URL");
   const response=await fetchImpl(DESTINATION,{method:"POST",redirect:"error",headers:{authorization:"Bearer "+key,"content-type":"application/json"},body:JSON.stringify({from,to:[owner],subject:"V79 isolated staging password recovery",text:"Open the approved private Acer staging browser and use the link below within 30 minutes. This is not your production account.\n"+u.href+"\nIf unexpected, ignore this message."}),signal:AbortSignal.timeout(8000)});
   return response.ok===true;
  }
 });
}
