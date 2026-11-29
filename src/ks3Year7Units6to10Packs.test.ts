import {describe,it,expect,vi} from "vitest";
vi.mock("./supabase",()=>({supabase:{}}));
import {year7Units6to10Packs,year7Units6to10Phases,units6to10PhaseId} from "./ks3Year7Units6to10Packs";
import {year7DepartmentMiniSteps,year7MiniStepQuestions} from "./ks3Year7DepartmentMiniSteps";
import {year7OriginalQuestions} from "./ks3OriginalYear7Questions";
import {year7ReasoningExpansion} from "./ks3Year7ReasoningExpansion";
import {year7StepPacks} from "./ks3Year7StepPacks";
import {year7EqualityFdpPacks} from "./ks3Year7EqualityFdpPacks";
import {validateKS3QuestionIds} from "./ks3SavedWorksheets";
import {visualForQuestion} from "./ks3QuestionVisualData";
describe("Year 7 7.6–7.10 differentiated question packs",()=>{
 it("adds 36 original questions, taking Year 7 to 226 unique IDs",()=>{
  const all=[...year7OriginalQuestions,...year7ReasoningExpansion,...year7MiniStepQuestions,...year7StepPacks,...year7EqualityFdpPacks,...year7Units6to10Packs];
  expect(year7Units6to10Packs).toHaveLength(36);
  expect(all).toHaveLength(226);
  expect(new Set(all.map(q=>q.id)).size).toBe(226);
  for(const q of year7Units6to10Packs){
   expect(q.rights).toBe("original");
   expect(q.marks).toBeGreaterThanOrEqual(2);
   expect(q.prompt.length).toBeGreaterThan(27);
   expect(q.solution.length).toBeGreaterThan(10);
   expect(q.scaffold.length).toBeGreaterThan(10);
  }
 });
 it("provides precisely Accessible, Developing and Challenge for each of 18 school phases",()=>{
  const phases=year7DepartmentMiniSteps.filter(p=>[6,7,8,9,10].includes(Number(p.unit.split(".")[1])));
  expect(phases).toHaveLength(18);
  expect(new Set(year7Units6to10Phases)).toEqual(new Set(phases.map(p=>p.id)));
  for(const p of phases){
   const starter=year7MiniStepQuestions.find(q=>q.id===`ks3-phase-${p.unit.replace(".","-")}-${p.phase}`);
   const extras=year7Units6to10Packs.filter(q=>units6to10PhaseId(q.id)===p.id);
   expect(extras).toHaveLength(2);
   expect(new Set([starter?.difficulty,...extras.map(q=>q.difficulty)])).toEqual(new Set(["Accessible","Developing","Challenge"]));
  }
 });
 it("can save all new questions to the private KS3 worksheet library",()=>{
  expect(()=>validateKS3QuestionIds(year7Units6to10Packs.map(q=>q.id))).not.toThrow();
 });
 it("uses consistent existing print-safe diagram types without pre-filling results",()=>{
  const f=visualForQuestion("ks3-step-pack-7-8-1-challenge");
  expect(f).toMatchObject({type:"fraction-bars",rows:[{parts:8,shaded:3}]});
  const t=visualForQuestion("ks3-step-pack-7-6-3-developing");
  expect(t?.type).toBe("table");
  if(t?.type==="table")expect(t.rows[t.rows.length-1].every(cell=>cell===null)).toBe(true);
  const l=visualForQuestion("ks3-step-pack-7-9-1-developing");
  expect(l).toMatchObject({type:"number-line",min:-6,max:6});
 });
 it("cross-checks representative numerical answers in each expanded unit",()=>{
  const answer=(unit:string,phase:number,level:string)=>year7Units6to10Packs.find(q=>units6to10PhaseId(q.id)===`${unit}-p${phase}`&&q.difficulty===level)?.solution??"";
  expect(answer("7.6",2,"Accessible")).toContain("235");
  expect(answer("7.6",4,"Challenge")).toContain("£1.20");
  expect(answer("7.7",3,"Developing")).toContain("14 empty seats");
  expect(answer("7.8",3,"Developing")).toContain("£120");
  expect(answer("7.9",3,"Developing")).toContain("−4");
  expect(answer("7.10",2,"Challenge")).toContain("1 5/12");
 });
});
