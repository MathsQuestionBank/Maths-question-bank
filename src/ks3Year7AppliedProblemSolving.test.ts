vi.mock("./supabase",()=>({supabase:{}}));
import {describe,it,expect,vi} from "vitest";
import {year7AppliedQuestions,year7AppliedPhaseIds,year7AppliedPhaseId,isYear7AppliedQuestion,appliedQuestionId} from "./ks3Year7AppliedProblemSolving";
import {year7DepartmentMiniSteps,year7MiniStepQuestions} from "./ks3Year7DepartmentMiniSteps";
import {year7OriginalQuestions} from "./ks3OriginalYear7Questions";
import {year7StepPacks} from "./ks3Year7StepPacks";
import {year7EqualityFdpPacks} from "./ks3Year7EqualityFdpPacks";
import {year7Units6to10Packs} from "./ks3Year7Units6to10Packs";
import {year7Units11to15Packs} from "./ks3Year7Units11to15Packs";
import {year7AppliedVisuals} from "./ks3Year7AppliedVisuals";
import {validateKS3QuestionIds} from "./ks3SavedWorksheets";

describe("Year 7 problem-solving progression",()=>{
 it("covers every department mini-phase with all three levels and unique stable original question IDs",()=>{
  expect(year7AppliedPhaseIds.size).toBe(58);
  expect([...year7AppliedPhaseIds].sort()).toEqual(year7DepartmentMiniSteps.map(p=>p.id).sort());
  const previous=[...year7OriginalQuestions,...year7MiniStepQuestions,...year7StepPacks,...year7EqualityFdpPacks,...year7Units6to10Packs,...year7Units11to15Packs];
  const newIds=year7AppliedQuestions.map(q=>q.id);
  expect(newIds).toHaveLength(174);
  expect(new Set(newIds).size).toBe(174);
  expect(previous.some(q=>isYear7AppliedQuestion(q.id))).toBe(false);
  expect(()=>validateKS3QuestionIds([...newIds,...previous.slice(0,3).map(q=>q.id)])).not.toThrow();
  for(const phase of year7DepartmentMiniSteps){
   const pack=year7AppliedQuestions.filter(q=>year7AppliedPhaseId(q.id)===phase.id);
   expect(pack.map(q=>q.difficulty)).toEqual(["Accessible","Developing","Challenge"]);
   pack.forEach(q=>{
    expect(q.year).toBe(7);expect(q.unit).toBe(phase.unit);expect(q.topic).not.toBe("");
    expect(q.prompt.length).toBeGreaterThan(38);
    expect(q.solution.length).toBeGreaterThan(10);
    expect(q.scaffold.length).toBeGreaterThan(10);
    expect(q.rights).toBe("original");
   });
  }
 });
 it("keeps the factorising scaffold in pupil wording and places an unanswered area diagram on the application",()=>{
  const a=year7AppliedQuestions.find(q=>q.id===appliedQuestionId("7.15-p5","Accessible"));
  expect(a?.prompt).toContain("4(__x + __)");
  const d=year7AppliedQuestions.find(q=>q.id===appliedQuestionId("7.15-p5","Developing"));
  expect(d?.prompt).toContain("Find its width");
  expect(d?.solution).toContain("2x + 3");
  expect(year7AppliedVisuals[d!.id]).toMatchObject({type:"rectangle-area",rectangles:[{length:"4 cm",width:"?",area:"Area = (8x + 12) cm²"}]});
 });
 it("maps every new visual to its exact new question",()=>{
  for(const id of Object.keys(year7AppliedVisuals))expect(isYear7AppliedQuestion(id),id).toBe(true);
  expect(Object.keys(year7AppliedVisuals).length).toBeGreaterThan(30);
 });
});
