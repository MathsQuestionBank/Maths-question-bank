import JSZip from "jszip";
import {readMappingWorkbook} from "./mappingWorkbook";
import {parseOfficialMapping} from "./officialQualificationMapping";
import {validateQualificationSeries,type PilotPart} from "./qualificationPilotIntake";
import {pilotPublicationPlan} from "./qualificationPilotPublicationPlan";

export async function enrichStatisticsIntake(archive:File,workbook:File){
 return enrichStatisticsIntakeFromRows(archive,await readMappingWorkbook(workbook,"statistics"));
}

/** Prepare a new, unapproved v1 archive locally. No database or publication calls. */
export async function enrichStatisticsIntakeFromRows(archive:File,cells:string[][]){
 const {manifest,assets}=await validateQualificationSeries(archive);
 if(manifest.papers.some(p=>p.qualification!=="GCSE Statistics"))throw Error("Use a Statistics-only archive with the Pearson Statistics workbook.");
 const {rows,duplicates}=parseOfficialMapping(cells,"statistics");
 const corrections:{paper:string;part:string;row:number;note:string}[]=[];
 for(const p of manifest.papers){
  const paperKey=[p.exam_board,p.qualification,p.series,p.paper_code].join("/");
  if(duplicates.some(id=>id.startsWith(paperKey+"/")))throw Error(paperKey+": duplicate workbook question references.");
  const mapped=new Map(rows.filter(r=>r.series===p.series&&r.paper===p.paper_code).map(r=>[r.question,r]));
  if([...mapped.values()].reduce((sum,r)=>sum+r.marks,0)!==80)throw Error(paperKey+": workbook must total 80 marks.");
  for(const q of p.questions){
   q.parts=q.parts.map((part):PilotPart=>{
    const ref=part.question_number.toLowerCase();
    const r=mapped.get(ref);
    if(!r)throw Error(paperKey+"/"+ref+": workbook question not found or invalid.");
    mapped.delete(ref);
    if(r.marks!==part.marks)throw Error(r.id+": workbook and question paper marks differ.");
    const allocation=r.assessmentObjectiveMarks;
    if(Object.values(allocation).some(n=>!Number.isInteger(n)||n<0)||Object.values(allocation).reduce((a,b)=>a+b,0)!==part.marks)throw Error(r.id+": invalid workbook assessment-objective allocation.");
    if(!r.sourceTopic||!r.sourceSubtopic||!r.sourceSkill||!r.spec)throw Error(r.id+": incomplete workbook mapping.");
    if(r.correction)corrections.push({paper:p.paper_code,part:ref,row:r.excelRow,note:r.correction});
    return {...part,topic:r.topic,skill:r.skills,source_topic:r.sourceTopic,specification_refs:r.spec,assessment_objectives:Object.keys(allocation).filter(a=>allocation[a]>0),assessment_objective_marks:allocation,grade_performance:r.gradePercent,calculator:r.calculator,
     requires_topic_review:Boolean(r.review)||Boolean(part.requires_topic_review&&part.topic&&!(r.correction&&part.topic===r.sourceSubtopic&&part.skill===r.sourceSkill)),
     source_mapping:{worksheet:"Higher Questions",row:r.excelRow,skill:r.sourceSkill,subtopic:r.sourceSubtopic,correction:r.correction}};
   });
  }
  if(mapped.size)throw Error(paperKey+": workbook contains unmatched question references.");
 }
 const zip=new JSZip();
 for(const [path,bytes] of assets)zip.file(path,bytes);
 zip.file("intake-manifest.json",JSON.stringify(manifest,null,2));
 const file=new File([await zip.generateAsync({type:"arraybuffer",compression:"DEFLATE"})],archive.name.replace(/\.zip$/i,"")+"-mapped.zip",{type:"application/zip"});
 const checked=await validateQualificationSeries(file);
 const issues=pilotPublicationPlan(checked.manifest).flatMap(p=>p.issues);
 return {file,corrections,issues,groups:checked.groups,parts:checked.parts,marks:checked.marks,images:checked.assets.size};
}
