import {createHash} from "node:crypto";

// Full owner-approved documents remain in the signed registry. Only a
// bounded, explicitly labelled reference is sent to the existing local worker.
const sha = text => createHash("sha256").update(text,"utf8").digest("hex");
const bytes = text => Buffer.byteLength(text,"utf8");
export const SKILL_CONTEXT_MAP_BUDGET = 64 * 1024;
const stop = new Set(["the","and","for","with","this","that","from","what","how","please","you","your","are","can","skill"]);
const terms = text => [...new Set((String(text).slice(0,12000).toLowerCase().match(/[\p{L}\p{N}-]{3,}/gu)||[]).filter(w=>!stop.has(w)))].slice(0,40);
function prefix(text, limit) {
  let n=0,out="";
  for(const ch of text){const b=bytes(ch);if(n+b>limit)break;out+=ch;n+=b;}
  return out.trimEnd();
}
function passages(content,budget) {
  const out=[];
  for(const paragraph of content.split(/\r?\n\s*\r?\n/)){
    const p=paragraph.trim();
    if(!p)continue;
    if(bytes(p)<=budget){out.push(p);continue;}
    let piece="",used=0;
    for(const ch of p){
      const n=bytes(ch);
      if(used+n>budget){if(piece.trim())out.push(piece);piece="";used=0;}
      piece+=ch;used+=n;
    }
    if(piece.trim())out.push(piece);
  }
  return out;
}
function selectExcerpt(content,query,budget) {
  const words=terms(query);
  const paragraphs=[...new Set(passages(content,budget))];
  const candidates=paragraphs.map((p,i)=>{
    const lower=p.toLowerCase();
    const score=words.reduce((s,w)=>s+(lower.includes(w)?1:0),0);
    return {p,i,score};
  }).sort((a,b)=>b.score-a.score||a.i-b.i);
  const selected=[];let used=0;
  const best=candidates[0]?.score||0;
  for(const row of candidates){
    // Prefer relevant distinct passages; never pad the model context with low-value text.
    if(best>0&&row.score<Math.max(1,Math.ceil(best/2)))break;
    if(best===0&&selected.length)break;
    const separator=selected.length?2:0;
    const remaining=budget-used-separator;
    if(remaining<80)break;
    if(bytes(row.p)<=remaining){
      selected.push(row);used+=bytes(row.p)+separator;
    }else if(!selected.length){
      selected.push({...row,p:prefix(row.p,remaining)});break;
    }
  }
  return selected.sort((a,b)=>a.i-b.i).map(row=>row.p).join("\n\n")||prefix(content.trim(),budget);
}
export function projectManagedSkillMap(fullMap,query) {
  // A full small skill is preserved when the aggregate transport budget fits.
  // Large documents are never silently substituted for the original digest.
  for(const cap of [2000,1500,768]){
    const cache=new Map();
    const result=Object.fromEntries(Object.entries(fullMap).map(([role,entries])=>[role,entries.map(entry=>{
      if(bytes(entry.content)<=cap)return entry;
      const key=entry.sha256+":"+cap;
      let content=cache.get(key);
      if(content===undefined){content=selectExcerpt(entry.content,query,cap);cache.set(key,content);}
      return {id:entry.id,name:entry.name,version:entry.version,sha256:sha(content),content,
        documentSha256:entry.sha256,partial:true};
    })]));
    if(bytes(JSON.stringify(result))<=SKILL_CONTEXT_MAP_BUDGET)return result;
  }
  throw Object.assign(new Error("Skill context transport budget exceeded"),{status:413});
}
