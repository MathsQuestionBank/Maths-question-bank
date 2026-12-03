import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import KS3QuestionVisual from "./KS3QuestionVisual";
import KS3MathText from "./KS3MathText";
import {visualForQuestion} from "./ks3QuestionVisualData";
import {year8Units14to16Questions} from "./ks3Year8Units14to16Questions";
const visual=(id:string)=>{const v=visualForQuestion(id);expect(v,id).toBeDefined();return v;};
describe("Year 8 teacher QA fixes for nine resources",()=>{
 it("has no headings or pre-shaded cells in the 4 by 3 fraction area model",()=>{
  const v=visual("ks3-phase-8-3-1-3");
  expect(v).toMatchObject({type:"area-grid",columns:4,rows:3});
  const html=renderToStaticMarkup(<KS3QuestionVisual visual={v}/>);
  expect(html).not.toContain("Column 1");expect(html).not.toContain("<table");
  expect(html).toContain("<svg");expect(html).not.toContain("<rect fill=");
 });
 it("provides values table followed by blank coordinate axes for y = 3x + 1",()=>{
  const v=visual("ks3-phase-8-4-4-1");
  expect(v?.type).toBe("composite");
  if(v?.type==="composite"){
   expect(v.parts.map(p=>p.type)).toEqual(["table","cartesian"]);
   const t=v.parts[0];if(t.type==="table"){
    expect(t.header).toEqual(["x","−1","0","1","2"]);
    expect(t.rows).toEqual([["y",null,null,null,null]]);
   }
  }
 });
 it("gives given scatter pairs in a table without plotting answers",()=>{
  const v=visual("ks3-phase-8-5-2-1");
  expect(v?.type).toBe("composite");
  if(v?.type==="composite"){
   expect(v.parts[0]).toMatchObject({type:"table",rows:[[1,30],[2,40],[3,49],[4,60],[5,70]]});
   expect(v.parts[1]).toMatchObject({type:"graph",points:[]});
  }
 });
 it("shows two adjacent straight-line angles and correct parallel arrow markings",()=>{
  const a=renderToStaticMarkup(<KS3QuestionVisual visual={visual("ks3-phase-8-12-1-1")}/>);
  expect(a).toContain("68°");expect(a).toContain("x°");expect(a).toContain("<svg");
  const p=renderToStaticMarkup(<KS3QuestionVisual visual={visual("ks3-phase-8-12-2-1")}/>);
  expect(p).toContain("63°");expect(p).toContain("x°");
  expect(p).toContain("M348 64 L360 70 L348 76");
  expect(p).not.toContain("parallel line 1");expect(p).not.toContain("parallel line 2");
 });
 it("displays fractional powers as a raised stacked exponent",()=>{
  const html=renderToStaticMarkup(<p><KS3MathText text="Simplify 16^(3/4) × 2⁻²."/></p>);
  expect(html).toContain('class="ks3-math-fraction-exponent"');
  expect(html).toContain("<sup");
  expect(html).toContain('aria-label="16 to the power of 3 over 4"');
  expect(html).toContain('class="ks3-math-fraction-numerator"');
  expect(html).not.toContain("16^(");
 });
 it("supplies bar-chart axes, grouped frequency table and visibly truncated axis example",()=>{
  const bar=visual("ks3-phase-8-15-2-1");
  expect(bar).toMatchObject({type:"bar-axes",categories:["A","B","C","D"],max:12});
  const freq=visual("ks3-phase-8-15-2-3");
  expect(freq?.type).toBe("composite");
  if(freq?.type==="composite"){
   expect(freq.parts[0]).toMatchObject({type:"table",rows:[["0 ≤ t < 10",5],["10 ≤ t < 20",9],["20 ≤ t < 30",6]]});
   expect(freq.parts[1]).toMatchObject({type:"bar-axes",adjacent:true});
  }
  const q=year8Units14to16Questions.find(x=>x.id==="ks3-phase-8-15-2-3");
  expect(q?.prompt).toContain("three touching bars");
  const truncated=visual("ks3-phase-8-15-4-1");
  expect(truncated).toMatchObject({type:"misleading-bars",min:80,values:[90,110]});
  const html=renderToStaticMarkup(<KS3QuestionVisual visual={truncated}/>);
  expect(html).toContain('ks3-misleading-chart');
  expect(html).toContain(">80</text>");
 });
});