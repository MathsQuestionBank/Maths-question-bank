import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {visualForQuestion} from "./ks3QuestionVisualData";
import KS3QuestionVisual from "./KS3QuestionVisual";
describe("Year 8 geometry drawings",()=>{
 const cases=[
  ["ks3-phase-8-12-2-1","parallel",["63°","x°"]],
  ["ks3-phase-8-12-6-2","perpendicular-bisector",["7 cm"]],
  ["ks3-phase-8-13-1-2","trapezium",["8 cm","14 cm","5 cm"]],
  ["ks3-phase-8-13-2-2","corner-cut",["12 cm","8 cm","4 cm","3 cm"]],
  ["ks3-phase-8-13-3-3","annulus",["7 m","4 m"]]
 ] as const;
 it("uses correct geometry type, labelled givens and accessible inline SVG",()=>{
  for(const [id,kind,labels] of cases){
   const v=visualForQuestion(id);
   expect(v?.type,id).toBe("year8-geometry");
   if(v?.type!=="year8-geometry")continue;
   expect(v.kind).toBe(kind);
   const html=renderToStaticMarkup(<KS3QuestionVisual visual={v}/>);
   expect(html).toContain("<svg");
   expect(html).toContain('role="img"');
   for(const label of labels)expect(html,id).toContain(label);
   expect(html).not.toContain("Answer:");
  }
 });
 it("preserves the measured trapezium, cut corner and concentric radius proportions",()=>{
  const t=renderToStaticMarkup(<KS3QuestionVisual visual={visualForQuestion("ks3-phase-8-13-1-2")}/>);
  expect(t).toContain("M60 183 L340 183 L290 83 L130 83 Z"); // 280:160:100 -> 14:8:5
  const l=renderToStaticMarkup(<KS3QuestionVisual visual={visualForQuestion("ks3-phase-8-13-2-2")}/>);
  expect(l).toContain("M65 245 H365 V120 H265 V45 H65 Z"); // 12x8 minus 4x3
  const ring=renderToStaticMarkup(<KS3QuestionVisual visual={visualForQuestion("ks3-phase-8-13-3-3")}/>);
  expect(ring).toContain('r="105"');expect(ring).toContain('r="60"'); // 7:4
 });
});