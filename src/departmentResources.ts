import {supabase} from "./supabase";

export const resourceCategories=["Predicted paper","Assessment","Worksheet","Mark scheme","Other"] as const;
export const resourceStages=["KS3","GCSE Maths","Further Maths","GCSE Statistics","Other"] as const;
export const resourceFileTypes={
 pdf:"application/pdf",
 docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
 pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation",
} as const;
export const resourceMaxBytes=20*1024*1024;
type Extension=keyof typeof resourceFileTypes;
export type DepartmentResource={
 id:string;owner_id:string;title:string;description:string;category:typeof resourceCategories[number];
 stage:typeof resourceStages[number];extension:Extension;object_path:string;created_at:string;folder_id:string|null;
};
export type DepartmentResourceFolder={id:string;name:string;parent_id:string|null};
const table="department_resources";
const folderTable="department_resource_folders";
const bucket=()=>supabase.storage.from("department-resources");
const rootColumns="id,owner_id,title,description,category,stage,extension,object_path,created_at";
const columns=rootColumns+",folder_id";
const isMissingFolderColumn=(error:{code:string;message:string}|null)=>
 !!error&&["42703","PGRST204"].includes(error.code)&&error.message.includes("folder_id");
export function validateResourceFile(file:Pick<File,"name"|"size"|"type">){
 const extension=file.name.slice(file.name.lastIndexOf(".")+1).toLowerCase();
 if(!file.name.includes(".")||!(extension==="pdf"||extension==="docx"||extension==="pptx"))
  throw new Error("Choose a PDF, Word (.docx) or PowerPoint (.pptx) file.");
 if(!file.size||file.size>resourceMaxBytes)throw new Error("Choose a non-empty file up to 20 MB.");
 if(file.type&&file.type!=="application/octet-stream"&&file.type!==resourceFileTypes[extension])
  throw new Error("The file type does not match its extension.");
 return {extension,contentType:resourceFileTypes[extension]};
}
export function resourceDownloadName(row:Pick<DepartmentResource,"title"|"extension">){
 return (row.title.replace(/[<>:"/\\|?*\x00-\x1f]/g,"-").replace(/^[. ]+|[. ]+$/g,"")||"Resource")+"."+row.extension;
}
export async function loadDepartmentResources(){
 const rows:DepartmentResource[]=[];
 let selection=columns;
 for(let start=0;;start+=100){
  const get=()=>supabase.from(table).select(selection).order("created_at",{ascending:false}).order("id",{ascending:false}).range(start,start+99);
  let result=await get();
  if(start===0&&isMissingFolderColumn(result.error)){
   selection=rootColumns; result=await get();
  }
  if(result.error)throw result.error;
  rows.push(...(result.data as unknown as DepartmentResource[]).map(resource=>({...resource,folder_id:resource.folder_id??null})));
  if(result.data.length<100)return rows;
 }
}
export async function loadDepartmentResourceFolders(){
 const folders:DepartmentResourceFolder[]=[];
 for(let start=0;;start+=100){
  const {data,error}=await supabase.from(folderTable).select("id,name,parent_id").order("name").order("id").range(start,start+99);
  if(error)throw error;
  folders.push(...data as DepartmentResourceFolder[]);
  if(data.length<100)return folders;
 }
}
export async function createDepartmentResourceFolder(value:string,parentId:string|null){
 const name=value.trim();
 if(!name||name.length>120)throw new Error("Enter a folder name of up to 120 characters.");
 const {data,error}=await supabase.from(folderTable).insert({name,parent_id:parentId}).select("id,name,parent_id").single();
 if(error?.code==="23505")throw new Error("A folder with that name already exists here.");
 if(error||!data)throw new Error("Could not create the folder. Refresh the page before trying again.");
 return data as DepartmentResourceFolder;
}
export async function shareDepartmentResource(userId:string,file:File,details:Pick<DepartmentResource,"title"|"description"|"category"|"stage"|"folder_id">){
 const {extension,contentType}=validateResourceFile(file);
 const id=crypto.randomUUID(),path=userId+"/"+id+"."+extension;
 const uploaded=await bucket().upload(path,file,{upsert:false,contentType,cacheControl:"0"});
 if(uploaded.error)throw new Error("The file could not be uploaded. Please try again.");
 const {folder_id,...rootDetails}=details;
 const fields=folder_id?{...rootDetails,folder_id,id,extension}:{...rootDetails,id,extension};
 const projection=folder_id?columns:rootColumns;
 const result=await supabase.from(table).insert(fields).select(projection).single();
 if(result.error){
  // If the response was lost after the commit, preserve the file and recover the row.
  const check=await supabase.from(table).select(projection).eq("id",id).maybeSingle();
  if(check.data)return {...(check.data as unknown as Omit<DepartmentResource,"folder_id">),folder_id:folder_id??null};
  if(!check.error)await bucket().remove([path]);
  throw new Error("Sharing could not be confirmed. Refresh the list before trying again.");
 }
 return {...(result.data as unknown as Omit<DepartmentResource,"folder_id">),folder_id:folder_id??null};
}
export async function readDepartmentResource(row:DepartmentResource){
 // The private Storage CDN can serve a repeat URL from cache even after a
 // share is removed. Give every download a fresh cache key so RLS is checked.
 const {data,error}=await bucket().download(row.object_path,{cacheNonce:crypto.randomUUID()},{cache:"no-store"});
 if(error)throw new Error("This file could not be opened. Refresh the list and try again.");
 return data;
}
export async function downloadDepartmentResource(row:DepartmentResource,blob?:Blob){
 const url=URL.createObjectURL(blob??await readDepartmentResource(row));
 const link=document.createElement("a");
 link.href=url;link.download=resourceDownloadName(row);
 document.body.append(link);link.click();link.remove();
 window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export async function removeDepartmentResource(row:DepartmentResource){
 // Withdraw the catalogue entry before attempting object cleanup. Other staff
 // immediately lose access to the file even if Storage is temporarily unavailable.
 const deleted=await supabase.from(table).delete().eq("id",row.id).select("id");
 if(deleted.error||!deleted.data.length)throw new Error("This resource could not be removed. Refresh the list and try again.");
 const {error}=await bucket().remove([row.object_path]);
 return !error;
}

export async function moveDepartmentResource(row:DepartmentResource,destination:string|null){
 const request=supabase.from(table).update({folder_id:destination}).eq("id",row.id);
 const current=row.folder_id===null?request.is("folder_id",null):request.eq("folder_id",row.folder_id);
 const {data,error}=await current.select("id,folder_id").maybeSingle();
 if(error||!data)throw new Error("Could not move this file. Refresh the folder and check whether it has already moved.");
 return data.folder_id as string|null;
}

export async function moveDepartmentResources(rows:readonly DepartmentResource[],destination:string|null){
 const source=rows[0]?.folder_id;
 const ids=[...new Set(rows.map(row=>row.id))];
 if(source===undefined||source===destination||ids.length>48||rows.some(row=>row.folder_id!==source))
  throw new Error("Select up to 48 files from one folder and a different destination.");
 // Both the current folder and the IDs must match. Existing RLS still decides
 // which rows the current staff account can move; Storage is not changed.
 const request=supabase.from(table).update({folder_id:destination}).in("id",ids);
 const current=source===null?request.is("folder_id",null):request.eq("folder_id",source);
 const {data,error}=await current.select("id,folder_id");
 if(error||!data)throw new Error("Could not confirm the move. Refresh the folder before trying again.");
 const requested=new Set(ids);
 return data.filter(row=>requested.has(row.id)&&row.folder_id===destination).map(row=>row.id as string);
}
