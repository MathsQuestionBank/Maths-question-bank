import {describe,expect,it} from "vitest";
import {buildHistoricalTopicFrequency,historicalSkillFrequencyFor,historicalTopicFrequencyFor} from "./historicalTopicFrequency";
import type {BankQuestion} from "./questionData";

function q(id:string,series:string,tier:"Higher"|"Foundation",number:number,change:Partial<BankQuestion>={}):BankQuestion{
 const paperCode=number+(tier==="Higher"?"H":"F");
 return {id,series,tier,sourceTier:tier,examBoard:"Edexcel",qualification:"GCSE Mathematics",
  paperId:series+paperCode,paperCode,topic:"Algebra",skill:"Not a topic",marks:80,...change} as BankQuestion;
}
function papers(series:string,tier:"Higher"|"Foundation",topics:string[]){
 return topics.map((topic,n)=>q(series+tier+n,series,tier,n+1,{topic}));
}
describe("historical topic badge",()=>{
 it("uses the same-tier complete series, counts once per series, and reports each paper number",()=>{
  const first=papers("November 2024","Higher",["Geometry","Geometry and Measures","Algebra"]);
  const second=papers("June 2025","Higher",["Number","Statistics","Algebra"]);
  const other=papers("June 2025","Foundation",["Geometry","Algebra","Statistics"]);
  const result=buildHistoricalTopicFrequency([...second,...first,...other,first[0]]);
  expect(historicalTopicFrequencyFor(first[0],result)).toEqual({
   tier:"Higher",appeared:1,percentage:50,series:["November 2024","June 2025"],appearedIn:["November 2024"],paperHits:[1,1,0]
  });
  expect(historicalTopicFrequencyFor(other[0],result)).toMatchObject({appeared:1,percentage:100,tier:"Foundation",paperHits:[1,0,0]});
  expect(result.topics.Higher.get("algebra")).toMatchObject({appeared:2,percentage:100,paperHits:[0,0,2]});
 });
 it("excludes partial papers, duplicate paper codes/IDs, unmapped topics and held-out series",()=>{
  const valid=papers("June 2024","Higher",["Algebra","Number","Ratio"]);
  const partial=papers("June 2022","Higher",["Algebra","Number","Ratio"]);
  partial[2]={...partial[2],marks:79};
  const duplicate=papers("June 2023","Higher",["Algebra","Number","Ratio"]);
  const missing=papers("November 2023","Higher",["Algebra","Number","Ratio"]).slice(0,2);
  const unmapped=papers("November 2024","Higher",["Algebra","Unmapped","Ratio"]);
  const reused=papers("June 2019","Higher",["Algebra","Number","Ratio"]);
  reused[2]={...reused[2],paperId:reused[1].paperId};
  const result=buildHistoricalTopicFrequency([...valid,...partial,...duplicate,...missing,...unmapped,...reused,
   {...duplicate[0],id:"extra",paperId:"other-paper"},...papers("November 2025","Higher",["Algebra","Number","Ratio"]),
   ...papers("June 2026","Higher",["Algebra","Number","Ratio"])]);
  expect(result.topics.Higher.get("algebra")).toMatchObject({series:["June 2024"],appeared:1});
  expect(result.topics.Foundation.size).toBe(0);
 });
 it("allows mapped parts that sum to 80 without counting shadow, practice or foreign records",()=>{
  const valid=papers("June 2024","Higher",["Algebra","Number","Ratio"]);
  const alt={...valid[0],marks:1,id:"end",topic:"Statistics"};
  const foreign=[{examBoard:"AQA"},{qualification:"GCSE Statistics"},{shadowPaperId:"sp"},
   {shadowOfQuestionId:"source"},{shadowPublicationState:"published" as const},{originalContent:true},
   {paperId:undefined},{sourceTier:"Foundation"},{paperCode:"1F"}].map((change,n)=>({...valid[0],...change,id:"foreign"+n}));
  const result=buildHistoricalTopicFrequency([{...valid[0],marks:79},valid[1],valid[2],alt,...foreign]);
  expect(result.topics.Higher.get("statistics")).toMatchObject({appeared:1,paperHits:[1,0,0]});
  expect(foreign.every(row=>!historicalTopicFrequencyFor(row,result))).toBe(true);
 });
 it("retains broad topics but only highlights a single clear skill as mapped",()=>{
  const first=papers("June 2024","Higher",["Algebra","Number","Ratio"]);
  const second=papers("June 2025","Higher",["Algebra","Number","Ratio"]);
  const factorise={id:"canonical:factorise",label:"Factorising",reviewReason:null};
  const broad={id:"stored:algebra",label:"Algebra",reviewReason:null};
  const suspect={...factorise,reviewReason:"Needs source review"};
  const result=buildHistoricalTopicFrequency([...first,...second],row=>row.id===first[0].id?[factorise]:[broad]);
  expect(historicalTopicFrequencyFor(first[0],result)?.percentage).toBe(100);
  expect(historicalSkillFrequencyFor(first[0],result,[factorise])).toMatchObject({label:"Factorising",frequency:{percentage:50}});
  for(const skills of [[broad],[suspect],[factorise,broad],[]])expect(historicalSkillFrequencyFor(first[0],result,skills)).toBeUndefined();
 });
});
