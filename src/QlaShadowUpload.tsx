import {useRef,useState} from "react";
import type {BankQuestion} from "./questionData";
import {readQlaWorkbook,weakQlaIds,type QlaAnalysis} from "./qlaImport";
import {buildAssessmentGroups} from "./assessmentGroups";
import TargetedShadowBuilder from "./TargetedShadowBuilder";
import type {TargetedShadowInfo} from "./smartShadowMatching";

export default function QlaShadowUpload({questions,loading,onGenerate}:{questions:BankQuestion[];loading:boolean;onGenerate:(result:{ids:string[];info:TargetedShadowInfo;totalMarks:number},source:{ids:string[];title:string;tier:"Higher"|"Foundation"})=>void}){
 const [analysis,setAnalysis]=useState<QlaAnalysis|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[threshold,setThreshold]=useState(50),[overrides,setOverrides]=useState<Record<string,boolean>>({}),[review,setReview]=useState(false),[ack,setAck]=useState(false);
 const request=useRef(0);
 async function upload(file:File){
  const token=++request.current;setBusy(true);setAnalysis(null);setReview(false);setError("");setOverrides({});
  try{if(!/\.xlsx$/i.test(file.name))throw Error("Choose an .xlsx workbook.");const result=await readQlaWorkbook(await file.arrayBuffer(),questions);if(token===request.current)setAnalysis(result)}catch(e){if(token===request.current)setError(e instanceof Error?e.message:"Unable to read workbook.")}finally{if(token===request.current)setBusy(false)}
 }
 const ids=analysis?.columns.map(c=>c.id)||[],weak=new Set(analysis?weakQlaIds(analysis,threshold):[]),selected=analysis?.columns.filter(c=>overrides[c.id]??weak.has(c.id)).map(c=>c.id)||[];
 const groups=buildAssessmentGroups(questions,ids),selectedKeys=groups.filter(g=>g.parts.some(p=>selected.includes(p.id))).map(g=>g.key);
 const complete=groups.flatMap(g=>g.parts.map(p=>p.id)).every(id=>ids.includes(id));
 return <div className="qla-upload"><h3>Upload completed QLA</h3><p>Use a recent MathsQuestionBank Excel export with its QLA import reference sheet. Replace names with anonymous identifiers before choosing the file.</p>
 <label><input type="checkbox" checked={ack} onChange={e=>{setAck(e.target.checked);if(!e.target.checked){request.current++;setAnalysis(null);setBusy(false);setReview(false);setError("")}}}/> I have anonymised the student identifiers.</label>
 <label className="qla-file">Choose completed QLA (.xlsx)<input type="file" accept=".xlsx" disabled={!ack||loading||busy||!questions.length} onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void upload(file)}}/></label>
 <p className="hint">Marks are processed locally; no student names or individual marks are retained or sent to the server. Older workbooks need a fresh export and copied marks.</p>
 {busy&&<p role="status">Reading workbook…</p>}{error&&<p role="alert">{error}</p>}
 {analysis&&<div className="qla-analysis"><h3>{analysis.title}</h3><p>{analysis.students} student rows · {analysis.columns.length} question parts · {analysis.tier}</p>
 {!!analysis.invalid.length&&<p role="alert">Invalid marks in {analysis.invalid.slice(0,20).join(", ")}{analysis.invalid.length>20?" and more":""}. Correct these in Excel and upload again.</p>}
 {!!analysis.missing&&<p className="hint">{analysis.missing} blank marks excluded from averages; enter 0 for an awarded zero.</p>}
 {!analysis.students&&<p role="alert">No completed student rows found.</p>}
 {!complete&&<p role="alert">Some multipart questions are incomplete in this workbook. Export the complete original assessment again.</p>}
 <label>Target averages below {threshold}% <input type="range" min="0" max="100" step="5" value={threshold} onChange={e=>{setThreshold(Number(e.target.value));setOverrides({});setReview(false)}}/></label>
 <div className="qla-results-scroll"><table><thead><tr><th>Include</th><th>Question / skill</th><th>Average</th><th>Marks entered</th></tr></thead><tbody>{analysis.columns.map(c=><tr key={c.id}><td><input type="checkbox" aria-label={"Include "+c.heading} checked={overrides[c.id]??weak.has(c.id)} onChange={e=>{setOverrides(prev=>({...prev,[c.id]:e.target.checked}));setReview(false)}}/></td><td>{c.heading}</td><td>{c.average===null?"No data":c.average.toFixed(1)+"%"}</td><td>{c.answered}/{analysis.students}</td></tr>)}</tbody></table></div>
 <p>{selected.length} parts selected; {selectedKeys.length} complete questions to target. Multipart questions stay together.</p>
 <button className="primary" disabled={loading||!complete||!!analysis.invalid.length||!analysis.students||!selectedKeys.length} onClick={()=>setReview(true)}>Review shadow replacements</button>
 {review&&<TargetedShadowBuilder key={selectedKeys.join("|")} questions={questions} ids={ids} title={analysis.title} initialTargetedKeys={selectedKeys} onClose={()=>setReview(false)} onGenerate={result=>onGenerate(result,{ids,title:analysis.title,tier:analysis.tier})}/>}
 </div>}
 </div>
}
