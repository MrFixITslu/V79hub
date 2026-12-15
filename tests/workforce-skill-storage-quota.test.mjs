import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {createSkillRegistry,SKILL_MAX_CONTENT} from "../server/workforce-skill-registry.mjs";

test("registry quota rejects growth atomically and retains all previous versions",async()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"v79-skill-quota-"));
  try{
    const file=path.join(tmp,"registry.json");
    const options={file,secret:"test-fixture-only-not-a-real-credential"};
    const registry=createSkillRegistry(options);
    const content='"'.repeat(SKILL_MAX_CONTENT);
    let item=await registry.create({name:"Quota fixture",content},"test-owner");
    let rejected=false;
    for(let i=0;i<16;i++){
      const before=fs.readFileSync(file);
      try {
        item=await registry.revise(item.id,{name:"Quota fixture",content},item.revision,"test-owner");
      } catch(error){
        assert.equal(error.status,413);
        assert.match(error.message,/storage quota/);
        assert.deepEqual(fs.readFileSync(file),before);
        assert.equal(createSkillRegistry(options).get(item.id).revision,item.revision);
        rejected=true;
        break;
      }
    }
    assert.equal(rejected,true);
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
