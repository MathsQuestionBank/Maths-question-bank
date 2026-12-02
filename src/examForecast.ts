import type {ExamPaper,ExamQuestion} from "./examFrequency";
export const forecastModels=["baseline","recent","seasonal","paper-specific","combined"] as const;
export type ForecastModel=typeof forecastModels[number];
export type ForecastTarget={series:string;tier:"Foundation"|"Higher";paper:1|2|3};
export function seriesOrder(series:string):number|null{
 const m=/^(June|November)\s+(20\d{2})$/i.exec(series.trim());
 return m?Number(m[2])*12+(m[1].toLowerCase()==="june"?5:10):null;
}
function eligible(p:ExamPaper,target:ForecastTarget){
 return p.exam_board==="Edexcel"&&p.qualification==="GCSE Mathematics"&&p.tier===target.tier&&new RegExp("^[123]"+(target.tier==="Foundation"?"F":"H")+"$","i").test(p.paper_code);
}
export function forecastSkills(papers:ExamPaper[],questions:ExamQuestion[],target:ForecastTarget,model:ForecastModel){
 const cutoff=seriesOrder(target.series);
 if(cutoff===null)throw new Error("Unknown forecast series");
 const history=new Map(papers.filter(p=>{const date=seriesOrder(p.series);return eligible(p,target)&&date!==null&&date<cutoff&&(target.paper===1?p.paper_code.startsWith("1"):!p.paper_code.startsWith("1"));}).map(p=>[p.id,p]));
 const skills=new Map<string,{label:string;papers:Set<string>}>();
 const represented=new Set<string>();
 for(const q of questions){
  if(!history.has(q.paper_id)||q.shadow_paper_id!=null||q.shadow_of_question_id!=null)continue;
  represented.add(q.paper_id);
  for(const m of q.skillMemberships??(q.skill.trim()?[{key:q.skill.trim().toLowerCase(),label:q.skill.trim()}]:[])){
   const entry=skills.get(m.key)??{label:m.label,papers:new Set<string>()};
   entry.papers.add(q.paper_id);skills.set(m.key,entry);
  }
 }
 const weights=new Map<string,number>();
 for(const id of represented){
  const p=history.get(id)!;
  const recent=Math.pow(0.5,(cutoff-seriesOrder(p.series)!)/36);
  const seasonal=p.series.trim().split(/\s+/)[0].toLowerCase()===target.series.trim().split(/\s+/)[0].toLowerCase()?2:1;
  const specific=p.paper_code.startsWith(String(target.paper))?2:1;
  weights.set(id,model==="recent"?recent:model==="seasonal"?seasonal:model==="paper-specific"?specific:model==="combined"?recent*seasonal*specific:1);
 }
 const total=[...weights.values()].reduce((a,b)=>a+b,0);
 const rankings=[...skills].map(([key,s])=>({key,label:s.label,observedPapers:s.papers.size,score:[...s.papers].reduce((sum,id)=>sum+(weights.get(id)??0),0)/total})).sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key));
 return {target,model,trainingPapers:represented.size,trainingSeries:new Set([...represented].map(id=>history.get(id)!.series)).size,rankings};
}
