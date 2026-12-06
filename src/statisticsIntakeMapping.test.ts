import JSZip from "jszip";
import {expect,it} from "vitest";
import {parseOfficialMapping} from "./officialQualificationMapping";
import {digest,validateQualificationPilot,validateQualificationSeries,type PilotManifest} from "./qualificationPilotIntake";
import {enrichStatisticsIntakeFromRows} from "./statisticsIntakeMapping";

const row=(v:Record<number,string>)=>Object.assign(Array<string>(34).fill(""),v);
const sourceSkill="Key features of a simple random sample and techniques to select random members from a population";
const cells=(series="June 2024",skill=sourceSkill)=>[[],row({1:"Series",2:"Paper",3:"Question",11:"Skill",14:"Total Marks available"}),row({19:"9 (%)"}),...Array.from({length:5},(_,i)=>row({
 1:series,2:"1H",3:i===4?"Q05e":`Q0${i+1}`,4:"Collection of Data",5:"1d.04",6:i===4?"":i===3?"19":"20",8:i===4?"1":"",11:i===4?skill:"Synthetic skill",12:"Population and sampling",14:i===4?"1":i===3?"19":"20",19:"0.5",21:"0"
}))];
async function fixture(){
 const zip=new JSZip();
 const img=Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII="),c=>c.charCodeAt(0));
 const sha256=await digest(img);
 const questions=Array.from({length:5},(_,i)=>{
  const nn=i+1, marks=nn===5?1:nn===4?19:20;
  const asset=(kind:string)=>{const path=`statistics/1H/Q0${nn}/${kind}.png`;zip.file(path,img);return {path,sha256,width:1,height:1};};
  return {number:nn,marks,approved:false as const,review_status:"requires-final-visual-review",question_asset:asset("question"),mark_asset:asset("mark"),
   parts:[{source_id:"fixture/"+nn,question_number:nn===5?"5e":String(nn),marks,topic:null,skill:"Unmapped",grade_performance:{},requires_topic_review:true}]};
 });
 const manifest:PilotManifest={schema_version:1,status:"private-intake-only-not-publishable",papers:[{exam_board:"Edexcel",qualification:"GCSE Statistics",specification_code:"1ST0",series:"June 2024",paper_code:"1H",tier:"Higher",questions}]};
 zip.file("intake-manifest.json",JSON.stringify(manifest));
 return new File([await zip.generateAsync({type:"arraybuffer"})],"statistics.zip");
}
it("matches a local archive, preserves rights gates and records the exact source correction",async()=>{
 const original=await fixture(), mapped=await enrichStatisticsIntakeFromRows(original,cells());
 expect([mapped.groups,mapped.parts,mapped.marks,mapped.images,mapped.issues]).toEqual([5,5,80,10,[]]);
 expect(mapped.corrections).toHaveLength(1);
 const {manifest,assets}=await validateQualificationSeries(mapped.file);
 const {assets:before}=await validateQualificationSeries(original);
 for(const [path,bytes] of assets)expect(bytes).toEqual(before.get(path));
 const q=manifest.papers[0].questions[4];
 expect(q.approved).toBe(false);
 expect(q.parts[0]).toMatchObject({topic:"Collecting data",skill:"Advantages of face-to-face interviews",marks:1,assessment_objective_marks:{AO1:0,AO2:0,AO3:1},grade_performance:{9:50,8:0,7:null},source_mapping:{row:8,skill:sourceSkill,subtopic:"Population and sampling"}});
 await expect(validateQualificationPilot(mapped.file)).rejects.toThrow("Unsupported intake series");
});
it("does not override other series or a previously unseen source label",async()=>{
 expect(parseOfficialMapping(cells("June 2025"),"statistics").rows[4].skills).toBe(sourceSkill);
 const result=await enrichStatisticsIntakeFromRows(await fixture(),cells("June 2024","Unexpected source tag"));
 expect(result.corrections).toEqual([]);
 expect(result.issues).toEqual(["fixture/5: topic review required"]);
});
it("blocks duplicates, per-part mark discrepancies and invalid AO splits",async()=>{
 const archive=await fixture();
 const duplicate=cells();duplicate.push(duplicate[7]);
 await expect(enrichStatisticsIntakeFromRows(archive,duplicate)).rejects.toThrow("duplicate workbook");
 const mismatch=cells();mismatch[3][14]="19";mismatch[6][14]="20";
 await expect(enrichStatisticsIntakeFromRows(archive,mismatch)).rejects.toThrow("question paper marks differ");
 const extra=cells();extra[7][3]="Q05f";
 await expect(enrichStatisticsIntakeFromRows(archive,extra)).rejects.toThrow("workbook question not found");
 const badAO=cells();badAO[7][8]="2";
 await expect(enrichStatisticsIntakeFromRows(archive,badAO)).rejects.toThrow("assessment-objective allocation");
});
it("does not let an unrelated workbook paper's total contaminate an exact join",async()=>{
 const workbook=cells();workbook.push(row({1:"June 2019",2:"1H",3:"Q01",14:"81"}));
 expect((await enrichStatisticsIntakeFromRows(await fixture(),workbook)).issues).toEqual([]);
});
