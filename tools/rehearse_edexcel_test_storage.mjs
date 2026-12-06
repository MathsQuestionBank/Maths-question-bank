/** Harmless Storage permission rehearsal. Refuses any project but MathsQuestionBank-Test. */
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createClient} from '@supabase/supabase-js';

const [mode,key]=process.argv.slice(2);
if(!['seed','teacher'].includes(mode)||!/^eyJ[A-Za-z0-9_.-]+$/.test(key||''))throw Error('Test anon key and mode required.');
const ref='pyetsddztbxjmwdnqbnm',url=`https://${ref}.supabase.co`,bucket='exam-materials-private';
const creds=JSON.parse(await readFile(resolve('staging/edexcel-2025-2026/nonproduction-rehearsal-session.json'),'utf8'));
if(creds.project_ref!==ref)throw Error('Wrong project credentials.');
const owner=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const {data:session,error:loginError}=await owner.auth.signInWithPassword({email:creds.email,password:creds.password});
if(loginError||!session.user)throw Error(`Test login failed: ${loginError?.message||'unknown'}`);
const anon=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/NVcAAAAASUVORK5CYII=','base64');
const hash=createHash('sha256').update(png).digest('hex');
const prefix=`edexcel-import-intake/november-2025/${hash}/`;
const path=prefix+'1F/crop-proposals/Q01-question.png';
const newPath=prefix+'1F/crop-proposals/Q02-question.png';
const read=async (client,target=path)=>{const {data,error}=await client.storage.from(bucket).download(target);
 return {error,bytes:data?Buffer.from(await data.arrayBuffer()):null};};
if(mode==='seed'){
 const {error:uploadError}=await owner.storage.from(bucket).upload(path,png,{contentType:'image/png',upsert:false});
 if(uploadError)throw Error(`Owner synthetic upload denied: ${uploadError.message}`);
 const verified=await read(owner);
 if(verified.error||!verified.bytes||createHash('sha256').update(verified.bytes).digest('hex')!==hash)throw Error('Owner read-back hash mismatch.');
 const duplicate=await owner.storage.from(bucket).upload(path,png,{contentType:'image/png',upsert:false});
 if(!duplicate.error)throw Error('Duplicate create unexpectedly succeeded.');
 const update=await owner.storage.from(bucket).update(path,png,{contentType:'image/png'});
 if(!update.error)throw Error('Immutable staged file was overwritten.');
 const anonymous=await read(anon);
 if(!anonymous.error||anonymous.bytes)throw Error('Anonymous download unexpectedly succeeded.');
 console.log(JSON.stringify({project_ref:ref,mode,owner_readback_sha256:hash,duplicate_denied:true,update_denied:true,anonymous_denied:true}));
}else{
 const memberRead=await read(owner);
 if(!memberRead.error||memberRead.bytes)throw Error('Ordinary teacher downloaded private intake.');
 const memberUpload=await owner.storage.from(bucket).upload(newPath,png,{contentType:'image/png',upsert:false});
 if(!memberUpload.error)throw Error('Ordinary teacher uploaded private intake.');
 let realCropsDenied=0;
 for(const slug of ['november-2025','june-2026']){
  const base=resolve('staging/edexcel-2025-2026',slug);
  const crops=JSON.parse(await readFile(resolve(base,'crop-proposals.json'),'utf8'));
  const asset=crops.papers['1F'].assets[0].question;
  const item={path:`1F/crop-proposals/${asset.path}`,sha256:asset.sha256,bytes:(await readFile(resolve(base,'1F','crop-proposals',asset.path))).length,content_type:'image/png'};
  const fingerprint=createHash('sha256').update(JSON.stringify([{bytes:item.bytes,content_type:item.content_type,path:item.path,sha256:item.sha256}])).digest('hex');
  const staged=`edexcel-import-intake/${slug}/${fingerprint}/${item.path}`;
  for(const client of [owner,anon]){const denied=await read(client,staged);if(!denied.error||denied.bytes)throw Error('Unpublished examination crop was accessible.');}
  realCropsDenied++;
 }
 console.log(JSON.stringify({project_ref:ref,mode,teacher_read_denied:true,teacher_insert_denied:true,real_crops_denied_to_teacher_and_anon:realCropsDenied}));
}
