import {useState} from "react";
import {supabase} from "./supabase";
import QualificationPilotReview from "./QualificationPilotReview";

const bucket="exam-materials-private";
const MAX_PDF=30*1024*1024;
const isPdf=async(file:File)=>{
 if(file.size<5||file.size>MAX_PDF||!file.name.toLowerCase().endsWith(".pdf"))return false;
 const header=new Uint8Array(await file.slice(0,5).arrayBuffer());
 return String.fromCharCode(...header)==="%PDF-";
};
const slug=(value:string)=>value.trim().replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,80);
export default function NewExamPaperImporter(){
 const [board,setBoard]=useState("Edexcel");
 const [qualification,setQualification]=useState("GCSE Mathematics");
 const [tier,setTier]=useState("Foundation");
 const [series,setSeries]=useState("November 2022");
 const [paper,setPaper]=useState("1");
 const [question,setQuestion]=useState<File|null>(null);
 const [markScheme,setMarkScheme]=useState<File|null>(null);
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState("");
 const [ready,setReady]=useState(false);
 const isFurther=qualification==="Level 2 Further Mathematics";
 const isStatistics=qualification==="GCSE Statistics";
 const code=paper.trim().toUpperCase()+(isFurther?"":tier==="Foundation"?"F":"H");
 const validSelection=(!isFurther||(board==="AQA"&&tier==="Untiered"))&&(!isStatistics||(board==="Edexcel"&&tier==="Higher"))&&(qualification==="GCSE Mathematics"?/^[123]$/:/^[12]$/).test(paper);
 const inspect=async()=>{
  setReady(false);setStatus("");
  if(!question||!markScheme||!(await isPdf(question))||!(await isPdf(markScheme))){setStatus("Select a valid question paper and mark scheme PDF, each no larger than 30 MB.");return}
  if(!/^(January|June|November|May|March|October|Summer|Autumn)\s+20\d{2}$/i.test(series.trim())){setStatus("Enter a recognised series and year, for example November 2022.");return}
  if(!validSelection){setStatus("Choose a valid board, tier and paper for this qualification.");return}
  setBusy(true);
  try{
   const {data:{user},error:authError}=await supabase.auth.getUser();
   const {data:approved,error:roleError}=await supabase.rpc("is_approved_owner");
   if(authError||!user||roleError||approved!==true)throw Error("An approved account is required.");
   const {data:found,error}=await supabase.from("exam_papers").select("id").eq("exam_board",board).eq("qualification",qualification).eq("tier",tier).eq("paper_code",code).ilike("series",series.trim()).limit(1);
   if(error)throw Error(error.message);
   if(found?.length)throw Error("This paper is already registered. Nothing was uploaded; review the existing paper rather than importing it twice.");
   setReady(true);
   setStatus("Checked: no registered paper matches. The PDFs can be archived for review. No questions will be published automatically.");
  }catch(e){setStatus(e instanceof Error?e.message:"Unable to check the paper.")}
  finally{setBusy(false)}
 };
 const archive=async()=>{
  if(!ready||!question||!markScheme||!validSelection)return;
  setBusy(true);setReady(false);
  const base=`new-paper-intake/${slug(board)}/${slug(qualification)}/${slug(series)}/${code}/`;
  const files:[string,File][]=[["question-paper.pdf",question],["mark-scheme.pdf",markScheme]];
  try{
   if(!await isPdf(question)||!await isPdf(markScheme))throw Error("PDF validation failed.");
   const {data:{user}}=await supabase.auth.getUser();
   const {data:approved,error:roleError}=await supabase.rpc("is_approved_owner");
   if(!user||roleError||approved!==true)throw Error("An approved owner session is required.");
   const {data:existing,error:lookupError}=await supabase.from("exam_papers").select("id").eq("exam_board",board).eq("qualification",qualification).eq("tier",tier).eq("paper_code",code).ilike("series",series.trim()).limit(1);
   if(lookupError)throw Error(lookupError.message);
   if(existing?.length)throw Error("A matching paper now exists. No files were overwritten.");
   const folder=`${base}${user.id}/`;
   for(const [name,file] of files){
    setStatus(`Uploading ${name} to private source storage…`);
    const {error}=await supabase.storage.from(bucket).upload(folder+name,file,{contentType:"application/pdf",upsert:false});
    if(error)throw Error(`Could not archive ${name}: ${error.message}. Any earlier uploaded source remains private and can be reviewed; nothing was published.`);
   }
   const manifest={board,qualification,tier,series:series.trim(),paper_code:code,uploaded_at:new Date().toISOString(),state:"awaiting-extraction-and-human-review",question_file:question.name,mark_scheme_file:markScheme.name};
   const {error}=await supabase.storage.from(bucket).upload(folder+"intake.json",new Blob([JSON.stringify(manifest,null,2)],{type:"application/json"}),{contentType:"application/json",upsert:false});
   if(error)throw Error("PDFs archived, but the intake manifest was not saved: "+error.message);
   setStatus("Source PDFs archived privately. No exam paper or questions have been added to the searchable bank. Extraction, crop review and Enhanced Skills Mapping are the next stage.");
  }catch(e){setStatus(e instanceof Error?e.message:"Upload failed.");}
  finally{setBusy(false)}
 };
 return <section className="panel" style={{padding:22}}>
 <h2>Import New Exam Paper</h2>
 <p className="hint">Stage a new paper and mark scheme in private storage. Check the details and files before uploading. Questions will only be available to teachers after separate extraction and review.</p>
 <div className="library-toolbar" style={{alignItems:"end",flexWrap:"wrap"}}>
 <label>Exam board<select aria-label="New paper exam board" value={board} disabled={busy||isFurther||isStatistics} onChange={e=>{setBoard(e.target.value);setReady(false)}}><option>Edexcel</option><option>AQA</option></select></label>
 <label>Qualification<select aria-label="New paper qualification" value={qualification} disabled={busy} onChange={e=>{const next=e.target.value;setQualification(next);setReady(false);setPaper("1");if(next==="Level 2 Further Mathematics"){setBoard("AQA");setTier("Untiered")}else{setBoard("Edexcel");setTier(next==="GCSE Statistics"?"Higher":"Foundation")}}}><option>GCSE Mathematics</option><option>Level 2 Further Mathematics</option><option>GCSE Statistics</option></select></label>
 <label>Tier<select aria-label="New paper tier" value={tier} disabled={busy||isFurther||isStatistics} onChange={e=>{setTier(e.target.value);setReady(false)}}>{isFurther?<option>Untiered</option>:<>{!isStatistics&&<option>Foundation</option>}<option>Higher</option></>}</select></label>
 <label>Series<input aria-label="New paper exam series" value={series} disabled={busy} onChange={e=>{setSeries(e.target.value);setReady(false)}}/></label>
 <label>Paper<select aria-label="New paper number" value={paper} disabled={busy} onChange={e=>{setPaper(e.target.value);setReady(false)}}>{(isFurther||isStatistics?["1","2"]:["1","2","3"]).map(x=><option key={x}>{x}</option>)}</select></label>
 </div>
 <p className="hint">Paper identifier: <strong>{code}</strong></p>
 <div className="library-toolbar" style={{flexWrap:"wrap"}}>
 <label>Question paper (PDF)<input aria-label="New question paper PDF" type="file" accept=".pdf,application/pdf" disabled={busy} onChange={e=>{setQuestion(e.target.files?.[0]||null);setReady(false)}}/></label>
 <label>Mark scheme (PDF)<input aria-label="New mark scheme PDF" type="file" accept=".pdf,application/pdf" disabled={busy} onChange={e=>{setMarkScheme(e.target.files?.[0]||null);setReady(false)}}/></label>
 </div>
 <div className="row" style={{display:"flex",gap:12,flexWrap:"wrap"}}>
 <button className="secondary" disabled={busy||!question||!markScheme} onClick={()=>void inspect()}>Check paper</button>
 <button className="primary" disabled={busy||!ready} onClick={()=>void archive()}>{busy?"Working…":"Archive PDFs for review"}</button>
 </div>
 {status&&<p role="status">{status}</p>}
 <QualificationPilotReview />
 </section>
}
