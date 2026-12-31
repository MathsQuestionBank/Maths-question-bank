import { readBoundaryPerformance, type BoundaryPerformance } from "./gradeBoundaryEstimates";
import type { AutomaticNumberingLayout } from "./automaticNumbering";
import { reconcileLegacyImageMetadata } from "./legacyImageMetadata";
import { validCrop, type Crop } from "./CropEditor";
import { supabase } from "./supabase";
import { readShadowMarkingGuidance, type ShadowMarkingGuidance } from "./shadowMarkingGuidance";
export type BankQuestion = { shadowMarkingGuidance?:ShadowMarkingGuidance; boundaryPerformance?:BoundaryPerformance; numberingPositions?:Partial<Record<"question"|"mark",AutomaticNumberingLayout>>; id:string; paperId?:string; topic:string; skill:string; tier:"Foundation"|"Higher"; sourceTier?:string;sourceCalculator?:boolean; examBoard?:string; qualification?:string; paperCode?:string; questionNumber?:string; shadowPaperId?:string;shadowOfQuestionId?:string;shadowSet?:string;shadowStatus?:string;shadowPublicationState?:"published"|"withdrawn";questionPath?:string;markSchemePath?:string; /** Legacy metadata.grade retained for compatibility; not an intrinsic question grade. */ grade:number; marks:number; calculator:boolean; series:string; ao:string; challenge:string; prompt:string; answer:string; tags:string[]; sourceId?:string; meanPct?:number; /** g1–g9: average % available marks for students achieving each final GCSE grade. */ gradePerformance:Record<number,number|null>; originalContent?:boolean; imagePending?:boolean; questionUrl?:string; markSchemeUrl?:string; imageCrops:{question:Crop;mark:Crop}; cropReview:{question:string;mark:string} };
type Row = { id:string; paper_id?:string|null; question_number?:string|null; shadow_paper_id?:string|null; shadow_of_question_id?:string|null; shadow_publication_state?:"published"|"withdrawn"|null; shadow_papers?:{shadow_set:string;status:string}|null; topic:string|null; skill:string|null; assessment_objective:string|null; marks:number|null; metadata:Record<string,unknown>; question_storage_path?:string|null; mark_scheme_storage_path?:string|null; exam_papers?:{qualification?:string|null;exam_board:string;series:string;paper_code:string;tier:string|null}|null };
const str=(v:unknown, fallback="")=>typeof v==="string"?v:fallback;
export function isDirectOriginalAsset(path:string|null|undefined,shadowPaperId?:string|null,publicationState?:string|null):path is string {
 return Boolean(path&&!shadowPaperId&&!publicationState&&!path.startsWith("shadow-paper-intake/"));
}
function sourceCalculator(paper:Row["exam_papers"], explicit:unknown):boolean|undefined {
 if(typeof explicit==="boolean")return explicit;
 if(paper?.exam_board==="Edexcel" && paper.qualification==="GCSE Mathematics" && /^[123][FH]$/i.test(paper.paper_code)){
  return paper.paper_code[0]!=="1";
 }
}
export async function loadBankQuestions(onImageUrls?: (questions:BankQuestion[])=>void,imageUrlLifetimeSeconds=3600,onFirstPage?: (questions:BankQuestion[])=>void,qualification="GCSE Mathematics",onImagesSettled?:()=>void):Promise<BankQuestion[]> {
 const {data:{session},error:sessionError}=await supabase.auth.getSession();
 if(sessionError)throw new Error("Authentication unavailable: "+sessionError.message);
 if(!session)throw new Error("Your session is not ready. Please sign in again.");
 const mapRows=(rows:Row[],signed:Map<string,string>):BankQuestion[]=>rows.map(r=>{const m=reconcileLegacyImageMetadata(r.metadata||{},r.question_storage_path,r.mark_scheme_storage_path);const originalContent=m.content_rights==="original"&&m.demo===true&&!r.question_storage_path&&!r.mark_scheme_storage_path;return {
 shadowMarkingGuidance:readShadowMarkingGuidance(m,r.mark_scheme_storage_path,r.shadow_publication_state==="published" && !!r.shadow_paper_id),boundaryPerformance:readBoundaryPerformance(m.boundary_performance_v1),numberingPositions:m.numbering_positions&&typeof m.numbering_positions==="object"?m.numbering_positions as Partial<Record<"question"|"mark",AutomaticNumberingLayout>>:undefined,id:r.id,paperId:r.paper_id||undefined,topic:r.topic||"Unmapped",skill:r.skill||"Unmapped",tier:(r.exam_papers?.tier==="Foundation"||m.tier==="Foundation"?"Foundation":"Higher"),sourceTier:str(r.exam_papers?.tier,str(m.tier))||undefined,sourceCalculator:sourceCalculator(r.exam_papers,m.calculator),examBoard:str(r.exam_papers?.exam_board,str(m.exam_board)),qualification:r.exam_papers?.qualification||undefined,paperCode:str(r.exam_papers?.paper_code,str(m.paper)),questionNumber:str(r.question_number,str(m.question)),shadowPaperId:r.shadow_paper_id||undefined,shadowOfQuestionId:r.shadow_of_question_id||undefined,shadowSet:str(m.shadow_set,r.shadow_papers?.shadow_set)||undefined,shadowStatus:r.shadow_papers?.status,shadowPublicationState:r.shadow_publication_state??undefined,questionPath:r.question_storage_path||undefined,markSchemePath:r.mark_scheme_storage_path||undefined,grade:Number(m.grade)||0,marks:r.marks||0,calculator:m.calculator===true,series:str(r.exam_papers?.series,str(m.series,"Unspecified")),ao:r.assessment_objective||str(m.ao,"Unmapped"),challenge:str(m.challenge,"Standard"),prompt:str(m.prompt,"Question image not yet uploaded — metadata only"),answer:str(m.answer,"Mark scheme pending"),tags:Array.isArray(m.tags)?m.tags.filter((t):t is string=>typeof t==="string"):[],sourceId:str(m.id),meanPct:typeof m.mean_pct==="number"?m.mean_pct:undefined,gradePerformance:Object.fromEntries([1,2,3,4,5,6,7,8,9].map(n=>[n,typeof m["g"+n]==="number"?m["g"+n]:null])) as Record<number,number|null>,originalContent,imagePending:!r.question_storage_path&&!originalContent,questionUrl:r.question_storage_path?signed.get(r.question_storage_path):undefined,markSchemeUrl:r.mark_scheme_storage_path?signed.get(r.mark_scheme_storage_path):undefined,imageCrops:{question:validCrop((m.image_crops as Record<string,unknown>|undefined)?.question),mark:validCrop((m.image_crops as Record<string,unknown>|undefined)?.mark)},cropReview:{question:str((m.crop_review as Record<string,unknown>|undefined)?.question,"unreviewed"),mark:str((m.crop_review as Record<string,unknown>|undefined)?.mark,"unreviewed")}
 };});
 // Render metadata immediately. Image signing must not block the question bank results.
 const started=performance.now();
 const rows:Row[]=[];
 const fields="id,paper_id,question_number,shadow_paper_id,shadow_of_question_id,shadow_papers(shadow_set,status),topic,skill,assessment_objective,marks,metadata,question_storage_path,mark_scheme_storage_path,";
 // Resolve authorised paper IDs once, rather than joining exam_papers for every question.
 // Keep the joined query as a bounded-URL fallback for large or unavailable maths paper lists.
 const scopedPapers=new Map<string,NonNullable<Row["exam_papers"]>>();
 for(let offset=0;;offset+=1000){
  const {data,error}=await supabase.from("exam_papers").select("id,exam_board,qualification,series,paper_code,tier").eq("qualification",qualification).order("id").range(offset,offset+999);
  if(error){
   if(qualification!=="GCSE Mathematics")throw new Error("Could not load exam papers: "+error.message);
   scopedPapers.clear();break;
  }
  for(const paper of data||[])if(paper.id&&paper.qualification===qualification)scopedPapers.set(paper.id,paper);
  if((data?.length??0)<1000)break;
 }
 console.info("[MQB startup]",qualification,"paper lookup",Math.round(performance.now()-started),"ms",scopedPapers.size,"papers");
 if(!scopedPapers.size&&qualification!=="GCSE Mathematics")return [];
 const usePaperScope=scopedPapers.size>0&&[...scopedPapers.keys()].map(encodeURIComponent).join(",").length<6000;
 let supportsPublication=true;
 const fetchPage=async(offset:number,legacy=false,limit=1000)=>{
  const direct=!legacy&&usePaperScope;
  const columns=direct?fields.slice(0,-1):fields+(legacy?"exam_papers(exam_board,qualification,series,paper_code,tier)":"exam_papers!inner(exam_board,qualification,series,paper_code,tier)");
  const query=(includePublication:boolean)=>{
   const selected=supabase.from("questions").select(columns+(includePublication?",shadow_publication_state":""));
   const scoped=direct?selected.in("paper_id",[...scopedPapers.keys()]):legacy?selected.is("paper_id",null):selected.eq("exam_papers.qualification",qualification);
   return scoped.order("created_at",{ascending:false}).order("id",{ascending:true}).range(offset,offset+limit-1);
  };
  let result=await query(supportsPublication);
  if(result.error?.code==="42703"&&result.error.message.includes("shadow_publication_state")){
   supportsPublication=false;
   result=await query(false);
  }
  if(result.error)throw new Error(`Supabase question query failed: ${result.error.message} (${result.error.code})`);
  const page=(result.data||[]) as unknown as Row[];
  return direct?page.filter(r=>r.paper_id&&scopedPapers.has(r.paper_id)).map(r=>({...r,exam_papers:scopedPapers.get(r.paper_id!)})):page.filter(r=>legacy?!r.paper_id:r.exam_papers?.qualification===qualification);
 };
 // A small initial maths page limits time to first preview, then larger pages fill the catalogue.
 const firstSize=qualification==="GCSE Mathematics"&&usePaperScope&&onFirstPage?100:1000;
 const first=await fetchPage(0,false,firstSize);
 rows.push(...first);
 if(first.length===firstSize&&onFirstPage){
  onFirstPage(mapRows(first,new Map()));
  console.info("[MQB startup] First catalogue page",qualification,Math.round(performance.now()-started),"ms");
 }
 if(first.length===firstSize){
  if(onFirstPage){
   // Bounded concurrency, ordered assembly; do not infer completeness until a short page.
   for(let offset=firstSize;;offset+=2000){
    const pages=await Promise.all([fetchPage(offset),fetchPage(offset+1000)]);
    let complete=false;
    for(const page of pages){rows.push(...page);if(page.length<1000){complete=true;break;}}
    if(complete)break;
   }
  }else{
   for(let offset=firstSize;;offset+=1000){const page=await fetchPage(offset);rows.push(...page);if(page.length<1000)break;}
  }
 }
 if(qualification==="GCSE Mathematics")for(let offset=0;;offset+=1000){
  const page=await fetchPage(offset,true);
  rows.push(...page);
  if(page.length<1000)break;
 }
 const questions=mapRows(rows,new Map());
 console.info("[MQB startup] Complete catalogue",qualification,questions.length,"records",Math.round(performance.now()-started),"ms");
 if(onImageUrls&&rows.length){
  void (async()=>{
   const signingStarted=performance.now();
   const signed=await signQuestionAssets(questions,imageUrlLifetimeSeconds);
   console.info("[MQB startup]",qualification,"asset signing",Math.round(performance.now()-signingStarted),"ms",signed.size,"links");
   // Reuse parsed metadata rather than rebuilding the entire catalogue after signing.
   onImageUrls(questions.map(q=>({...q,questionUrl:q.questionPath?signed.get(q.questionPath):undefined,markSchemeUrl:q.markSchemePath?signed.get(q.markSchemePath):undefined})));
  })().catch(err=>console.warn("Image URLs unavailable; question metadata remains visible",err)).finally(()=>onImagesSettled?.());
 }else onImagesSettled?.();
 return questions;
}


// Refresh signed links independently of catalogue metadata. Published shadows
// must always use the authorised edge function, not direct storage signing.
export async function signQuestionAssets(questions:BankQuestion[],lifetime:number):Promise<Map<string,string>> {
 const signed=new Map<string,string>();
 const paths=[...new Set(questions.flatMap(q=>[q.questionPath,q.markSchemePath]
  .filter((p):p is string=>isDirectOriginalAsset(p,q.shadowPaperId,q.shadowPublicationState))))];
 for(let i=0;i<paths.length;i+=100){
  const {data,error}=await supabase.storage.from("exam-materials-private").createSignedUrls(paths.slice(i,i+100),lifetime);
  if(error){console.warn("Some private image links could not be refreshed",error.message);continue;}
  for(const u of data||[])if(u.signedUrl&&u.path)signed.set(u.path,u.signedUrl);
 }
 const publishedIds=questions.filter(q=>q.shadowPublicationState==="published").map(q=>q.id);
 for(let i=0;i<publishedIds.length;i+=100){
  const {data,error}=await supabase.functions.invoke<{assets:{path:string;signedUrl:string}[]}>(
   "shadow-publication-assets",{body:{ids:publishedIds.slice(i,i+100)}});
  if(error || !data){console.warn("Published shadow image links could not be refreshed");continue;}
  for(const asset of data.assets)signed.set(asset.path,asset.signedUrl);
 }
 return signed;
}

// Preserve valid links while renewing only the needed rows. Shadow links have
// shorter validity and can never be extended by a direct-original refresh.
export function questionsNeedingAssetRefresh(questions:BankQuestion[],refreshed:ReadonlyMap<string,number>,now:number,isOwner:boolean,selected?:ReadonlySet<string>,retryAfter:ReadonlyMap<string,number>=new Map()):BankQuestion[]{
 return questions.filter(q=>{
  if((retryAfter.get(q.id)??0)>now||!q.questionPath&&!q.markSchemePath)return false;
  const shadow=q.shadowPublicationState==="published";
  if(!shadow&&!isDirectOriginalAsset(q.questionPath,q.shadowPaperId,q.shadowPublicationState)&&!isDirectOriginalAsset(q.markSchemePath,q.shadowPaperId,q.shadowPublicationState))return false;
  if(selected&&!selected.has(q.id)&&!shadow)return false;
  const age=now-(refreshed.get(q.id)??0);
  return age>=assetRenewalInterval(q,isOwner);
 });
}

/** Only retain still-authorised links when refreshed metadata has the same asset identity. */
export function retainQuestionAssetLinks(next:BankQuestion[],previous:BankQuestion[],refreshed:Map<string,number>):BankQuestion[]{
 const byId=new Map(previous.map(q=>[q.id,q]));
 const ids=new Set(next.map(q=>q.id));
 for(const id of refreshed.keys())if(!ids.has(id))refreshed.delete(id);
 return next.map(q=>{
  const old=byId.get(q.id);
  if(!old||old.questionPath!==q.questionPath||old.markSchemePath!==q.markSchemePath||
    old.shadowPublicationState!==q.shadowPublicationState||old.shadowPaperId!==q.shadowPaperId){
   refreshed.delete(q.id);
   return q;
  }
  return {...q,questionUrl:old.questionUrl,markSchemeUrl:old.markSchemeUrl};
 });
}

export const assetRenewalInterval=(q:BankQuestion,isOwner:boolean)=>(q.shadowPublicationState==="published"?3:isOwner?45:11)*60*1000;
/** Confirm a renewal only when all actual asset paths were authorised. */
export function hasRenewedAssets(q:BankQuestion,signed:ReadonlyMap<string,string>):boolean{
 return (!q.questionPath||signed.has(q.questionPath))&&(!q.markSchemePath||signed.has(q.markSchemePath));
}
export function mergeRenewedAssetLinks(q:BankQuestion,signed:ReadonlyMap<string,string>,expired:boolean):BankQuestion{
 const preserve=!expired&&q.shadowPublicationState!=="published";
 return {...q,questionUrl:q.questionPath?signed.get(q.questionPath)??(preserve?q.questionUrl:undefined):undefined,
  markSchemeUrl:q.markSchemePath?signed.get(q.markSchemePath)??(preserve?q.markSchemeUrl:undefined):undefined};
}
