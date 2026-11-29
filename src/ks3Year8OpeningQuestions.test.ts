import {describe,it,expect} from "vitest";
import {year8Curriculum,year8DepartmentMiniSteps,year8Units} from "./ks3Year8Curriculum";
import {year8OpeningQuestions,year8QuestionPhaseId} from "./ks3Year8OpeningQuestions";
describe("Year 8 scheme and first packs",()=>{
 it("retains all 16 curriculum units and 56 teaching phases",()=>{
  expect(year8Units).toHaveLength(16);
  expect(year8DepartmentMiniSteps).toHaveLength(56);
  expect(new Set(year8DepartmentMiniSteps.map(p=>p.id)).size).toBe(56);
  expect(year8Curriculum[0].topic).toBe("Ratio and scale");
  expect(year8Curriculum[1].topic).toBe("Multiplicative change");
  expect(year8Curriculum[0].phases.map(p=>p.intention)).toEqual(["To develop understanding of ratios","To use ratios","To create links with ratios"]);
 });
 it("has three differentiated questions per initial phase",()=>{
  expect(year8OpeningQuestions).toHaveLength(18);
  expect(new Set(year8OpeningQuestions.map(q=>q.id)).size).toBe(18);
  for(const unit of ["8.1","8.2"])for(let phase=1;phase<=3;phase++){
   const questions=year8OpeningQuestions.filter(q=>year8QuestionPhaseId(q.id)===`${unit}-p${phase}`);
   expect(questions.map(q=>q.difficulty)).toEqual(["Accessible","Developing","Challenge"]);
   expect(questions.every(q=>q.year===8&&q.rights==="original"&&q.marks>=2&&q.solution&&q.scaffold)).toBe(true);
  }
 });
 it("keeps the core ratio and scale answer keys consistent",()=>{
  expect(year8OpeningQuestions.find(q=>q.step==="Angles in a ratio")?.solution).toContain("72° and 108°");
  expect(year8OpeningQuestions.find(q=>q.step==="Map scale with units")?.solution).toContain("54 minutes");
  expect(year8OpeningQuestions.find(q=>q.step==="Gradient as a ratio")?.solution).toContain("(7,−7)");
  expect(year8OpeningQuestions.find(q=>q.step==="Limiting ingredient")?.solution).toContain("21");
 });
});