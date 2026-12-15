// Fail clearly before executing the suite when a required fixture tool is missing.
import {spawnSync} from "node:child_process";
const result=spawnSync("git",["--version"],{encoding:"utf8",timeout:5000});
if(result.error||result.status!==0){
 console.error("Workforce test prerequisite missing: Git is required for disposable repository fixtures.");
 process.exit(1);
}
console.log("Workforce test prerequisites: Git available; use serial tests on an isolated test host.");
