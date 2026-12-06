import {supabase} from "./supabase";
import {digest} from "./qualificationPilotIntake";
import {validateQualificationForReview} from "./qualificationPublicationProfile";

export async function stageQualificationPilot(file:File,onProgress:(message:string)=>void){
 const validated=await validateQualificationForReview(file);
 const hash=await digest(new Uint8Array(await file.arrayBuffer()));
 const {data:{user},error:authError}=await supabase.auth.getUser();
 const {data:owner,error:roleError}=await supabase.rpc("is_approved_owner");
 if(authError||!user||roleError||owner!==true)throw Error("An approved MathsQuestionBank owner session is required.");
 const base="qualification-pilot-intake/"+user.id+"/"+hash+"/";
 const storage=supabase.storage.from("exam-materials-private");
 let count=0;
 const put=async(path:string,bytes:Uint8Array,type:string)=>{
 const copy=new Uint8Array(bytes.length);copy.set(bytes);
 const expected=await digest(copy);
 const existing=await storage.download(path);
 if(existing.data){
 if(await digest(new Uint8Array(await existing.data.arrayBuffer()))!==expected)throw Error("Existing file differs: "+path);
 return;
 }
 const {error:uploadError}=await storage.upload(path,new Blob([copy.buffer],{type}),{contentType:type,upsert:false});
 if(uploadError)throw Error("Upload failed: "+path+" — "+uploadError.message);
 const verified=await storage.download(path);
 if(verified.error||!verified.data||await digest(new Uint8Array(await verified.data.arrayBuffer()))!==expected)throw Error("Read-back verification failed: "+path);
 };
 for(const [path,bytes] of validated.assets){
 onProgress("Verifying image "+(count+1)+" of "+validated.assets.size);
 await put(base+path,bytes,"image/png");count++;
 }
 const manifestBytes=new TextEncoder().encode(JSON.stringify(validated.manifest));
 await put(base+"intake-manifest.json",manifestBytes,"application/json");
 return {count,hash};

}
