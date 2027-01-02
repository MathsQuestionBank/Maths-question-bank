import {year7AppliedQuestions} from "./ks3Year7AppliedProblemSolving";
import { supabase } from "./supabase";
import { year7OriginalQuestions } from "./ks3OriginalYear7Questions";
import {year7KeySkillsQuestions} from "./ks3Year7KeySkillsQuestions";
import {ks3KeySkillsDepthQuestions} from "./ks3KeySkillsDepthQuestions";
import {year9KeySkillsDepthQuestions} from "./ks3Year9KeySkillsDepthQuestions";
import { year7ReasoningExpansion } from "./ks3Year7ReasoningExpansion";
import { year7StepPacks } from "./ks3Year7StepPacks";
import { year7EqualityFdpPacks } from "./ks3Year7EqualityFdpPacks";
import { year7Units6to10Packs } from "./ks3Year7Units6to10Packs";
import { year7Units11to15Packs } from "./ks3Year7Units11to15Packs";
import { year7MiniStepQuestions } from "./ks3Year7DepartmentMiniSteps";
import { year8OpeningQuestions } from "./ks3Year8OpeningQuestions";
import {year8RatioDepthQuestions} from "./ks3Year8RatioDepthQuestions";
import {year8FractionsCartesianDepthQuestions} from "./ks3Year8FractionsCartesianDepthQuestions";
import {year8DeepPractice5to8} from "./ks3Year8DeepPractice5to8";
import {year8DeepPractice9to12} from "./ks3Year8DeepPractice9to12";
import {year8DeepPractice13to16} from "./ks3Year8DeepPractice13to16";
import {year9StraightLineQuestions} from "./ks3Year9StraightLineQuestions";
import {year9Pack2} from "./ks3Year9Pack2";
import {year9Pack3} from "./ks3Year9Pack3";
import {year9Pack4} from "./ks3Year9Pack4";
import {year9Pack5} from "./ks3Year9Pack5";
import {year9Pack6} from "./ks3Year9Pack6";
import {year9Pack7} from "./ks3Year9Pack7";
import {year9Pack8} from "./ks3Year9Pack8";
import {year9Pack9} from "./ks3Year9Pack9";
import {year9Pack10} from "./ks3Year9Pack10";
import {year9Pack11} from "./ks3Year9Pack11";
import {year9Pack12} from "./ks3Year9Pack12";
import {year9Pack13} from "./ks3Year9Pack13";
import {year9Pack14} from "./ks3Year9Pack14";
import {year9Pack15} from "./ks3Year9Pack15";
import {year9Pack16} from "./ks3Year9Pack16";
import {year9Pack17} from "./ks3Year9Pack17";
import { year8FractionsQuestions } from "./ks3Year8FractionsQuestions";
import {year8CartesianQuestions} from "./ks3Year8CartesianQuestions";
import {year8Units5to7Questions} from "./ks3Year8Units5to7Questions";
import {year8Units8to10Questions} from "./ks3Year8Units8to10Questions";
import {year8Units11to13Questions} from "./ks3Year8Units11to13Questions";
import {year8Units14to16Questions} from "./ks3Year8Units14to16Questions";

const knownQuestionIds = new Set([...year7AppliedQuestions,...year9KeySkillsDepthQuestions,...year7OriginalQuestions,...year7KeySkillsQuestions,...ks3KeySkillsDepthQuestions,...year7ReasoningExpansion,...year7MiniStepQuestions,...year7StepPacks,...year7EqualityFdpPacks,...year7Units6to10Packs,...year7Units11to15Packs,...year8OpeningQuestions,...year8RatioDepthQuestions,...year8FractionsCartesianDepthQuestions,...year8DeepPractice5to8,...year8DeepPractice9to12,...year8DeepPractice13to16,...year9StraightLineQuestions,...year9Pack2,...year9Pack3,...year9Pack4,...year9Pack5,...year9Pack6,...year9Pack7,...year9Pack8,...year9Pack9,...year9Pack10,...year9Pack11,...year9Pack12,...year9Pack13,...year9Pack14,...year9Pack15,...year9Pack16,...year9Pack17,...year8FractionsQuestions,...year8CartesianQuestions,...year8Units5to7Questions,...year8Units8to10Questions,...year8Units11to13Questions,...year8Units14to16Questions].map(q=>q.id));

export type SavedKS3Worksheet = {
  id:string;
  title:string;
  year_group:number;
  question_ids:string[];
  include_scaffolds:boolean;
  created_at:string;
  updated_at:string;
  folder_id?:string|null;
};
async function signedInUser(){
  const {data:{user},error}=await supabase.auth.getUser();
  if(error||!user)throw new Error("Please sign in before saving or loading worksheets.");
  return user.id;
}
export function validateKS3QuestionIds(ids:string[]){
  if(ids.length===0||ids.length>250||new Set(ids).size!==ids.length||ids.some(id=>!knownQuestionIds.has(id)))
    throw new Error("Worksheet selection includes missing, duplicate or unsupported KS3 questions.");
}
export async function listKS3Worksheets():Promise<SavedKS3Worksheet[]>{
  const userId=await signedInUser();
  const {data,error}=await supabase.from("ks3_saved_worksheets").select("id,title,year_group,question_ids,include_scaffolds,created_at,updated_at,folder_id")
    .eq("created_by",userId).order("updated_at",{ascending:false});
  if(error)throw new Error("Could not load KS3 worksheets: "+error.message);
  return (data||[]) as SavedKS3Worksheet[];
}
export async function saveKS3Worksheet(args:{id?:string;title:string;questionIds:string[];includeScaffolds:boolean;yearGroup?:7|8|9;folderId?:string}):Promise<SavedKS3Worksheet>{
  const userId=await signedInUser();
  const title=args.title.trim();
  if(!title||title.length>150)throw new Error("Give the worksheet a title up to 150 characters.");
  validateKS3QuestionIds(args.questionIds);
  const yearGroup=args.yearGroup??7;
  const questionYears=new Set(args.questionIds.map(id=>id.startsWith("ks3-phase-9-")?9:id.startsWith("ks3-phase-8-")?8:7));
  if(questionYears.size!==1||!questionYears.has(yearGroup))throw new Error("KS3 worksheets must contain questions from one selected year group.");
  const fields={title,question_ids:args.questionIds,include_scaffolds:args.includeScaffolds,year_group:yearGroup,...(args.folderId!==undefined?{folder_id:args.folderId}:{})};
  const query=args.id
    ?supabase.from("ks3_saved_worksheets").update({...fields,updated_at:new Date().toISOString()}).eq("id",args.id).eq("created_by",userId)
    :supabase.from("ks3_saved_worksheets").insert({...fields,created_by:userId});
  const {data,error}=await query.select("id,title,year_group,question_ids,include_scaffolds,created_at,updated_at,folder_id").single();
  if(error||!data)throw new Error("Could not save KS3 worksheet: "+(error?.message||"Record not returned"));
  return data as SavedKS3Worksheet;
}
export async function deleteKS3Worksheet(id:string){
  const userId=await signedInUser();
  const {error}=await supabase.from("ks3_saved_worksheets").delete().eq("id",id).eq("created_by",userId);
  if(error)throw new Error("Could not delete KS3 worksheet: "+error.message);
}
export async function renameKS3Worksheet(id:string,title:string){
  const userId=await signedInUser();
  if(!title.trim()||title.trim().length>150)throw new Error("Enter a worksheet name up to 150 characters.");
  const {data,error}=await supabase.from("ks3_saved_worksheets")
    .update({title:title.trim(),updated_at:new Date().toISOString()})
    .eq("id",id).eq("created_by",userId)
    .select("id").single();
  if(error||!data)throw new Error("Could not rename KS3 worksheet: "+(error?.message||"Not found"));
}

export type KS3WorksheetFolder={id:string;name:string};

export async function listKS3Folders():Promise<KS3WorksheetFolder[]>{
  const owner=await signedInUser();
  const {data,error}=await supabase.from("ks3_worksheet_folders").select("id,name").eq("owner_id",owner).order("name");
  if(error)throw new Error("Could not load KS3 folders: "+error.message);
  return data as KS3WorksheetFolder[];
}

export async function writeKS3Folder(name:string,id?:string):Promise<KS3WorksheetFolder>{
  const owner=await signedInUser(),cleaned=name.trim();
  if(!cleaned||cleaned.length>100||["all","unfiled","department resources"].includes(cleaned.toLowerCase()))
    throw new Error("Choose a private folder name up to 100 characters.");
  const query=id
    ?supabase.from("ks3_worksheet_folders").update({name:cleaned}).eq("id",id).eq("owner_id",owner)
    :supabase.from("ks3_worksheet_folders").insert({name:cleaned,owner_id:owner});
  const {data,error}=await query.select("id,name").single();
  if(error||!data)throw new Error(error?.code==="23505"?"A folder already has that name.":"Could not save the folder.");
  return data as KS3WorksheetFolder;
}

export async function deleteKS3Folder(id:string){
  const owner=await signedInUser();
  const {data,error}=await supabase.from("ks3_worksheet_folders").delete().eq("id",id).eq("owner_id",owner).select("id").single();
  if(error||!data)throw new Error("Could not remove the folder.");
}

export async function moveKS3Worksheet(id:string,folderId:string|null){
  const owner=await signedInUser();
  const {data,error}=await supabase.from("ks3_saved_worksheets")
    .update({folder_id:folderId,updated_at:new Date().toISOString()}).eq("id",id).eq("created_by",owner).select("id").single();
  if(error||!data)throw new Error("Could not move the worksheet. Refresh the list and try again.");
}

export async function ensureKS3YearFolder(name:import("./YearFolderSelect").YearFolder):Promise<KS3WorksheetFolder>{
 const matching=(folders:KS3WorksheetFolder[])=>folders.find(folder=>folder.name.toLowerCase()===name.toLowerCase());
 const existing=matching(await listKS3Folders());if(existing)return existing;
 try{return await writeKS3Folder(name)}
 catch(error){const raced=matching(await listKS3Folders());if(raced)return raced;throw error}
}
