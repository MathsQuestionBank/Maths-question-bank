import {useState} from "react";
import {performanceGrades} from "./gradeBands";
import {performanceAtGrade,formatHistoricalGradePercent,weightedGradePerformance} from "./teacherQuestionStats";
import type {BankQuestion} from "./questionData";

type Part = Pick<BankQuestion,"marks"|"gradePerformance"|"questionNumber"|"sourceId">;

function partName(part:Part,index:number):string {
 const raw=part.questionNumber || part.sourceId?.match(/Q\d+[a-z]*/i)?.[0];
 return raw || `Part ${index+1}`;
}

export default function TeacherGradePerformance({parts,tier,selectedGrade,className=""}:{parts:readonly Part[];tier:string;selectedGrade:string;className?:string}){
 const [mobileCollapsed,setMobileCollapsed]=useState(false);
 const isQuestion=className==="teacher-stats-question";
 const grades=selectedGrade==="All grades"?performanceGrades(parts,tier):[Number(selectedGrade)];
 return <div className={`builder-question-performance ${className}`.trim()} aria-label="Historic grade performance for this question" data-mobile-collapsed={isQuestion&&mobileCollapsed}>
  <strong>Historic performance — average % of available marks</strong>
  {isQuestion&&<button type="button" className="text-button teacher-grade-toggle print-hide" aria-expanded={!mobileCollapsed} onClick={()=>setMobileCollapsed(value=>!value)}>{mobileCollapsed?"Show grade performance":"Hide grade performance"}</button>}
  <div className="teacher-grade-rows">
   {grades.map(grade=>{
    const combined=weightedGradePerformance(parts,grade);
    return <div className="teacher-grade-row" key={grade}>
     <strong>Grade {grade}</strong>
     <div className="builder-performance-values">
      {parts.length>1?parts.map((part,i)=>{
       const pct=performanceAtGrade(part,grade);
       return <span key={part.sourceId||part.questionNumber||i}>{partName(part,i)}: {formatHistoricalGradePercent(pct,"No data")}</span>;
      }):null}
      <span className={parts.length>1?"combined-performance":""}>{parts.length>1?"Combined: ":""}{formatHistoricalGradePercent(combined,"No data")}</span>
     </div>
     {isQuestion&&combined!==null&&Number.isFinite(combined)&&<div className="teacher-grade-bar" aria-hidden="true"><span style={{width:`${Math.max(0,Math.min(100,combined))}%`}}/></div>}
    </div>;
   })}
  </div>
  <small>Grades refer to students’ final GCSE results, not question grades. Values are average marks, not the share answering fully correctly.{parts.length>1&&<> Combined is mark-weighted and only shown when every part has data. Missing values never conceal available part results.</>}</small>
 </div>;
}
