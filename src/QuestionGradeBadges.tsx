import type {BankQuestion} from "./questionData";
import {performanceGrades} from "./gradeBands";
import {formatHistoricalGradePercent,performanceAtGrade} from "./teacherQuestionStats";

type QuestionGradeBadgeData=Pick<BankQuestion,"tier"|"gradePerformance"|"shadowPaperId"|"shadowOfQuestionId"|"shadowPublicationState">;

/** Shadow questions have no observed historical grade performance of their own. */
export default function QuestionGradeBadges({question,targetGrade}:{question:QuestionGradeBadgeData;targetGrade:string}){
 if(question.shadowPaperId||question.shadowOfQuestionId||question.shadowPublicationState){
  return <p className="hint v62-shadow-performance">Shadow questions do not have historical grade performance data.</p>;
 }
 return <div className="v62-performance" aria-label="Historical average marks by final student grade">{performanceGrades([question],question.tier).map(n=><span key={n} className={Number(targetGrade)===n?"target":""}>G{n}: {formatHistoricalGradePercent(performanceAtGrade(question,n))}</span>)}</div>;
}
