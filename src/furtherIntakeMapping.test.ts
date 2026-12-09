import JSZip from "jszip";
import {expect,it} from "vitest";
import {digest,validateQualificationSeries,type PilotManifest} from "./qualificationPilotIntake";
import {enrichFurtherIntakeFromRows} from "./furtherIntakeMapping";

const row=(v:Record<number,string>)=>Object.assign(Array<string>(34).fill(""),v);
const cells=(paper="1")=>[[],row({1:"Series",2:"Paper",3:"Question Number",4:"Topic",11:"Max Mark"}),row({21:"9"}),...Array.from({length:8},(_,i)=>row({1:"June 2024",2:paper,3:String(i+1),4:"Functions",6:"2.2",9:"4",10:"6",11:"10",21:"75"}))];
async function fixture(paper="1"){
 const zip=new JSZip();
 const img=Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII="),c=>c.charCodeAt(0));
 const sha256=await digest(img);
 const questions=Array.from({length:8},(_,i)=>{
  const number=i+1;
  const asset=(kind:string)=>{const path="further/"+paper+"/Q"+String(number).padStart(2,"0")+"/"+kind+".png";zip.file(path,img);return {path,sha256,width:1,height:1};};
  return {number,marks:10,approved:false as const,review_status:"requires-final-visual-review",question_asset:asset("question"),mark_asset:asset("mark"),parts:[{source_id:"synthetic/"+number,question_number:String(number),marks:10,topic:null,skill:"Unmapped",grade_performance:{},requires_topic_review:true}]};
 });
 const manifest:PilotManifest={schema_version:1,status:"private-intake-only-not-publishable",papers:[{exam_board:"AQA",qualification:"Level 2 Further Mathematics",specification_code:"8365",series:"June 2024",paper_code:paper,tier:"Untiered",questions}]};
 zip.file("intake-manifest.json",JSON.stringify(manifest));
 return new File([await zip.generateAsync({type:"arraybuffer"})],"further.zip");
}
it("maps exact AQA references without approving groups or changing image bytes",async()=>{
 const original=await fixture(),result=await enrichFurtherIntakeFromRows(original,cells());
 expect([result.groups,result.parts,result.marks,result.images,result.issues]).toEqual([8,8,80,16,[]]);
 const before=await validateQualificationSeries(original),after=await validateQualificationSeries(result.file);
 for(const [path,bytes] of after.assets)expect(bytes).toEqual(before.assets.get(path));
 expect(after.manifest.papers[0].questions[0]).toMatchObject({approved:false,parts:[{topic:"Algebra",skill:"Functions",calculator:false,assessment_objective_marks:{AO1:4,AO2:6},grade_performance:{9:75,8:null},source_mapping:{worksheet:"Questions",row:4}}]});
});
it("recognises calculator paper 2",async()=>{
 const result=await enrichFurtherIntakeFromRows(await fixture("2"),cells("2"));
 expect((await validateQualificationSeries(result.file)).manifest.papers[0].questions[0].parts[0].calculator).toBe(true);
});
it("rejects duplicate references and inconsistent marks",async()=>{
 const file=await fixture(),duplicate=cells();duplicate.push(duplicate[3]);
 await expect(enrichFurtherIntakeFromRows(file,duplicate)).rejects.toThrow("duplicate workbook");
 const mismatch=cells();mismatch[3][11]="9";mismatch[4][11]="11";
 await expect(enrichFurtherIntakeFromRows(file,mismatch)).rejects.toThrow("marks differ");
});
it("rejects incorrect AO allocations and unmatched references",async()=>{
 const file=await fixture(),bad=cells();bad[3][9]="5";
 await expect(enrichFurtherIntakeFromRows(file,bad)).rejects.toThrow("assessment-objective allocation");
 const unmatched=cells();unmatched[3][3]="9";
 await expect(enrichFurtherIntakeFromRows(file,unmatched)).rejects.toThrow("workbook question not found");
});

it("keeps multiple AQA strands visible and flags the primary topic for review",async()=>{
 const realShape=cells();
 realShape[3][5]="1.1000000000000001";
 const result=await enrichFurtherIntakeFromRows(await fixture(),realShape);
 expect(result.issues).toEqual(["synthetic/1: topic review required"]);
 expect((await validateQualificationSeries(result.file)).manifest.papers[0].questions[0].parts[0]).toMatchObject({
  specification_refs:"Number: 1.1; Algebra: 2.2",requires_topic_review:true
 });
});
