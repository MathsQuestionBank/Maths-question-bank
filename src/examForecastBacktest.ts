import {forecastSkills,forecastModels,seriesOrder,type ForecastTarget,type ForecastModel} from "./examForecast";
import type {ExamPaper,ExamQuestion} from "./examFrequency";
export function evaluateForecast(papers:ExamPaper[],questions:ExamQuestion[],target:ForecastTarget,model:ForecastModel,k:number){
 if(!Number.isInteger(k)||k<1)throw new Error("Invalid top-k");
 const forecast=forecastSkills(papers,questions,target,model);
 const ids=papers.filter(p=>p.exam_board==="Edexcel"&&p.qualification==="GCSE Mathematics"&&p.tier===target.tier&&seriesOrder(p.series)===seriesOrder(target.series)&&p.paper_code.toUpperCase()===String(target.paper)+(target.tier==="Foundation"?"F":"H")).map(p=>p.id);
 if(ids.length!==1)return null;
 const rows=[...new Map(questions.filter(q=>q.paper_id===ids[0]&&q.shadow_paper_id==null&&q.shadow_of_question_id==null).map(q=>[q.id,q])).values()];
 if(!rows.length||rows.reduce((s,q)=>s+q.marks,0)!==80)return null;
 const keys=(q:ExamQuestion)=>(q.skillMemberships??(q.skill.trim()?[{key:q.skill.trim().toLowerCase(),label:q.skill.trim()}]:[])).map(m=>m.key);
 const actual=new Set(rows.flatMap(keys));
 const predicted=forecast.rankings.slice(0,k).map(r=>r.key);
 const selected=new Set(predicted);
 const hits=predicted.filter(key=>actual.has(key)).length;
 return {target,model,k,trainingPapers:forecast.trainingPapers,hits,predictedCount:predicted.length,actualCount:actual.size,precision:predicted.length?hits/predicted.length:0,recall:actual.size?hits/actual.size:0,markCoverage:rows.filter(q=>keys(q).some(key=>selected.has(key))).reduce((s,q)=>s+q.marks,0)/80,missed:[...actual].filter(key=>!selected.has(key)).sort()};
}
export function backtestForecasts(papers:ExamPaper[],questions:ExamQuestion[],targets:ForecastTarget[],k:number){
 return forecastModels.map(model=>({model,results:targets.map(target=>evaluateForecast(papers,questions,target,model,k)).filter((r):r is NonNullable<typeof r>=>r!==null&&r.trainingPapers>0)}));
}
