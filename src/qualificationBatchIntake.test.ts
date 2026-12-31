import JSZip from "jszip";
import {describe,it,expect} from "vitest";
import {digest,validateQualificationPilot,validateQualificationSeries,type PilotManifest} from "./qualificationPilotIntake";
import {selectUnpublishedQualificationPapers,validateQualificationBatch} from "./qualificationBatchIntake";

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
 it("skips published 1H inside one mixed archive and sends only unchanged 2H to review",async()=>{
  const first=await archive("June 2024","1H"),second=await archive("June 2024","2H");
  const zip=await JSZip.loadAsync(first),other=await JSZip.loadAsync(second);
  const manifest=JSON.parse(await zip.file("intake-manifest.json")!.async("string")) as PilotManifest;
  manifest.papers.push((JSON.parse(await other.file("intake-manifest.json")!.async("string")) as PilotManifest).papers[0]);
  for(const [path,item] of Object.entries(other.files))if(!item.dir&&path!=="intake-manifest.json")zip.file(path,await item.async("uint8array"));
  zip.file("intake-manifest.json",JSON.stringify(manifest));
  const mixed=new File([await zip.generateAsync({type:"arraybuffer"})],"mixed.zip");
  const published=[{exam_board:"Edexcel",qualification:"GCSE Statistics",series:"June 2024",paper_code:"1H",tier:"Higher"}];
  const [result]=await validateQualificationBatch([mixed],published);
  expect(result.status).toBe("review-required");
  expect(result.skippedPaperKeys).toHaveLength(1);
  expect(result.reviewPaperKeys).toHaveLength(1);
  expect(result.issues).toContain("Published papers will be skipped; only new papers can enter review.");
  const selected=await selectUnpublishedQualificationPapers(mixed,published);
  const original=await validateQualificationSeries(mixed),review=await validateQualificationSeries(selected.file);
  expect(review.manifest.papers.map(p=>p.paper_code)).toEqual(["2H"]);
  expect(review.manifest.papers[0].questions.every(q=>q.approved===false&&q.review_status==="requires-final-visual-review")).toBe(true);
  expect([...review.assets].every(([path,bytes])=>path.startsWith("statistics/2H/")&&original.assets.get(path)?.every((n,i)=>n===bytes[i]))).toBe(true);
  expect(original.manifest.papers[0]).toEqual(manifest.papers[0]);
 });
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
