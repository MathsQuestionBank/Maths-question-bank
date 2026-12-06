import {readFile} from "node:fs/promises";
import {expect,it,vi} from "vitest";
const fixture=vi.hoisted(()=>({
 id:"11111111-1111-4111-8111-111111111111",owner:true,objects:new Map<string,Blob>(),
 writes:0,publishes:0,received:null as Record<string,unknown>|null,
}));
vi.mock("../src/supabase",()=>({supabase:{
 auth:{getUser:async()=>({data:{user:{id:fixture.id}},error:null})},
 rpc:async(name:string,args?:Record<string,unknown>)=>{
  if(name==="is_approved_owner")return {data:fixture.owner,error:null};
  if(name!=="publish_statistics_june_2024_1h")throw Error("Unexpected RPC name: "+name);
  fixture.publishes++;fixture.received=args??null;
  return {data:["33333333-3333-4333-8333-333333333333"],error:null};
 },
 from:()=>({select:()=>{const q={eq:()=>q,limit:async()=>({data:[],error:null})};return q;}}),
 storage:{from:(bucket:string)=>{
  if(bucket!=="exam-materials-private")throw Error("Unexpected bucket");
  return {
   download:async(path:string)=>({data:fixture.objects.get(path)??null,error:fixture.objects.has(path)?null:{message:"not found"}}),
   upload:async(path:string,bytes:Blob,opts:{upsert:boolean})=>{
    if(opts.upsert||fixture.objects.has(path))return {error:{message:"non-immutable write"}};
    fixture.objects.set(path,bytes);fixture.writes++;return {error:null};
   },
  };
 }},
}}));
import {stageQualificationPilot} from "../src/stageQualificationPilot";
import {archiveApprovedPilotAssets} from "../src/archiveApprovedPilotAssets";
import {publishApprovedPilot} from "../src/publishApprovedPilot";
import {validateQualificationForReview} from "../src/qualificationPublicationProfile";
import {pilotPublicationPlan} from "../src/qualificationPilotPublicationPlan";
import {buildPilotReview} from "../src/qualificationPilotReviewState";
import {digest} from "../src/qualificationPilotIntake";

const path=process.env.MQB_LOCAL_JUNE_2024_ARCHIVE;
it.runIf(Boolean(path))("rehearses the real ZIP through staging, resume, owner review and verified publication in memory",async()=>{
 const file=new File([await readFile(path!)],"private.zip");
 const silent=()=>{};
 fixture.owner=false;
 await expect(stageQualificationPilot(file,silent)).rejects.toThrow("approved");
 expect(fixture.writes).toBe(0);
 fixture.owner=true;
 const staged=await stageQualificationPilot(file,silent);
 expect(staged.count).toBe(20);
 expect(fixture.writes).toBe(21);
 await stageQualificationPilot(file,silent);
 expect(fixture.writes).toBe(21);
 await expect(archiveApprovedPilotAssets(file,silent)).rejects.toThrow("Save the complete owner review");
 const validated=await validateQualificationForReview(file);
 const plan=pilotPublicationPlan(validated.manifest);
 const approvals=Object.fromEntries(plan.flatMap(p=>p.items.map(q=>[p.key+"/Q"+q.number,true])));
 const raw=JSON.stringify(buildPilotReview(plan,approvals,staged.hash,fixture.id));
 const base=`qualification-pilot-intake/${fixture.id}/${staged.hash}/`;
 fixture.objects.set(base+"review-progress.json",new Blob([raw]));
 const immutablePath=base+"owner-review-"+await digest(new TextEncoder().encode(raw))+".json";
 await expect(archiveApprovedPilotAssets(file,silent)).rejects.toThrow("Immutable owner review is missing");
 fixture.objects.set(immutablePath,new Blob([raw]));
 const archive=await archiveApprovedPilotAssets(file,silent);
 expect(archive).toMatchObject({count:20,papers:1,marks:80});
 const key=[...fixture.objects.keys()].find(x=>x.startsWith("published-qualifications/"))!;
 const bytes=fixture.objects.get(key)!;fixture.objects.set(key,new Blob(["changed"]));
 await expect(publishApprovedPilot(file,silent)).rejects.toThrow("Final image missing or changed");
 expect(fixture.publishes).toBe(0);
 fixture.objects.set(key,bytes);
 const receipt=await publishApprovedPilot(file,silent);
 expect(receipt).toMatchObject({images:20,marks:80});
 expect(fixture.publishes).toBe(1);
 expect(fixture.received).toMatchObject({p_review_raw:raw,p_papers:[{p_series:"June 2024",p_code:"1H",p_review_path:immutablePath,p_items:expect.any(Array)}]});
},25000);
