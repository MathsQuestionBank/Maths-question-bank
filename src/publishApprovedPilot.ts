import {supabase} from "./supabase";
import {preparePilotPublicationTransaction} from "./preparePilotPublicationTransaction";

/** The owner review, immutable review hash, destination image hashes and
 * four-paper payload are rechecked before the single publication RPC. */
export const PILOT_PUBLICATION_ENABLED=true;

export async function publishApprovedPilot(file:File,onProgress:(message:string)=>void){
 if(!PILOT_PUBLICATION_ENABLED)throw Error("Pilot publication is not enabled. No questions have been published.");
 const prepared=await preparePilotPublicationTransaction(file,onProgress);
 const {data:{user},error:authError}=await supabase.auth.getUser();
 const {data:owner,error:roleError}=await supabase.rpc("is_approved_owner");
 if(authError||!user||roleError||owner!==true||user.id!==prepared.owner)throw Error("An approved owner session is required.");
 onProgress("Publishing the approved papers in one database transaction…");
 const {data,error}=await supabase.rpc(prepared.profile==="statistics-2024-1h"?"publish_statistics_june_2024_1h":"publish_qualification_pilot_bundle",{p_papers:prepared.args,p_review_raw:prepared.reviewRaw});
 if(error)throw Error("Publication transaction failed: "+error.message);
 if(!Array.isArray(data)||data.length!==prepared.args.length||data.some(id=>typeof id!=="string"))throw Error("Unexpected publication receipt. Check existing papers before retrying.");
 return {paperIds:data as string[],marks:prepared.marks,images:prepared.count};
}
