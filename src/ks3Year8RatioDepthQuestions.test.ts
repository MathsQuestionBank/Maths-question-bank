import {describe,it,expect} from "vitest";
import {year8RatioDepthQuestions} from "./ks3Year8RatioDepthQuestions";
import {year8OpeningQuestions,year8QuestionPhaseId} from "./ks3Year8OpeningQuestions";
import {year8DepartmentMiniSteps} from "./ks3Year8Curriculum";
import {visualForQuestion} from "./ks3QuestionVisualData";
import {parseKS3MathText} from "./KS3MathText";

describe("Year 8 ratio and proportion deep-practice pack",()=>{
 it("adds four distinct original questions to every 8.1 and 8.2 department phase",()=>{
  expect(year8RatioDepthQuestions).toHaveLength(24);
  const unique=new Set([...year8OpeningQuestions,...year8RatioDepthQuestions].map(q=>q.id));
  expect(unique.size).toBe(42);
  for(const unit of ["8.1","8.2"])for(let p=1;p<=3;p++){
   const id=`${unit}-p${p}`;
   expect(year8DepartmentMiniSteps.find(x=>x.id===id)?.objectives.length).toBeGreaterThanOrEqual(2);
   const current=year8OpeningQuestions.filter(q=>year8QuestionPhaseId(q.id)===id);
   const added=year8RatioDepthQuestions.filter(q=>year8QuestionPhaseId(q.id)===id);
   expect(current).toHaveLength(3);expect(added).toHaveLength(4);
   expect(new Set(added.map(q=>q.difficulty))).toEqual(new Set(["Accessible","Developing","Challenge"]));
   expect(added.every(q=>q.year===8&&q.rights==="original"&&q.marks>0&&q.prompt&&q.solution&&q.scaffold)).toBe(true);
  }
 });
 it("checks exact calculation results for scale factors, angles, currency, gradients and recipe constraints",()=>{
  const solution=(step:string)=>year8RatioDepthQuestions.find(q=>q.step===step)?.solution??"";
  expect(solution("Share three ways")).toContain("A=16, B=24, C=32");
  expect(solution("Divide a full-turn angle")).toContain("80°, 120°, 160°");
  expect(solution("Three quantities from fractions")).toContain("3:4:5");
  expect(solution("Negative gradient as rise over run")).toContain("−3/2");
  expect(solution("Recipe limited by one ingredient")).toContain("Maximum 22");
  expect(solution("Convert between two currencies")).toContain("$60");
  expect(solution("Scale drawing in kilometres")).toContain("7 km");
  expect(solution("Similar-shape perimeter and area")).toContain("25:4");
  expect(year8RatioDepthQuestions.find(q=>q.step==="Fractional enlargement")?.prompt).toContain("reduced");
 });
 it("retains exact source text when tokenising stacked fractions",()=>{
  for(const q of year8RatioDepthQuestions)for(const value of [q.prompt,q.solution,q.scaffold]){
   expect(parseKS3MathText(value).map(t=>t.type==="text"?t.value:`${t.numerator}/${t.denominator}`).join("")).toBe(value);
  }
 });
 it("provides only the starting point on a correctly bounded negative-gradient grid",()=>{
  const v=visualForQuestion("ks3-phase-8-1-3-7");
  expect(v).toMatchObject({type:"cartesian",xMin:-5,xMax:5,yMin:-5,yMax:5,points:[{x:-2,y:3,name:"A"}]});
  expect(visualForQuestion("ks3-phase-8-2-1-5")).toMatchObject({type:"table",rows:[[4,250,160],[10,null,null]]});
  const graph=visualForQuestion("ks3-phase-8-2-2-6");
  expect(graph).toMatchObject({type:"graph",points:[[4,10]]});
 });
});