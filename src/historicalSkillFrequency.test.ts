import {describe,expect,it} from "vitest";
import {buildHistoricalSkillFrequency,historicalSkillFrequenciesFor,historicalTopicFrequencyFor} from "./historicalSkillFrequency";
import type {BankQuestion} from "./questionData";

function q(id:string,series:string,tier:"Higher"|"Foundation",number:number,change:Partial<BankQuestion>={}):BankQuestion{
 const paperCode=number+(tier==="Higher"?"H":"F");
 return {id,series,tier,sourceTier:tier,examBoard:"Edexcel",qualification:"GCSE Mathematics",
  paperId:series+paperCode,paperCode,topic:"Algebra",skill:"Solving simultaneous equations",marks:80,...change} as BankQuestion;
}
function papers(series:string,tier:"Higher"|"Foundation",topics=["Algebra","Number","Ratio"]){
 return topics.map((topic,n)=>q(series+tier+n,series,tier,n+1,{topic}));
}
const simultaneous={id:"simultaneous",label:"Simultaneous equations",reviewReason:null};
const expand={id:"brackets",label:"Expanding brackets",reviewReason:null};
const broad={id:"algebra",label:"Algebra",reviewReason:null};
describe("historical skill badge",()=>{
 it("counts a skill once per series, separately by tier, with per-paper counts",()=>{
  const first=papers("November 2024","Higher"),second=papers("June 2025","Higher"),other=papers("June 2025","Foundation");
  const result=buildHistoricalSkillFrequency([...second,...first,...other,first[0]],
   row=>first.slice(0,2).includes(row)||row===other[0]?[simultaneous]:[expand]);
  expect(historicalSkillFrequenciesFor(first[0],result,[simultaneous])[0].frequency).toEqual({
   tier:"Higher",appeared:1,percentage:50,series:["November 2024","June 2025"],appearedIn:["November 2024"],paperHits:[1,1,0]
  });
  expect(historicalSkillFrequenciesFor(other[0],result,[simultaneous])[0].frequency).toMatchObject({
   appeared:1,percentage:100,tier:"Foundation",paperHits:[1,0,0]
  });
  expect(result.Higher.get(expand.id)).toMatchObject({appeared:2,percentage:100,paperHits:[1,1,2]});
 });
 it("excludes incomplete or ambiguous papers, unmapped topics and held-out series",()=>{
  const valid=papers("June 2024","Higher"),partial=papers("June 2022","Higher");
  partial[2]={...partial[2],marks:79};
  const duplicate=papers("June 2023","Higher"),missing=papers("November 2023","Higher").slice(0,2);
  const unmapped=papers("November 2024","Higher",["Algebra","Unmapped","Ratio"]);
  const reused=papers("June 2019","Higher");reused[2]={...reused[2],paperId:reused[1].paperId};
  const result=buildHistoricalSkillFrequency([...valid,...partial,...duplicate,...missing,...unmapped,...reused,
   {...duplicate[0],id:"extra",paperId:"other-paper"},...papers("November 2025","Higher"),...papers("June 2026","Higher")],()=>[simultaneous]);
  expect(result.Higher.get(simultaneous.id)).toMatchObject({series:["June 2024"],appeared:1});
  expect(result.Foundation.size).toBe(0);
 });
 it("accepts mapped parts summing to 80 and does not count shadows, practice or other qualifications",()=>{
  const valid=papers("June 2024","Higher");
  const alt={...valid[0],marks:1,id:"end",topic:"Statistics"};
  const foreign=[{examBoard:"AQA"},{qualification:"GCSE Statistics"},{shadowPaperId:"sp"},
   {shadowOfQuestionId:"source"},{shadowPublicationState:"published" as const},{originalContent:true},
   {paperId:undefined},{sourceTier:"Foundation"},{paperCode:"1F"}].map((change,n)=>({...valid[0],...change,id:"foreign"+n}));
  const result=buildHistoricalSkillFrequency([{...valid[0],marks:79},valid[1],valid[2],alt,...foreign],row=>row===alt?[expand]:[simultaneous]);
  expect(result.Higher.get(expand.id)).toMatchObject({appeared:1,paperHits:[1,0,0]});
  expect(foreign.every(row=>historicalSkillFrequenciesFor(row,result,[simultaneous]).length===0)).toBe(true);
 });
 it("reports each clear mapped skill separately and never falls back to broad or disputed labels",()=>{
  const first=papers("June 2024","Higher"),second=papers("June 2025","Higher");
  const disputed={...simultaneous,reviewReason:"Needs source review"};
  const result=buildHistoricalSkillFrequency([...first,...second],row=>row===first[0]?[simultaneous,expand,simultaneous]:[broad,disputed]);
  expect(historicalSkillFrequenciesFor(first[0],result,[simultaneous,expand,simultaneous,broad]).map(e=>[e.id,e.frequency.percentage]))
   .toEqual([[simultaneous.id,50],[expand.id,50]]);
  expect(historicalSkillFrequenciesFor(first[0],result,[broad,disputed])).toEqual([]);
 });
});

it("provides a separate primary-topic baseline without treating it as a skill",()=>{
 const algebra=papers("June 2024","Foundation",["Algebra","Algebra","Algebra"]);
 const number=papers("June 2025","Foundation",["Number","Number","Number"]);
 const higher=papers("June 2025","Higher",["Algebra","Algebra","Algebra"]);
 const newer=papers("June 2026","Foundation",["Algebra","Algebra","Algebra"])[0];
 const results=buildHistoricalSkillFrequency([...algebra,...number,...higher,newer],()=>[]);
 expect(historicalSkillFrequenciesFor(newer,results,[simultaneous])).toEqual([]);
 expect(historicalTopicFrequencyFor(newer,results)).toMatchObject({
  label:"Algebra",frequency:{tier:"Foundation",percentage:50,appeared:1,paperHits:[1,1,1],series:["June 2024","June 2025"]}
 });
 expect(historicalTopicFrequencyFor(higher[0],results)?.frequency.percentage).toBe(100);
 expect(historicalTopicFrequencyFor({...newer,examBoard:"AQA"},results)).toBeUndefined();
 expect(historicalTopicFrequencyFor({...newer,topic:"Unmapped"},results)).toBeUndefined();
 expect(historicalTopicFrequencyFor({...newer,originalContent:true},results)).toBeUndefined();
});
