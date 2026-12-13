import {describe,expect,it} from "vitest";
import reviews from "./bracketSkillReview.json";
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
 it("does not guess from skills, use stale identities, or display an unreviewed description",()=>{
  expect(questionTaskDescription({skill:verified.skill})).toBeUndefined();
  expect(questionTaskDescription({...verified,id:"other-record"})).toBeUndefined();
  expect(questionTaskDescription({...verified,marks:verified.marks+1})).toBeUndefined();
  expect(questionTaskDescription({...verified,sourceId:"toString"})).toBeUndefined();
  expect(questionTaskDescription(reviews.reviews.find(r=>r.needsTeacherReview)!.identity)).toBeUndefined();
 });
});
