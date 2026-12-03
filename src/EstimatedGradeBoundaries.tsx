import {useState} from "react";
import {estimateGradeBoundaries,type BoundaryTier} from "./gradeBoundaryEstimates";
import type {AssessmentGroup} from "./assessmentGroups";
import type {BankQuestion} from "./questionData";

export function EstimatedGradeBoundaries({groups,allQuestions,paperTier}:{groups:readonly AssessmentGroup[];allQuestions:readonly BankQuestion[];paperTier:string}){
 const [open,setOpen]=useState(false);
 const [choice,setChoice]=useState<BoundaryTier|"">("");
 const parts=groups.flatMap(g=>g.parts);
 const tiers=new Set(parts.map(q=>q.tier));
 const fixed=paperTier==="Higher"||paperTier==="Foundation"?paperTier:undefined;
 const inferred=tiers.size===1?parts[0]?.tier:undefined;
 const tier=fixed||choice||inferred;
 const result=open&&tier&&parts.length?estimateGradeBoundaries(parts,tier,allQuestions):null;
 const unique=[...new Map(parts.map(q=>[q.id,q])).values()];
 const total=unique.reduce((sum,q)=>sum+q.marks,0);
 const fmt=(n:number|null)=>n===null?"—":n.toLocaleString("en-GB",{maximumFractionDigits:4});
 return <section className="panel print-hide estimated-boundaries">
  <details open={open} onToggle={e=>setOpen(e.currentTarget.open)}>
   <summary>Estimated grade boundaries</summary>
   <p className="hint">Indicative estimates from historical average raw marks by final GCSE grade, not official exam board boundaries.</p>
   <label>Target assessment tier<select value={tier||""} disabled={!!fixed} onChange={e=>setChoice(e.target.value as BoundaryTier|"")}><option value="">Choose a tier</option><option value="Foundation">Foundation</option><option value="Higher">Higher</option></select></label>
   {!parts.length?<p>Add questions to calculate estimated grade boundaries.</p>:!tier?<p>Choose a target tier for this mixed assessment.</p>:result&&<>
    <p className="boundary-summary">{tier} tier · {result.totalMarks} marks · {result.rows.every(r=>!r.missing.length)?"Complete historical data":"Incomplete historical data"}</p><div className="boundary-table-scroll"><table className="boundary-table boundary-compact"><thead><tr><th scope="col">Grade</th>{result.rows.map(r=><th scope="col" key={r.grade}>{r.grade}</th>)}</tr></thead><tbody><tr><th scope="row">Marks</th>{result.rows.map(r=><td key={r.grade}>{r.grade==="U"?(result.rows[result.rows.length-2]?.minimumMark!=null&&result.rows[result.rows.length-2]!.minimumMark!>0?`0–${result.rows[result.rows.length-2]!.minimumMark!-1}`:"—"):r.minimumMark??"—"}</td>)}</tr><tr><th scope="row">Percentage</th>{result.rows.map(r=><td key={r.grade}>{r.minimumMark===null||!total?"—":(100*r.minimumMark/total).toFixed(1)+"%"}</td>)}</tr></tbody></table></div><details><summary>View detailed calculations</summary>
    <div className="boundary-table-scroll"><table className="boundary-table"><thead><tr><th scope="col">Grade</th><th scope="col">Average marks</th><th scope="col">Midpoint</th><th scope="col">Minimum mark</th><th scope="col">Boundary %</th><th scope="col">Data coverage</th></tr></thead><tbody>
    {result.rows.map(row=>{const missing=new Set(row.missing);const covered=unique.filter(q=>!missing.has(q.id)).reduce((sum,q)=>sum+q.marks,0);return <tr key={row.grade}><th scope="row">{row.grade}</th><td>{fmt(row.total)}</td><td>{fmt(row.midpoint)}</td><td>{row.minimumMark===null?"—":row.minimumMark}</td><td>{row.minimumMark===null||!total?"—":(100*row.minimumMark/total).toFixed(1)+"%"}</td><td>{covered}/{total} marks</td></tr>})}
    </tbody></table></div></details>
    {result.warnings.map(w=><p role="status" key={w} className="hint">{w}</p>)}
    <p className="hint">Minimum marks round the unrounded midpoint up. U is not an awarded grade. Missing values are not treated as zero. Cross-tier substitutions remain unavailable until crossover links are verified.</p>
    <details><summary>Question-by-question calculation</summary><div className="boundary-table-scroll"><table className="boundary-table"><thead><tr><th scope="col">Question source</th><th scope="col">Marks</th>{result.rows.map(r=><th scope="col" key={r.grade}>{r.grade}</th>)}</tr></thead><tbody>{unique.map(q=>{
     const sourceId=result.sources.find(s=>s.id===q.id)?.sourceId;
     const source=sourceId===q.id?q:allQuestions.find(s=>s.id===sourceId);
     return <tr key={q.id}><th scope="row">{q.series} {q.paperCode} {q.questionNumber}{!sourceId?" (unavailable)":""}</th><td>{q.marks}</td>{result.rows.map(r=>{const v=source?.boundaryPerformance?.raw[r.grade];return <td key={r.grade}>{!r.missing.includes(q.id)&&typeof v==="number"?fmt(v):"—"}</td>})}</tr>
    })}</tbody></table></div></details>
   </>}
  </details>
 </section>;
}
