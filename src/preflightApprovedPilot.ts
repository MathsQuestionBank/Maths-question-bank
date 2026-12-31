import {supabase} from "./supabase";
import {digest} from "./qualificationPilotIntake";
import {assertQualificationPublicationEnabled,PILOT_2025_ARCHIVE,validateQualificationForReview} from "./qualificationPublicationProfile";
import {prepareApprovedPilotPublication} from "./prepareApprovedPilotPublication";

/** Read-only publication preflight. Never infer an approval from a ZIP or
 * from an automated QA report. */
export async function preflightApprovedPilot(file:File){
 const {data:{user},error:authError}=await supabase.auth.getUser();
 const {data:owner,error:roleError}=await supabase.rpc("is_approved_owner");
 if(authError||!user||roleError||owner!==true)throw Error("An approved owner session is required.");
 const validated=await validateQualificationForReview(file);
 assertQualificationPublicationEnabled(validated.profile);
 const hash=await digest(new Uint8Array(await file.arrayBuffer()));
 if(validated.profile==="pilot-2025"&&hash!==PILOT_2025_ARCHIVE)throw Error("Select the corrected June 2025 pilot archive. The older staged bundle cannot be published.");
 const base="qualification-pilot-intake/"+user.id+"/"+hash+"/";
 const storage=supabase.storage.from("exam-materials-private");
 const {data:manifest,error:manifestError}=await storage.download(base+"intake-manifest.json");
 if(manifestError||!manifest||await manifest.text()!==JSON.stringify(validated.manifest))throw Error("Staged manifest does not match.");
 const {data:progress,error:progressError}=await storage.download(base+"review-progress.json");
 if(progressError||!progress)throw Error("Save the complete owner review first.");
 const review=JSON.parse(await progress.text());
 const papers=prepareApprovedPilotPublication(validated.manifest,review,hash,user.id);
 const reviewHash=await digest(new TextEncoder().encode(JSON.stringify(papers[0].review)));
 const {data:immutable,error:immutableError}=await storage.download(base+"owner-review-"+reviewHash+".json");
 if(immutableError||!immutable)throw Error("Immutable owner review is missing.");
 const reviewRaw=await immutable.text();
 if(await digest(new TextEncoder().encode(reviewRaw))!==reviewHash||reviewRaw!==JSON.stringify(papers[0].review))throw Error("Immutable owner review differs.");
 for(const paper of papers){
  const {data,error}=await supabase.from("exam_papers").select("id").eq("exam_board",paper.board).eq("qualification",paper.qualification).eq("series",paper.series).eq("paper_code",paper.code).eq("tier",paper.tier).limit(1);
  if(error)throw Error("Duplicate check failed: "+error.message);
  if(data?.length)throw Error("Paper already published: "+paper.qualification+" "+paper.code);
  for(const item of paper.items)for(const asset of [item.question_asset,item.mark_asset]){
   const {data:blob,error:readError}=await storage.download(base+asset.path);
   if(readError||!blob||await digest(new Uint8Array(await blob.arrayBuffer()))!==asset.sha256)throw Error("Staged image verification failed: "+asset.path);
  }
 }
 return {papers,bundle:hash,verifiedImages:validated.assets.size,marks:validated.marks,reviewRaw,profile:validated.profile};
}
