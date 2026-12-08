import {validateResourceFile,type DepartmentResource} from "./departmentResources";

export const departmentBatchMaxFiles=30;
export type BatchFile={file:File;details:Pick<DepartmentResource,"title"|"description"|"category"|"stage"|"folder_id">};

export function prepareDepartmentBatch(files:File[],folderId:string|null,destination:string){
 const accepted:BatchFile[]=[], rejected:string[]=[];
 if(files.length>departmentBatchMaxFiles)return {accepted,rejected:[`Choose up to ${departmentBatchMaxFiles} files at a time.`]};
 const seen=new Set<string>();
 for(const file of files){
  try{
   validateResourceFile(file);
   const key=JSON.stringify([file.name,file.size,file.lastModified]);
   if(seen.has(key))throw new Error("This file was already selected.");
   seen.add(key);
   const title=file.name.replace(/\.[^.]+$/,"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,120).trim()||"Untitled resource";
   const normal=(title+" "+destination).toLowerCase().replace(/[^a-z0-9]+/g," ");
   const filename=title.toLowerCase().replace(/[^a-z0-9]+/g," ");
   const category=/\b(?:mark scheme|markscheme|worked solutions?)\b/.test(filename)?"Mark scheme":
    /\b(?:predicted|early practice)\b/.test(filename)?"Predicted paper":
    /\bworksheet\b/.test(filename)?"Worksheet":/\bassessment\b/.test(filename)?"Assessment":
    /\b(?:predicted|rough guesses)\b/.test(normal)?"Predicted paper":"Other";
   const stage=/\b(?:gcse )?statistics\b/.test(filename)?"GCSE Statistics":
    /\bfurther maths\b/.test(filename)?"Further Maths":
    /\b(?:foundation|higher|gcse|predicted|year 1[01])\b/.test(normal)?"GCSE Maths":
    /\b(?:ks3|year [789])\b/.test(normal)?"KS3":"Other";
   accepted.push({file,details:{title,description:"",category,stage,folder_id:folderId}});
  }catch(error){rejected.push(file.name+": "+(error instanceof Error?error.message:"Could not read this file."))}
 }
 return {accepted,rejected};
}
