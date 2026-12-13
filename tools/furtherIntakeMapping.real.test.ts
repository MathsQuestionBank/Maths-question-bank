import {readFileSync} from "node:fs";
import JSZip from "jszip";
import {it,expect} from "vitest";
import {parseOfficialMapping} from "../src/officialQualificationMapping";
import {digest,validateQualificationSeries,type PilotManifest} from "../src/qualificationPilotIntake";
import {enrichFurtherIntakeFromRows} from "../src/furtherIntakeMapping";

const cellsPath=process.env.FURTHER_2024_MAPPING_CELLS;
const real=cellsPath?it:it.skip;
real("rehearses June 2024 AQA Paper 1 with the real QLAPD rows and synthetic images",async()=>{
 const cells=JSON.parse(readFileSync(cellsPath!,"utf8")) as string[][];
 const rows=parseOfficialMapping(cells,"further").rows.filter(r=>r.series==="June 2024"&&r.paper==="1");
 expect([rows.length,rows.reduce((n,r)=>n+r.marks,0)]).toEqual([26,80]);
 const zip=new JSZip();
 const image=Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII="),c=>c.charCodeAt(0));
 const sha256=await digest(image);
 const questions=Array.from({length:23},(_,i)=>{
  const number=i+1,group=rows.filter(r=>Number(r.question.match(/^\d+/)?.[0])===number);
  const asset=(kind:string)=>{const path=`further/1/Q${String(number).padStart(2,"0")}/${kind}.png`;zip.file(path,image);return {path,sha256,width:1,height:1};};
  return {number,marks:group.reduce((n,r)=>n+r.marks,0),approved:false as const,review_status:"requires-final-visual-review",question_asset:asset("question"),mark_asset:asset("mark"),parts:group.map(r=>({source_id:`fixture/${r.question}`,question_number:r.question,marks:r.marks,topic:null,skill:"Unmapped",grade_performance:{},requires_topic_review:true}))};
 });
 const manifest:PilotManifest={schema_version:1,status:"private-intake-only-not-publishable",papers:[{exam_board:"AQA",qualification:"Level 2 Further Mathematics",specification_code:"8365",series:"June 2024",paper_code:"1",tier:"Untiered",questions}]};
 zip.file("intake-manifest.json",JSON.stringify(manifest));
 const source=new File([await zip.generateAsync({type:"arraybuffer"})],"synthetic-8365-1.zip");
 const result=await enrichFurtherIntakeFromRows(source,cells);
 expect([result.groups,result.parts,result.marks,result.images]).toEqual([23,26,80,46]);
 const before=await validateQualificationSeries(source),after=await validateQualificationSeries(result.file);
 expect(after.manifest.papers[0].questions.every(q=>q.approved===false)).toBe(true);
 for(const [path,bytes] of after.assets)expect(bytes).toEqual(before.assets.get(path));
 expect(result.issues).toEqual(["fixture/16: topic review required","fixture/20: topic review required"]);
},30_000);
