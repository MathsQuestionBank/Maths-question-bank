import {expect,it} from "vitest";
import {qualificationReviewApproval} from "./qualificationReviewApproval";
import {pilotPublicationPlan} from "./qualificationPilotPublicationPlan";
import type {PilotManifest} from "./qualificationPilotIntake";

it("bulk-selects only clean complete groups across two new qualifications",()=>{
 const make=(qualification:string,board:string,code:string,tier:string,flagged:boolean)=>({
  exam_board:board,qualification,specification_code:qualification==="GCSE Statistics"?"1ST0":"8365",series:"June 2024",paper_code:code,tier,
  questions:Array.from({length:2},(_,i)=>({number:i+1,approved:false as const,review_status:"requires-final-visual-review",marks:40,
   question_asset:{path:"q",sha256:"a".repeat(64),width:100,height:100},mark_asset:{path:"m",sha256:"b".repeat(64),width:100,height:100},
   parts:[{source_id:`${code}-${i+1}`,question_number:String(i+1),marks:40,topic:"Algebra",skill:"Skill",requires_topic_review:flagged&&i===1,grade_performance:{},assessment_objectives:["AO1"],assessment_objective_marks:{AO1:40},calculator:code==="2H"}]}))
 });
 const manifest={schema_version:1,status:"private-intake-only-not-publishable",papers:[make("GCSE Statistics","Edexcel","2H","Higher",true),make("Level 2 Further Mathematics","AQA","1","Untiered",false)]} as PilotManifest;
 const result=qualificationReviewApproval(pilotPublicationPlan(manifest));
 expect(result.cleanKeys).toEqual(["1ST0/June 2024/2H/Q1","8365/June 2024/1/Q1","8365/June 2024/1/Q2"]);
 expect(result.exceptions).toMatchObject([{paper:"GCSE Statistics June 2024 2H",question:2}]);
});
