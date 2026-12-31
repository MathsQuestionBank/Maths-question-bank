import {isMathsQuestionBankTest,supabase} from "./supabase";
import {digest,type PilotManifest} from "./qualificationPilotIntake";
import {buildStatisticsBatchReview,planStatisticsBatch,restoreStatisticsBatchReview,statisticsBatchIdentity,STATISTICS_BATCH_SOURCES,type StatisticsBatchPlan} from "./statisticsBatchReview";

const bucket="exam-materials-private";
const bytes=async(blob:Blob)=>new Uint8Array(await blob.arrayBuffer());
async function ownerId(){
 const {data:{user},error:authError}=await supabase.auth.getUser();
 const {data:owner,error:roleError}=await supabase.rpc("is_approved_owner");
 if(authError||!user||roleError||owner!==true)throw Error("An approved owner session is required.");
 return user.id;
}
function reviewBase(owner:string,identity:string){return `qualification-batch-reviews/${owner}/${identity}/`;}
async function readSources(owner:string){
 const storage=supabase.storage.from(bucket),sources=[];
 for(const source of STATISTICS_BATCH_SOURCES){
  const path=`qualification-pilot-intake/${owner}/${source.bundle}/intake-manifest.json`;
  const {data,error}=await storage.download(path);
  if(error||!data)throw Error("Staged Statistics manifest is missing: "+source.series);
  const raw=await data.text();
  let manifest:PilotManifest;
  try{manifest=JSON.parse(raw) as PilotManifest;}catch{throw Error("Invalid staged Statistics manifest: "+source.series);}
  sources.push({bundle:source.bundle,raw,manifest});
 }
 return sources;
}
export async function loadStatisticsBatchReview(){
 const owner=await ownerId(),sources=await readSources(owner),batch=await planStatisticsBatch(sources);
 const identity=await statisticsBatchIdentity(batch),base=reviewBase(owner,identity);
 const {data:progress}=await supabase.storage.from(bucket).download(base+"review-progress.json");
 const approvals=progress?restoreStatisticsBatchReview(JSON.parse(await progress.text()),batch,owner):{};
 return {owner,batch,identity,approvals,saved:!!progress};
}
export async function publishedStatisticsBatchCount(batch:StatisticsBatchPlan){
 const {data,error}=await supabase.from("exam_papers")
  .select("exam_board,qualification,series,paper_code,tier")
  .eq("exam_board","Edexcel").eq("qualification","GCSE Statistics").eq("tier","Higher")
  .in("series",[...new Set(batch.plans.map(p=>p.series))]);
 if(error)throw Error("Unable to check published Statistics papers: "+error.message);
 const keys=new Set(batch.plans.map(p=>p.series+"/"+p.code));
 return (data??[]).filter(p=>keys.has(p.series+"/"+p.paper_code)).length;
}
export async function saveStatisticsBatchReview(batch:StatisticsBatchPlan,identity:string,approvals:Record<string,boolean>){
 const owner=await ownerId();
 const current=await planStatisticsBatch(await readSources(owner));
 if(identity!==await statisticsBatchIdentity(current)||JSON.stringify(current.fingerprints)!==JSON.stringify(batch.fingerprints))throw Error("Staged Statistics batch changed.");
 const review=buildStatisticsBatchReview(current,owner,approvals),raw=JSON.stringify(review);
 const hash=await digest(new TextEncoder().encode(raw)),base=reviewBase(owner,identity);
 const immutable=base+(review.status==="owner-reviewed-not-published"?"owner-review-":"review-progress-")+hash+".json";
 const storage=supabase.storage.from(bucket);
 const existing=await storage.download(immutable);
 if(existing.data){
  if(await digest(await bytes(existing.data))!==hash)throw Error("Saved immutable batch review differs.");
 }else{
  const {error}=await storage.upload(immutable,new Blob([raw],{type:"application/json"}),{contentType:"application/json",upsert:false});
  if(error)throw Error("Unable to save immutable batch review: "+error.message);
 }
 const {data:verified,error:verifyError}=await storage.download(immutable);
 if(verifyError||!verified||await digest(await bytes(verified))!==hash)throw Error("Immutable batch review read-back failed.");
 const {error:progressError}=await storage.upload(base+"review-progress.json",new Blob([raw],{type:"application/json"}),{contentType:"application/json",upsert:true});
 if(progressError)throw Error("Unable to update batch review progress: "+progressError.message);
 const {data:currentProgress,error:readError}=await storage.download(base+"review-progress.json");
 if(readError||!currentProgress||await digest(await bytes(currentProgress))!==hash)throw Error("Batch review progress read-back failed.");
 return {review,hash,immutable};
}
export async function verifySavedStatisticsBatchReview(batch:StatisticsBatchPlan,identity:string){
 const owner=await ownerId(),current=await planStatisticsBatch(await readSources(owner));
 if(identity!==await statisticsBatchIdentity(current)||JSON.stringify(current.fingerprints)!==JSON.stringify(batch.fingerprints))throw Error("Staged Statistics batch changed.");
 const base=reviewBase(owner,identity),storage=supabase.storage.from(bucket);
 const {data:progress,error}=await storage.download(base+"review-progress.json");
 if(error||!progress)throw Error("Save the complete owner batch review first.");
 const raw=await progress.text(),review=JSON.parse(raw);
 const approvals=restoreStatisticsBatchReview(review,current,owner);
 if(buildStatisticsBatchReview(current,owner,approvals).status!=="owner-reviewed-not-published")throw Error("Complete the owner batch review first.");
 const hash=await digest(new TextEncoder().encode(raw)),path=base+"owner-review-"+hash+".json";
 const {data:immutable,error:immutableError}=await storage.download(path);
 if(immutableError||!immutable||await immutable.text()!==raw)throw Error("Immutable owner batch review is missing or changed.");
 return {owner,current,raw,path,review,hash};
}
export function statisticsBatchAssets(batch:StatisticsBatchPlan,owner:string){
 const sourceBySeries=new Map<string,string>(STATISTICS_BATCH_SOURCES.map(s=>[s.series,s.bundle]));
 return batch.plans.flatMap(p=>p.items.flatMap(q=>{
  const source=sourceBySeries.get(p.series);
  if(!source)throw Error("Unknown Statistics source series.");
  const stage=`qualification-pilot-intake/${owner}/${source}/`;
  const destination=`published-qualifications/gcse-statistics/edexcel/${p.series.toLowerCase().replace(/\s+/g,"-")}/${p.code.toLowerCase()}/${owner}/Q${String(q.number).padStart(2,"0")}/`;
  return [
   {source:stage+q.question_asset.path,destination:destination+"question-"+q.question_asset.sha256+".png",sha256:q.question_asset.sha256},
   {source:stage+q.mark_asset.path,destination:destination+"mark-"+q.mark_asset.sha256+".png",sha256:q.mark_asset.sha256},
  ];
 }));
}
export async function archiveApprovedStatisticsBatch(batch:StatisticsBatchPlan,identity:string,onProgress:(message:string)=>void){
 const {owner,current}=await verifySavedStatisticsBatchReview(batch,identity),assets=statisticsBatchAssets(current,owner);
 if(assets.length!==260)throw Error("Incomplete Statistics batch assets.");
 const storage=supabase.storage.from(bucket);
 for(let index=0;index<assets.length;index++){
  const asset=assets[index];onProgress(`Verifying private image ${index+1} of ${assets.length}`);
  const {data:staged,error:stageError}=await storage.download(asset.source);
  if(stageError||!staged||await digest(await bytes(staged))!==asset.sha256)throw Error("Staged image differs: "+asset.source);
  const existing=await storage.download(asset.destination);
  if(existing.data){
   if(await digest(await bytes(existing.data))!==asset.sha256)throw Error("Archived image differs: "+asset.destination);
  }else{
   const {error}=await storage.upload(asset.destination,staged,{contentType:"image/png",upsert:false});
   if(error)throw Error("Private image archive failed: "+error.message);
  }
  const {data:verified,error:verifyError}=await storage.download(asset.destination);
  if(verifyError||!verified||await digest(await bytes(verified))!==asset.sha256)throw Error("Archived image read-back differs: "+asset.destination);
 }
 return {images:assets.length,papers:current.papers,marks:current.marks};
}

/** Read-only final payload preparation. The RPC is deliberately kept in a
 * separate function so image archiving never inserts question rows. */
export async function prepareStatisticsBatchPublication(batch:StatisticsBatchPlan,identity:string,onProgress:(message:string)=>void){
 const saved=await verifySavedStatisticsBatchReview(batch,identity),storage=supabase.storage.from(bucket);
 const assets=statisticsBatchAssets(saved.current,saved.owner);
 if(assets.length!==260)throw Error("Incomplete Statistics destination images.");
 for(let index=0;index<assets.length;index++){
  const asset=assets[index];onProgress(`Checking final image ${index+1} of ${assets.length}`);
  const {data,error}=await storage.download(asset.destination);
  if(error||!data||await digest(await bytes(data))!==asset.sha256)throw Error("Final private image differs: "+asset.destination);
 }
 const bySeries=new Map<string,string>(STATISTICS_BATCH_SOURCES.map(s=>[s.series,s.bundle]));
 const paths=new Map(assets.map(asset=>[asset.destination,asset]));
 const papers=saved.current.plans.map(p=>{
  const bundle=bySeries.get(p.series);
  if(!bundle)throw Error("Unknown Statistics source series.");
  const prefix=`published-qualifications/gcse-statistics/edexcel/${p.series.toLowerCase().replace(/\s+/g,"-")}/${p.code.toLowerCase()}/${saved.owner}/`;
  const items=p.items.map(q=>{
   const folder=prefix+"Q"+String(q.number).padStart(2,"0")+"/";
   const question_path=folder+"question-"+q.question_asset.sha256+".png";
   const mark_path=folder+"mark-"+q.mark_asset.sha256+".png";
   if(!paths.has(question_path)||!paths.has(mark_path))throw Error("Incomplete reviewed question images.");
   return {number:q.number,approved:true,question_path,mark_path,parts:q.parts};
  });
  return {p_board:p.board,p_qualification:p.qualification,p_series:p.series,p_code:p.code,p_tier:p.tier,p_bundle:bundle,p_review_path:saved.path,p_items:items};
 });
 const sources=await readSources(saved.owner);
 const manifests=sources.map(source=>({bundle_sha256:source.bundle,raw:source.raw}));
 return {papers,manifests,reviewRaw:saved.raw,reviewPath:saved.path,images:assets.length,marks:saved.current.marks};
}

export async function publishApprovedStatisticsBatch(batch:StatisticsBatchPlan,identity:string,onProgress:(message:string)=>void){
 if(!isMathsQuestionBankTest)throw Error("Statistics batch publication is available only in MathsQuestionBank-Test.");
 if(await publishedStatisticsBatchCount(batch)>0)throw Error("This Statistics batch already has published papers; no records were changed.");
 const prepared=await prepareStatisticsBatchPublication(batch,identity,onProgress);
 await ownerId();
 onProgress("Publishing eleven approved Statistics papers in one database transaction…");
 const {data,error}=await supabase.rpc("publish_statistics_reviewed_batch",{
  p_papers:prepared.papers,p_review_raw:prepared.reviewRaw,
  p_manifest_raws:prepared.manifests,p_review_path:prepared.reviewPath,
 });
 if(error)throw Error("Statistics batch publication failed: "+error.message);
 if(!Array.isArray(data)||data.length!==11||data.some(id=>typeof id!=="string"))throw Error("Unexpected batch publication receipt. Check existing papers before retrying.");
 return {paperIds:data as string[],images:prepared.images,marks:prepared.marks};
}
