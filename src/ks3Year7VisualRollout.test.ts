import { describe, expect, it } from "vitest";
import { year7DepartmentMiniSteps } from "./ks3Year7DepartmentMiniSteps";
import { year7VisualAudit, year7ExtraVisuals } from "./ks3Year7VisualRollout";
import { ks3Visuals, visualForQuestion } from "./ks3QuestionVisualData";
import { year7MiniStepQuestions } from "./ks3Year7DepartmentMiniSteps";

describe("Complete Year 7 phase-by-phase visual rollout",()=>{
 it("accounts for every school phase, with no missing or duplicate decisions",()=>{
   expect(year7DepartmentMiniSteps).toHaveLength(58);
   expect(year7VisualAudit).toHaveLength(58);
   expect(new Set(year7VisualAudit.map(x=>x.phaseId)).size).toBe(58);
   expect(year7VisualAudit.map(x=>x.phaseId)).toEqual(year7DepartmentMiniSteps.map(x=>x.id));
   for(const entry of year7VisualAudit){
     expect(entry.reason.trim().length).toBeGreaterThan(10);
     expect(year7MiniStepQuestions.some(q=>q.id===entry.questionId)).toBe(true);
     if(entry.decision==="diagram")expect(visualForQuestion(entry.questionId),entry.phaseId).toBeDefined();
     else expect(visualForQuestion(entry.questionId),entry.phaseId).toBeUndefined();
   }
 });
 it("adds only authentic question-specific visual mappings",()=>{
   const valid=new Set(year7MiniStepQuestions.map(q=>q.id));
   for(const [id,v] of Object.entries(year7ExtraVisuals)){
     expect(valid.has(id),id).toBe(true);
     expect(v.label.trim().length).toBeGreaterThan(5);
     expect(ks3Visuals[id]).toEqual(v);
   }
   expect(Object.keys(year7ExtraVisuals).length).toBeGreaterThanOrEqual(25);
 });
 it("keeps answers off signed-number, fraction and probability student graphics",()=>{
   const signed=visualForQuestion("ks3-phase-7-9-1");
   expect(signed?.type).toBe("number-line");
   if(signed?.type==="number-line")expect(signed.marks??[]).toHaveLength(0);
   const fdp=visualForQuestion("ks3-phase-7-5-1");
   expect(fdp).toMatchObject({type:"fraction-bars",rows:[{parts:10,shaded:7}]});
   const venn=visualForQuestion("ks3-phase-7-14-2");
   expect(venn).toMatchObject({type:"venn",overlapLabel:"5 both",total:28});
 });
 it("fixes the remaining dual-input machine into two independent paths",()=>{
   const machine=visualForQuestion("ks3-step-pack-7-2-2-accessible");
   expect(machine?.type).toBe("machine");
   if(machine?.type!=="machine")throw Error("Missing machine");
   expect(machine.machines.map(m=>m.input)).toEqual(["5","8"]);
   expect(machine.machines.map(m=>m.operations)).toEqual([["×2","+3"],["×2","+3"]]);
   expect(machine.machines.map(m=>m.output)).toEqual(["?","?"]);
 });
});
