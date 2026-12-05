import type {PilotManifest} from "./qualificationPilotIntake";
import {pilotPublicationPlan} from "./qualificationPilotPublicationPlan";
import {buildPilotReview,restorePilotReview} from "./qualificationPilotReviewState";

/** Construct an explicit publication payload only after checking the complete
 * current owner review against the same validated manifest. No storage writes,
 * permission changes or database calls are performed by this module. */
export function prepareApprovedPilotPublication(manifest:PilotManifest,review:unknown,bundle:string,owner:string){
 const plan=pilotPublicationPlan(manifest);
 const approvals=restorePilotReview(review,plan,bundle,owner);
 const checked=buildPilotReview(plan,approvals,bundle,owner);
 if(checked.status!=="owner-reviewed-not-published")throw Error("Complete and save the owner review before publication.");
 return plan.map(p=>{
  const prefix="published-qualifications/"+p.qualification.toLowerCase().replace(/\s+/g,"-")+"/"+p.board.toLowerCase()+"/"+p.series.toLowerCase().replace(/\s+/g,"-")+"/"+p.code.toLowerCase()+"/"+owner+"/";
  return {board:p.board,qualification:p.qualification,series:p.series,code:p.code,tier:p.tier,marks:p.marks,
   sourceBundle:bundle,review:checked,
   items:p.items.map(q=>{
    const base=prefix+"Q"+String(q.number).padStart(2,"0")+"/";
    return {number:q.number,approved:true as const,
     question_path:base+"question-"+q.question_asset.sha256+".png",
     mark_path:base+"mark-"+q.mark_asset.sha256+".png",
     question_asset:q.question_asset,mark_asset:q.mark_asset,parts:q.parts};
   })};
 });
}
