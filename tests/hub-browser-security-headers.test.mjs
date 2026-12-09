import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=fs.readFileSync(path.join(root,'server.ts'),'utf8');
test('Hub declares a scoped HSTS policy and enforced CSP without widening to all subdomains',()=>{
  assert.match(server,/setHeader\("Strict-Transport-Security", "max-age=604800"\)/);
  assert.doesNotMatch(server,/setHeader\("Strict-Transport-Security", [^\n]*includeSubDomains/);
  const policy=server.match(/setHeader\("Content-Security-Policy", "([^"]+)"\)/)?.[1];
  assert.ok(policy, "Enforced CSP required");
  const directives=new Map(policy.split(';').map(x=>x.trim().split(/\s+/)).filter(x=>x[0]).map(([name,...values])=>[name,values]));
  for (const [name,values] of Object.entries({"object-src":["'none'"],"base-uri":["'self'"],"frame-ancestors":["'none'"],"default-src":["'self'"],"form-action":["'self'"]})) assert.deepEqual(directives.get(name),values,name);
  assert.deepEqual(directives.get("script-src"),["'self'","https://accounts.google.com/gsi/client"]);
});
