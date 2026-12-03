import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import KS3MathText,{parseKS3MathText} from "./KS3MathText";
import KS3QuestionVisual from "./KS3QuestionVisual";
import {visualForQuestion} from "./ks3QuestionVisualData";
import {year8FractionsCartesianDepthQuestions as questions} from "./ks3Year8FractionsCartesianDepthQuestions";
import {year8DepartmentMiniSteps} from "./ks3Year8Curriculum";
import {year8QuestionPhaseId} from "./ks3Year8OpeningQuestions";

describe("Year 8 fractions and Cartesian objective depth",()=>{
 it("adds four fractions questions per 8.3 phase and three coordinate questions per 8.4 phase",()=>{
  expect(questions).toHaveLength(30);
  expect(new Set(questions.map(q=>q.id)).size).toBe(30);
  for(const unit of ["8.3","8.4"]){
   const phases=year8DepartmentMiniSteps.filter(p=>p.unit===unit);
   expect(phases).toHaveLength(unit==="8.3"?3:6);
   for(const phase of phases){
    const tasks=questions.filter(q=>year8QuestionPhaseId(q.id)===phase.id);
    expect(tasks,phase.id).toHaveLength(unit==="8.3"?4:3);
    expect(new Set(tasks.map(q=>q.difficulty))).toEqual(new Set(["Accessible","Developing","Challenge"]));
    expect(tasks.every(q=>q.prompt&&q.solution&&q.scaffold&&q.rights==="original"&&q.year===8)).toBe(true);
   }
  }
 });
 it("renders stacked fractions inline without losing surrounding text",()=>{
  for(const q of questions.filter(q=>q.unit==="8.3")){
   for(const value of [q.prompt,q.solution,q.scaffold]){
    expect(parseKS3MathText(value).map(t=>t.type==="text"?t.value:`${t.numerator}/${t.denominator}`).join("")).toBe(value);
    const html=renderToStaticMarkup(<p><KS3MathText text={value}/></p>);
    if(/\d+[a-z]?\/\d+/i.test(value))expect(html).toContain('class="ks3-math-fraction"');
    expect(html).not.toContain("<div");
   }
  }
 });
 it("has 18 readable coordinate grids; all plotted points are givens, never sought answers",()=>{
  const givens:Record<string,[number,number][]> ={
   "ks3-phase-8-4-1-5":[[-1,-1],[3,-1],[3,3]],
   "ks3-phase-8-4-1-6":[[-2,1],[3,1],[5,4]],
   "ks3-phase-8-4-2-4":[[-2,4]],
   "ks3-phase-8-4-3-6":[[-3,5],[1,-3]],
   "ks3-phase-8-4-4-6":[[0,-2],[3,7]],
   "ks3-phase-8-4-6-4":[[-2,-4],[-2,2]],
   "ks3-phase-8-4-6-5":[[-5,-3],[3,5]],
   "ks3-phase-8-4-6-6":[[-4,-3],[-1,2]]
  };
  for(const q of questions.filter(q=>q.unit==="8.4")){
   const v=visualForQuestion(q.id);
   const graph=v?.type==="composite"?v.parts.find(p=>p.type==="cartesian"):v;
   expect(graph?.type,q.id).toBe("cartesian");
   if(graph?.type!=="cartesian")continue;
   expect(graph.xMin).toBeLessThan(0);expect(graph.xMax).toBeGreaterThan(0);
   expect(graph.yMin).toBeLessThan(0);expect(graph.yMax).toBeGreaterThan(0);
   expect(graph.points.map(p=>[p.x,p.y])).toEqual(givens[q.id]??[]);
   expect(graph.points.every(p=>p.x>=graph.xMin&&p.x<=graph.xMax&&p.y>=graph.yMin&&p.y<=graph.yMax)).toBe(true);
   const markup=renderToStaticMarkup(<KS3QuestionVisual visual={v}/>);
   expect(markup).toContain("ks3-coordinate-grid");
   if(v?.type==="composite"){
    expect(v.parts[0].type).toBe("table");
    if(v.parts[0].type==="table")expect(v.parts[0].rows[0].slice(1).every(x=>x===null)).toBe(true);
   }
  }
 });
 it("checks exact answer keys for the more challenging additions",()=>{
  const sol=(name:string)=>questions.find(q=>q.step===name)?.solution??"";
  expect(sol("Product cancellation")).toContain("2/9");
  expect(sol("Fraction quotient simplification")).toContain("2/3");
  expect(sol("Fractional area of a rectangle")).toContain("3/10 m²");
  expect(sol("Mixed number multiplied by a fraction")).toContain("1 1/2");
  expect(sol("Coordinate shape with missing point")).toContain("(1.5,2.5)");
  expect(sol("Area between coordinate lines")).toContain("perimeter 26");
  expect(sol("Equation from given points")).toContain("y = 3x − 2");
  expect(sol("Explore a cubic graph")).toContain("−8,−1,0,1,8");
 });
});