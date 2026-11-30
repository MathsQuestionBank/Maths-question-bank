import {createClient} from "@supabase/supabase-js";
import {digest,validateQualificationPilot} from "./qualificationPilotIntake";

const TEST_URL="https://pyetsddztbxjmwdnqbnm.supabase.co";
export async function stageQualificationPilot(file:File,email:string,password:string,onProgress:(message:string)=>void){
 const key=(import.meta as unknown as {env:Record<string,string|undefined>}).env.VITE_QUALIFICATION_TEST_PUBLISHABLE_KEY || "sb_publishable_7lbCRqWocf4cSIdlIzBtZQ_3iBGheYI";
 if(!key||!key.startsWith("sb_publishable_"))throw Error("Test publishable key is not configured. No files were uploaded.");
 const validated=await validateQualificationPilot(file);
 const hash=await digest(new Uint8Array(await file.arrayBuffer()));
 const client=createClient(TEST_URL,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:"qualification-test-pilot-session"}});
 try{
 const {data,error}=await client.auth.signInWithPassword({email,password});
 if(error||!data.user)throw Error("Test project login failed.");
 const {data:owner,error:roleError}=await client.rpc("is_approved_owner");
 if(roleError||owner!==true)throw Error("An approved test owner account is required.");
 const base="qualification-pilot-intake/"+data.user.id+"/"+hash+"/";
 const storage=client.storage.from("exam-materials-private");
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
 }finally{await client.auth.signOut({scope:"local"});}
}
