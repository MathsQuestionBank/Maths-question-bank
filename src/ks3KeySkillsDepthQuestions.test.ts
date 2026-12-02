import {describe,expect,it} from "vitest";
import {ks3KeySkillsDepthQuestions,ks3KeySkillsDepthPhaseId} from "./ks3KeySkillsDepthQuestions";
import {year7MiniStepQuestions,miniStepForQuestionId} from "./ks3Year7DepartmentMiniSteps";
import {year7Units6to10Packs,units6to10PhaseId} from "./ks3Year7Units6to10Packs";
import {year8QuestionPhaseId} from "./ks3Year8OpeningQuestions";
import {year8OpeningQuestions} from "./ks3Year8OpeningQuestions";
import {year8DeepPractice9to12} from "./ks3Year8DeepPractice9to12";
import {year8RatioDepthQuestions} from "./ks3Year8RatioDepthQuestions";
import {year8Units8to10Questions} from "./ks3Year8Units8to10Questions";
import {year9Pack2} from "./ks3Year9Pack2";
import {year9Pack7} from "./ks3Year9Pack7";
import {allKeySkillsCollections,keySkillsQuestionIds} from "./ks3KeySkills";

const auditedPhases=["7.8-p1","7.9-p2","8.1-p2","8.10-p2","9.2-p1","9.7-p2"];
const levelNames=["Accessible","Developing","Challenge"];
const previous=[...year7MiniStepQuestions,...year7Units6to10Packs,...year8OpeningQuestions,...year8RatioDepthQuestions,...year8DeepPractice9to12,...year8Units8to10Questions,...year9Pack2,...year9Pack7];
const all=[...previous,...ks3KeySkillsDepthQuestions];
const phaseFor=(id:string)=>ks3KeySkillsDepthPhaseId(id)??miniStepForQuestionId(id)??units6to10PhaseId(id)??year8QuestionPhaseId(id)??(id.match(/^ks3-phase-9-(\d+)-(\d+)-\d+$/)?id.replace(/^ks3-phase-9-(\d+)-(\d+)-\d+$/,"9.$1-p$2"):null);
describe("KS3 Key Skills depth question bank",()=>{
 it("adds 42 unique original questions in the correct phases and difficulty levels",()=>{
  expect(ks3KeySkillsDepthQuestions).toHaveLength(42);
  expect(new Set(ks3KeySkillsDepthQuestions.map(q=>q.id)).size).toBe(42);
  expect(new Set(ks3KeySkillsDepthQuestions.map(q=>q.prompt.toLowerCase().trim())).size).toBe(42);
  for(const phase of auditedPhases)for(const level of levelNames){
   const questions=ks3KeySkillsDepthQuestions.filter(q=>ks3KeySkillsDepthPhaseId(q.id)===phase&&q.difficulty===level);
   expect(questions.length,phase+" "+level).toBe(phase.startsWith("7.")?3:2);
   expect(questions.every(q=>q.prompt&&q.solution&&q.scaffold&&q.rights==="original")).toBe(true);
  }
 });
 it("raises the audited phase coverage to at least four questions at every difficulty",()=>{
  for(const phase of auditedPhases)for(const level of levelNames){
   const questions=all.filter(q=>phaseFor(q.id)===phase&&q.difficulty===level);
   expect(questions.length,phase+" "+level).toBeGreaterThanOrEqual(4);
  }
 });
 it("incorporates new questions into Key Skills and valid 10-question retrieval selections",()=>{
  for(const phase of auditedPhases){
   const year=Number(phase[0]);
   for(const collection of allKeySkillsCollections.filter(c=>c.year===year&&c.skills.some(s=>s.phaseIds.includes(phase)))){
    const pool=keySkillsQuestionIds(collection,all,phaseFor);
    expect(pool.length,collection.id).toBeGreaterThan(0);
    for(const skill of collection.skills.filter(s=>s.phaseIds.includes(phase))){
      const ids=keySkillsQuestionIds(collection,all,phaseFor,skill.id);
      expect(ids.some(id=>id.startsWith("ks3-key-depth-2026-")),collection.id+" "+skill.id).toBe(true);
    }
   }
  }
 });
 it("protects representative mathematical answer keys from regressions",()=>{
  const q=ks3KeySkillsDepthQuestions;
  expect(q[4].solution).toContain("70");
  expect(q[11].solution).toContain("−9");
  expect(q[17].solution).toContain("48°");
  expect(q[23].solution).toContain("£200");
  expect(q[29].solution).toContain("−2 < x ≤ 5");
  expect(q[35].solution).toContain("£150");
 });
});
