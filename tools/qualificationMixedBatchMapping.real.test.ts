import {readFileSync} from "node:fs";
import JSZip from "jszip";
import {expect,it} from "vitest";
import {parseOfficialMapping} from "../src/officialQualificationMapping";
import {digest,validateQualificationSeries,type PilotManifest} from "../src/qualificationPilotIntake";
import {enrichMixedQualificationBatchFromRows} from "../src/qualificationMixedBatchMapping";
import {qualificationReviewApproval} from "../src/qualificationReviewApproval";
import {pilotPublicationPlan} from "../src/qualificationPilotPublicationPlan";

const paths=[process.env.STATISTICS_2024_MIXED_ARCHIVE,process.env.STATISTICS_2024_MAPPING_CELLS,process.env.FURTHER_2024_MAPPING_CELLS];
const test=paths.every(Boolean)?it:it.skip;
test("skips live 1H and prepares two new papers in one mixed review batch",async()=>{
 const source=new File([readFileSync(paths[0]!)],"statistics-mixed.zip");
 const verified=await validateQualificationSeries(source);
 const furtherCells=JSON.parse(readFileSync(paths[2]!,"utf8")) as string[][];
 const rows=parseOfficialMapping(furtherCells,"further").rows.filter(r=>r.series==="June 2024"&&r.paper==="1");
 expect([rows.length,rows.reduce((n,r)=>n+r.marks,0)]).toEqual([26,80]);
 const image=Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII="),c=>c.charCodeAt(0));
 const sha256=await digest(image);const zip=new JSZip();
 for(const [path,bytes] of verified.assets)zip.file(path,bytes);
 const questions=Array.from({length:23},(_,i)=>{
  const number=i+1,group=rows.filter(r=>Number(r.question.match(/^\d+/)?.[0])===number);
  const asset=(kind:string)=>{const path=`further/1/Q${String(number).padStart(2,"0")}/${kind}.png`;zip.file(path,image);return {path,sha256,width:1,height:1};};
  return {number,marks:group.reduce((n,r)=>n+r.marks,0),approved:false as const,review_status:"requires-final-visual-review",question_asset:asset("question"),mark_asset:asset("mark"),parts:group.map(r=>({source_id:`fixture/${r.question}`,question_number:r.question,marks:r.marks,topic:null,skill:"Unmapped",grade_performance:{},requires_topic_review:true}))};
 });
 const paper:PilotManifest["papers"][number]={exam_board:"AQA",qualification:"Level 2 Further Mathematics",specification_code:"8365",series:"June 2024",paper_code:"1",tier:"Untiered",questions};
 zip.file("intake-manifest.json",JSON.stringify({...verified.manifest,papers:[...verified.manifest.papers,paper]}));
 const archive=new File([await zip.generateAsync({type:"arraybuffer"})],"mixed-three-paper.zip");
 const statisticsCells=JSON.parse(readFileSync(paths[1]!,"utf8")) as string[][];
 const result=await enrichMixedQualificationBatchFromRows(archive,[{exam_board:"Edexcel",qualification:"GCSE Statistics",series:"June 2024",paper_code:"1H",tier:"Higher"}],statisticsCells,furtherCells);
 expect([result.skippedPaperKeys.length,result.reviewPaperKeys.length]).toEqual([1,2]);
 expect([result.groups,result.parts,result.marks,result.images]).toEqual([34,63,160,68]);
 const checked=await validateQualificationSeries(result.file);
 expect(checked.manifest.papers.map(p=>p.qualification+" "+p.paper_code)).toEqual(["GCSE Statistics 2H","Level 2 Further Mathematics 1"]);
 expect(checked.manifest.papers.every(p=>p.questions.every(q=>q.approved===false))).toBe(true);
 for(const [path,bytes] of checked.assets){
  if(path.startsWith("statistics/"))expect(bytes).toEqual(verified.assets.get(path));
  else expect(bytes).toEqual(image);
 }
 const approval=qualificationReviewApproval(pilotPublicationPlan(checked.manifest));
 expect(approval.exceptions.map(e=>e.paper+" Q"+e.question)).toEqual(["GCSE Statistics June 2024 2H Q8","Level 2 Further Mathematics June 2024 1 Q16","Level 2 Further Mathematics June 2024 1 Q20"]);
 expect(approval.cleanKeys).toHaveLength(31);
},120_000);
