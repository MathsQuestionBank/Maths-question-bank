import {describe,expect,it} from "vitest";
import reviews from "./bracketSkillReview.json";
import triangleReviews from "./triangleTaskReview.json";
import {questionTaskDescription} from "./questionTaskDescription";
const verified=reviews.reviews.find(r=>r.identity.sourceId==="EDX-H-JUNE2025-2H-Q09")!.identity;

describe("pupil task descriptions",()=>{
 it("renders specific concise action text for all 22 exactly reviewed items",()=>{
  const items=reviews.reviews.filter(r=>r.status==="source_verified"&&!r.needsTeacherReview);
  expect(items).toHaveLength(22);
  for(const {identity} of items){
   const description=questionTaskDescription(identity);
   expect(description,identity.sourceId).toMatch(/^(Expand|Multiply) /);
   expect(description?.length).toBeLessThan(120);
  }
  expect(questionTaskDescription(verified)).toContain("identify the coefficients and power");
 });
 it.each([
  ["EDX-H-JUNE2022-2H-Q01B","Expand 2 single brackets and simplify"],
  ["EDX-F-JUNE2022-3F-Q17A","Expand single bracket"],
  ["EDX-F-JUNE2023-3F-Q20C","Expand single bracket"],
  ["EDX-F-NOVEMBER2021-1F-Q15A","Expand single bracket"],
  ["EDX-F-NOVEMBER2021-3F-Q17A","Expand single bracket"],
  ["EDX-F-NOVEMBER2023-1F-Q27A","Expand double brackets and simplify"],
  ["EDX-F-NOVEMBER2023-2F-Q22A","Expand 2 single brackets and simplify"],
 ] as const)("preserves the reviewed description after retagging %s", (sourceId, skill)=>{
  const {identity}=reviews.reviews.find(r=>r.identity.sourceId===sourceId)!;
  const before=questionTaskDescription(identity);
  expect(before).toBeTruthy();
  expect(questionTaskDescription({...identity,skill})).toBe(before);
  expect(questionTaskDescription({...identity,skill,marks:identity.marks+1})).toBeUndefined();
  expect(questionTaskDescription({...identity,skill:"Unrelated skill"})).toBeUndefined();
 });
 it("does not guess from skills, use stale identities, or display an unreviewed description",()=>{
  expect(questionTaskDescription({skill:verified.skill})).toBeUndefined();
  expect(questionTaskDescription({...verified,id:"other-record"})).toBeUndefined();
  expect(questionTaskDescription({...verified,marks:verified.marks+1})).toBeUndefined();
  expect(questionTaskDescription({...verified,sourceId:"toString"})).toBeUndefined();
  expect(questionTaskDescription(reviews.reviews.find(r=>r.needsTeacherReview)!.identity)).toBeUndefined();
 });
});

describe("source-checked triangle cards",()=>{
 it("adds a unique and concise task for every reviewed original question part",()=>{
  expect(triangleReviews).toHaveLength(49);
  expect(new Set(triangleReviews.map(r=>r.identity.id)).size).toBe(triangleReviews.length);
  for(const review of triangleReviews){
   expect(questionTaskDescription(review.identity),review.identity.sourceId).toBe(review.description);
   expect(review.description.length).toBeLessThan(120);
  }
 });
 it("distinguishes the side and angle tasks of one multipart question",()=>{
  const partA=triangleReviews.find(r=>r.identity.sourceId==="EDX-F-NOVEMBER2021-2F-Q26A")!.identity;
  const partB=triangleReviews.find(r=>r.identity.sourceId==="EDX-F-NOVEMBER2021-2F-Q26B")!.identity;
  expect(questionTaskDescription(partA)).toMatch(/^Find the side opposite/);
  expect(questionTaskDescription(partB)).toMatch(/^Find an angle/);
 });
 it("does not show a description if any source identity field changed",()=>{
  const {identity}=triangleReviews[0];
  for(const key of Object.keys(identity)){
   expect(questionTaskDescription({...identity,[key]:undefined}),key).toBeUndefined();
  }
  expect(questionTaskDescription({skill:identity.skill})).toBeUndefined();
 });
});
