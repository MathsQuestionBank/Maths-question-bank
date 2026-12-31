import JSZip from "jszip";
import {digest,validateQualificationSeries} from "./qualificationPilotIntake";
import {pilotPublicationPlan} from "./qualificationPilotPublicationPlan";

/** Canonical identity shared by intake and the published-paper catalogue.
 * The caller must supply an authoritative catalogue before publication. */
export type QualificationPaperIdentity={
 exam_board:string;qualification:string;series:string;paper_code:string;tier:string;
};
export const qualificationPaperKey=(p:QualificationPaperIdentity)=>
 JSON.stringify([p.exam_board,p.qualification,p.series,p.paper_code,p.tier].map(v=>v.trim().toLowerCase()));

export type QualificationBatchEntry={
 filename:string;bundleSha256:string|null;paperKeys:string[];
 skippedPaperKeys:string[];reviewPaperKeys:string[];
 groups:number;parts:number;marks:number;images:number;
 issues:string[];status:"validated"|"review-required"|"blocked"|"already-published";
};

/** Read-only queue: validates one bounded series archive at a time and retains
 * summaries only, not decoded images. All conflicting entries are blocked,
 * regardless of file order. No approval, Storage writes or RPC calls. */
export async function validateQualificationBatch(
 files:readonly File[],
 published:readonly QualificationPaperIdentity[],
 onProgress?:(completed:number,total:number)=>void,
):Promise<QualificationBatchEntry[]>{
 const existing=new Set(published.map(qualificationPaperKey));
 const entries:QualificationBatchEntry[]=[];
 for(const file of files){
  const entry:QualificationBatchEntry={filename:file.name,bundleSha256:null,paperKeys:[],skippedPaperKeys:[],reviewPaperKeys:[],groups:0,parts:0,marks:0,images:0,issues:[],status:"blocked"};
  try{
   if(file.size>40*1024*1024)throw Error("ZIP exceeds 40 MB.");
   entry.bundleSha256=await digest(new Uint8Array(await file.arrayBuffer()));
   const checked=await validateQualificationSeries(file);
   entry.paperKeys=checked.manifest.papers.map(qualificationPaperKey);
   entry.groups=checked.groups;entry.parts=checked.parts;entry.marks=checked.marks;entry.images=checked.assets.size;
   const plan=pilotPublicationPlan(checked.manifest);
   entry.issues=plan.flatMap(p=>p.issues);
   entry.skippedPaperKeys=entry.paperKeys.filter(k=>existing.has(k));
   entry.reviewPaperKeys=entry.paperKeys.filter(k=>!existing.has(k));
   if(entry.skippedPaperKeys.length){
    entry.issues.push(entry.reviewPaperKeys.length?"Published papers will be skipped; only new papers can enter review.":"All papers already published.");
    entry.status=entry.reviewPaperKeys.length?"review-required":"already-published";
   }else entry.status=entry.issues.length?"review-required":"validated";
  }catch(error){entry.issues.push(error instanceof Error?error.message:String(error));}
  entries.push(entry);
  onProgress?.(entries.length,files.length);
 }
 const byPaper=new Map<string,Set<QualificationBatchEntry>>();
 const byHash=new Map<string,Set<QualificationBatchEntry>>();
 const add=(map:Map<string,Set<QualificationBatchEntry>>,key:string,entry:QualificationBatchEntry)=>{
  const group=map.get(key)??new Set<QualificationBatchEntry>();group.add(entry);map.set(key,group);
 };
 for(const entry of entries){
  if(entry.bundleSha256)add(byHash,entry.bundleSha256,entry);
  for(const key of entry.paperKeys)add(byPaper,key,entry);
 }
 for(const group of byHash.values())if(group.size>1)for(const entry of group){
  entry.status="blocked";entry.issues.push("Duplicate archive in batch.");
 }
 for(const group of byPaper.values())if(group.size>1)for(const entry of group){
  entry.status="blocked";if(!entry.issues.includes("Duplicate paper in batch."))entry.issues.push("Duplicate paper in batch.");
 }
 return entries;
}

/** Derive an unapproved review ZIP from one mixed archive. Published paper
 * images and mappings are omitted byte-for-byte; no Storage or DB writes. */
export async function selectUnpublishedQualificationPapers(file:File,published:readonly QualificationPaperIdentity[]){
 const [entry]=await validateQualificationBatch([file],published);
 if(entry.status==="blocked"||entry.status==="already-published")throw Error(entry.issues.join("; "));
 const checked=await validateQualificationSeries(file);
 const selected=new Set(entry.reviewPaperKeys);
 const papers=checked.manifest.papers.filter(p=>selected.has(qualificationPaperKey(p)));
 const zip=new JSZip();
 for(const paper of papers)for(const question of paper.questions)for(const asset of [question.question_asset,question.mark_asset]){
  const bytes=checked.assets.get(asset.path);
  if(!bytes)throw Error("Missing validated image: "+asset.path);
  zip.file(asset.path,bytes);
 }
 zip.file("intake-manifest.json",JSON.stringify({...checked.manifest,papers},null,2));
 const output=new File([await zip.generateAsync({type:"arraybuffer",compression:"DEFLATE"})],file.name.replace(/\.zip$/i,"")+"-unpublished-review.zip",{type:"application/zip"});
 await validateQualificationSeries(output);
 return {file:output,skippedPaperKeys:entry.skippedPaperKeys,reviewPaperKeys:entry.reviewPaperKeys};
}
