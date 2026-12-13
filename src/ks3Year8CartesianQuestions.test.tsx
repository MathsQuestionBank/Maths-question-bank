import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import KS3QuestionVisual from "./KS3QuestionVisual";
import {visualForQuestion} from "./ks3QuestionVisualData";
import {year8CartesianQuestions} from "./ks3Year8CartesianQuestions";
import {year8DepartmentMiniSteps} from "./ks3Year8Curriculum";
import {year8QuestionPhaseId} from "./ks3Year8OpeningQuestions";
describe("Year 8 8.4 Cartesian plane content and diagrams",()=>{
 it("covers the six exact teaching phases with all three difficulty levels",()=>{
  const phases=year8DepartmentMiniSteps.filter(p=>p.unit==="8.4");
  expect(phases).toHaveLength(6);
  expect(phases.every(p=>p.objectives.length>0)).toBe(true);
  expect(year8CartesianQuestions).toHaveLength(18);
  expect(new Set(year8CartesianQuestions.map(q=>q.id)).size).toBe(18);
  for(let i=1;i<=6;i++){
   const qs=year8CartesianQuestions.filter(q=>year8QuestionPhaseId(q.id)===`8.4-p${i}`);
   expect(qs).toHaveLength(3);
   expect(qs.map(q=>q.difficulty)).toEqual(["Accessible","Developing","Challenge"]);
   expect(qs.every(q=>q.year===8&&q.rights==="original"&&!!q.solution&&!!q.scaffold)).toBe(true);
  }
 });
 it("has an accurately scaled grid for every question with no answer-leak points",()=>{
  const expectedPoints:Record<string,[number,number][]> ={
   "ks3-phase-8-4-1-1":[[3,2],[-4,1],[-2,-3],[5,-2]],
   "ks3-phase-8-4-1-3":[[-4,-2],[1,-2],[3,2]],
   "ks3-phase-8-4-2-1":[[2,-3]],
   "ks3-phase-8-4-4-3":[[-1,-1],[3,7]],
   "ks3-phase-8-4-6-1":[[2,2],[6,2]],
   "ks3-phase-8-4-6-2":[[-4,3],[6,-1]],
   "ks3-phase-8-4-6-3":[[-3,4],[2,-1]]
  };
  for(const q of year8CartesianQuestions){
   const data=visualForQuestion(q.id);
   const v=data?.type==="composite"?data.parts.find(p=>p.type==="cartesian"):data;
   expect(v?.type,q.id).toBe("cartesian");
   if(!v||v.type!=="cartesian")continue;
   expect(v.xMin).toBeLessThan(0);expect(v.xMax).toBeGreaterThan(0);
   expect(v.yMin).toBeLessThan(0);expect(v.yMax).toBeGreaterThan(0);
   expect(v.points.map(p=>[p.x,p.y])).toEqual(expectedPoints[q.id]??[]);
   expect(v.points.every(p=>p.x>=v.xMin&&p.x<=v.xMax&&p.y>=v.yMin&&p.y<=v.yMax)).toBe(true);
   const markup=renderToStaticMarkup(<KS3QuestionVisual visual={v}/>);
   expect(markup).toContain("ks3-coordinate-grid");
   expect(markup).toContain('role="img"');
  }
 });
 it("keeps mathematical key answers right",()=>{
  const answer=(step:string)=>year8CartesianQuestions.find(q=>q.step===step)?.solution??"";
  expect(answer("Missing vertex of parallelogram")).toContain("(−2,2)");
  expect(answer("Rectangle from line equations")).toContain("42 square units");
  expect(answer("Plot direct proportion line")).toContain("gradient 2");
  expect(answer("Find a linear equation from two points")).toContain("y = 2x + 1");
  expect(answer("Cubic graph with negative coordinates")).toContain("−6, 0, 0, 0, 6");
  expect(answer("Find missing endpoint")).toContain("B(7,−6)");
 });
});
describe("Cartesian axis titles",()=>{
 it("places the x label beside the positive horizontal axis on the reported Year 8 grid",()=>{
  const visual=visualForQuestion("ks3-phase-8-4-1-4");
  if(visual?.type!=="cartesian")throw Error("Expected the reported coordinate grid");
  const markup=renderToStaticMarkup(<KS3QuestionVisual visual={visual}/>);
  expect(markup).toMatch(/<line x1="48" y1="212" x2="468" y2="212"[^>]*opacity="1"/);
  expect(markup).toMatch(/<text x="481" y="217"[^>]*>x<\/text>/);
  expect(markup).toMatch(/<text x="255" y="15"[^>]*>y<\/text>/);
  expect(markup).not.toMatch(/<text x="258" y="439"[^>]*>x<\/text>/);
 });
 it("preserves the centred contextual axis title on real-life graphs",()=>{
  const visual=visualForQuestion("ks3-phase-9-1-5-2");
  if(visual?.type!=="cartesian")throw Error("Expected a real-life coordinate grid");
  const markup=renderToStaticMarkup(<KS3QuestionVisual visual={visual}/>);
  expect(markup).toMatch(/<text x="258" y="439"[^>]*>Extra data \(GB\)<\/text>/);
  expect(markup).toMatch(/<text[^>]*rotate\(-90 16 212\)[^>]*>Monthly cost \(£\)<\/text>/);
 });
});
