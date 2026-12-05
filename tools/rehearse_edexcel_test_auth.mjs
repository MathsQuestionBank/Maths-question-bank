/** Signs in with ignored credentials only in the isolated MathsQuestionBank-Test project. */
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const ref='pyetsddztbxjmwdnqbnm';
const url=`https://${ref}.supabase.co`;
const saved=resolve('staging/edexcel-2025-2026/nonproduction-rehearsal-session.json');
const [mode,key]=process.argv.slice(2);
if(mode!=='login'||!/^eyJ[A-Za-z0-9_.-]+$/.test(key||''))throw Error('Test project anon key and login mode required.');
const credentials=JSON.parse(await readFile(saved,'utf8'));
if(credentials.project_ref!==ref)throw Error('Credentials are for another project.');
const response=await fetch(`${url}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({email:credentials.email,password:credentials.password})});
const data=await response.json();
if(!response.ok)throw Error(`${mode} failed: ${response.status} ${data.msg||data.error_description||data.message||'unknown error'}`);
const user=data.user||data;
console.log(JSON.stringify({project_ref:ref,mode,user_id:user.id,has_session:!!data.access_token||!!data.session?.access_token}));
