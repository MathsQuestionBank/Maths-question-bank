import {normaliseTopic} from "./examFrequency";
import type {InsightSkill} from "./insightsSkills";
import type {BankQuestion} from "./questionData";

type Tier = "Foundation" | "Higher";
type PaperNumber = 1 | 2 | 3;
type Paper = {id:string; marks:number; topics:Set<string>; skills:Set<string>; valid:boolean};
type Series = {name:string; date:number; papers:Map<PaperNumber,Paper>};
export type TopicFrequency = {
 tier:Tier; appeared:number; percentage:number; series:readonly string[];
 appearedIn:readonly string[]; paperHits:readonly [number,number,number];
};

// Keep the independently held-out exam series out of the badge's initial
// reference window. This is a descriptive baseline, never a forecast.
const BASELINE_END = 202506;
const invalidTopic = new Set(["","unmapped","unclassified","unknown","unspecified"]);
function topicKey(topic:string){return normaliseTopic(topic);}
type SkillLabel=Pick<InsightSkill,"id"|"label"|"reviewReason">;
const broadTopics=new Set(["algebra","geometry and measures","number","probability","ratio and proportion","statistics"]);
const usableSkill=(skill:SkillLabel,q:BankQuestion)=>!skill.reviewReason&&!invalidTopic.has(topicKey(skill.label))&&
 !broadTopics.has(topicKey(skill.label))&&topicKey(skill.label)!==topicKey(q.topic);
function historicalSource(q:BankQuestion):{tier:Tier;paperNumber:PaperNumber;paperId:string}|undefined{
 if(q.examBoard!=="Edexcel"||q.qualification!=="GCSE Mathematics"||!q.paperId||
    q.originalContent||q.shadowPaperId||q.shadowOfQuestionId||q.shadowStatus||q.shadowPublicationState)return;
 const tier=q.sourceTier??q.tier;
 if(tier!=="Foundation"&&tier!=="Higher")return;
 const code=/^([123])([FH])$/i.exec(q.paperCode?.trim()??"");
 if(!code||code[2].toUpperCase()!==(tier==="Higher"?"H":"F"))return;
 return {tier,paperNumber:Number(code[1]) as PaperNumber,paperId:q.paperId};
}
function normaliseSeries(name:string){
 const match=/^(June|November)\s+(20\d{2})$/i.exec(name.trim());
 if(!match)return;
 const june=match[1].toLowerCase()==="june";
 const date=Number(match[2])*100+(june?6:11);
 if(date>BASELINE_END)return;
 return {name:`${june?"June":"November"} ${match[2]}`,date};
}

/** Index primary topics from the full unfiltered catalogue; incomplete or
 * ambiguous three-paper series cannot silently change the denominator. */
export function buildHistoricalTopicFrequency(questions:readonly BankQuestion[],skillsFor:(q:BankQuestion)=>readonly SkillLabel[]=()=>[]){
 const cohorts:Record<Tier,Map<number,Series>>={Foundation:new Map(),Higher:new Map()};
 const ids=new Set<string>();
 for(const q of questions){
  const source=historicalSource(q),series=normaliseSeries(q.series);
  if(!source||!series||ids.has(q.id))continue;
  ids.add(q.id);
  const cohort=cohorts[source.tier];
  const entry=cohort.get(series.date)??{...series,papers:new Map<PaperNumber,Paper>()};
  cohort.set(series.date,entry);
  const paper=entry.papers.get(source.paperNumber)??{id:source.paperId,marks:0,topics:new Set<string>(),skills:new Set<string>(),valid:true};
  entry.papers.set(source.paperNumber,paper);
  const topic=topicKey(q.topic);
  if(paper.id!==source.paperId||!Number.isInteger(q.marks)||q.marks<=0||invalidTopic.has(topic))paper.valid=false;
  paper.marks+=q.marks;
  paper.topics.add(topic);
  for(const skill of skillsFor(q))if(usableSkill(skill,q))paper.skills.add(skill.id);
 }
 const empty=():Record<Tier,Map<string,TopicFrequency>>=>({Foundation:new Map(),Higher:new Map()});
 const result={topics:empty(),skills:empty()};
 for(const tier of ["Foundation","Higher"] as const){
  const full=[...cohorts[tier].values()].filter(s=>s.papers.size===3&&new Set([...s.papers.values()].map(p=>p.id)).size===3&&
   [...s.papers.values()].every(p=>p.valid&&p.marks===80)).sort((a,b)=>a.date-b.date);
  const series=full.map(s=>s.name);
  for(const kind of ["topics","skills"] as const){
   const groups=new Map<string,{appearedIn:string[];paperHits:[number,number,number]}>();
   for(const s of full){
    const appearedThisSeries=new Set<string>();
    for(const [n,p] of s.papers)for(const key of p[kind]){
     const counts=groups.get(key)??{appearedIn:[],paperHits:[0,0,0]};
     counts.paperHits[n-1]++;
     groups.set(key,counts);
     appearedThisSeries.add(key);
    }
    for(const key of appearedThisSeries)groups.get(key)!.appearedIn.push(s.name);
   }
   for(const [key,{appearedIn,paperHits}] of groups){
    const appeared=appearedIn.length;
    const percentage=appeared===series.length?100:Math.max(1,Math.min(99,Math.round(100*appeared/series.length)));
    result[kind][tier].set(key,{tier,series,appearedIn,appeared,percentage,paperHits});
   }
  }
 }
 return result;
}

export function historicalTopicFrequencyFor(question:BankQuestion,index:ReturnType<typeof buildHistoricalTopicFrequency>){
 const source=historicalSource(question);
 return source?index.topics[source.tier].get(topicKey(question.topic)):undefined;
}


export function historicalSkillFrequencyFor(question:BankQuestion,index:ReturnType<typeof buildHistoricalTopicFrequency>,skills:readonly SkillLabel[]){
 const source=historicalSource(question);
 // Never imply one skill represents a question mapped to several skills.
 if(!source||skills.length!==1||!usableSkill(skills[0],question))return;
 const frequency=index.skills[source.tier].get(skills[0].id);
 return frequency?{label:skills[0].label,frequency}:undefined;
}
