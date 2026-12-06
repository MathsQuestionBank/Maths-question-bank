import {sha} from "./shadowBundle";
import type {StagingPort} from "./stageShadowBundle";

export type PrivateStagePlan={version:1;slug:"november-2025"|"june-2026";series:string;status:"local-plan-only";publication_approved:false;bucket:"exam-materials-private";remote_prefix:string;fingerprint:string;files:{path:string;sha256:string;bytes:number;content_type:string}[]};
export type PrivateStagePort=Pick<StagingPort,"owner"|"read"|"put">;
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const hex=/^[a-f0-9]{64}$/;
const encode=new TextEncoder(),decode=new TextDecoder();

/** Prepared only: no production port calls this function before owner approval. */
export async function stageEdexcelPrivateBatch(plan:PrivateStagePlan,files:Map<string,Uint8Array>,port:PrivateStagePort,progress:(done:number,total:number)=>void=()=>{}){
 if(plan.version!==1||plan.status!=="local-plan-only"||plan.publication_approved!==false||plan.bucket!=="exam-materials-private"||
  !["november-2025","june-2026"].includes(plan.slug)||!hex.test(plan.fingerprint)||
  plan.remote_prefix!==`edexcel-import-intake/${plan.slug}/${plan.fingerprint}/`||!plan.files.length||
  new Set(plan.files.map(f=>f.path)).size!==plan.files.length||files.size!==plan.files.length)
  throw Error("Invalid or incomplete private staging plan.");
 const owner=await port.owner();if(!uuid.test(owner))throw Error("Approved owner identity is required.");
 const authorise=async()=>{if(await port.owner()!==owner)throw Error("Owner session changed; resume with the same plan.");};
 for(const entry of plan.files){
  if(!/^(?:[123][FH]\/(?:question-paper\.pdf|mark-scheme\.pdf|crop-proposals\/Q\d{2}-(?:question|mark)\.png)|(?:batch-manifest|crop-proposals)\.json)$/.test(entry.path)||
   !hex.test(entry.sha256)||entry.bytes<1||!['application/pdf','image/png','application/json'].includes(entry.content_type)||
   files.get(entry.path)?.byteLength!==entry.bytes||await sha(files.get(entry.path)!)!==entry.sha256)
   throw Error(`Invalid local file: ${entry.path}`);
 }
 const canonical=plan.files.map(f=>({bytes:f.bytes,content_type:f.content_type,path:f.path,sha256:f.sha256}))
  .sort((a,b)=>a.path.localeCompare(b.path));
 if(await sha(encode.encode(JSON.stringify(canonical)))!==plan.fingerprint)
  throw Error("Private staging plan fingerprint differs from its file list.");
 const claimPath=plan.remote_prefix+"upload-claim.json";
 const claim=encode.encode(JSON.stringify({version:1,slug:plan.slug,fingerprint:plan.fingerprint,owner}));
 await authorise();
 const prior=await port.read(claimPath);
 if(!prior){
  try{await port.put(claimPath,claim,"application/json");}catch{/* A lost response is resolved by reading the claim. */}
 }
 const storedClaim=await port.read(claimPath);
 if(!storedClaim)throw Error("Private claim was not verified; resume the same batch.");
 let parsed:{version?:number;slug?:string;fingerprint?:string;owner?:string};
 try{parsed=JSON.parse(decode.decode(storedClaim));}catch{throw Error("Conflicting private claim requires owner reconciliation.");}
 // The claim records the original uploader. A later approved owner may resume
 // the same immutable, content-addressed batch after checking every file hash.
 if(parsed.version!==1||parsed.slug!==plan.slug||parsed.fingerprint!==plan.fingerprint||!uuid.test(parsed.owner??""))
  throw Error("Conflicting private claim; no files were overwritten.");
 for(let i=0;i<plan.files.length;i++){
  await authorise();
  const entry=plan.files[i],remote=plan.remote_prefix+entry.path;
  let bytes=await port.read(remote);
  if(bytes&&await sha(bytes)!==entry.sha256)throw Error(`Conflicting remote file: ${entry.path}`);
  if(!bytes){
   try{await port.put(remote,files.get(entry.path)!,entry.content_type);}catch{/* Read back after an uncertain create-only upload. */}
   bytes=await port.read(remote);
   if(!bytes||await sha(bytes)!==entry.sha256)throw Error(`File not verified: ${entry.path}. Resume the same batch.`);
  }
  progress(i+1,plan.files.length);
 }
 await authorise();
 for(const entry of plan.files){
  const bytes=await port.read(plan.remote_prefix+entry.path);
  if(!bytes||await sha(bytes)!==entry.sha256)throw Error(`Final read-back failed: ${entry.path}`);
 }
 return {series:plan.series,verifiedFiles:plan.files.length,private:true,publicationApproved:false,selectableQuestionRecordsCreated:0};
}
