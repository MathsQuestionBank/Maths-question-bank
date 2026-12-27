import { supabase } from "./supabase";
async function accountId():Promise<string>{const {data:{user},error}=await supabase.auth.getUser();if(error||!user)throw new Error("Please sign in.");return user.id}
export async function loadAccountFolders():Promise<string[]>{
 const owner=await accountId();
 const {data,error}=await supabase.from("assessment_folders").select("name").eq("owner_id",owner).order("name");
 if(error)throw new Error(error.message);return (data||[]).map(x=>x.name as string);
}
export async function createAccountFolder(name:string):Promise<void>{
 const cleaned=name.trim();if(!cleaned||cleaned.length>100||["all","unfiled","department resources"].includes(cleaned.toLowerCase()))throw new Error("Choose a valid folder name.");
 const owner=await accountId();
 const {error}=await supabase.from("assessment_folders").insert({owner_id:owner,name:cleaned});
 if(error)throw new Error(error.message);
}
export async function changeAccountFolder(oldName:string,newName:string):Promise<number>{
 if(["all","department resources"].includes(newName.toLowerCase()))throw new Error("Choose a personal folder name.");
 await accountId();
 const {data,error}=await supabase.rpc("change_owned_assessment_folder",{p_old_name:oldName,p_new_name:newName});
 if(error)throw new Error(error.message);
 return Number(data)||0;
}

// Only create a personal year folder after an explicit destination choice.
export async function ensureAccountYearFolder(name:import("./YearFolderSelect").YearFolder):Promise<string>{
 const matching=(names:string[])=>names.find(folder=>folder.toLowerCase()===name.toLowerCase());
 const existing=matching(await loadAccountFolders());
 if(existing)return existing;
 try{await createAccountFolder(name);return name}
 catch(error){const raced=matching(await loadAccountFolders());if(raced)return raced;throw error}
}
