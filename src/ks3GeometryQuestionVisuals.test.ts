import {describe,expect,it} from "vitest";
import {ks3GeometryQuestionVisuals} from "./ks3GeometryQuestionVisuals";
import {visualForQuestion} from "./ks3QuestionVisualData";
import {year7OriginalQuestions} from "./ks3OriginalYear7Questions";
import {year7ReasoningExpansion} from "./ks3Year7ReasoningExpansion";
const questions=[...year7OriginalQuestions,...year7ReasoningExpansion];
describe("Year 7 geometry question diagrams",()=>{
 it("provides a unique custom visual for each of the 12 selected questions",()=>{
  expect(Object.keys(ks3GeometryQuestionVisuals)).toHaveLength(12);
  for(const [id,v] of Object.entries(ks3GeometryQuestionVisuals)){
   expect(questions.some(q=>q.id===id)).toBe(true);
   expect(v.type).toBe("geometry-question");
   expect(v.label.length).toBeGreaterThan(15);
   expect(visualForQuestion(id)).toEqual(v);
  }
 });
 it("uses an actual graduated ruler for the 2 cm to 9.5 cm task",()=>{
  expect(visualForQuestion("ks3-original-7-11-1")).toMatchObject({
   type:"geometry-question",kind:"ruler"
  });
 });
 it("shows exactly the given measurements and preserves the unknown",()=>{
  expect(visualForQuestion("ks3-original-7-11-2")).toMatchObject({kind:"triangle-angles",values:[48,67]});
  expect(visualForQuestion("ks3-original-7-12-1")).toMatchObject({kind:"straight-line",values:[73]});
  expect(visualForQuestion("ks3-original-7-12-2")).toMatchObject({kind:"around-point",values:[125,98]});
  expect(visualForQuestion("ks3-original-7-12-3")).toMatchObject({kind:"equal-angles",values:[96]});
  expect(visualForQuestion("ks3-reasoning-7-12-1")).toMatchObject({kind:"right-angle",values:[34]});
  expect(visualForQuestion("ks3-reasoning-7-12-2")).toMatchObject({kind:"isosceles",values:[40]});
  expect(visualForQuestion("ks3-reasoning-7-12-3")).toMatchObject({kind:"isosceles",values:[100]});
 });
 it("keeps map conversion results and impossible triangle conclusions off the diagrams",()=>{
  expect(visualForQuestion("ks3-original-7-11-3")).toMatchObject({kind:"scale-segment",values:[6.5],scale:"1 cm = 4 km"});
  expect(visualForQuestion("ks3-reasoning-7-11-2")).toMatchObject({kind:"scale-segment",values:[7],scale:"1 cm = 3 m"});
  expect(visualForQuestion("ks3-reasoning-7-11-3")).toMatchObject({kind:"three-sides"});
  for(const v of Object.values(ks3GeometryQuestionVisuals)){
   expect(v.label).not.toMatch(/7\.5 cm is the answer|26 km is the answer|impossible triangle/);
  }
 });
});
