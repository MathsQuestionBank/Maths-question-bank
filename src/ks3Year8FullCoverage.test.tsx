import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import KS3MathText,{parseKS3MathText} from "./KS3MathText";
import {year8DepartmentMiniSteps,year8Units} from "./ks3Year8Curriculum";
import {year8OpeningQuestions,year8QuestionPhaseId} from "./ks3Year8OpeningQuestions";
import {year8FractionsQuestions} from "./ks3Year8FractionsQuestions";
import {year8CartesianQuestions} from "./ks3Year8CartesianQuestions";
import {year8RatioDepthQuestions} from "./ks3Year8RatioDepthQuestions";
import {year8FractionsCartesianDepthQuestions} from "./ks3Year8FractionsCartesianDepthQuestions";
import {year8DeepPractice5to8} from "./ks3Year8DeepPractice5to8";
import {year8DeepPractice9to12} from "./ks3Year8DeepPractice9to12";
import {year8DeepPractice13to16} from "./ks3Year8DeepPractice13to16";
import {year8Units5to7Questions} from "./ks3Year8Units5to7Questions";
import {year8Units8to10Questions} from "./ks3Year8Units8to10Questions";
import {year8Units11to13Questions} from "./ks3Year8Units11to13Questions";
import {year8Units14to16Questions} from "./ks3Year8Units14to16Questions";
import {visualForQuestion} from "./ks3QuestionVisualData";
const all=[...year8OpeningQuestions,...year8RatioDepthQuestions,...year8FractionsCartesianDepthQuestions,...year8DeepPractice5to8,...year8DeepPractice9to12,...year8DeepPractice13to16,...year8FractionsQuestions,...year8CartesianQuestions,...year8Units5to7Questions,...year8Units8to10Questions,...year8Units11to13Questions,...year8Units14to16Questions];
describe("Year 8 complete differentiated scheme resources",()=>{
 it("covers every department topic and phase with three distinct levels",()=>{
  expect(year8Units).toHaveLength(16);
  expect(year8DepartmentMiniSteps).toHaveLength(56);
  expect(year8DepartmentMiniSteps.every(p=>p.objectives.length>0)).toBe(true);
  expect(all).toHaveLength(351);
  expect(new Set(all.map(q=>q.id)).size).toBe(all.length);
  const levels=["Accessible","Developing","Challenge"];
  for(const phase of year8DepartmentMiniSteps){
   const qs=all.filter(q=>year8QuestionPhaseId(q.id)===phase.id);
   expect(qs.length,phase.id).toBeGreaterThanOrEqual(3);
   expect(new Set(qs.map(q=>q.difficulty)),phase.id).toEqual(new Set(levels));
   expect(qs.every(q=>q.unit===phase.unit&&q.year===8&&q.rights==="original"&&q.prompt.length>=12&&q.solution.length>=3&&q.scaffold.length>=12),phase.id).toBe(true);
  }
 });
 it("preserves every fraction string through the stacked maths parser",()=>{
  for(const q of all){
   for(const value of [q.prompt,q.solution,q.scaffold]){
    const tokens=parseKS3MathText(value);
    expect(tokens.map(t=>t.type==="text"?t.value:`${t.numerator}/${t.denominator}`).join(""),q.id).toBe(value);
    if(q.unit==="8.3"){
     const html=renderToStaticMarkup(<p className="ks3-prompt"><KS3MathText text={value}/></p>);
     expect(html).not.toContain("<div");
    }
   }
  }
 });
 it("keeps student graphics to known inputs, without adding answers",()=>{
  const visual=visualForQuestion("ks3-phase-8-14-2-3");
  expect(visual?.type).toBe("cartesian");
  if(visual?.type==="cartesian"){
   expect(visual.points.map(p=>[p.x,p.y])).toEqual([[-2,1],[-1,4],[2,1]]);
   expect(visual.lines?.[0]).toMatchObject({orientation:"vertical",value:1});
  }
  const scatter=visualForQuestion("ks3-phase-8-5-2-1");
  expect(scatter?.type).toBe("composite");
  if(scatter?.type==="composite"){
   const graph=scatter.parts.find(p=>p.type==="graph");
   expect(graph?.type).toBe("graph");
   if(graph?.type==="graph")expect(graph.points).toEqual([]);
  }
 });
});