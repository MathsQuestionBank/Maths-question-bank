import {describe,expect,it} from "vitest";
import {keySkillsCollections,keySkillsForYear,keySkillsQuestionIds,weeklyKeySkillsIds} from "./ks3KeySkills";
import {year7KeySkillsQuestions,year7KeySkillsPhaseId} from "./ks3Year7KeySkillsQuestions";
import {year7MiniStepQuestions,miniStepForQuestionId} from "./ks3Year7DepartmentMiniSteps";
import {year7StepPacks,stepPackPhaseId} from "./ks3Year7StepPacks";
import {year7EqualityFdpPacks,equalityFdpPackPhaseId} from "./ks3Year7EqualityFdpPacks";
import {year7Units6to10Packs,units6to10PhaseId} from "./ks3Year7Units6to10Packs";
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
const year7=[...year7KeySkillsQuestions,...year7MiniStepQuestions,...year7StepPacks,...year7EqualityFdpPacks,...year7Units6to10Packs];
const year9=[...year9StraightLineQuestions,...year9Pack2,...year9Pack3,...year9Pack4,...year9Pack5,...year9Pack6,...year9Pack7,...year9Pack8,...year9Pack9,...year9Pack10,...year9Pack11];
const phase=(id:string)=>year7KeySkillsPhaseId(id)??year9QuestionPhaseId(id)??miniStepForQuestionId(id)??stepPackPhaseId(id)??equalityFdpPackPhaseId(id)??units6to10PhaseId(id);
describe("KS3 differentiated Key Skills pilots",()=>{
 it("defines six level-specific collections with six named skills each",()=>{
  expect(keySkillsCollections).toHaveLength(6);
  for(const c of keySkillsCollections){
   expect(c.skills).toHaveLength(6);
   expect(new Set(c.skills.map(s=>s.id)).size).toBe(6);
   expect(c.skills.every(s=>s.phaseIds.length>0)).toBe(true);
  }
  expect(keySkillsForYear(8)).toHaveLength(9);
  expect(keySkillsForYear(7).filter(c=>c.checkpoint==="Christmas").map(c=>c.difficulty)).toEqual(["Accessible","Developing","Challenge"]);
  expect(keySkillsForYear(9).filter(c=>c.checkpoint==="End of Spring").map(c=>c.difficulty)).toEqual(["Accessible","Developing","Challenge"]);
 });
 it("only tags phases taught by Christmas in Year 7 or by Spring in Year 9",()=>{
  for(const c of keySkillsCollections){
   const max=c.year===7?6:11;
   expect(c.calculator).toBe(c.year===7?"Non-calculator":"Calculator");
   for(const skill of c.skills)for(const pid of skill.phaseIds){
    const match=/^(7|9)\.(\d+)-p\d+$/.exec(pid);
    expect(match).not.toBeNull();
    expect(Number(match?.[1])).toBe(c.year);
    expect(Number(match?.[2])).toBeLessThanOrEqual(max);
   }
  }
 });
 it("matches existing question IDs and generates editable ten-question selections",()=>{
  for(const c of keySkillsCollections){
   const questions=[...year7,...year9].filter(q=>q.year===c.year);
   const all=keySkillsQuestionIds(c,questions,phase);
   expect(all.length,c.id).toBeGreaterThanOrEqual(10);
   expect(new Set(all).size).toBe(all.length);
   for(const skill of c.skills){
    const ids=keySkillsQuestionIds(c,questions,phase,skill.id);
    expect(ids.length,skill.title).toBeGreaterThan(0);
   }
   const sheet=weeklyKeySkillsIds(c,questions,phase,1);
   expect(sheet.length,c.id).toBe(10);
   expect(new Set(sheet).size).toBe(10);
   expect(sheet.every(id=>all.includes(id))).toBe(true);
  }
 });
});
