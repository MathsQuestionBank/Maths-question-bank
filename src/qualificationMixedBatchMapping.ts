import JSZip from "jszip";
import {selectUnpublishedQualificationPapers,type QualificationPaperIdentity} from "./qualificationBatchIntake";
import {validateQualificationSeries,type PilotManifest} from "./qualificationPilotIntake";
import {readMappingWorkbook} from "./mappingWorkbook";
import {enrichStatisticsIntakeFromRows} from "./statisticsIntakeMapping";
import {enrichFurtherIntakeFromRows} from "./furtherIntakeMapping";

/** One bounded archive may contain both qualifications from the same series.
 * Remove published papers before either workbook is read, then recombine only
 * validated new paper assets. This never writes Storage or approves content. */
export async function enrichMixedQualificationBatch(archive:File,published:readonly QualificationPaperIdentity[],statisticsWorkbook:File,furtherWorkbook:File){
 return enrichMixedQualificationBatchFromRows(archive,published,await readMappingWorkbook(statisticsWorkbook,"statistics"),await readMappingWorkbook(furtherWorkbook,"further"));
}

export async function enrichMixedQualificationBatchFromRows(archive:File,published:readonly QualificationPaperIdentity[],statisticsRows:string[][],furtherRows:string[][]){
 const selected=await selectUnpublishedQualificationPapers(archive,published);
 const checked=await validateQualificationSeries(selected.file);
 const enriched:Awaited<ReturnType<typeof enrichStatisticsIntakeFromRows>>[]=[];
 for(const qualification of ["GCSE Statistics","Level 2 Further Mathematics"]){
  const papers=checked.manifest.papers.filter(p=>p.qualification===qualification);
  if(!papers.length)continue;
  const zip=new JSZip();
  for(const paper of papers)for(const question of paper.questions)for(const asset of [question.question_asset,question.mark_asset]){
   const bytes=checked.assets.get(asset.path);if(!bytes)throw Error("Missing validated image: "+asset.path);
   zip.file(asset.path,bytes);
  }
  zip.file("intake-manifest.json",JSON.stringify({...checked.manifest,papers},null,2));
  const file=new File([await zip.generateAsync({type:"arraybuffer",compression:"DEFLATE"})],qualification==="GCSE Statistics"?"statistics-new.zip":"further-new.zip",{type:"application/zip"});
  enriched.push(await (qualification==="GCSE Statistics"?enrichStatisticsIntakeFromRows(file,statisticsRows):enrichFurtherIntakeFromRows(file,furtherRows)));
 }
 if(!enriched.length)throw Error("No new qualification papers remain for review.");
 const combined=new JSZip();const papers:PilotManifest["papers"]=[];
 const corrections:typeof enriched[number]["corrections"]=[],issues:string[]=[];
 for(const result of enriched){
  const verified=await validateQualificationSeries(result.file);
  papers.push(...verified.manifest.papers);
  for(const [path,bytes] of verified.assets)combined.file(path,bytes);
  corrections.push(...result.corrections);issues.push(...result.issues);
 }
 combined.file("intake-manifest.json",JSON.stringify({...checked.manifest,papers},null,2));
 const file=new File([await combined.generateAsync({type:"arraybuffer",compression:"DEFLATE"})],archive.name.replace(/\.zip$/i,"")+"-new-mapped-review.zip",{type:"application/zip"});
 const final=await validateQualificationSeries(file);
 return {file,skippedPaperKeys:selected.skippedPaperKeys,reviewPaperKeys:selected.reviewPaperKeys,corrections,issues,groups:final.groups,parts:final.parts,marks:final.marks,images:final.assets.size};
}
