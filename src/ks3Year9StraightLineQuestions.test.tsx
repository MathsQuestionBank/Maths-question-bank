import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {year9Curriculum,year9Units,year9DepartmentMiniSteps} from "./ks3Year9Curriculum";
import {year9StraightLineQuestions,year9QuestionPhaseId} from "./ks3Year9StraightLineQuestions";
import {visualForQuestion} from "./ks3QuestionVisualData";
import KS3QuestionVisual from "./KS3QuestionVisual";
import KS3MathText,{parseKS3MathText} from "./KS3MathText";

describe("Year 9 straight line graphs scheme and student resources",()=>{
 it("preserves the five Year 9 9.1 phases and exact department learning objectives",()=>{
  expect(year9Units).toHaveLength(17);
  expect(year9Units[0]).toEqual({code:"9.1",topic:"Straight line graphs"});
  expect(year9Curriculum).toHaveLength(17);
  expect(year9DepartmentMiniSteps).toHaveLength(57);
  expect(year9DepartmentMiniSteps.slice(0,5).map(p=>p.intention)).toEqual([
   "To draw straight lines parallel to the axis, y=x and y=-x",
   "To use a table of values to plot straight line graphs",
   "To use y=mx+c to draw and recognise graphs",
   "To rearrange y=mx+c",
   "To interpret and use real-life graphs"
  ]);
  expect(year9DepartmentMiniSteps.slice(0,5).map(p=>p.objectives.length)).toEqual([4,4,11,2,2]);
 });
 it("has six original questions per phase, including two of each difficulty",()=>{
  expect(year9StraightLineQuestions).toHaveLength(30);
  expect(new Set(year9StraightLineQuestions.map(q=>q.id)).size).toBe(30);
  for(let p=1;p<=5;p++){
   const phase=year9StraightLineQuestions.filter(q=>year9QuestionPhaseId(q.id)===`9.1-p${p}`);
   expect(phase).toHaveLength(6);
   expect(phase.map(q=>q.difficulty)).toEqual(["Accessible","Accessible","Developing","Developing","Challenge","Challenge"]);
   expect(phase.every(q=>q.year===9&&q.unit==="9.1"&&q.marks>0&&q.rights==="original"&&q.prompt&&q.solution&&q.scaffold)).toBe(true);
  }
 });
 it("includes 30 diagram assets with no plotted answers and valid coordinate bounds",()=>{
  for(const q of year9StraightLineQuestions){
   const v=visualForQuestion(q.id);
   expect(v,q.id).toBeDefined();
   expect(["cartesian","composite","table"].includes(v!.type),q.id).toBe(true);
   const parts=v?.type==="composite"?v.parts:[v];
   for(const part of parts){
    if(part?.type!=="cartesian")continue;
    expect(part.points.every(p=>p.x>=part.xMin&&p.x<=part.xMax&&p.y>=part.yMin&&p.y<=part.yMax),q.id).toBe(true);
    const html=renderToStaticMarkup(<KS3QuestionVisual visual={part}/>);
    expect(html).toContain("ks3-coordinate-grid");
    expect(html).toContain('role="img"');
   }
  }
  expect(visualForQuestion("ks3-phase-9-1-3-6")).toMatchObject({type:"cartesian",points:[{x:-2,y:5,name:"A"},{x:2,y:-3,name:"B"}]});
  const t=visualForQuestion("ks3-phase-9-1-2-5");
  expect(t?.type).toBe("composite");
  if(t?.type==="composite"){
   expect(t.parts.map(p=>p.type)).toEqual(["table","cartesian"]);
   const tbl=t.parts[0];
   if(tbl.type==="table")expect(tbl.rows[0].slice(1)).toEqual([null,null,null,null,null]);
  }
 });
 it("keeps negative and fractional gradients mathematically consistent",()=>{
  const sol=(step:string)=>year9StraightLineQuestions.find(q=>q.step===step)?.solution??"";
  expect(sol("Intersection of three given lines")).toContain("(−3,3)");
  expect(sol("Fractional gradient plotting")).toContain("−4,−3,−2,−1,0");
  expect(sol("Negative fractional gradient")).toContain("7,4,1,−2,−5");
  expect(sol("Perpendicular gradients")).toContain("y=3x−2");
  expect(sol("Find equation from two non-axis points")).toContain("y=−2x+1");
  expect(sol("Rearrange with negative y")).toContain("y=3/2 x−5");
  expect(sol("Perpendicular lines after rearrangement")).toContain("3/2");
  expect(sol("Compare two taxi companies")).toContain("x=8 miles");
  expect(sol("Interpret a linear cooling model")).toContain("t=15 minutes");
 });
 it("renders fractional slope equations with inline stacked fractions",()=>{
  const sample="For y = −3/2 x + 1, work out y when x=4.";
  expect(parseKS3MathText(sample).map(t=>t.type==="text"?t.value:`${t.numerator}/${t.denominator}`).join("")).toBe(sample);
  const html=renderToStaticMarkup(<p><KS3MathText text={sample}/></p>);
  expect(html).toContain('class="ks3-math-fraction"');
  expect(html).not.toContain("<div");
 });
});