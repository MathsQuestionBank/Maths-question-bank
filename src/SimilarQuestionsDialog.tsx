import {useEffect,useMemo,useRef,useState} from "react";
import type {BankQuestion} from "./questionData";
import {createSmartShadowMatcher,type ShadowDifficulty} from "./smartShadowMatching";
import {CompactQuestionFacts,QuestionAlternatives,QuestionPreview,QuestionSkills} from "./QuestionComparisons";
import {formatAssessmentSource} from "./assessmentNumbering";
import {studentGrades} from "./gradeBands";
import {weightedGradePerformance} from "./teacherQuestionStats";

type ComparisonMode=ShadowDifficulty|"shadow";
const practiceLabels:Record<ComparisonMode,string>={same:"Similar difficulty",shadow:"Shadow question — Coming soon",easier:"More accessible",harder:"More difficult"};

/** A single indexed matcher lives for the open original question. Changing
 * controls, browsing batches and adding to the basket never rebuild it. */
export default function SimilarQuestionsDialog({questions,originalId,initialStudentGrade=null,includedIds,basketCount,basketMarks,loading,onAdd,onClose}:{
 questions:BankQuestion[];originalId:string;initialStudentGrade?:number|null;includedIds:ReadonlySet<string>;basketCount:number;basketMarks:number;loading:boolean;onAdd:(id:string)=>void;onClose:()=>void;
}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [studentGrade,setStudentGrade]=useState<number|null>(initialStudentGrade),[practice,setPractice]=useState<ComparisonMode>("same"),[visibleCount,setVisibleCount]=useState(3),[notice,setNotice]=useState("");
 const matcher=useMemo(()=>createSmartShadowMatcher(questions,[originalId]),[questions,originalId]);
 const original=matcher.originals[0];
 const result=useMemo(()=>matcher.browse(original?.key||"",practice==="shadow"?"same":practice,studentGrade,0,visibleCount),[matcher,original?.key,practice,studentGrade,visibleCount]);
 useEffect(()=>{
  const opener=document.activeElement as HTMLElement|null,node=dialog.current!,overflow=document.body.style.overflow;
  node.showModal();document.body.style.overflow="hidden";
  return ()=>{node.close();document.body.style.overflow=overflow;opener?.focus({preventScroll:true})};
 },[]);
 const reset=()=>{setVisibleCount(3);setNotice("")};
 const percent=original&&studentGrade!==null?weightedGradePerformance(original.parts,studentGrade):null;
 return <dialog ref={dialog} className="similar-dialog print-hide" aria-labelledby="similar-title" onCancel={e=>{if(e.target===dialog.current){e.preventDefault();onClose()}}} onClick={e=>{if(e.target===dialog.current){const rect=dialog.current.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)onClose()}}}>
  <div className="targeted-heading"><h2 id="similar-title">Find Similar Questions</h2><button type="button" className="secondary small" autoFocus onClick={onClose}>Close similar questions</button></div>
  {original?<>
   <div className="targeted-controls similar-controls"><label>Target student grade<select aria-label="Similar questions target student grade" value={studentGrade??""} onChange={e=>{setStudentGrade(e.target.value?Number(e.target.value):null);reset()}}><option value="">Choose final GCSE student grade</option>{studentGrades.map(grade=><option key={grade} value={grade}>Grade {grade}</option>)}</select></label>
    <label>Practice level<select value={practice} onChange={e=>{setPractice(e.target.value as ComparisonMode);reset()}}>{Object.entries(practiceLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
   </div>
   <div className="similar-comparison-layout">
   <section className="similar-original" aria-label="Original complete question" tabIndex={0}><h3>Original</h3><p className="targeted-source">{formatAssessmentSource(original,questions)}</p>
    <CompactQuestionFacts group={original}/>
    <QuestionPreview group={original} initialOpen={true} deferUntilOpen summaryLabel="Preview original question and mark scheme"/>
    <details className="similar-metadata"><summary>Original question details</summary>
     <p><QuestionSkills group={original}/></p>
     <p>{original.parts.every(p=>p.sourceTier===original.parts[0].sourceTier)?original.parts[0].sourceTier||"Tier unavailable":"Mixed tier metadata"} · {original.parts.every(p=>p.sourceCalculator===original.parts[0].sourceCalculator)&&typeof original.parts[0].sourceCalculator==="boolean"?(original.parts[0].sourceCalculator?"Calculator":"Non-calculator"):"Calculator requirement unavailable"}</p>
     {studentGrade!==null&&<p>Final Grade {studentGrade} students: {percent===null?"No complete historical performance data":`${percent}% average available marks`}</p>}
    </details>
   </section>
   <div className="similar-alternatives-pane">
   {practice==="shadow"?<section className="similar-shadow-coming-soon" aria-label="Shadow questions coming soon"><h3>Shadow questions — Coming soon</h3><p role="status">Official shadow papers are currently being added to MathsQuestionBank. More shadow questions will be available soon.</p><button type="button" className="secondary small" onClick={()=>{setPractice("same");reset()}}>Browse similar difficulty instead</button></section>:<>
   {(!result.suggestions.length&&(loading||questions.some(q=>q.questionPath&&!q.questionUrl||q.markSchemePath&&!q.markSchemeUrl)))&&<p className="hint" role="status">Some private image links are loading or unavailable. Only questions with complete question and mark scheme links are suggested; results update as links become available.</p>}
   <div className="similar-results" aria-label="Similar question suggestions">
    {!result.suggestions.length&&<p className="targeted-no-match">{studentGrade===null?"": "No suitable match. "}{result.reason}</p>}
    <QuestionAlternatives key={`${studentGrade}-${practice}`} original={original} suggestions={result.suggestions} questions={questions} targetStudentGrade={studentGrade} deferInactivePreviews previewFirst renderAction={suggestion=>{
     const added=matcher.isSelected(suggestion.group.key,includedIds);
     return <button type="button" className={added?"added small":"primary small"} disabled={added} onClick={()=>{onAdd(suggestion.group.question.id);setNotice(`${suggestion.group.label} added to worksheet.`)}}>{added?"✓ Added to worksheet":"+ Add to worksheet"}</button>;
    }}/>
    {result.hasMore&&<button type="button" className="secondary similar-more" onClick={()=>setVisibleCount(count=>Math.min(result.available,count+3))}>Show more similar questions</button>}
   </div>
   </>}
   </div>
  </div></>:<p role="status">The original question is no longer available. Close this comparison and refresh the Question Bank.</p>}
  <footer className="similar-basket-strip"><div role="status"><strong>Worksheet basket: {basketCount} {basketCount===1?"question":"questions"} · {basketMarks} marks</strong>{notice&&<small>{notice}</small>}</div><button type="button" className="secondary small" onClick={onClose}>Return to Question Bank</button></footer>
 </dialog>;
}
