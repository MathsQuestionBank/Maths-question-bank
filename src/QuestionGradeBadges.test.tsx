import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import QuestionGradeBadges from "./QuestionGradeBadges";
import type {BankQuestion} from "./questionData";

const base={tier:"Foundation" as const,gradePerformance:{1:null,2:null,3:0,4:77.8559249786871,5:null}};
const render=(overrides:Partial<BankQuestion>={})=>renderToStaticMarkup(<QuestionGradeBadges question={{...base,...overrides}} targetGrade="4"/>);
const note="Shadow questions do not have historical grade performance data.";
describe("Question grade badges",()=>{
 it("retains all ordinary grade badges, rounding, zero and target highlight",()=>{
  const html=render();
  expect(html).toContain("Historical average marks by final student grade");
  expect(html).toContain("G3: 0%");
  expect(html).toContain('class="target">G4: 77.86%');
  expect(html).toContain("G5: —");
  expect(html).not.toContain(note);
 });
 it("does not mistake a missing-data original for a shadow",()=>{
  const html=render({gradePerformance:{}});
  expect(html).toContain("G1: —");
  expect(html).toContain("G5: —");
  expect(html).not.toContain(note);
 });
 it("replaces grades on actual shadow questions with one note, even with stale percentages",()=>{
  for(const shadow of [{shadowPaperId:"shadow-paper"},{shadowOfQuestionId:"original-id"},{shadowPublicationState:"published" as const}]){
   const html=render(shadow);
   expect(html).toContain(note);
   expect(html).not.toContain("G1:");
   expect(html).not.toContain("77.86%");
   expect(html).not.toContain("Historical average marks by final student grade");
  }
 });
});
