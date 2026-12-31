import {readFileSync} from "node:fs";
import {expect,it} from "vitest";
import {validateQualificationSeries} from "../src/qualificationPilotIntake";
import {pilotPublicationPlan} from "../src/qualificationPilotPublicationPlan";
import {qualificationReviewApproval} from "../src/qualificationReviewApproval";

const path=process.env.NOVEMBER_2021_STATISTICS_SOURCE_ONLY_ARCHIVE;
const real=path?it:it.skip;

real("keeps both source-only papers private with no invented classifications or performance",async()=>{
 const result=await validateQualificationSeries(new File([readFileSync(path!)],"source-only.zip"));
 expect([result.groups,result.parts,result.marks,result.assets.size]).toEqual([26,80,160,52]);
 expect(result.manifest.papers.map(p=>[p.series,p.paper_code,p.questions.length])).toEqual([["November 2021","1H",13],["November 2021","2H",13]]);
 const parts=result.manifest.papers.flatMap(p=>p.questions.flatMap(q=>q.parts));
 expect(parts.every(part=>part.topic===null&&part.requires_topic_review&&part.skill.startsWith("Provisional")&&Object.keys(part.assessment_objective_marks??{}).length===0&&Object.keys(part.grade_performance).length===0)).toBe(true);
 expect(result.manifest.papers[0].questions[11].parts.find(p=>p.question_number==="12c")?.marks).toBe(2);
 const plan=pilotPublicationPlan(result.manifest),review=qualificationReviewApproval(plan);
 expect(review.cleanKeys).toEqual([]);
 expect(review.exceptions).toHaveLength(26);
 expect(plan.flatMap(p=>p.issues)).toHaveLength(160);
},120_000);
