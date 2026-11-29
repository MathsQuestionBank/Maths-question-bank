import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import KS3MathText,{parseKS3MathText} from "./KS3MathText";
import {year8FractionsQuestions} from "./ks3Year8FractionsQuestions";
import {year8DepartmentMiniSteps} from "./ks3Year8Curriculum";
import {year8QuestionPhaseId} from "./ks3Year8OpeningQuestions";
import {visualForQuestion} from "./ks3QuestionVisualData";
describe("Year 8 8.3 fraction bank",()=>{
 it("matches all three school phases and has differentiated original questions",()=>{
  expect(year8DepartmentMiniSteps.filter(p=>p.unit==="8.3")).toHaveLength(3);
  expect(year8FractionsQuestions).toHaveLength(15);
  expect(new Set(year8FractionsQuestions.map(q=>q.id)).size).toBe(15);
  for(let p=1;p<=3;p++){
   const list=year8FractionsQuestions.filter(q=>year8QuestionPhaseId(q.id)===`8.3-p${p}`);
   expect(list).toHaveLength(5);
   expect(new Set(list.map(q=>q.difficulty))).toEqual(new Set(["Accessible","Developing","Challenge"]));
   expect(list.every(q=>q.year===8&&q.rights==="original"&&!!q.solution&&!!q.scaffold)).toBe(true);
  }
 });
 it("keeps fraction calculations mathematically consistent",()=>{
  const byStep=(step:string)=>year8FractionsQuestions.find(q=>q.step===step)?.solution??"";
  expect(byStep("Product of unit fractions")).toContain("1/12");
  expect(byStep("Multiply and simplify")).toContain("1/6");
  expect(byStep("Cancel before multiplication")).toContain("3/10");
  expect(byStep("Fraction divided by fraction")).toContain("5/4");
  expect(byStep("Decimal converted before division")).toContain("= 2.");
  expect(byStep("Algebraic fraction multiplication")).toContain("2x/3");
  expect(byStep("Algebraic fraction division")).toContain("3a/4");
  expect(byStep("Mixed-number sharing in context")).toContain("6 full cups");
 });
 it("renders full equations with inline stacked fractions, not text slash fragments",()=>{
  for(const q of year8FractionsQuestions){
   for(const text of [q.prompt,q.solution]){
    const tokens=parseKS3MathText(text);
    expect(tokens.map(t=>t.type==="text"?t.value:`${t.numerator}/${t.denominator}`).join("")).toBe(text);
    const markup=renderToStaticMarkup(<p className="ks3-prompt"><KS3MathText text={text}/></p>);
    if(text.match(/\d+[a-z]?\/\d+/i))expect(markup).toContain('class="ks3-math-fraction"');
    expect(markup).not.toContain("<div");
   }
  }
  const sample=renderToStaticMarkup(<p><KS3MathText text="3/4 × 2/3 = 6/12 = 1/2"/></p>);
  expect((sample.match(/class="ks3-math-fraction"/g)||[])).toHaveLength(4);
  expect(sample).toContain("<span> × </span>");
  expect(sample).toContain("<span> = </span>");
 });
 it("provides a blank partition grid without leaking the overlap answer",()=>{
  const visual=visualForQuestion("ks3-phase-8-3-1-3");
  expect(visual?.type).toBe("table");
  if(visual?.type==="table"){
   expect(visual.header).toHaveLength(4);
   expect(visual.rows).toHaveLength(3);
   expect(visual.rows.flat().every(v=>v===null)).toBe(true);
  }
 });
});