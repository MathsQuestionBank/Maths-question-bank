import {describe,it,expect,vi} from "vitest";
vi.mock("./supabase",()=>({supabase:{}}));
import {validateKS3QuestionIds} from "./ks3SavedWorksheets";
describe("KS3 worksheet save validation",()=>{
 it("accepts original Year 7 questions from the topic and phase collections",()=>{
  expect(()=>validateKS3QuestionIds(["ks3-original-7-1-1","ks3-reasoning-7-1-2","ks3-phase-7-1-1"])).not.toThrow();
 });
 it("rejects missing, duplicate and non-KS3 question IDs",()=>{
  expect(()=>validateKS3QuestionIds([])).toThrow();
  expect(()=>validateKS3QuestionIds(["ks3-original-7-1-1","ks3-original-7-1-1"])).toThrow();
  expect(()=>validateKS3QuestionIds(["EDX-JUNE2024-Q1"])).toThrow();
  expect(()=>validateKS3QuestionIds(["ks3-invalid-identifier"])).toThrow();
 });
});
