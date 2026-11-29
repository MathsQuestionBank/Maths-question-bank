import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {year9Curriculum,year9Units,year9DepartmentMiniSteps} from "./ks3Year9Curriculum";
import {year9StraightLineQuestions,year9QuestionPhaseId} from "./ks3Year9StraightLineQuestions";
import {year9Pack2} from "./ks3Year9Pack2";
import {year9Pack3} from "./ks3Year9Pack3";
import {year9Pack4} from "./ks3Year9Pack4";
import {year9Pack5} from "./ks3Year9Pack5";
import {year9Pack6} from "./ks3Year9Pack6";
import {year9Pack7} from "./ks3Year9Pack7";
import {year9Pack8} from "./ks3Year9Pack8";
import {year9Pack9} from "./ks3Year9Pack9";
import {year9Pack10} from "./ks3Year9Pack10";
import {year9Pack11} from "./ks3Year9Pack11";
import {year9Pack12} from "./ks3Year9Pack12";
import {year9Pack13} from "./ks3Year9Pack13";
import {year9Pack14} from "./ks3Year9Pack14";
import {year9Pack15} from "./ks3Year9Pack15";
import {year9Pack16} from "./ks3Year9Pack16";
import {year9Pack17} from "./ks3Year9Pack17";
import KS3QuestionVisual from "./KS3QuestionVisual";
import KS3MathText,{parseKS3MathText} from "./KS3MathText";
import {visualForQuestion} from "./ks3QuestionVisualData";
const questions=[...year9StraightLineQuestions,...year9Pack2,...year9Pack3,...year9Pack4,...year9Pack5,...year9Pack6,...year9Pack7,...year9Pack8,...year9Pack9,...year9Pack10,...year9Pack11,...year9Pack12,...year9Pack13,...year9Pack14,...year9Pack15,...year9Pack16,...year9Pack17];
describe("Year 9 complete 2026–27 department mini-phase coverage",()=>{
 it("contains 17 exact topic headings, 57 phases, 342 distinct original questions",()=>{
  expect(year9Curriculum).toHaveLength(17);
  expect(year9Units).toHaveLength(17);
  expect(year9DepartmentMiniSteps).toHaveLength(57);
  expect(questions).toHaveLength(342);
  expect(new Set(questions.map(q=>q.id)).size).toBe(342);
  expect(year9Units.map(u=>u.code)).toEqual(Array.from({length:17},(_,i)=>`9.${i+1}`));
 });

 it("matches the exact number of objectives in each phase of the uploaded school workbook",()=>{
  const expected:Record<string,number[]>={
   "9.1":[4,4,11,2,2],"9.2":[10,3,3,5],"9.3":[4,10,5],
   "9.4":[4,8,4,7,7],"9.5":[5,9,4],"9.6":[4,4,5,7,7],
   "9.7":[1,6],"9.8":[1,2,7],"9.9":[8,9],
   "9.10":[7,6,4,2],"9.11":[4,6,1],"9.12":[3,8,4],
   "9.13":[7,7,3],"9.14":[7,4,3,4],"9.15":[3,6],
   "9.16":[3,2,5],"9.17":[2,2,2]
  };
  for(const u of year9Curriculum)expect(u.phases.map(p=>p.objectives.length),u.code).toEqual(expected[u.code]);
 });
 it("gives every mini-phase six differentiated questions with marks, scaffold and teacher answer",()=>{
  for(const p of year9DepartmentMiniSteps){
   const qs=questions.filter(q=>year9QuestionPhaseId(q.id)===p.id);
   expect(qs.length,p.id).toBe(6);
   expect(qs.map(q=>q.difficulty),p.id).toEqual(["Accessible","Accessible","Developing","Developing","Challenge","Challenge"]);
   expect(qs.every(q=>q.year===9&&q.unit===p.unit&&q.topic===p.topic&&q.rights==="original"&&q.prompt.length>=10&&q.solution.length>1&&q.scaffold.length>15&&q.marks>=2),p.id).toBe(true);
   expect(p.intention.length,p.id).toBeGreaterThan(15);
   expect(p.objectives.length,p.id).toBeGreaterThanOrEqual(1);
  }
 });
 it("keeps text and stacked fractions intact for questions, answers and scaffolds",()=>{
  for(const q of questions)for(const value of [q.prompt,q.solution,q.scaffold]){
   expect(parseKS3MathText(value).map(t=>t.type==="text"?t.value:`${t.numerator}/${t.denominator}`).join(""),q.id).toBe(value);
  }
  const markup=renderToStaticMarkup(<p><KS3MathText text="Simplify 3/4 × 2/3"/></p>);
  expect(markup).toContain('class="ks3-math-fraction"');
 });
 it("has source-specific graph, 3D shape and locus pictures without plotted solutions",()=>{
  const table=visualForQuestion("ks3-phase-9-16-1-1");
  expect(table?.type).toBe("composite");
  if(table?.type==="composite"){
   expect(table.parts.map(p=>p.type)).toEqual(["table","cartesian"]);
   if(table.parts[1].type==="cartesian")expect(table.parts[1].points).toEqual([]);
  }
  const triangle=visualForQuestion("ks3-phase-9-11-2-1");
  expect(triangle).toMatchObject({type:"year9-geometry",kind:"right-triangle"});
  const html=renderToStaticMarkup(<KS3QuestionVisual visual={triangle}/>);
  expect(html).toContain("6 cm");expect(html).toContain("8 cm");
  const locus=visualForQuestion("ks3-phase-9-5-2-1");
  expect(locus).toMatchObject({type:"year9-geometry",kind:"circle-locus"});
  const locusHtml=renderToStaticMarkup(<KS3QuestionVisual visual={locus}/>);
  expect(locusHtml).not.toContain("<circle cx=\"225\" cy=\"140\" r=\"90\"");
 });
 it("checks representative answer keys across all 17 topic units",()=>{
  const sol=(unit:string,phase:number,n:number)=>questions.find(q=>q.id===`ks3-phase-9-${unit}-${phase}-${n}`)?.solution??"";
  expect(sol("2",1,6)).toContain("−1<x≤4");
  expect(sol("3",3,6)).toContain("x³+6x²+11x+6");
  expect(sol("4",5,6)).toContain("21π");
  expect(sol("5",3,6)).toContain("similar");
  expect(sol("6",3,5)).toContain("360");
  expect(sol("7",2,6)).toContain("1% decrease");
  expect(sol("8",2,5)).toContain("£926.10");
  expect(sol("9",2,6)).toContain("collinear");
  expect(sol("10",4,5)).toContain("180°");
  expect(sol("11",2,6)).toContain("16√3");
  expect(sol("12",2,4)).toContain("(7,3)");
  expect(sol("13",2,6)).toContain("48/l");
  expect(sol("14",4,6)).toContain("3.6 m³");
  expect(sol("15",2,6)).toContain("51/145");
  expect(sol("16",3,5)).toContain("10 points");
  expect(sol("17",2,6)).toContain("k=3");
 });
});
