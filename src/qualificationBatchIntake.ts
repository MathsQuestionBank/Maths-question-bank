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
  const entry:QualificationBatchEntry={filename:file.name,bundleSha256:null,paperKeys:[],groups:0,parts:0,marks:0,images:0,issues:[],status:"blocked"};
  try{
   if(file.size>40*1024*1024)throw Error("ZIP exceeds 40 MB.");
   entry.bundleSha256=await digest(new Uint8Array(await file.arrayBuffer()));
   const checked=await validateQualificationSeries(file);
   entry.paperKeys=checked.manifest.papers.map(qualificationPaperKey);
   entry.groups=checked.groups;entry.parts=checked.parts;entry.marks=checked.marks;entry.images=checked.assets.size;
   const plan=pilotPublicationPlan(checked.manifest);
   entry.issues=plan.flatMap(p=>p.issues);
   const already=entry.paperKeys.filter(k=>existing.has(k));
   if(already.length){
    entry.issues.push(already.length===entry.paperKeys.length?"All papers already published.":"Archive overlaps published papers; rebuild using only unpublished papers.");
    entry.status=already.length===entry.paperKeys.length?"already-published":"blocked";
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
