import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../workforce/skill-candidates/',import.meta.url));
const specs=Object.freeze({
 'github-release-engineering':{name:'GitHub Release Engineering',worker:'technical-security',sha256:'c265722151a9cbb67ff5fd028eafbf1fab56b66efa6b805b6c5bae46ca5893ee'},
 'project-management':{name:'Project Management',worker:'coo',sha256:'e14c75d620a535826cdf87d811107309b405a750113bf21e879678b3cb687b82'},
 'network-design':{name:'Network Design',worker:'technical-security',sha256:'832dbcc3e23bbc0f9ededeb38c7de3433e0c93a75f249ca6b90694330aa6f8d3'},
 'proposal-standards':{name:'Proposal Standards',worker:'strategy',sha256:'877e14b971ccfe9be52db59580e53506d78634c773d70a3b264fe1e2bfa88b65'}
});
export function candidateDetail(id){
 if(typeof id!=='string'||!Object.hasOwn(specs,id))throw Object.assign(Error('Candidate not found'),{status:404});
 const spec=specs[id],file=path.join(root,id,'SKILL.md');
 const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
 let content;
 try{const stat=fs.fstatSync(fd);if(!stat.isFile()||stat.size<1||stat.size>65536)throw Error('Candidate unavailable');const bytes=fs.readFileSync(fd);
 if(createHash('sha256').update(bytes).digest('hex')!==spec.sha256)throw Error('Candidate integrity failure');content=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
 }finally{fs.closeSync(fd);}
 return {id,...spec,content,status:'review-only',allowedEffects:[]};
}
export function candidateCatalog(){
 return Object.keys(specs).map(id=>{const {content,...meta}=candidateDetail(id);return meta;});
}
