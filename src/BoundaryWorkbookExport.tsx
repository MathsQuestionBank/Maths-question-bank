import {useState} from "react";
import type {AssessmentGroup} from "./assessmentGroups";
import type {BankQuestion} from "./questionData";
import type {BoundaryTier} from "./gradeBoundaryEstimates";
import {downloadGradeBoundaryWorkbook} from "./gradeBoundaryWorkbook";
export function BoundaryWorkbookExport({groups,allQuestions,paperTier,title}:{groups:readonly AssessmentGroup[];allQuestions:readonly BankQuestion[];paperTier:string;title:string}){
 const [choice,setChoice]=useState<BoundaryTier|"">("");
 const [qla,setQla]=useState(false);
 const [classSize,setClassSize]=useState("30");
 const size=Number(classSize),validSize=Number.isInteger(size)&&size>=1&&size<=300;
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const tiers=new Set(groups.flatMap(g=>g.parts.map(p=>p.tier)));
 const fixed=paperTier==="Higher"||paperTier==="Foundation"?paperTier:undefined;
 const tier=fixed||choice||(tiers.size===1?[...tiers][0]:undefined);
 return <details className="boundary-export-options"><summary>Excel spreadsheet export</summary>
 {!fixed&&<label>Spreadsheet target tier<select value={tier||""} onChange={e=>setChoice(e.target.value as BoundaryTier|"")}><option value="">Choose tier</option><option>Foundation</option><option>Higher</option></select></label>}
 <label className="check"><input type="checkbox" checked={qla} onChange={e=>setQla(e.target.checked)}/> Include class QLA template</label>
 {qla&&<label>Number of students<input type="number" min="1" max="300" step="1" value={classSize} onChange={e=>setClassSize(e.target.value)} aria-invalid={!validSize}/>{!validSize&&<span className="hint">Enter a whole number from 1 to 300.</span>}</label>}
 <button type="button" className="secondary full" disabled={!groups.length||!tier||busy||(qla&&!validSize)} onClick={async()=>{if(!tier)return;setBusy(true);setError("");try{await downloadGradeBoundaryWorkbook(groups,allQuestions,tier,title,qla,size);}catch(e){setError(e instanceof Error?e.message:"Could not export spreadsheet");}finally{setBusy(false);}}}>{busy?"Preparing Excel…":"Download grade boundaries (.xlsx)"}</button>
 {error&&<p role="alert">{error}</p>}
 <p className="hint">Includes historical raw marks, formulas and editable teacher overrides. Missing or unverified data remains blank.</p>
 </details>;
}
