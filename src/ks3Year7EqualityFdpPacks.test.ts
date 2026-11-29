import {describe,it,expect,vi} from "vitest";
vi.mock("./supabase",()=>({supabase:{}}));
import {year7EqualityFdpPacks,year7EqualityFdpPackPhases,equalityFdpPackPhaseId} from "./ks3Year7EqualityFdpPacks";
import {year7MiniStepQuestions,year7DepartmentMiniSteps} from "./ks3Year7DepartmentMiniSteps";
import {year7OriginalQuestions} from "./ks3OriginalYear7Questions";
import {year7ReasoningExpansion} from "./ks3Year7ReasoningExpansion";
import {year7StepPacks} from "./ks3Year7StepPacks";
import {validateKS3QuestionIds} from "./ks3SavedWorksheets";
import {visualForQuestion} from "./ks3QuestionVisualData";
describe("Year 7 7.3–7.5 differentiated question packs",()=>{
 it("adds 20 original items, reaching 190 Year 7 questions",()=>{
  expect(year7EqualityFdpPacks).toHaveLength(20);
  const questions=[...year7OriginalQuestions,...year7ReasoningExpansion,...year7MiniStepQuestions,...year7StepPacks,...year7EqualityFdpPacks];
  expect(questions).toHaveLength(190);
  expect(new Set(questions.map(q=>q.id)).size).toBe(190);
  for(const q of year7EqualityFdpPacks){
   expect(q.rights).toBe("original");
   expect(q.prompt.length).toBeGreaterThan(25);
   expect(q.solution.length).toBeGreaterThan(8);
   expect(q.scaffold.length).toBeGreaterThan(8);
  }
 });
 it("fills all three levels for all ten 7.3–7.5 school teaching phases",()=>{
  const phases=year7DepartmentMiniSteps.filter(p=>["7.3","7.4","7.5"].includes(p.unit));
  expect(phases).toHaveLength(10);
  expect(new Set(year7EqualityFdpPackPhases)).toEqual(new Set(phases.map(p=>p.id)));
  for(const p of phases){
   const starter=year7MiniStepQuestions.find(q=>q.id===`ks3-phase-${p.unit.replace(".","-")}-${p.phase}`);
   const extras=year7EqualityFdpPacks.filter(q=>equalityFdpPackPhaseId(q.id)===p.id);
   expect(extras).toHaveLength(2);
   expect(new Set([starter?.difficulty,...extras.map(q=>q.difficulty)])).toEqual(new Set(["Accessible","Developing","Challenge"]));
  }
 });
 it("saves every new task by stable original ID",()=>{
  expect(()=>validateKS3QuestionIds(year7EqualityFdpPacks.map(q=>q.id))).not.toThrow();
 });
 it("gives non-answer-bearing diagrams to fraction and pie questions",()=>{
  const models=["ks3-step-pack-7-5-1-developing","ks3-step-pack-7-5-1-challenge","ks3-step-pack-7-5-2-accessible"];
  for(const id of models)expect(visualForQuestion(id)?.type).toBe("fraction-bars");
  expect(visualForQuestion("ks3-step-pack-7-5-3-developing")).toMatchObject({type:"pie",angle:120});
 });
 it("checks worked results on representative number and algebra problems",()=>{
  const find=(unit:string,phase:number,level:string)=>year7EqualityFdpPacks.find(q=>q.unit===unit&&equalityFdpPackPhaseId(q.id)===`${unit}-p${phase}`&&q.difficulty===level)?.solution??"";
  expect(find("7.3",1,"Developing")).toContain("8");
  expect(find("7.3",4,"Challenge")).toContain("14");
  expect(find("7.4",2,"Challenge")).toContain("85.30");
  expect(find("7.5",1,"Challenge")).toContain("15 percentage points");
  expect(find("7.5",3,"Developing")).toContain("24 people");
 });
});
