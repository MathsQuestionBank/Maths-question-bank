import {describe,it,expect} from "vitest";
import {allKeySkillsCollections,keySkillsForYear,keySkillsQuestionIds,weeklyKeySkillsIds} from "./ks3KeySkills";
import {year7KeySkillsPhaseId} from "./ks3Year7KeySkillsQuestions";
import {ks3KeySkillsDepthQuestions,ks3KeySkillsDepthPhaseId} from "./ks3KeySkillsDepthQuestions";
import {year9KeySkillsDepthQuestions,year9KeySkillsDepthPhaseId} from "./ks3Year9KeySkillsDepthQuestions";
import {miniStepForQuestionId} from "./ks3Year7DepartmentMiniSteps";
import {stepPackPhaseId} from "./ks3Year7StepPacks";
import {equalityFdpPackPhaseId} from "./ks3Year7EqualityFdpPacks";
import {units6to10PhaseId} from "./ks3Year7Units6to10Packs";
import {units11to15PhaseId} from "./ks3Year7Units11to15Packs";
import {year8QuestionPhaseId} from "./ks3Year8OpeningQuestions";
import {year9QuestionPhaseId} from "./ks3Year9StraightLineQuestions";
import {year7OriginalQuestions} from "./ks3OriginalYear7Questions";
import {year7MiniStepQuestions} from "./ks3Year7DepartmentMiniSteps";
import {year7StepPacks} from "./ks3Year7StepPacks";
import {year7EqualityFdpPacks} from "./ks3Year7EqualityFdpPacks";
import {year7Units6to10Packs} from "./ks3Year7Units6to10Packs";
import {year7Units11to15Packs} from "./ks3Year7Units11to15Packs";
import {year7KeySkillsQuestions} from "./ks3Year7KeySkillsQuestions";
import {year8OpeningQuestions} from "./ks3Year8OpeningQuestions";
import {year8RatioDepthQuestions} from "./ks3Year8RatioDepthQuestions";
import {year8FractionsCartesianDepthQuestions} from "./ks3Year8FractionsCartesianDepthQuestions";
import {year8DeepPractice5to8} from "./ks3Year8DeepPractice5to8";
import {year8DeepPractice9to12} from "./ks3Year8DeepPractice9to12";
import {year8DeepPractice13to16} from "./ks3Year8DeepPractice13to16";
import {year8FractionsQuestions} from "./ks3Year8FractionsQuestions";
import {year8CartesianQuestions} from "./ks3Year8CartesianQuestions";
import {year8Units5to7Questions} from "./ks3Year8Units5to7Questions";
import {year8Units8to10Questions} from "./ks3Year8Units8to10Questions";
import {year8Units11to13Questions} from "./ks3Year8Units11to13Questions";
import {year8Units14to16Questions} from "./ks3Year8Units14to16Questions";
import {year9StraightLineQuestions} from "./ks3Year9StraightLineQuestions";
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
const all=[...year9KeySkillsDepthQuestions,...ks3KeySkillsDepthQuestions,...year7OriginalQuestions,...year7MiniStepQuestions,...year7StepPacks,...year7EqualityFdpPacks,...year7Units6to10Packs,...year7Units11to15Packs,...year7KeySkillsQuestions,...year8OpeningQuestions,...year8RatioDepthQuestions,...year8FractionsCartesianDepthQuestions,...year8DeepPractice5to8,...year8DeepPractice9to12,...year8DeepPractice13to16,...year8FractionsQuestions,...year8CartesianQuestions,...year8Units5to7Questions,...year8Units8to10Questions,...year8Units11to13Questions,...year8Units14to16Questions,...year9StraightLineQuestions,...year9Pack2,...year9Pack3,...year9Pack4,...year9Pack5,...year9Pack6,...year9Pack7,...year9Pack8,...year9Pack9,...year9Pack10,...year9Pack11,...year9Pack12,...year9Pack13,...year9Pack14,...year9Pack15,...year9Pack16,...year9Pack17];
const getPhase=(id:string)=>year9KeySkillsDepthPhaseId(id)??ks3KeySkillsDepthPhaseId(id)??year7KeySkillsPhaseId(id)??year9QuestionPhaseId(id)??year8QuestionPhaseId(id)??miniStepForQuestionId(id)??stepPackPhaseId(id)??equalityFdpPackPhaseId(id)??units6to10PhaseId(id)??units11to15PhaseId(id);
const maxByTerm:Record<number,Record<string,number>>={
 7:{"Christmas":6,"End of Spring":10,"End of Summer":15},
 8:{"Christmas":7,"End of Spring":11,"End of Summer":16},
 9:{"Christmas":6,"End of Spring":11,"End of Summer":17}
};
describe("full differentiated KS3 Key Skills framework",()=>{
 it("provides all 27 year × checkpoint × tier collections with unique ids",()=>{
  expect(allKeySkillsCollections).toHaveLength(27);
  expect(new Set(allKeySkillsCollections.map(c=>c.id)).size).toBe(27);
  for(const y of [7,8,9] as const){
   const collections=keySkillsForYear(y);
   expect(collections).toHaveLength(9);
   for(const checkpoint of ["Christmas","End of Spring","End of Summer"]){
    const group=collections.filter(c=>c.checkpoint===checkpoint);
    expect(group.map(c=>c.difficulty)).toEqual(["Accessible","Developing","Challenge"]);
   }
  }
 });
 it("maps precise key skills to taught curriculum phases by each checkpoint",()=>{
  for(const c of allKeySkillsCollections){
   const expected=c.year===7&&c.checkpoint!=="Christmas"?12
     :c.year===9&&c.checkpoint==="Christmas"?({Accessible:9,Developing:8,Challenge:8}[c.difficulty])
     :c.year===9&&c.checkpoint==="End of Summer"?({Accessible:8,Developing:7,Challenge:9}[c.difficulty])
     :6;
   expect(c.skills,c.id).toHaveLength(expected);
   for(const skill of c.skills){
    expect(skill.phaseIds.length,c.id+" "+skill.title).toBeGreaterThan(0);
    expect(skill.title.trim().length,c.id+" meaningful skill title").toBeGreaterThan(5);
    if(!c.id.startsWith("y7-christmas-")&&!c.id.startsWith("y9-spring-"))expect(/^(Core |Apply |Reason with )/i.test(skill.title),c.id+" old generic title").toBe(false);
    for(const phaseId of skill.phaseIds){
     const m=/^(7|8|9)\.(\d+)-p\d+$/.exec(phaseId);
     expect(m,phaseId).not.toBeNull();
     expect(Number(m?.[1])).toBe(c.year);
     expect(Number(m?.[2])).toBeLessThanOrEqual(maxByTerm[c.year][c.checkpoint]);
    }
   }
  }
 });
 it("has real, correctly tiered questions for every skill and ten distinct weekly prompts",()=>{
  for(const c of allKeySkillsCollections){
   const yearQs=all.filter(q=>q.year===c.year);
   const allIds=keySkillsQuestionIds(c,yearQs,getPhase);
   expect(allIds.length,c.id+" total").toBeGreaterThanOrEqual(10);
   expect(new Set(allIds).size,c.id).toBe(allIds.length);
   if(!(c.year===7&&c.checkpoint==="Christmas")&&!(c.year===9&&c.checkpoint==="End of Spring"))expect(c.skills.every(skill=>skill.phaseIds.length===1),c.id+" phase-specific skills").toBe(true);
   for(const skill of c.skills){
    const ids=keySkillsQuestionIds(c,yearQs,getPhase,skill.id);
    expect(ids.length,c.id+" "+skill.title).toBeGreaterThan(0);
   }
   for(const version of [1,2,3]){
    const sheet=weeklyKeySkillsIds(c,yearQs,getPhase,version);
    expect(sheet.length,c.id+" "+version).toBe(10);
    expect(new Set(sheet).size,c.id+" "+version).toBe(10);
    expect(sheet.every(id=>allIds.includes(id))).toBe(true);
   }
  }
 });
});
