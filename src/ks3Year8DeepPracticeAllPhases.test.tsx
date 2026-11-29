import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {year8DeepPractice5to8} from "./ks3Year8DeepPractice5to8";
import {year8DeepPractice9to12} from "./ks3Year8DeepPractice9to12";
import {year8DeepPractice13to16} from "./ks3Year8DeepPractice13to16";
import {year8DepartmentMiniSteps} from "./ks3Year8Curriculum";
import {year8QuestionPhaseId} from "./ks3Year8OpeningQuestions";
import {visualForQuestion} from "./ks3QuestionVisualData";
import KS3QuestionVisual from "./KS3QuestionVisual";
import KS3MathText,{parseKS3MathText} from "./KS3MathText";

const expansion=[...year8DeepPractice5to8,...year8DeepPractice9to12,...year8DeepPractice13to16];
describe("Year 8 objective-level second practice pack",()=>{
 it("has 123 distinct original questions, precisely three for each phase 8.5–8.16",()=>{
  expect(expansion).toHaveLength(123);
  expect(new Set(expansion.map(q=>q.id)).size).toBe(123);
  const phases=year8DepartmentMiniSteps.filter(p=>Number(p.unit.slice(2))>=5);
  expect(phases).toHaveLength(41);
  for(const p of phases){
   const qs=expansion.filter(q=>year8QuestionPhaseId(q.id)===p.id);
   expect(qs,p.id).toHaveLength(3);
   expect(qs.map(q=>q.difficulty)).toEqual(["Accessible","Developing","Challenge"]);
   expect(qs.every(q=>q.unit===p.unit&&q.topic&&q.rights==="original"&&q.marks>0&&q.solution&&q.scaffold)).toBe(true);
  }
 });
 it("checks important original worked answer values",()=>{
  const answer=(step:string)=>expansion.find(q=>q.step===step)?.solution??"";
  expect(answer("Median class from grouped data")).toContain("10–20 minutes");
  expect(answer("Two-set Venn counts")).toContain("P(neither)=5/30=1/6");
  expect(answer("Solve an inequality with negative terms")).toContain("x > −4");
  expect(answer("Compare two sequence rules")).toContain("first position n=6");
  expect(answer("Combine three index laws")).toContain("4a⁴");
  expect(answer("Reverse two percentage changes")).toContain("300");
  expect(answer("Combine negative fractional powers")).toContain("27/8");
  expect(answer("Polygon angle-sum reasoning")).toContain("n=13");
  expect(answer("Diagonal properties of a rhombus")).toContain("96 cm²");
  expect(answer("Rearrange trapezium area formula")).toContain("h=6 cm");
  expect(answer("L-shape perimeter")).toContain("42 cm");
  expect(answer("Find radius from exact area")).toContain("r=7 cm");
  expect(answer("Reflect in the line y=x")).toContain("A′(2,1)");
  expect(answer("Estimate a square root")).toContain("7.6");
  expect(answer("Volume conversion in context")).toContain("120 L");
 });
 it("keeps every ordinary fraction inline and vertically stacked on screen",()=>{
  for(const q of expansion){
   for(const v of [q.prompt,q.solution,q.scaffold]){
    expect(parseKS3MathText(v).map(t=>t.type==="text"?t.value:`${t.numerator}/${t.denominator}`).join(""),q.id).toBe(v);
   }
  }
  const q=expansion.find(q=>q.step==="Combine negative fractional powers");
  const html=renderToStaticMarkup(<p><KS3MathText text={q!.prompt}/></p>);
  expect(html).toContain("<sup");
  expect(html).toContain('class="ks3-math-fraction"');
  expect(html).not.toContain("<div");
 });
 it("provides blank data-chart plotting coordinates, not completed data points",()=>{
  for(const id of ["ks3-phase-8-5-2-4","ks3-phase-8-5-2-5","ks3-phase-8-5-2-6"]){
   const v=visualForQuestion(id);
   expect(v?.type).toBe("composite");
   if(v?.type!=="composite")continue;
   expect(v.parts.map(p=>p.type)).toEqual(["table","graph"]);
   const g=v.parts[1];if(g.type==="graph")expect(g.points).toEqual([]);
   expect(renderToStaticMarkup(<KS3QuestionVisual visual={v}/>)).toContain("ks3-coordinate-grid");
  }
  expect(visualForQuestion("ks3-phase-8-6-2-5")).toMatchObject({type:"venn",total:30});
 });
 it("renders reflection mirror lines and mathematically scaled dimension graphics",()=>{
  const ref=visualForQuestion("ks3-phase-8-14-2-5");
  expect(ref?.type).toBe("cartesian");
  if(ref?.type==="cartesian"){
   expect(ref.lines).toEqual([{orientation:"diagonal",value:0,label:"y = x"}]);
   expect(ref.points).toHaveLength(3);
   expect(renderToStaticMarkup(<KS3QuestionVisual visual={ref}/>)).toContain("stroke-dasharray");
  }
  const shapes:[string,string,string[]][]=[
   ["ks3-phase-8-12-3-5","rhombus-diagonals",["12 cm","16 cm"]],
   ["ks3-phase-8-13-1-5","trapezium-unknown-height",["10 cm","14 cm","72 cm²"]],
   ["ks3-phase-8-13-2-4","corner-cut-10-7",["10 cm","7 cm","4 cm","2 cm"]],
   ["ks3-phase-8-13-2-5","corner-cut-12-9",["12 cm","9 cm","5 cm","3 cm"]],
   ["ks3-phase-8-13-2-6","rect-hole",["15 cm","10 cm","6 cm","4 cm"]]
  ];
  for(const [id,kind,labels] of shapes){
   const v=visualForQuestion(id);
   expect(v).toMatchObject({type:"year8-geometry",kind});
   const html=renderToStaticMarkup(<KS3QuestionVisual visual={v}/>);
   for(const label of labels)expect(html,id).toContain(label);
   expect(html).toContain("<svg");
  }
 });
});