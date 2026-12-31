import {useState,useEffect} from "react";
import {supabase} from "./supabase";
import {digest} from "./qualificationPilotIntake";
import {PILOT_2025_ARCHIVE,validateQualificationForReview} from "./qualificationPublicationProfile";
import {pilotPublicationPlan} from "./qualificationPilotPublicationPlan";
import {stageQualificationPilot} from "./stageQualificationPilot";
import {archiveApprovedPilotAssets} from "./archiveApprovedPilotAssets";
import {PILOT_PUBLICATION_ENABLED,publishApprovedPilot} from "./publishApprovedPilot";
import {buildPilotReview,restorePilotReview} from "./qualificationPilotReviewState";
import {qualificationReviewApproval} from "./qualificationReviewApproval";

type Result=Awaited<ReturnType<typeof validateQualificationForReview>>;
function ImagePreview({bytes,label}:{bytes:Uint8Array;label:string}){
 const [url,setUrl]=useState("");
 useEffect(()=>{
  const copy=new Uint8Array(bytes.length);copy.set(bytes);
  const next=URL.createObjectURL(new Blob([copy.buffer],{type:"image/png"}));
  setUrl(next);
  return ()=>URL.revokeObjectURL(next);
 },[bytes]);
 return <div style={{minWidth:0,flex:"1 1 320px"}}><h4>{label}</h4>{url&&<img src={url} alt={label} style={{width:"100%",height:"auto",objectFit:"contain",background:"white"}}/>}</div>;
}
export default function QualificationPilotReview({onPublished}:{onPublished?:()=>void}){
 const [file,setFile]=useState<File|null>(null);
 const [result,setResult]=useState<Result|null>(null);
 const [paper,setPaper]=useState(0);
 const [question,setQuestion]=useState(0);
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState("");
 const [plan,setPlan]=useState<ReturnType<typeof pilotPublicationPlan>|null>(null);
 const [approved,setApproved]=useState<Record<string,boolean>>({});
 const [stagedHash,setStagedHash]=useState("");
 const [saved,setSaved]=useState(false);
 const [archived,setArchived]=useState(false);
 const [published,setPublished]=useState(false);
 const stage=async()=>{
  if(!file||!result||busy)return;
  setBusy(true);setStatus("Checking your admin session…");
  try{const staged=await stageQualificationPilot(file,setStatus);setStagedHash(staged.hash);setStatus(`${staged.count} images verified in private intake storage. Manifest saved. Nothing published. Bundle: ${staged.hash}`);}
  catch(e){setStatus(e instanceof Error?e.message:"Private staging failed.");}
  finally{setBusy(false);}
 };
 const inspect=async()=>{
  if(!file||busy)return;
  setBusy(true);setResult(null);setPlan(null);setApproved({});setStagedHash("");setSaved(false);setArchived(false);setPublished(false);setStatus("");
  try{
   const {data:{user},error:authError}=await supabase.auth.getUser();
   const {data:owner,error:roleError}=await supabase.rpc("is_approved_owner");
   if(authError||!user||roleError||owner!==true)throw Error("An approved owner session is required.");
   const validated=await validateQualificationForReview(file);
   const proposed=pilotPublicationPlan(validated.manifest);
   setPaper(0);setQuestion(0);setResult(validated);setPlan(proposed);
   const hash=await digest(new Uint8Array(await file.arrayBuffer()));
   const storage=supabase.storage.from("exam-materials-private");
   const base="qualification-pilot-intake/"+user.id+"/"+hash+"/";
   const {data:manifest,error:manifestError}=await storage.download(base+"intake-manifest.json");
   if(manifestError||!manifest){setStatus("Archive validated locally. Stage this bundle before saving review progress.");return;}
   if(await manifest.text()!==JSON.stringify(validated.manifest))throw Error("Stored manifest differs from selected ZIP.");
   setStagedHash(hash);
   const {data:progress,error:progressError}=await storage.download(base+"review-progress.json");
   if(progressError||!progress){setStatus("Staged archive matched. No review progress restored.");return;}
   const restored=restorePilotReview(JSON.parse(await progress.text()),proposed,hash,user.id);
   setApproved(restored);setSaved(true);
   setStatus("Saved review progress restored. Nothing published.");
  }catch(e){setStatus(e instanceof Error?e.message:"Unable to validate the ZIP.");}
  finally{setBusy(false);}
 };
 const saveReview=async()=>{
  if(!file||!result||!plan||!stagedHash||busy)return;
  setBusy(true);setSaved(false);setArchived(false);
  try{
   const {data:{user},error:authError}=await supabase.auth.getUser();
   const {data:owner,error:roleError}=await supabase.rpc("is_approved_owner");
   if(authError||!user||roleError||owner!==true)throw Error("An approved owner session is required.");
   if(await digest(new Uint8Array(await file.arrayBuffer()))!==stagedHash)throw Error("The selected archive no longer matches the staged bundle.");
   const storage=supabase.storage.from("exam-materials-private");
   const base="qualification-pilot-intake/"+user.id+"/"+stagedHash+"/";
   const {data:manifest,error:readError}=await storage.download(base+"intake-manifest.json");
   if(readError||!manifest||await manifest.text()!==JSON.stringify(result.manifest))throw Error("The staged manifest does not match this review. Stage the archive again.");
   const review=buildPilotReview(plan,approved,stagedHash,user.id);
   const bytes=new TextEncoder().encode(JSON.stringify(review));
   const hash=await digest(bytes);
   const path=base+(review.status==="owner-reviewed-not-published"?"owner-review-"+hash+".json":"review-progress-"+hash+".json");
   const existing=await storage.download(path);
   if(!existing.data){const {error}=await storage.upload(path,new Blob([JSON.stringify(review)],{type:"application/json"}),{contentType:"application/json",upsert:false});if(error)throw Error(error.message);}
   const checked=await storage.download(path);
   if(checked.error||!checked.data||await digest(new Uint8Array(await checked.data.arrayBuffer()))!==hash)throw Error("Review read-back verification failed.");
   const {error:progressError}=await storage.upload(base+"review-progress.json",new Blob([JSON.stringify(review)],{type:"application/json"}),{contentType:"application/json",upsert:true});
   if(progressError)throw Error("Review snapshot saved, but progress pointer could not be updated: "+progressError.message);
   const current=await storage.download(base+"review-progress.json");
   if(current.error||!current.data||await digest(new Uint8Array(await current.data.arrayBuffer()))!==hash)throw Error("Review progress verification failed.");
   setSaved(true);setStatus(review.status==="owner-reviewed-not-published"?"Complete private owner review saved and verified. Nothing published.":"Partial review saved and verified. Reopen the same ZIP to resume.");
  }catch(e){setStatus(e instanceof Error?e.message:"Unable to save review.");}
  finally{setBusy(false);}
 };
 const archiveImages=async()=>{
  if(!file||busy||!saved||!stagedHash||!plan||plan.some(p=>p.issues.length)||plan.some(p=>p.items.some(q=>approved[p.key+"/Q"+q.number]!==true)))return;
  setBusy(true);setStatus("Verifying saved owner review and staged images…");
  try{
   const archived=await archiveApprovedPilotAssets(file,setStatus);
   setArchived(true);
   setStatus(archived.count+" destination images verified for "+archived.papers+" papers. No questions published.");
  }catch(e){setStatus(e instanceof Error?e.message:"Private image transfer failed.");}
  finally{setBusy(false);}
 };
 const publish=async()=>{
  if(!file||!result||busy||!saved||!archived||published||!canPublish)return;
  const label=result.profile==="statistics-2024-1h"?"June 2024 Edexcel Statistics Higher Paper 1":"all four approved June 2025 papers";
  if(!window.confirm(`Publish ${label} (${result.groups} groups, ${result.parts} parts, ${result.marks} marks) to the private question bank?`))return;
  setBusy(true);setStatus("Checking the saved owner review and all archived images…");
  try{const receipt=await publishApprovedPilot(file,setStatus);setPublished(true);setStatus(`Published ${receipt.paperIds.length} papers with ${receipt.images} verified images and ${receipt.marks} marks.`);onPublished?.();}
  catch(e){setStatus(e instanceof Error?e.message:"Publication failed. No papers were confirmed.");}
  finally{setBusy(false);}
 };
 const p=result?.manifest.papers[paper];
 const q=p?.questions[question];
 const currentPlan=plan?.[paper];
 const approvalKey=currentPlan&&q?currentPlan.key+"/Q"+q.number:"";
 const approvedCount=plan?.reduce((n,p)=>n+p.items.filter(q=>approved[p.key+"/Q"+q.number]).length,0)??0;
 const issueCount=plan?.reduce((n,p)=>n+p.issues.length,0)??0;
 const approval=plan?qualificationReviewApproval(plan):null;
 const questionBytes=q&&result?.assets.get(q.question_asset.path);
 const markBytes=q&&result?.assets.get(q.mark_asset.path);
 const auditedBundle=stagedHash===PILOT_2025_ARCHIVE&&result?.assets.size===132&&result.groups===66&&result.parts===134&&result.marks===320&&issueCount===0;
 const isJune2024=result?.profile==="statistics-2024-1h";
 const reviewOnly=result?.profile==="statistics-2024-2h-review"||result?.profile==="batch-review";
 const canPublish=Boolean(PILOT_PUBLICATION_ENABLED&&result&&approvedCount===result.groups&&issueCount===0&&(isJune2024||auditedBundle));
 return <section style={{marginTop:24,borderTop:"1px solid var(--border, #ddd)",paddingTop:16}}>
  <h3>Review qualification pilot ZIP</h3>
  <p className="hint">Validate a supported qualification archive locally, then stage it privately for owner review. Publication has a separate release gate.</p>
  <label>Pilot archive <input type="file" accept=".zip,application/zip" disabled={busy} onChange={e=>{setFile(e.target.files?.[0]||null);setResult(null);setPlan(null);setApproved({});setStagedHash("");setSaved(false);setArchived(false);setPublished(false);setStatus("");}}/></label>
  <button className="secondary" disabled={!file||busy} onClick={()=>void inspect()}>{busy?"Validating…":"Validate pilot ZIP"}</button>
  {status&&<p role="status">{status}</p>}
  {result&&p&&q&&<div>
   <p><strong>{result.manifest.papers.length} papers · {result.groups} question groups · {result.parts} mapped parts · {result.marks} marks</strong></p>
   <div className="library-toolbar" style={{flexWrap:"wrap"}}>
    <label>Paper <select value={paper} onChange={e=>{setPaper(Number(e.target.value));setQuestion(0);}}>{result.manifest.papers.map((item,i)=><option key={item.specification_code+item.paper_code} value={i}>{item.qualification} — {item.paper_code}</option>)}</select></label>
    <label>Question <select value={question} onChange={e=>setQuestion(Number(e.target.value))}>{p.questions.map((item,i)=><option key={item.number} value={i}>Q{item.number} ({item.marks} marks)</option>)}</select></label>
   </div>
   <p className="hint">Requires final visual review. Dependent question parts remain grouped.</p>
   <fieldset disabled={busy} style={{marginBottom:16}}><legend>Private owner staging</legend><p className="hint">Uses your current admin session. No additional login is needed. Resources remain unpublished.</p><button type="button" className="secondary" disabled={busy} onClick={()=>void stage()}>Stage privately for review</button></fieldset>
   <div style={{display:"flex",flexWrap:"wrap",gap:16}}>
   {questionBytes&&<ImagePreview bytes={questionBytes} label="Question image"/>}
   {markBytes&&<ImagePreview bytes={markBytes} label="Mark scheme image"/>}
   </div>
   {plan&&approval&&<section style={{marginTop:16}}><h4>Owner visual review</h4><p>{approvedCount} of {result.groups} complete question groups approved. {issueCount} mapping issues.</p>{approval.exceptions.length>0&&<ul>{approval.exceptions.map(e=><li key={e.paper+e.question}>{e.paper} Q{e.question}: {e.issues.join("; ")}</li>)}</ul>}<label><input type="checkbox" disabled={busy||!approvalKey||!questionBytes||!markBytes} checked={approved[approvalKey]===true} onChange={e=>{const checked=e.target.checked;setSaved(false);setApproved(prev=>({...prev,[approvalKey]:checked}));}}/> I have checked this complete question, its mark scheme and mapped parts against the source. Keep all parts together.</label>{auditedBundle&&<div><p className="hint">The corrected bundle has passed source-PDF comparisons, image hash and dimension checks, and mark and mapping checks. You can approve the audited groups together using your existing owner session.</p><button type="button" className="secondary" disabled={busy||approvedCount===result.groups} onClick={()=>{if(!window.confirm("Approve all 66 complete question groups and their mapped parts in the corrected June 2025 bundle based on the completed QA evidence?"))return;setSaved(false);setApproved(Object.fromEntries(plan.flatMap(p=>p.items.map(item=>[p.key+"/Q"+item.number,true]))));}}>Approve all 66 audited groups</button></div>}{!auditedBundle&&<div><p className="hint">Only mapping exceptions are detected automatically. Confirm the source image and scheme QA evidence before approving the remaining groups together.</p><button type="button" className="secondary" disabled={busy||!stagedHash||approval.cleanKeys.every(key=>approved[key]===true)} onClick={()=>{if(!window.confirm(`I have checked the source images, schemes, marks and mappings for ${approval.cleanKeys.length} groups without mapping exceptions. Approve these complete groups together? Flagged questions remain unapproved.`))return;setSaved(false);setApproved(prev=>({...prev,...Object.fromEntries(approval.cleanKeys.map(key=>[key,true]))}));}}>Approve groups without mapping exceptions</button></div>}<div><button type="button" className="secondary" disabled={busy||saved||!stagedHash} onClick={()=>void saveReview()}>{approvedCount===result.groups&&issueCount===0?"Save complete owner review":"Save review progress"}</button></div><div><button type="button" className="secondary" disabled={reviewOnly||busy||!saved||!stagedHash||issueCount>0||approvedCount!==result.groups} onClick={()=>void archiveImages()}>{reviewOnly?"Image archiving unavailable pending batch release":"Prepare approved images for publication"}</button></div><p className="hint">This copies and verifies approved images in private storage only. It does not insert questions into the bank.</p><p className="hint">No automatic approval or publication. Review is tied to the staged archive and image hashes. Reopen the same ZIP to restore saved progress. Unsaved edits are lost on refresh.</p></section>}
   {reviewOnly?<p className="hint">Batch publication and image archiving remain disabled until the authenticated security rehearsal and release checks pass.</p>:PILOT_PUBLICATION_ENABLED&&<div><button type="button" className="primary" disabled={busy||!saved||!archived||published||!canPublish} onClick={()=>void publish()}>{published?"Publication complete":isJune2024?"Publish approved June 2024 Statistics 1H":"Publish four approved pilot papers"}</button><p className="hint">Publication is one database transaction. A failed paper leaves no questions published.</p></div>}
   <table><thead><tr><th>Part</th><th>Topic</th><th>Skill</th><th>Marks</th></tr></thead><tbody>{q.parts.map(part=><tr key={part.source_id}><td>{part.question_number}</td><td>{part.requires_topic_review?`${part.topic||"Unclassified"} — review required`:part.topic}</td><td>{part.skill}</td><td>{part.marks}</td></tr>)}</tbody></table>
  </div>}
 </section>;
}
