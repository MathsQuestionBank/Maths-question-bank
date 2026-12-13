import {readFileSync,writeFileSync} from "node:fs";
import JSZip from "jszip";
import {expect,it} from "vitest";
import {validateQualificationSeries} from "../src/qualificationPilotIntake";
import {enrichMixedQualificationBatchFromRows} from "../src/qualificationMixedBatchMapping";
import {qualificationReviewApproval} from "../src/qualificationReviewApproval";
import {pilotPublicationPlan} from "../src/qualificationPilotPublicationPlan";

const paths=[process.env.STATISTICS_2024_MIXED_ARCHIVE,process.env.FURTHER_2024_INTAKE_ARCHIVE,process.env.FURTHER_2024_PAPER2_INTAKE_ARCHIVE,process.env.STATISTICS_2024_MAPPING_CELLS,process.env.FURTHER_2024_MAPPING_CELLS];
const test=paths.every(Boolean)?it:it.skip;
test("combines actual June 2024 Statistics and both Further papers, skipping live 1H",async()=>{
 const stats=await validateQualificationSeries(new File([readFileSync(paths[0]!)],"statistics.zip"));
 const further=await validateQualificationSeries(new File([readFileSync(paths[1]!)],"further-1.zip"));
 const further2=await validateQualificationSeries(new File([readFileSync(paths[2]!)],"further-2.zip"));
 expect([stats.manifest.papers.length,further.manifest.papers.length,further2.manifest.papers.length]).toEqual([2,1,1]);
 const zip=new JSZip();for(const [path,bytes] of [...stats.assets,...further.assets,...further2.assets])zip.file(path,bytes);
 zip.file("intake-manifest.json",JSON.stringify({...stats.manifest,papers:[...stats.manifest.papers,...further.manifest.papers,...further2.manifest.papers]}));
 const archive=new File([await zip.generateAsync({type:"arraybuffer",compression:"DEFLATE"})],"June-2024-mixed-four-paper.zip");
 const result=await enrichMixedQualificationBatchFromRows(archive,[{exam_board:"Edexcel",qualification:"GCSE Statistics",series:"June 2024",paper_code:"1H",tier:"Higher"}],JSON.parse(readFileSync(paths[3]!,"utf8")),JSON.parse(readFileSync(paths[4]!,"utf8")));
 expect([result.skippedPaperKeys.length,result.reviewPaperKeys.length,result.groups,result.parts,result.marks,result.images]).toEqual([1,3,56,89,240,112]);
 const checked=await validateQualificationSeries(result.file);
 expect(checked.manifest.papers.map(p=>p.qualification+" "+p.paper_code)).toEqual(["GCSE Statistics 2H","Level 2 Further Mathematics 1","Level 2 Further Mathematics 2"]);
 expect(checked.manifest.papers.every(p=>p.questions.every(q=>q.approved===false))).toBe(true);
 for(const [path,bytes] of checked.assets)expect(bytes).toEqual(stats.assets.get(path)??further.assets.get(path)??further2.assets.get(path));
 const approval=qualificationReviewApproval(pilotPublicationPlan(checked.manifest));
 expect(checked.manifest.papers[0].questions.find(q=>q.number===8)?.parts[0]).toMatchObject({topic:"Data collection and presentation",skill:"Evaluate plans for data collection and presentation",requires_topic_review:false});
 expect(approval.exceptions.map(e=>e.paper+" Q"+e.question)).toEqual(["Level 2 Further Mathematics June 2024 1 Q16","Level 2 Further Mathematics June 2024 1 Q20","Level 2 Further Mathematics June 2024 2 Q12"]);
 if(process.env.QUALIFICATION_2024_MIXED_REVIEW_OUTPUT)writeFileSync(process.env.QUALIFICATION_2024_MIXED_REVIEW_OUTPUT,new Uint8Array(await result.file.arrayBuffer()));
},120_000);
