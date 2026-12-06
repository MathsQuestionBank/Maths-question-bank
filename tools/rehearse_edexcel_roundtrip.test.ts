/** Explicit nonproduction test; never runs in CI or without the test project key. */
import {describe,it,expect} from "vitest";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createClient} from "@supabase/supabase-js";
import {sha} from "../src/shadowBundle";
import {stageEdexcelPrivateBatch,type PrivateStagePlan,type PrivateStagePort} from "../src/stageEdexcelPrivateBatch";

const ref="pyetsddztbxjmwdnqbnm",key=process.env.MQB_TEST_SUPABASE_ANON_KEY;
describe.skipIf(!key)("isolated Edexcel Storage round trip",()=>{
 it("reads back actual crops from both batches, resumes and never creates questions",async()=>{
  const root=resolve("staging/edexcel-2025-2026");
  const credentials=JSON.parse(await readFile(resolve(root,"nonproduction-rehearsal-session.json"),"utf8"));
  expect(credentials.project_ref).toBe(ref);
  const db=createClient(`https://${ref}.supabase.co`,key!,{auth:{persistSession:false,autoRefreshToken:false}});
  const {error:loginError}=await db.auth.signInWithPassword({email:credentials.email,password:credentials.password});
  expect(loginError).toBeNull();
  const {count:before,error:beforeError}=await db.from("questions").select("id",{count:"exact",head:true});
  expect(beforeError).toBeNull();
  const bucket=db.storage.from("exam-materials-private");
  let uploads=0,lostResponse=false;
  const port:PrivateStagePort={
   async owner(){const [{data:{user},error},{data:approved,error:roleError}]=await Promise.all([db.auth.getUser(),db.rpc("is_approved_owner")]);
    if(error||roleError||approved!==true||!user)throw Error("Test owner authorization failed");return user.id;},
   async read(path){const cut=path.lastIndexOf("/"),parent=path.slice(0,cut),name=path.slice(cut+1);
    const {data:entries,error:listError}=await bucket.list(parent,{search:name,limit:100});
    if(listError)throw Error("Test list failed: "+listError.message);
    if(!entries?.some(entry=>entry.name===name&&entry.id))return null;
    const {data,error}=await bucket.download(path);if(error||!data)throw Error("Test download failed: "+error?.message);
    return new Uint8Array(await data.arrayBuffer());},
   async put(path,bytes,contentType){uploads++;
    const {error}=await bucket.upload(path,Buffer.from(bytes),{contentType,upsert:false});
    if(error)throw Error("Test upload failed: "+error.message);
    if(path.endsWith(".png")&&!lostResponse){lostResponse=true;throw Error("Simulated lost upload response");}}
  };
  const results=[];
  for(const [slug,series] of [["november-2025","November 2025"],["june-2026","June 2026"]] as const){
   const crops=JSON.parse(await readFile(resolve(root,slug,"crop-proposals.json"),"utf8"));
   const asset=crops.papers["1F"].assets[0].question;
   const bytes=new Uint8Array(await readFile(resolve(root,slug,"1F","crop-proposals",asset.path)));
   expect(await sha(bytes)).toBe(asset.sha256);
   const entry={path:`1F/crop-proposals/${asset.path}`,sha256:asset.sha256,bytes:bytes.length,content_type:"image/png"};
   const fingerprint=await sha(new TextEncoder().encode(JSON.stringify([{bytes:entry.bytes,content_type:entry.content_type,path:entry.path,sha256:entry.sha256}])));
   const plan:PrivateStagePlan={version:1,slug,series,status:"local-plan-only",publication_approved:false,bucket:"exam-materials-private",remote_prefix:`edexcel-import-intake/${slug}/${fingerprint}/`,fingerprint,files:[entry]};
   const files=new Map([[entry.path,bytes]]);
   const first=await stageEdexcelPrivateBatch(plan,files,port);
   expect(first).toMatchObject({verifiedFiles:1,publicationApproved:false,selectableQuestionRecordsCreated:0});
   const afterFirst=uploads;
   await stageEdexcelPrivateBatch(plan,files,port);
   expect(uploads).toBe(afterFirst);
   expect(await sha((await port.read(plan.remote_prefix+entry.path))!)).toBe(entry.sha256);
   const duplicate=await bucket.upload(plan.remote_prefix+entry.path,Buffer.from(bytes),{contentType:"image/png",upsert:false});
   expect(duplicate.error).not.toBeNull();
   results.push({series,prefix:plan.remote_prefix,sha256:entry.sha256});
  }
  expect(results[0].prefix).not.toBe(results[1].prefix);
  expect(lostResponse).toBe(true);
  const {count:after,error:afterError}=await db.from("questions").select("id",{count:"exact",head:true});
  expect(afterError).toBeNull();expect(after).toBe(before);
  console.log(JSON.stringify({project_ref:ref,results,question_rows_before:before,question_rows_after:after,lost_response_recovered:lostResponse}));
 },120000);
});
