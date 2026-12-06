import {describe,expect,it} from "vitest";
import {sha} from "./shadowBundle";
import {stageEdexcelPrivateBatch,type PrivateStagePlan,type PrivateStagePort} from "./stageEdexcelPrivateBatch";

const bytes=new TextEncoder().encode("private source");
const owner="11111111-1111-1111-1111-111111111111";
async function fixture(){
 const entry={path:"1F/question-paper.pdf",sha256:await sha(bytes),bytes:bytes.length,content_type:"application/pdf"};
 const fingerprint=await sha(new TextEncoder().encode(JSON.stringify([{bytes:entry.bytes,content_type:entry.content_type,path:entry.path,sha256:entry.sha256}])));
 const plan:PrivateStagePlan={version:1,slug:"november-2025",series:"November 2025",status:"local-plan-only",publication_approved:false,bucket:"exam-materials-private",fingerprint,remote_prefix:`edexcel-import-intake/november-2025/${fingerprint}/`,files:[entry]};
 const files=new Map([[entry.path,bytes]]);
 const stored=new Map<string,Uint8Array>();let puts=0;
 const port:PrivateStagePort={owner:async()=>owner,read:async path=>stored.get(path)||null,put:async(path,value)=>{puts++;if(stored.has(path))throw Error("create only");stored.set(path,value)}};
 return {plan,files,stored,port,putCount:()=>puts};
}
describe("private Edexcel stage preparation",()=>{
 it("creates separate content-addressed files, reads them back and resumes without overwrites",async()=>{
  const f=await fixture();
  expect(await stageEdexcelPrivateBatch(f.plan,f.files,f.port)).toMatchObject({verifiedFiles:1,publicationApproved:false,selectableQuestionRecordsCreated:0});
  expect(f.putCount()).toBe(2);
  await stageEdexcelPrivateBatch(f.plan,f.files,f.port);
  expect(f.putCount()).toBe(2);
 f.port.owner=async()=> "22222222-2222-2222-2222-222222222222";
 await stageEdexcelPrivateBatch(f.plan,f.files,f.port);
 expect(f.putCount()).toBe(2);
 });
 it("rejects a conflicting remote image and a changed local source",async()=>{
  const f=await fixture();
  f.stored.set(f.plan.remote_prefix+f.plan.files[0].path,new TextEncoder().encode("different"));
  await expect(stageEdexcelPrivateBatch(f.plan,f.files,f.port)).rejects.toThrow(/Conflicting remote file/);
  f.files.set(f.plan.files[0].path,new Uint8Array(bytes.length));
  await expect(stageEdexcelPrivateBatch(f.plan,f.files,f.port)).rejects.toThrow(/Invalid local file/);
 });
 it("rejects a changed plan before contacting storage",async()=>{
  const f=await fixture();
  f.plan.remote_prefix="edexcel-import-intake/june-2026/other/";
  await expect(stageEdexcelPrivateBatch(f.plan,f.files,f.port)).rejects.toThrow(/Invalid or incomplete/);
  expect(f.putCount()).toBe(0);
 });
});
