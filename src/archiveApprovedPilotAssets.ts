import {supabase} from "./supabase";
import {digest} from "./qualificationPilotIntake";
import {validateQualificationForReview} from "./qualificationPublicationProfile";
import {preflightApprovedPilot} from "./preflightApprovedPilot";

/** Prepare immutable destination assets only. This does not insert question
 * rows or publish papers. The owner must have a complete saved review.
 * Existing files are reused only after verifying their contents. */
export async function archiveApprovedPilotAssets(file:File,onProgress:(message:string)=>void){
 const checked=await preflightApprovedPilot(file);
 const validated=await validateQualificationForReview(file);
 if(await digest(new Uint8Array(await file.arrayBuffer()))!==checked.bundle)throw Error("Archive changed during verification.");
 const {data:{user},error:authError}=await supabase.auth.getUser();
 const {data:owner,error:roleError}=await supabase.rpc("is_approved_owner");
 if(authError||!user||roleError||owner!==true||checked.papers.some(p=>p.review.reviewed_by!==user.id))throw Error("An approved owner session is required.");
 const storage=supabase.storage.from("exam-materials-private");
 let count=0;
 for(const paper of checked.papers)for(const item of paper.items){
  for(const [asset,destination] of [[item.question_asset,item.question_path],[item.mark_asset,item.mark_path]] as const){
   onProgress("Verifying private destination image "+(count+1)+" of "+checked.verifiedImages);
   const bytes=validated.assets.get(asset.path);
   if(!bytes||await digest(bytes)!==asset.sha256)throw Error("Source image differs: "+asset.path);
   const existing=await storage.download(destination);
   if(existing.data){
    if(await digest(new Uint8Array(await existing.data.arrayBuffer()))!==asset.sha256)throw Error("Destination image differs: "+destination);
   }else{
    const copy=new Uint8Array(bytes.length);copy.set(bytes);
    const uploaded=await storage.upload(destination,new Blob([copy.buffer],{type:"image/png"}),{contentType:"image/png",upsert:false});
    if(uploaded.error)throw Error("Image archive failed: "+uploaded.error.message);
    const readback=await storage.download(destination);
    if(readback.error||!readback.data||await digest(new Uint8Array(await readback.data.arrayBuffer()))!==asset.sha256)throw Error("Destination readback failed: "+destination);
   }
   count++;
  }
 }
 if(count!==checked.verifiedImages)throw Error("Incomplete image archive.");
 return {count,bundle:checked.bundle,papers:checked.papers.length,marks:checked.marks};
}
