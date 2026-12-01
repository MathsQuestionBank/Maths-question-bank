import {useState,useEffect} from "react";
import {supabase} from "./supabase";
import {digest,validateQualificationPilot} from "./qualificationPilotIntake";
import {pilotPublicationPlan} from "./qualificationPilotPublicationPlan";
import {stageQualificationPilot} from "./stageQualificationPilot";

type Result=Awaited<ReturnType<typeof validateQualificationPilot>>;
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
export default function QualificationPilotReview(){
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
 const stage=async()=>{
  if(!file||!result||busy)return;
  setBusy(true);setStatus("Checking your admin session…");
  try{const staged=await stageQualificationPilot(file,setStatus);setStagedHash(staged.hash);setStatus(`${staged.count} images verified in private intake storage. Manifest saved. Nothing published. Bundle: ${staged.hash}`);}
  catch(e){setStatus(e instanceof Error?e.message:"Private staging failed.");}
  finally{setBusy(false);}
 };
 const inspect=async()=>{
  if(!file||busy)return;
  setBusy(true);setResult(null);setPlan(null);setApproved({});setStagedHash("");setSaved(false);setStatus("");
  try{
   const {data:{user},error:authError}=await supabase.auth.getUser();
   const {data:owner,error:roleError}=await supabase.rpc("is_approved_owner");
   if(authError||!user||roleError||owner!==true)throw Error("An approved owner session is required.");
   const validated=await validateQualificationPilot(file);
   const proposed=pilotPublicationPlan(validated.manifest);
   setPaper(0);setQuestion(0);setResult(validated);setPlan(proposed);
   setStatus("Archive validated locally. No files uploaded or questions published. Visual review is still required.");
  }catch(e){setStatus(e instanceof Error?e.message:"Unable to validate the ZIP.");}
  finally{setBusy(false);}
 };
 const saveReview=async()=>{
  if(!file||!result||!plan||!stagedHash||busy)return;
  const entries=plan.flatMap(p=>p.items.map(q=>({key:p.key+"/Q"+q.number,question_sha256:q.question_asset.sha256,mark_sha256:q.mark_asset.sha256,approved:approved[p.key+"/Q"+q.number]===true})));
  if(plan.some(p=>p.issues.length)||entries.some(e=>!e.approved))return;
  setBusy(true);setSaved(false);
  try{
   const {data:{user},error:authError}=await supabase.auth.getUser();
   const {data:owner,error:roleError}=await supabase.rpc("is_approved_owner");
   if(authError||!user||roleError||owner!==true)throw Error("An approved owner session is required.");
   if(await digest(new Uint8Array(await file.arrayBuffer()))!==stagedHash)throw Error("The selected archive no longer matches the staged bundle.");
   const storage=supabase.storage.from("exam-materials-private");
   const base="qualification-pilot-intake/"+user.id+"/"+stagedHash+"/";
   const {data:manifest,error:readError}=await storage.download(base+"intake-manifest.json");
   if(readError||!manifest||await manifest.text()!==JSON.stringify(result.manifest))throw Error("The staged manifest does not match this review. Stage the archive again.");
   const review={version:1,status:"owner-reviewed-not-published",bundle_sha256:stagedHash,reviewed_by:user.id,entries,selection_policy:"whole-parent-only"};
   const bytes=new TextEncoder().encode(JSON.stringify(review));
   const hash=await digest(bytes);
   const path=base+"owner-review-"+hash+".json";
   const existing=await storage.download(path);
   if(!existing.data){const {error}=await storage.upload(path,new Blob([JSON.stringify(review)],{type:"application/json"}),{contentType:"application/json",upsert:false});if(error)throw Error(error.message);}
   const checked=await storage.download(path);
   if(checked.error||!checked.data||await digest(new Uint8Array(await checked.data.arrayBuffer()))!==hash)throw Error("Review read-back verification failed.");
   setSaved(true);setStatus("Private owner review saved and verified. Nothing published.");
  }catch(e){setStatus(e instanceof Error?e.message:"Unable to save review.");}
  finally{setBusy(false);}
 };
 const p=result?.manifest.papers[paper];
 const q=p?.questions[question];
 const currentPlan=plan?.[paper];
 const approvalKey=currentPlan&&q?currentPlan.key+"/Q"+q.number:"";
 const approvedCount=plan?.reduce((n,p)=>n+p.items.filter(q=>approved[p.key+"/Q"+q.number]).length,0)??0;
 const issueCount=plan?.reduce((n,p)=>n+p.issues.length,0)??0;
 const questionBytes=q&&result?.assets.get(q.question_asset.path);
 const markBytes=q&&result?.assets.get(q.mark_asset.path);
 return <section style={{marginTop:24,borderTop:"1px solid var(--border, #ddd)",paddingTop:16}}>
  <h3>Review qualification pilot ZIP</h3>
  <p className="hint">June 2025 Statistics Higher and Level 2 Further Mathematics. Validate locally, then stage privately using your existing admin account. Nothing is published.</p>
  <label>Pilot archive <input type="file" accept=".zip,application/zip" disabled={busy} onChange={e=>{setFile(e.target.files?.[0]||null);setResult(null);setPlan(null);setApproved({});setStagedHash("");setSaved(false);setStatus("");}}/></label>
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
   {plan&&<section style={{marginTop:16}}><h4>Owner visual review</h4><p>{approvedCount} of {result.groups} complete question groups approved. {issueCount} mapping issues.</p>{issueCount>0&&<ul>{plan.flatMap(p=>p.issues).map(issue=><li key={issue}>{issue}</li>)}</ul>}<label><input type="checkbox" disabled={busy||saved||!approvalKey||!questionBytes||!markBytes} checked={approved[approvalKey]===true} onChange={e=>setApproved(prev=>({...prev,[approvalKey]:e.target.checked}))}/> I have checked this complete question, its mark scheme and mapped parts against the source. Keep all parts together.</label><div><button type="button" className="secondary" disabled={busy||saved||!stagedHash||issueCount>0||approvedCount!==result.groups} onClick={()=>void saveReview()}>Save private owner review</button></div><p className="hint">No automatic approval or publication. Review is tied to the staged archive and image hashes. Changing the ZIP resets approvals. Unsaved approvals are lost on refresh.</p></section>}
   <table><thead><tr><th>Part</th><th>Topic</th><th>Skill</th><th>Marks</th></tr></thead><tbody>{q.parts.map(part=><tr key={part.source_id}><td>{part.question_number}</td><td>{part.requires_topic_review?`${part.topic||"Unclassified"} — review required`:part.topic}</td><td>{part.skill}</td><td>{part.marks}</td></tr>)}</tbody></table>
  </div>}
 </section>;
}
