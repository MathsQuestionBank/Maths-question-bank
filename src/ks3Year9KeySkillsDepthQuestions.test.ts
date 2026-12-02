import {describe,expect,it} from "vitest";
import {year9KeySkillsDepthQuestions,year9KeySkillsDepthPhaseId} from "./ks3Year9KeySkillsDepthQuestions";
import {year9Pack3} from "./ks3Year9Pack3";
import {year9Pack4} from "./ks3Year9Pack4";
import {year9Pack6} from "./ks3Year9Pack6";
import {year9Pack12} from "./ks3Year9Pack12";
import {year9Pack14} from "./ks3Year9Pack14";
import {year9Pack17} from "./ks3Year9Pack17";
import {keySkillsForYear,keySkillsQuestionIds} from "./ks3KeySkills";
const phases=["9.3-p2","9.4-p5","9.6-p3","9.12-p2","9.14-p1","9.17-p2"];
const levels=["Accessible","Developing","Challenge"];
const previous=[...year9Pack3,...year9Pack4,...year9Pack6,...year9Pack12,...year9Pack14,...year9Pack17];
const phaseOf=(id:string)=>year9KeySkillsDepthPhaseId(id)??(id.match(/^ks3-phase-9-(\\d+)-(\\d+)-\\d+$/)?id.replace(/^ks3-phase-9-(\\d+)-(\\d+)-\\d+$/,"9.$1-p$2"):null);
describe("Year 9 Key Skills depth pack 2",()=>{
 it("has 36 unique original questions, two per phase and difficulty",()=>{
  expect(year9KeySkillsDepthQuestions).toHaveLength(36);
  expect(new Set(year9KeySkillsDepthQuestions.map(q=>q.id)).size).toBe(36);
  expect(new Set(year9KeySkillsDepthQuestions.map(q=>q.prompt))).toHaveProperty("size",36);
  for(const phase of phases)for(const level of levels){
   const questions=year9KeySkillsDepthQuestions.filter(q=>phaseOf(q.id)===phase&&q.difficulty===level);
   expect(questions.length,phase+" "+level).toBe(2);
   expect(questions.every(q=>q.year===9&&q.rights==="original"&&q.solution.length>3&&q.scaffold.length>5)).toBe(true);
   const current=[...previous,...year9KeySkillsDepthQuestions].filter(q=>phaseOf(q.id)===phase&&q.difficulty===level);
   expect(current.length,phase+" "+level+" total").toBe(4);
  }
 });
 it("places questions in existing curriculum-linked Year 9 key skills",()=>{
  const collections=keySkillsForYear(9);
  for(const phase of phases){
   expect(collections.some(c=>c.skills.some(s=>s.phaseIds.includes(phase))),phase).toBe(true);
   for(const level of levels){
    const matching=collections.filter(c=>c.difficulty===level&&c.skills.some(s=>s.phaseIds.includes(phase)));
    for(const collection of matching){
     const ids=keySkillsQuestionIds(collection,[...previous,...year9KeySkillsDepthQuestions],phaseOf);
     expect(ids.some(id=>id.startsWith("ks3-y9-depth-2026-")),collection.id+" "+phase).toBe(true);
    }
   }
  }
 });
 it("checks representative mathematical solutions",()=>{
   const q=year9KeySkillsDepthQuestions;
   expect(q[4].solution).toContain("3(n + 1)");
   expect(q[11].solution).toContain("420 cm³");
   expect(q[16].solution).toContain("36");
   expect(q[23].solution).toContain("54 cm²");
   expect(q[29].solution).toContain("5 m/s");
   expect(q[34].solution).toContain("x = 4");
 });
});
