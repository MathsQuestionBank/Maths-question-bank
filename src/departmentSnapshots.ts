import {supabase} from "./supabase";
import {normaliseAssessments,type SavedAssessment} from "./worksheetLibrary";
import {saveVersionedAssessment} from "./versionedAssessments";
import {saveKS3Worksheet,validateKS3QuestionIds} from "./ks3SavedWorksheets";
import type {CloudAssessment} from "./cloudAssessments";

export type SnapshotSource={kind:"ks3"|"ks4";id:string;version:string;count:number};
export type DepartmentSnapshot={id:string;owner_id:string;kind:"ks3"|"ks4";folder_id:string|null;title:string;question_ids:string[];configuration:Record<string,unknown>;created_at:string};
const table="department_saved_snapshots";
const fields="id,owner_id,kind,folder_id,title,question_ids,configuration,created_at";
export async function listDepartmentSnapshots():Promise<DepartmentSnapshot[]>{
 const rows:DepartmentSnapshot[]=[];
 for(let offset=0;;offset+=100){
  const {data,error}=await supabase.from(table).select(fields).order("created_at",{ascending:false}).order("id").range(offset,offset+99);
  if(error)throw new Error("Shared worksheet copies could not be loaded.");
  rows.push(...data as DepartmentSnapshot[]);
  if(data.length<100)return rows;
 }
}
export async function publishDepartmentSnapshot(source:SnapshotSource,folderId:string|null,confirmed:boolean):Promise<DepartmentSnapshot>{
 if(!confirmed)throw new Error("Confirm the copy may be shared first.");
 const {data,error}=await supabase.from(table).insert({kind:source.kind,source_id:source.id,source_version:source.version,folder_id:folderId,confirmed:true}).select(fields).single();
 if(error||!data)throw new Error(error?.message||"Could not confirm the share; refresh the folder before trying again.");
 return data as DepartmentSnapshot;
}
export async function moveDepartmentSnapshot(row:DepartmentSnapshot,folderId:string|null){
 const query=supabase.from(table).update({folder_id:folderId}).eq("id",row.id);
 const {data,error}=await (row.folder_id===null?query.is("folder_id",null):query.eq("folder_id",row.folder_id)).select("id").maybeSingle();
 if(error||!data)throw new Error("Could not move the copy. Refresh the folder.");
}
export async function deleteDepartmentSnapshot(row:DepartmentSnapshot){
 const {data,error}=await supabase.from(table).delete().eq("id",row.id).select("id").maybeSingle();
 if(error||!data)throw new Error("Could not remove the copy. Refresh the folder.");
}
export async function copySnapshotToAccount(row:DepartmentSnapshot){
 // Re-read at the time of use, so withdrawn access or deleted copies cannot be reopened from stale UI.
 const {data,error}=await supabase.from(table).select(fields).eq("id",row.id).single();
 if(error||!data)throw new Error("This shared copy is no longer available.");
 const fresh=data as DepartmentSnapshot,ids=fresh.question_ids;
 if(fresh.kind==="ks3"){
  validateKS3QuestionIds(ids);
  const yearGroup=fresh.configuration.yearGroup;
  if(yearGroup!==7&&yearGroup!==8&&yearGroup!==9)throw new Error("Unsupported worksheet year.");
  const worksheet=await saveKS3Worksheet({title:fresh.title,questionIds:ids,includeScaffolds:fresh.configuration.includeScaffolds===true,yearGroup});
  return {kind:"ks3" as const,worksheet};
 }
 // Current RLS still decides which resources can be opened by this user. Never
 // create a truncated worksheet or bypass unavailable/withdrawn question links.
 for(let offset=0;offset<ids.length;offset+=100){
  const group=ids.slice(offset,offset+100);
  const query=await supabase.from("questions").select("id").in("id",group);
  if(query.error||query.data.length!==group.length)throw new Error("Some questions in this shared copy are unavailable to your account. No personal copy was saved.");
 }
 const item:SavedAssessment=normaliseAssessments([{...fresh.configuration,id:"snapshot-"+crypto.randomUUID(),name:fresh.title,ids,folder:"Unfiled"}])[0];
 const result=await saveVersionedAssessment(item);
 const assessment:CloudAssessment={cloudId:result.cloudId,revision:result.revision,item:{...item,id:"cloud-"+result.cloudId},createdAt:new Date().toISOString()};
 return {kind:"ks4" as const,assessment};
}
