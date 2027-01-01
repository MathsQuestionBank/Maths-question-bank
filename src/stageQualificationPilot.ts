import {supabase} from "./supabase";
import {digest} from "./qualificationPilotIntake";
import {validateQualificationForReview} from "./qualificationPublicationProfile";
import {STATISTICS_BATCH_SOURCES} from "./statisticsBatchReview";

/** The audited June 2024 ZIP also carries AQA papers. Keep their exam images
 * out of Production while retaining the exact manifest reviewed in Test. */
export async function privateStageAssets(validated:Awaited<ReturnType<typeof validateQualificationForReview>>,hash:string){
 if(hash!==STATISTICS_BATCH_SOURCES[0].bundle)return validated.assets;
 const raw=JSON.stringify(validated.manifest);
 if(validated.profile!=="batch-review"||await digest(new TextEncoder().encode(raw))!==STATISTICS_BATCH_SOURCES[0].manifest)
  throw Error("The audited June 2024 Statistics source differs.");
 const selected=validated.manifest.papers.filter(p=>p.exam_board==="Edexcel"&&p.qualification==="GCSE Statistics"&&p.series==="June 2024"&&p.paper_code==="2H");
 if(selected.length!==1||selected[0].questions.length!==11)throw Error("June 2024 Statistics 2H is incomplete.");
 const paths=new Set(selected[0].questions.flatMap(q=>[q.question_asset.path,q.mark_asset.path]));
 const assets=new Map([...validated.assets].filter(([path])=>paths.has(path)));
 if(paths.size!==22||assets.size!==22)throw Error("June 2024 Statistics images are incomplete.");
 return assets;
}

export async function stageQualificationPilot(file:File,onProgress:(message:string)=>void){
 const validated=await validateQualificationForReview(file);
 const hash=await digest(new Uint8Array(await file.arrayBuffer()));
 const assets=await privateStageAssets(validated,hash);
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
 for(const [path,bytes] of assets){
  onProgress("Verifying image "+(count+1)+" of "+assets.size);
 await put(base+path,bytes,"image/png");count++;
 }
 const manifestBytes=new TextEncoder().encode(JSON.stringify(validated.manifest));
 await put(base+"intake-manifest.json",manifestBytes,"application/json");
 return {count,hash};

}
