import {digest} from "./qualificationPilotIntake";
import {preflightApprovedPilot} from "./preflightApprovedPilot";
import {supabase} from "./supabase";

/** Prepare the final RPC arguments without executing publication.
 * Recheck every destination and the latest saved approval before returning.
 * The production RPC must be reviewed and enabled separately. */
export async function preparePilotPublicationTransaction(file:File,onProgress:(message:string)=>void){
 const checked=await preflightApprovedPilot(file);
 const storage=supabase.storage.from("exam-materials-private");
 const args=[];
 let count=0;
 for(const paper of checked.papers){
  for(const item of paper.items){
   for(const [asset,path] of [[item.question_asset,item.question_path],[item.mark_asset,item.mark_path]] as const){
    onProgress("Checking final image "+(++count)+" of "+checked.verifiedImages);
    const {data,error}=await storage.download(path);
    if(error||!data||await digest(new Uint8Array(await data.arrayBuffer()))!==asset.sha256)throw Error("Final image missing or changed: "+path);
   }
  }
  const owner=paper.review.reviewed_by;
  const base="qualification-pilot-intake/"+owner+"/"+checked.bundle+"/";
  const hash=await digest(new TextEncoder().encode(JSON.stringify(paper.review)));
  const {data:latest,error}=await storage.download(base+"review-progress.json");
  if(error||!latest||await digest(new Uint8Array(await latest.arrayBuffer()))!==hash)throw Error("Saved approval changed. Review again before publication.");
  args.push({p_board:paper.board,p_qualification:paper.qualification,p_series:paper.series,p_code:paper.code,p_tier:paper.tier,p_review_path:base+"owner-review-"+hash+".json",p_items:paper.items.map(({number,approved,question_path,mark_path,parts})=>({number,approved,question_path,mark_path,parts}))});
 }
 if(count!==checked.verifiedImages)throw Error("Incomplete final image verification.");
 return {args,count,marks:checked.marks,bundle:checked.bundle,reviewRaw:checked.reviewRaw,profile:checked.profile,owner:checked.papers[0].review.reviewed_by};
}
