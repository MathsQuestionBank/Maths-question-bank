import JSZip from "jszip";
import {describe,it,expect} from "vitest";
import {digest,validateQualificationPilot,validateQualificationSeries,type PilotManifest} from "./qualificationPilotIntake";
import {validateQualificationBatch} from "./qualificationBatchIntake";

async function archive(series="June 2024",code="1H",change?:(m:PilotManifest)=>void){
 const zip=new JSZip();
 // Original synthetic PNG: no exam content is included in CI.
 const bytes=Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII="),c=>c.charCodeAt(0));
 const sha256=await digest(bytes);
 const questions=Array.from({length:8},(_,i)=>{
  const number=i+1;
  const asset=(kind:string)=>{
   const path="statistics/"+code+"/Q"+String(number).padStart(2,"0")+"/"+kind+".png";
   zip.file(path,bytes);
   return {path,sha256,width:1,height:1};
  };
  return {number,approved:false as const,review_status:"requires-final-visual-review",marks:10,question_asset:asset("question"),mark_asset:asset("mark"),parts:[{source_id:"synthetic/"+series+"/"+code+"/"+number,question_number:String(number),marks:10,topic:"Probability",skill:"Probability",grade_performance:{},assessment_objectives:["AO1"],assessment_objective_marks:{AO1:10},calculator:true}]};
 });
 const manifest:PilotManifest={schema_version:1,status:"private-intake-only-not-publishable",papers:[{exam_board:"Edexcel",qualification:"GCSE Statistics",specification_code:"1ST0",series,paper_code:code,tier:"Higher",questions}]};
 change?.(manifest);
 zip.file("intake-manifest.json",JSON.stringify(manifest));
 const data=await zip.generateAsync({type:"arraybuffer"});
 return new File([data],series+"-"+code+".zip",{type:"application/zip"});
}
describe("read-only bulk qualification intake",()=>{
 it("accepts other series only through the new validator",async()=>{
  const file=await archive();
  expect((await validateQualificationSeries(file)).marks).toBe(80);
  await expect(validateQualificationPilot(file)).rejects.toThrow();
  expect((await validateQualificationPilot(await archive("June 2025"))).groups).toBe(8);
 });
 it("queues separate series and reports exact totals and progress",async()=>{
  const progress:number[]=[];
  const r=await validateQualificationBatch([await archive(),await archive("June 2023")],[],n=>progress.push(n));
  expect(r.map(e=>[e.status,e.groups,e.parts,e.marks,e.images])).toEqual([["validated",8,8,80,16],["validated",8,8,80,16]]);
  expect(progress).toEqual([1,2]);
 });
 it("blocks all duplicate archives and overlapping paper identities",async()=>{
  const a=await archive(),b=await archive("June 2024","1H",m=>{m.papers[0].questions[0].parts[0].skill="Other skill";});
  const r=await validateQualificationBatch([a,a,b],[]);
  expect(r.every(e=>e.status==="blocked"&&e.issues.includes("Duplicate paper in batch."))).toBe(true);
  expect(r[0].issues).toContain("Duplicate archive in batch.");
 });
 it("recognises existing published papers without blocking other series",async()=>{
  const r=await validateQualificationBatch([await archive(),await archive("June 2023")],[{exam_board:"Edexcel",qualification:"GCSE Statistics",series:"June 2024",paper_code:"1H",tier:"Higher"}]);
  expect(r.map(e=>e.status)).toEqual(["already-published","validated"]);
 });
 it("reports mapping exceptions separately from malformed archives",async()=>{
  const r=await validateQualificationBatch([await archive("June 2024","1H",m=>{m.papers[0].questions[0].parts[0].requires_topic_review=true;}),new File(["not zip"],"broken.zip")],[]);
  expect(r.map(e=>e.status)).toEqual(["review-required","blocked"]);
  expect(r[0].issues[0]).toContain("topic review required");
 });
 it("rejects mismatched marks and invalid series",async()=>{
  await expect(validateQualificationSeries(await archive("June 2024","1H",m=>{m.papers[0].questions[0].marks=9;}))).rejects.toThrow("mark mismatch");
  await expect(validateQualificationSeries(await archive("../2024"))).rejects.toThrow("series");
 });
});
