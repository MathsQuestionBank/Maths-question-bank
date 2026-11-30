import {useState,useEffect} from "react";
import {supabase} from "./supabase";
import {validateQualificationPilot} from "./qualificationPilotIntake";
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
 const [testEmail,setTestEmail]=useState("");
 const [testPassword,setTestPassword]=useState("");
 const stage=async()=>{
  if(!file||!result||busy)return;
  setBusy(true);setStatus("Connecting to MathsQuestionBank-Test…");
  try{const staged=await stageQualificationPilot(file,testEmail,testPassword,setStatus);setStatus(`${staged.count} images verified in private test storage. Manifest saved. Nothing published. Bundle: ${staged.hash}`);}
  catch(e){setStatus(e instanceof Error?e.message:"Test staging failed.");}
  finally{setTestPassword("");setBusy(false);}
 };
 const inspect=async()=>{
  if(!file||busy)return;
  setBusy(true);setResult(null);setStatus("");
  try{
   const {data:{user},error:authError}=await supabase.auth.getUser();
   const {data:owner,error:roleError}=await supabase.rpc("is_approved_owner");
   if(authError||!user||roleError||owner!==true)throw Error("An approved owner session is required.");
   const validated=await validateQualificationPilot(file);
   setPaper(0);setQuestion(0);setResult(validated);
   setStatus("Archive validated locally. No files uploaded or questions published. Visual review is still required.");
  }catch(e){setStatus(e instanceof Error?e.message:"Unable to validate the ZIP.");}
  finally{setBusy(false);}
 };
 const p=result?.manifest.papers[paper];
 const q=p?.questions[question];
 const questionBytes=q&&result?.assets.get(q.question_asset.path);
 const markBytes=q&&result?.assets.get(q.mark_asset.path);
 return <section style={{marginTop:24,borderTop:"1px solid var(--border, #ddd)",paddingTop:16}}>
  <h3>Review qualification pilot ZIP</h3>
  <p className="hint">June 2025 Statistics Higher and Level 2 Further Mathematics. Validate locally, then optionally stage into MathsQuestionBank-Test. Nothing is published.</p>
  <label>Pilot archive <input type="file" accept=".zip,application/zip" disabled={busy} onChange={e=>{setFile(e.target.files?.[0]||null);setResult(null);setStatus("");}}/></label>
  <button className="secondary" disabled={!file||busy} onClick={()=>void inspect()}>{busy?"Validating…":"Validate pilot ZIP"}</button>
  {status&&<p role="status">{status}</p>}
  {result&&p&&q&&<div>
   <p><strong>{result.manifest.papers.length} papers · {result.groups} question groups · {result.parts} mapped parts · {result.marks} marks</strong></p>
   <div className="library-toolbar" style={{flexWrap:"wrap"}}>
    <label>Paper <select value={paper} onChange={e=>{setPaper(Number(e.target.value));setQuestion(0);}}>{result.manifest.papers.map((item,i)=><option key={item.specification_code+item.paper_code} value={i}>{item.qualification} — {item.paper_code}</option>)}</select></label>
    <label>Question <select value={question} onChange={e=>setQuestion(Number(e.target.value))}>{p.questions.map((item,i)=><option key={item.number} value={i}>Q{item.number} ({item.marks} marks)</option>)}</select></label>
   </div>
   <p className="hint">Requires final visual review. Dependent question parts remain grouped.</p>
   <fieldset disabled={busy} style={{marginBottom:16}}><legend>Private test staging only</legend><p className="hint">Use the approved owner login for MathsQuestionBank-Test, not your production account.</p><label>Test account email<input type="email" autoComplete="off" value={testEmail} onChange={e=>setTestEmail(e.target.value)}/></label><label>Test account password<input type="password" autoComplete="new-password" value={testPassword} onChange={e=>setTestPassword(e.target.value)}/></label><button type="button" className="secondary" disabled={busy||!testEmail||!testPassword} onClick={()=>void stage()}>Stage privately in test project</button></fieldset>
   <div style={{display:"flex",flexWrap:"wrap",gap:16}}>
   {questionBytes&&<ImagePreview bytes={questionBytes} label="Question image"/>}
   {markBytes&&<ImagePreview bytes={markBytes} label="Mark scheme image"/>}
   </div>
   <table><thead><tr><th>Part</th><th>Topic</th><th>Skill</th><th>Marks</th></tr></thead><tbody>{q.parts.map(part=><tr key={part.source_id}><td>{part.question_number}</td><td>{part.requires_topic_review?`${part.topic||"Unclassified"} — review required`:part.topic}</td><td>{part.skill}</td><td>{part.marks}</td></tr>)}</tbody></table>
  </div>}
 </section>;
}
