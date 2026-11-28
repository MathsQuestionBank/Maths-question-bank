import { describe, expect, it } from "vitest";
import { year7StepPacks, year7StepPacksPhases, stepPackPhaseId } from "./ks3Year7StepPacks";
import { year7MiniStepQuestions, year7DepartmentMiniSteps } from "./ks3Year7DepartmentMiniSteps";
import { year7OriginalQuestions } from "./ks3OriginalYear7Questions";
import { year7ReasoningExpansion } from "./ks3Year7ReasoningExpansion";
import { validateKS3QuestionIds } from "./ks3SavedWorksheets";
import { vi } from "vitest";
vi.mock("./supabase",()=>({supabase:{}}));

describe("Year 7 Sequences and Algebra phase-level resource packs",()=>{
 it("adds precisely 22 unique original questions, bringing the bank to 170",()=>{
   expect(year7StepPacks).toHaveLength(22);
   expect(year7OriginalQuestions.length+year7ReasoningExpansion.length+year7MiniStepQuestions.length+year7StepPacks.length).toBe(170);
   expect(new Set([...year7OriginalQuestions,...year7ReasoningExpansion,...year7MiniStepQuestions,...year7StepPacks].map(q=>q.id)).size).toBe(170);
 });
 it("provides Accessible, Developing and Challenge tasks for each of 11 exact school phases",()=>{
   const phases=year7DepartmentMiniSteps.filter(p=>p.unit==="7.1"||p.unit==="7.2");
   expect(phases).toHaveLength(11);
   expect(new Set(year7StepPacksPhases).size).toBe(11);
   for(const phase of phases){
     const starter=year7MiniStepQuestions.find(q=>q.id===`ks3-phase-${phase.unit.replace(".","-")}-${phase.phase}`);
     const extras=year7StepPacks.filter(q=>stepPackPhaseId(q.id)===phase.id);
     expect(starter).toBeDefined();
     expect(extras).toHaveLength(2);
     expect(new Set([starter!.difficulty,...extras.map(q=>q.difficulty)])).toEqual(new Set(["Accessible","Developing","Challenge"]));
     for(const q of extras){
       expect(q.rights).toBe("original");
       expect(q.prompt.length).toBeGreaterThan(30);
       expect(q.solution.length).toBeGreaterThan(20);
       expect(q.scaffold.length).toBeGreaterThan(15);
     }
   }
 });
 it("accepts these new resource IDs in saved KS3 worksheets",()=>{
   expect(()=>validateKS3QuestionIds([year7StepPacks[0].id,year7StepPacks[1].id])).not.toThrow();
 });
 it("checks maths in a range of new worked answers",()=>{
   const answer=(unit:string,phase:number,level:string)=>
     year7StepPacks.find(q=>q.unit===unit&&stepPackPhaseId(q.id)===`${unit}-p${phase}`&&q.difficulty===level)?.solution;
   expect(answer("7.1",1,"Challenge")).toContain("n = 4");
   expect(answer("7.1",2,"Challenge")).toContain("(10, 43)");
   expect(answer("7.2",1,"Challenge")).toContain("4.5");
   expect(answer("7.2",6,"Challenge")).toContain("17");
   expect(answer("7.2",7,"Challenge")).toContain("21");
 });
});
