import type {KS3Level} from "./ks3OriginalYear7Questions";
import {expandedKeySkillsCollections} from "./ks3KeySkillsExpanded";

/** Original teacher-curated retrieval framework, not a prescribed assessment.
 * Checkpoints follow the department 2026–27 Overview sheet: Y7 Autumn covers
 * 7.1–7.6; Y9 Spring covers 9.1–9.11. Each skills collection uses questions
 * already authored for those taught mini-phases; no duplicate source content.
 */
export type KeySkill={
 id:string; title:string; phaseIds:string[];
};
export type KeySkillsCollection={
 id:string;year:7|8|9;checkpoint:string;calculator:"Non-calculator"|"Calculator";
 difficulty:KS3Level;skills:KeySkill[];
};
type Seed=[title:string,phaseIds:string[]];
function collection(year:7|9,checkpoint:string,calculator:KeySkillsCollection["calculator"],difficulty:KS3Level,seeds:Seed[]):KeySkillsCollection{
 const id=`y${year}-${year===7?"christmas":"spring"}-${difficulty.toLowerCase()}`;
 return {id,year,checkpoint,calculator,difficulty,skills:seeds.map(([title,phaseIds],index)=>({
  id:`${id}-skill-${index+1}`,title,phaseIds
 }))};
}
export const keySkillsCollections:KeySkillsCollection[]=[
 collection(7,"Christmas","Non-calculator","Accessible",[
  ["Continue simple sequences",["7.1-p1"]],
  ["Use single-step number machines",["7.2-p1"]],
  ["Write simple algebraic expressions",["7.2-p3"]],
  ["Understand equality",["7.3-p1"]],
  ["Recognise fractions, decimals and percentages",["7.5-p1"]],
  ["Add and subtract using written methods",["7.6-p3"]]
 ]),
 collection(7,"Christmas","Non-calculator","Developing",[
  ["Use position-to-term tables",["7.1-p2"]],
  ["Reverse two-step machines",["7.2-p2"]],
  ["Substitute into algebraic expressions",["7.2-p6"]],
  ["Solve equations using inverse operations",["7.3-p4"]],
  ["Convert between fractions, decimals and percentages",["7.5-p2"]],
  ["Calculate mentally using compensation",["7.6-p2"]]
 ]),
 collection(7,"Christmas","Non-calculator","Challenge",[
  ["Deduce missing terms of sequences",["7.1-p3"]],
  ["Compare algebraic function machines",["7.2-p5"]],
  ["Explain equivalent expressions",["7.3-p5"]],
  ["Apply fraction knowledge to pie charts",["7.5-p3"]],
  ["Solve multi-step additive problems",["7.6-p5"]],
  ["Calculate with standard form",["7.6-p6"]]
 ]),
 collection(9,"End of Spring","Calculator","Accessible",[
  ["Solve one- and two-step equations",["9.2-p1"]],
  ["Find factors and multiples",["9.3-p1"]],
  ["Identify different types of numbers",["9.6-p1"]],
  ["Convert between fractions, decimals and percentages",["9.7-p1"]],
  ["Interpret bills and statements",["9.8-p1"]],
  ["Recall squares and square roots",["9.11-p1"]]
 ]),
 collection(9,"End of Spring","Calculator","Developing",[
  ["Solve equations with unknowns on both sides",["9.2-p2"]],
  ["Calculate the area of 2D shapes",["9.4-p3"]],
  ["Use four operations with fractions",["9.6-p4"]],
  ["Calculate percentage increases and decreases",["9.7-p2"]],
  ["Calculate simple interest",["9.8-p2"]],
  ["Use Pythagoras' theorem",["9.11-p2"]]
 ]),
 collection(9,"End of Spring","Calculator","Challenge",[
  ["Expand two brackets",["9.3-p3"]],
  ["Solve surface-area problems",["9.4-p4"]],
  ["Calculate in standard form",["9.6-p5"]],
  ["Solve multistep financial problems",["9.8-p3"]],
  ["Use angle facts to justify deductions",["9.9-p1"]],
  ["Reason about Pythagoras' theorem",["9.11-p3"]]
 ])
];
export const allKeySkillsCollections=[...keySkillsCollections,...expandedKeySkillsCollections];
const termOrder=(term:string)=>term==="Christmas"?0:term==="End of Spring"?1:term==="End of Summer"?2:3;
export const keySkillsForYear=(year:7|8|9)=>allKeySkillsCollections.filter(c=>c.year===year).sort((a,b)=>termOrder(a.checkpoint)-termOrder(b.checkpoint));
export function keySkillsQuestionIds<T extends {id:string;difficulty:KS3Level}>(
 collection:KeySkillsCollection,questions:readonly T[],phaseForId:(id:string)=>string|null,skillId?:string
):string[]{
 const phaseSet=new Set(collection.skills.filter(s=>!skillId||s.id===skillId).flatMap(s=>s.phaseIds));
 return questions.filter(q=>q.difficulty===collection.difficulty&&phaseSet.has(phaseForId(q.id)??"")).map(q=>q.id);
}
/** Create a different, balanced 10-question retrieval sheet on each click.
 * Round-robin over skills, and cycle through each skill's question options.
 * Selection remains fully editable after generation.
 */
export function weeklyKeySkillsIds<T extends {id:string;difficulty:KS3Level}>(
 collection:KeySkillsCollection,questions:readonly T[],phaseForId:(id:string)=>string|null,version:number,count=10
):string[]{
 const pools=collection.skills.map(skill=>keySkillsQuestionIds(collection,questions,phaseForId,skill.id));
 const output:string[]=[];
 const offsets=pools.map((p,i)=>p.length?(version+i)%p.length:0);
 for(let round=0;round<count&&output.length<count;round++){
  for(let i=0;i<pools.length&&output.length<count;i++){
   const pool=pools[(i+version)%pools.length];
   if(!pool.length)continue;
   const pi=(i+version)%pools.length;
   const q=pool[(offsets[pi]+round)%pool.length];
   if(!output.includes(q))output.push(q);
  }
 }
 return output;
}
