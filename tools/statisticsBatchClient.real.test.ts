import {readFileSync} from "node:fs";
import {expect,it,vi} from "vitest";
import {validateQualificationSeries} from "../src/qualificationPilotIntake";
import {STATISTICS_BATCH_SOURCES} from "../src/statisticsBatchReview";

const fixture=vi.hoisted(()=>({owner:true,user:"11111111-1111-4111-8111-111111111111",objects:new Map<string,Blob>(),published:0}));
vi.mock("../src/supabase",()=>({isMathsQuestionBankTest:true,supabase:{
 auth:{getUser:async()=>({data:{user:{id:fixture.user}},error:null})},
 from:()=>({select:()=>{
  const query={eq:()=>query,in:async()=>({data:fixture.published?[{series:"June 2019",paper_code:"1H"}]:[],error:null})};
  return query;
 }}),
 rpc:async(name:string,args?:unknown)=>{
  if(name==="is_approved_owner")return {data:fixture.owner,error:null};
  if(name==="publish_statistics_reviewed_batch"){fixture.published++;return {data:Array.from({length:11},(_,i)=>"paper-"+i),error:null};}
  return {data:null,error:{message:"unknown RPC "+name}};
 },
 storage:{from:()=>({
  download:async(path:string)=>({data:fixture.owner?fixture.objects.get(path)??null:null,error:fixture.owner&&!fixture.objects.has(path)?{message:"missing"}:fixture.owner?null:{message:"denied"}}),
  upload:async(path:string,value:Blob,options:{upsert:boolean})=>{
   if(!fixture.owner)return {error:{message:"denied"}};
   if(!options.upsert&&fixture.objects.has(path))return {error:{message:"exists"}};
   fixture.objects.set(path,value);return {error:null};
  },
 })},
}}));

import {archiveApprovedStatisticsBatch,loadStatisticsBatchReview,prepareStatisticsBatchPublication,publishApprovedStatisticsBatch,saveStatisticsBatchReview,statisticsBatchAssets} from "../src/statisticsBatchClient";

const paths=process.env.MAPPED_STATISTICS_ARCHIVES?.split(";").filter(Boolean);
const real=paths?.length===6?it:it.skip;
real("requires one explicit owner approval across existing private sources without publishing on save",async()=>{
 fixture.objects.clear();fixture.owner=true;fixture.published=0;
 for(let index=0;index<paths!.length;index++){
  const checked=await validateQualificationSeries(new File([readFileSync(paths![index])],"source.zip"));
  const source=STATISTICS_BATCH_SOURCES[index],base="qualification-pilot-intake/"+fixture.user+"/"+source.bundle+"/";
  fixture.objects.set(base+"intake-manifest.json",new Blob([JSON.stringify(checked.manifest)]));
  for(const [path,value] of checked.assets)fixture.objects.set(base+path,new Blob([new Uint8Array(value)]));
 }
 const loaded=await loadStatisticsBatchReview();
 expect([loaded.batch.papers,loaded.batch.groups,loaded.batch.parts,loaded.batch.marks]).toEqual([11,130,429,880]);
 expect(loaded.approvals).toEqual({});expect(loaded.saved).toBe(false);
 await expect(archiveApprovedStatisticsBatch(loaded.batch,loaded.identity,()=>{})).rejects.toThrow("Save the complete");
 const approvals=Object.fromEntries(loaded.batch.approval.cleanKeys.map(key=>[key,true]));
 const saved=await saveStatisticsBatchReview(loaded.batch,loaded.identity,approvals);
 expect(saved.review.status).toBe("owner-reviewed-not-published");
 expect(fixture.published).toBe(0);
 const restored=await loadStatisticsBatchReview();
 expect(restored.saved).toBe(true);expect(Object.keys(restored.approvals)).toHaveLength(130);
 const archived=await archiveApprovedStatisticsBatch(loaded.batch,loaded.identity,()=>{});
 expect(archived).toEqual({images:260,papers:11,marks:880});
 expect(statisticsBatchAssets(loaded.batch,fixture.user).every(asset=>fixture.objects.has(asset.destination))).toBe(true);
 const prepared=await prepareStatisticsBatchPublication(loaded.batch,loaded.identity,()=>{});
 expect([prepared.papers.length,prepared.images,prepared.marks,prepared.manifests.length]).toEqual([11,260,880,6]);
 const first=statisticsBatchAssets(loaded.batch,fixture.user)[0],original=fixture.objects.get(first.destination)!;
 fixture.objects.set(first.destination,new Blob(["changed"]));
 await expect(publishApprovedStatisticsBatch(loaded.batch,loaded.identity,()=>{})).rejects.toThrow("Final private image differs");
 expect(fixture.published).toBe(0);
 fixture.objects.set(first.destination,original);
 fixture.owner=false;
 await expect(publishApprovedStatisticsBatch(loaded.batch,loaded.identity,()=>{})).rejects.toThrow("approved owner");
 expect(fixture.published).toBe(0);
 fixture.owner=true;
 const result=await publishApprovedStatisticsBatch(loaded.batch,loaded.identity,()=>{});
 expect([result.paperIds.length,result.images,result.marks,fixture.published]).toEqual([11,260,880,1]);
 await expect(publishApprovedStatisticsBatch(loaded.batch,loaded.identity,()=>{})).rejects.toThrow("already has published papers");
 expect(fixture.published).toBe(1);
},120_000);
