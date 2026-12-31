import {questionTaskDescription} from "./questionTaskDescription";
import TeacherEmailPreapprovals from "./TeacherEmailPreapprovals";
import type {ShareDraft} from "./ResourceFolderCards";
import PersonalResourceExplorer from "./PersonalResourceExplorer";
import {DepartmentResources, TeacherInsights, TeacherQuickStart} from "./TeacherHub";
import {edexcelFrequencyInputs} from "./teacherHubInsights";
import {calculateExamCrossover} from "./examCrossover";
import {insightSkillRowKey} from "./insightsSkills";
import {calculateExamFrequency} from "./examFrequency";
import {buildHistoricalSkillFrequency,historicalSkillFrequenciesFor} from "./historicalSkillFrequency";
import HistoricalSkillFrequencyBadge from "./HistoricalSkillFrequencyBadge";
import { BoundaryWorkbookExport } from "./BoundaryWorkbookExport";
import { EstimatedGradeBoundaries } from "./EstimatedGradeBoundaries";
import {parseNaturalSearch,removeSearchFilter,replaceSearchKeyword} from "./naturalSearch";
import QuestionSearchInput from "./QuestionSearchInput";
import KS3ProblemSolving from "./KS3ProblemSolving";
import KS3SavedList from "./KS3SavedList";
import type { SavedKS3Worksheet } from "./ks3SavedWorksheets";
import {buildQuestionSkillIndex,matchesQuestionSkill,questionKeywordScore,displayedQuestionSkills} from "./questionSkillSearch";
import {bracketReviewFor} from "./bracketSkillClassification";
import MultipartAuditExporter from "./MultipartAuditExporter";
import SimilarQuestionsDialog from "./SimilarQuestionsDialog";
import {countInsightPapers} from "./questionBankInsights";
import QuestionBankInsights from "./QuestionBankInsightsView";
import TargetedShadowBuilder from "./TargetedShadowBuilder";
import QlaShadowUpload from "./QlaShadowUpload";
import { createSmartShadowMatcher, type TargetedChoice, type TargetedShadowInfo } from "./smartShadowMatching";
import {studentGrades,performanceGrades} from "./gradeBands";
import {useAccountRole} from "./AuthGate";
import {performanceAtGrade,formatHistoricalGradePercent,paperNumberFromCode,compareOriginalQuestionNumber} from "./teacherQuestionStats";
import TeacherGradePerformance from "./TeacherGradePerformance";
import AssessmentPaper from "./AssessmentPaper";
import ShadowMarkingGuidance from "./ApprovedShadowGuidance";
import { useAutomaticNumbering } from "./useAutomaticNumbering";
import { numberingMaskProposal } from "./numberingProcessing";
import AssessmentMaskEditor from "./AssessmentMaskEditor";
import { assessmentPrintAssets, prepareAssessmentImages } from "./assessmentExport";
import type { ExportMode, TeacherSourceMode } from "./worksheetLibrary";
import ShadowQuestionActions from "./ShadowQuestionActions";
import {additionalQuestionSkillLabels,formatQuestionTitle} from "./questionDisplay";
import { buildAssessmentGroups, calculateAssessmentMarks, checkAssessmentExport, moveAssessmentGroupIds, removeAssessmentGroupIds, sortAssessmentGroupIds, appendAssessmentGroupIds, type AssessmentSortMode } from "./assessmentGroups";
import { ASSESSMENTS_KEY, normaliseAssessments, type SavedAssessment } from "./worksheetLibrary";
import CropReviewQueue from "./CropReviewQueue";
import { CroppedImage, type NumberingMask, type Crop } from "./CropEditor";
import ZipImporter from "./ZipImporter";
import { useEffect, useMemo, useRef, useState } from "react";
import "./styles.css";
import YearFolderSelect, {isYearFolder} from "./YearFolderSelect";
import { isDirectOriginalAsset, loadBankQuestions, questionsNeedingAssetRefresh, signQuestionAssets, retainQuestionAssetLinks, hasRenewedAssets, mergeRenewedAssetLinks, type BankQuestion } from "./questionData";
import {shadowIsReady,shadowOptionsForOriginal,convertToShadowAssessment} from "./shadowAssessments";
import { supabase } from "./supabase";
import { getCloudAssessments, type CloudAssessment } from "./cloudAssessments";
import { reconcileAssessments } from "./assessmentReconciliation";
import { saveVersionedAssessment, deleteVersionedAssessment } from "./versionedAssessments";
import { loadAccountFolders, createAccountFolder, changeAccountFolder, ensureAccountYearFolder } from "./accountFolders";

type EditingAssessment={cloudId:string;revision:number;folder?:string};

type Page = "ks3" | "ks3saved" | "home" | "bank" | "builder" | "saved" | "qualifications" | "further" | "statistics" | "account" | "import" | "insights" | "review" | "audit-export" | "targetedshadow" | "department" | "ks3department" | "ks4department" | "teacher-insights" | "teacher-guide";
const pagePaths: Record<Page,string> = {ks3:"/ks3resources",ks3saved:"/ks3worksheets",home:"/home",bank:"/",builder:"/assessmentbuilder",targetedshadow:"/targetedshadowassessment",department:"/account/resources",ks3department:"/ks3worksheets/department",ks4department:"/ks4assessments/department","teacher-insights":"/account/insights","teacher-guide":"/account/guide",saved:"/ks4assessments",qualifications:"/qualifications",further:"/furthermaths",statistics:"/statistics",account:"/account",import:"/import",insights:"/insights",review:"/review","audit-export":"/audit-export"};
function pageFromPath(path:string,isOwner:boolean):Page {
 const normalized=path.replace(/\/+$/,"")||"/";
 if(normalized==="/ks3")return "ks3";
 if(normalized==="/myworksheets")return "saved";
 const page=(Object.keys(pagePaths) as Page[]).find(key=>pagePaths[key]===normalized)??"bank";
 return !isOwner&&["home","import","insights","review","audit-export"].includes(page)?"account":page;
}

type Question = BankQuestion;
const groups=["Algebra","Geometry","Number","Probability","Ratio","Statistics"];
const matchesTopicTag=(q:BankQuestion,t:string)=>q.tags.includes(t);
const navigation:{page:Page;label:string}[]=[{page:"bank",label:"KS4 Question Bank"},{page:"builder",label:"KS4 Assessment Builder"},{page:"saved",label:"KS4 Assessments"},{page:"ks3",label:"KS3 Resources"},{page:"ks3saved",label:"KS3 Worksheets"},{page:"further",label:"Further Maths"},{page:"statistics",label:"Statistics"},{page:"account",label:"Account"}];
const tiles:{page:Page;icon:string;name:string;desc:string}[]=[
{page:"bank",icon:"⌕",name:"Enhanced Skills Mapped Question Bank",desc:"Search GCSE questions by skill, topic, student-grade performance and assessment objective."},
{page:"builder",icon:"▤",name:"KS4 Assessment Builder",desc:"Select questions and create printable assessments and mark schemes."},
{page:"saved",icon:"▣",name:"My Assessments",desc:"Open assessments saved to your account."},
{page:"qualifications",icon:"∑",name:"More Qualifications",desc:"Further Mathematics and GCSE Statistics question banks."}
];
export default function App(){
const isOwner=useAccountRole()==="owner";
const [mathsQuestions,setQuestions]=useState<Question[]>([]);
const [additionalQuestions,setAdditionalQuestions]=useState<Question[]>([]);
const [initialQuestions,setInitialQuestions]=useState<Question[]>([]);
const questions=useMemo(()=>[...mathsQuestions,...additionalQuestions],[mathsQuestions,additionalQuestions]);
const [loadingQuestions,setLoadingQuestions]=useState(true);
const [signingImages,setSigningImages]=useState<Record<string,boolean>>({});
const [questionError,setQuestionError]=useState("");
const [loadStatus,setLoadStatus]=useState("Not started");
const [diagnostics,setDiagnostics]=useState("");
const [checking,setChecking]=useState(false);
const requestVersion=useRef(0);
const lastQuestionRefreshAt=useRef(0);
const questionLoadInFlight=useRef(false);
const initialAssetSigning=useRef(false);
const assetRefreshInFlight=useRef(false);
const assetRefreshTimes=useRef(new Map<string,number>());
const assetRetryAfter=useRef(new Map<string,number>());
const reloadQuestions=async()=>{
 if(questionLoadInFlight.current)return;
 questionLoadInFlight.current=true;
 const version=++requestVersion.current;
 const signingStarted=Date.now();initialAssetSigning.current=true;
 setSigningImages(old=>({...old,"GCSE Mathematics":true}));
 try{
 setQuestionError("");setInitialQuestions([]);setLoadingQuestions(true);setLoadStatus("Loading records…");
 for(let attempt=0;attempt<5;attempt++){
  try{
   const data=await loadBankQuestions(withImages=>{if(version===requestVersion.current){assetRefreshTimes.current=new Map();assetRetryAfter.current=new Map();for(const q of withImages){if((!q.questionPath||q.questionUrl)&&(!q.markSchemePath||q.markSchemeUrl))assetRefreshTimes.current.set(q.id,signingStarted);else assetRetryAfter.current.set(q.id,Date.now()+60_000);}setQuestions(withImages)}},isOwner?3600:900,first=>{if(version===requestVersion.current&&!mathsQuestions.length)setInitialQuestions(first)},"GCSE Mathematics",()=>{if(version===requestVersion.current){initialAssetSigning.current=false;setSigningImages(old=>({...old,"GCSE Mathematics":false}));}});
   if(version!==requestVersion.current)return;
   if(data.length>0){lastQuestionRefreshAt.current=Date.now();setInitialQuestions([]);setQuestions(data);setQuestionError("");setLoadStatus(`${data.length} records loaded`);setLoadingQuestions(false);return;}
   if(attempt===4){initialAssetSigning.current=false;setQuestionError("No question records returned from the database. Please check the connection.");setLoadStatus("No visible records");setLoadingQuestions(false);return;}
  }catch(e){
   if(version!==requestVersion.current)return;
   if(attempt===4){initialAssetSigning.current=false;setInitialQuestions([]);setQuestionError(e instanceof Error?e.message:"Could not load questions");setLoadStatus("Request failed");setLoadingQuestions(false);setSigningImages(old=>({...old,"GCSE Mathematics":false}));return;}
  }
  await new Promise<void>(resolve=>window.setTimeout(resolve,500*(attempt+1)));
 }
 }finally{if(version===requestVersion.current)questionLoadInFlight.current=false;}
};
// Periodic metadata-only revalidation keeps withdrawn or changed entries
// from lingering indefinitely but does not clear the already usable bank.
const revalidateQuestions=async()=>{
 if(questionLoadInFlight.current||initialAssetSigning.current||assetRefreshInFlight.current)return;
 questionLoadInFlight.current=true;
 const version=++requestVersion.current;
 try{
  const data=await loadBankQuestions(undefined,isOwner?3600:900,undefined,"GCSE Mathematics");
  if(version!==requestVersion.current)return;
  lastQuestionRefreshAt.current=Date.now();
  const next=retainQuestionAssetLinks(data,mathsQuestions,assetRefreshTimes.current);
  for(const id of assetRetryAfter.current.keys())if(!assetRefreshTimes.current.has(id))assetRetryAfter.current.delete(id);
  setQuestions(next);
  setLoadStatus(next.length+" records loaded");setQuestionError("");
 }catch(e){console.warn("Question catalogue refresh failed",e);}
 finally{if(version===requestVersion.current)questionLoadInFlight.current=false;}
};
const checkDatabase=async()=>{setChecking(true);try{const [{data:{user},error:authError},{data:owner,error:ownerError},{count,error:countError}]=await Promise.all([supabase.auth.getUser(),supabase.rpc("is_approved_owner"),supabase.from("questions").select("id",{count:"exact",head:true})]);setDiagnostics(`Session: ${user?"signed in":"missing"}${authError?" ("+authError.message+")":""}; owner permission: ${ownerError?"error "+ownerError.message:String(owner)}; visible database rows: ${countError?"error "+countError.message:String(count)}; displayed rows: ${questions.length}`);}catch(e){setDiagnostics(e instanceof Error?e.message:String(e))}finally{setChecking(false)}};

const [page,setPage]=useState<Page>(()=>pageFromPath(window.location.pathname,isOwner));
const [qualificationLoading,setQualificationLoading]=useState(false);
const [qualificationError,setQualificationError]=useState("");
const [qualificationFirstPages,setQualificationFirstPages]=useState<Record<string,Question[]>>({});
const qualificationFreshAt=useRef(new Map<string,number>());
const qualificationPending=useRef(new Map<string,Promise<void>>());
const qualification=page==="further"?"Level 2 Further Mathematics":page==="statistics"?"GCSE Statistics":"GCSE Mathematics";
const bankPage=page==="bank"||page==="further"||page==="statistics";
const bankQuestions=useMemo(()=>questions.filter(q=>(q.qualification||"GCSE Mathematics")===qualification),[questions,qualification]);
const loadQualification=(target:string)=>{
 const pending=qualificationPending.current.get(target);
 if(pending)return pending;
 if(Date.now()-(qualificationFreshAt.current.get(target)??0)<11*60*1000)return Promise.resolve();
 const accept=(rows:Question[])=>setAdditionalQuestions(old=>[...old.filter(q=>q.qualification!==target),...rows]);
 setSigningImages(old=>({...old,[target]:true}));
 const imagesSettled=()=>setSigningImages(old=>({...old,[target]:false}));
 const job=loadBankQuestions(accept,isOwner?3600:900,first=>setQualificationFirstPages(old=>({...old,[target]:first})),target,imagesSettled).then(rows=>{
  accept(rows);qualificationFreshAt.current.set(target,Date.now());
 }).catch(error=>{imagesSettled();throw error;}).finally(()=>{
  qualificationPending.current.delete(target);
  setQualificationFirstPages(old=>({...old,[target]:[]}));
 });
 qualificationPending.current.set(target,job);
 return job;
};
const [ks3OpenRequest,setKs3OpenRequest]=useState<SavedKS3Worksheet|null>(null);
useEffect(()=>{if(window.location.pathname.replace(/\/+$/,"")==="/ks3")window.history.replaceState(null,"","/ks3resources");
 if(window.location.pathname.replace(/\/+$/,"")==="/myworksheets")window.history.replaceState(null,"","/ks4assessments");},[]);
// Metadata refresh is independent of the short-lived URLs. Reopening the builder
// reuses the loaded catalogue; revalidate metadata periodically without signing all images.
useEffect(()=>{
 const needsCatalogue=["bank","builder","targetedshadow","saved"].includes(page)||(isOwner&&(page==="review"||page==="insights"));
 if(!needsCatalogue)return;
 const refresh=()=>{
  if(document.visibilityState!=="visible")return;
  if(!lastQuestionRefreshAt.current)void reloadQuestions();
  else if(Date.now()-lastQuestionRefreshAt.current>(isOwner?45:11)*60*1000)void revalidateQuestions();
 };
 refresh();
 const timer=window.setInterval(refresh,60*1000);
 document.addEventListener("visibilitychange",refresh);
 return()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",refresh)};
},[page,isOwner,mathsQuestions]);
useEffect(()=>()=>{requestVersion.current++;questionLoadInFlight.current=false},[]);
const [moreFilters,setMoreFilters]=useState(false);
const [tier,setTier]=useState("All");
const [topic,setTopic]=useState("All");
const [skill,setSkill]=useState("All");
const [ao,setAo]=useState("All");
const [grade,setGrade]=useState("Any");
const [challenge,setChallenge]=useState("Any");
const [series,setSeries]=useState("All");
const [calc,setCalc]=useState("All");
const [paperNumber,setPaperNumber]=useState("All");
const [tags,setTags]=useState<string[]>([]);
const [match,setMatch]=useState("Any selected topic");
const [query,setQuery]=useState("");
const [sort,setSort]=useState("Automatic");
const [selected,setSelected]=useState<string[]>([]);
// Keep all shadows refreshed to respect their five-minute lifetime. Ordinary
// original assets are renewed only for selected questions in the builder.
useEffect(()=>{
 if(!["bank","builder","targetedshadow","saved","review","insights"].includes(page))return;
 const refresh=async()=>{
  if(document.visibilityState!=="visible"||initialAssetSigning.current||questionLoadInFlight.current||assetRefreshInFlight.current)return;
  const started=Date.now();
  const needed=questionsNeedingAssetRefresh(mathsQuestions,assetRefreshTimes.current,started,isOwner,
   page==="builder"||page==="saved"?new Set(selected):undefined,assetRetryAfter.current);
  if(!needed.length)return;
  assetRefreshInFlight.current=true;
  const version=requestVersion.current;
  const ids=new Set(needed.map(q=>q.id));
  setSigningImages(old=>({...old,"GCSE Mathematics":true}));
  // A tab may have slept beyond expiry. Clear expired links before attempting
  // renewal so the export and preview cannot treat them as ready.
  const expired=new Set(needed.filter(q=>started-(assetRefreshTimes.current.get(q.id)??0)>=(q.shadowPublicationState==="published"?5:isOwner?60:15)*60*1000).map(q=>q.id));
  if(expired.size)setQuestions(old=>old.map(q=>expired.has(q.id)?{...q,questionUrl:undefined,markSchemeUrl:undefined}:q));
  try{
   const signed=await signQuestionAssets(needed,isOwner?3600:900);
   if(requestVersion.current!==version)return;
   for(const q of needed){
    if(hasRenewedAssets(q,signed)){assetRefreshTimes.current.set(q.id,started);assetRetryAfter.current.delete(q.id);}
    else assetRetryAfter.current.set(q.id,Date.now()+60_000);
   }
   setQuestions(old=>old.map(q=>ids.has(q.id)?mergeRenewedAssetLinks(q,signed,expired.has(q.id)):q));
  }catch(e){
   if(version===requestVersion.current){
    // Failed renewal must not leave a short-lived shadow URL presented as current.
    setQuestions(old=>old.map(q=>ids.has(q.id)?mergeRenewedAssetLinks(q,new Map(),expired.has(q.id)):q));
    for(const q of needed)assetRetryAfter.current.set(q.id,Date.now()+60_000);
   }
  }finally{
   assetRefreshInFlight.current=false;
   if(version===requestVersion.current)setSigningImages(old=>({...old,"GCSE Mathematics":false}));
  }
 };
 void refresh();
 const timer=window.setInterval(refresh,60*1000);
 document.addEventListener("visibilitychange",refresh);
 return()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",refresh)};
},[page,isOwner,mathsQuestions,selected]);
const missingQualificationSelection=useMemo(()=>selected.some(id=>!questions.some(q=>q.id===id)),[selected,questions]);
const selectedAdditionalQualifications=useMemo(()=>[...new Set(additionalQuestions.filter(q=>selected.includes(q.id)).map(q=>q.qualification).filter((q):q is string=>!!q))].sort().join("|"),[additionalQuestions,selected]);
useEffect(()=>{
 const targets=page==="further"||page==="statistics"?[qualification]:page==="builder"?(missingQualificationSelection&&!loadingQuestions?["Level 2 Further Mathematics","GCSE Statistics"]:selectedAdditionalQualifications.split("|").filter(Boolean)):[];
 if(!targets.length){setQualificationLoading(false);setQualificationError("");return;}
 let active=true;
 const refresh=async()=>{
  setQualificationLoading(true);setQualificationError("");
  try{await Promise.all(targets.map(loadQualification));}
  catch(e){if(active)setQualificationError(e instanceof Error?e.message:"Could not load qualification questions");}
  finally{if(active)setQualificationLoading(false);}
 };
 void refresh();
 const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void refresh()},11*60*1000);
 return()=>{active=false;window.clearInterval(timer)};
},[page,qualification,isOwner,missingQualificationSelection,loadingQuestions,selectedAdditionalQualifications]);

const [orderSortGrade,setOrderSortGrade]=useState(8);
const [orderSortMode,setOrderSortMode]=useState<AssessmentSortMode>("grade-lowest");
const draggingGroupKey=useRef<string|null>(null);
const [dropTargetKey,setDropTargetKey]=useState<string|null>(null);
const [similarId,setSimilarId]=useState<string|null>(null);
const [previewId,setPreviewId]=useState<string|null>(null);
const [previewKind,setPreviewKind]=useState<"question"|"mark">("question");
const [shadowChoice,setShadowChoice]=useState<Record<string,string>>({});
const [versionFilter,setVersionFilter]=useState("Original questions");
const [shadowSetChoice,setShadowSetChoice]=useState("Set 1");
const [shadowMessage,setShadowMessage]=useState("");
const [targetedOpen,setTargetedOpen]=useState(false);
const [targetedInfo,setTargetedInfo]=useState<TargetedShadowInfo|undefined>();
const [originalTargetedDraft,setOriginalTargetedDraft]=useState<{item:SavedAssessment;editing:EditingAssessment|null}|null>(null);
const [shadowParentId,setShadowParentId]=useState<string|null>(null);
const [shadowAssessmentSet,setShadowAssessmentSet]=useState<string|null>(null);
const [assessmentTitle,setAssessmentTitle]=useState("Mathematics Assessment");
const [minutes,setMinutes]=useState(45);
const [cover,setCover]=useState(false);
const [renumberStudentQuestions,setRenumberStudentQuestions]=useState(false);
const [replaceSourceTotals,setReplaceSourceTotals]=useState(true);
const [numberingMasks,setNumberingMasks]=useState<Record<string,NumberingMask>>({});
const [maskEditorGroupKey,setMaskEditorGroupKey]=useState<string|null>(null);
const [exportMode,setExportMode]=useState<ExportMode>("questions");
const [teacherSourceMode,setTeacherSourceMode]=useState<TeacherSourceMode>("inline");
const [printing,setPrinting]=useState(false);
const [paperStatus,setPaperStatus]=useState<{identity:string;ready:boolean;failed:string[]}|null>(null);
const [partialPrint,setPartialPrint]=useState<{scope:string;omitted:{key:string;label:string;reason:string}[]}|null>(null);
const [partialPrintReview,setPartialPrintReview]=useState<string|null>(null);
const [printError,setPrintError]=useState("");
const [includeName,setIncludeName]=useState(true);
const [includeClass,setIncludeClass]=useState(false);
const [builderTier,setBuilderTier]=useState<"Any"|"Higher"|"Foundation"|"Crossover">("Any");
const [builderCalc,setBuilderCalc]=useState<"Any"|"Calculator"|"Non-calculator">("Any");
const [performanceGrade,setPerformanceGrade]=useState("All grades");
const [printTeacherStats,setPrintTeacherStats]=useState(false);
const [saved]=useState<SavedAssessment[]>(()=>{if(!isOwner)return [];try{return normaliseAssessments(JSON.parse(localStorage.getItem(ASSESSMENTS_KEY)||"[]"))}catch{return []}});
const [folders,setFolders]=useState<string[]>([]);
const [teacherAccounts,setTeacherAccounts]=useState<{user_id:string;email:string|null;approved:boolean;role:string}[]>([]);
const [teacherAccountStatus,setTeacherAccountStatus]=useState("");
const [teacherAccountBusy,setTeacherAccountBusy]=useState(false);
const refreshTeachers=async()=>{
 if(!isOwner)return;
 const {data,error}=await supabase.from("profiles").select("user_id,email,approved,role").eq("role","member").order("created_at",{ascending:false});
 if(error){setTeacherAccountStatus(error.message);return;}
 setTeacherAccounts(data||[]);setTeacherAccountStatus("");
};
const setTeacherApproved=async(userId:string,approved:boolean)=>{
 if(!isOwner||teacherAccountBusy)return;
 if(!window.confirm(approved?"Approve this teacher for the departmental pilot?":"Disable this account immediately? Their saved worksheets will be preserved but inaccessible."))return;
 setTeacherAccountBusy(true);setTeacherAccountStatus("");
 try{
  const {data,error}=await supabase.rpc("set_teacher_approval",{p_user_id:userId,p_approved:approved});
  if(error||data!==true)throw new Error(error?.message||"Account update was not confirmed.");
  await refreshTeachers();setTeacherAccountStatus(approved?"Teacher access approved.":"Teacher access disabled; saved work retained.");
 }catch(e){setTeacherAccountStatus(e instanceof Error?e.message:String(e))}
 finally{setTeacherAccountBusy(false)}
};
useEffect(()=>{if(page==="account"&&isOwner)void refreshTeachers()},[page,isOwner]);
const [currentAssessmentId,setCurrentAssessmentId]=useState<string|null>(null);
const [cloudItems,setCloudItems]=useState<CloudAssessment[]>([]);
const [editingCloud,setEditingCloud]=useState<EditingAssessment|null>(null);
const [cloudWriteStatus,setCloudWriteStatus]=useState("");
const [saveYearFolder,setSaveYearFolder]=useState("");
const [saveFolderOptions,setSaveFolderOptions]=useState<string[]>([]);
useEffect(()=>{
 if(page!=="builder")return;
 let active=true;
 void Promise.allSettled([loadAccountFolders(),getCloudAssessments()]).then(([dirs,items])=>{
  if(active)setSaveFolderOptions([...(dirs.status==="fulfilled"?dirs.value:[]),...(items.status==="fulfilled"?items.value.map(entry=>entry.item.folder):[])]);
 });
 return()=>{active=false};
},[page]);
const currentDraft=():SavedAssessment=>({id:currentAssessmentId||"assessment-"+Date.now(),folder:editingCloud?editingCloud.folder??cloudItems.find(x=>x.cloudId===editingCloud.cloudId)?.item.folder??"Unfiled":saved.find(x=>x.id===currentAssessmentId)?.folder||"Unfiled",name:assessmentTitle.trim()||"Untitled assessment",ids:appendAssessmentGroupIds(questions,selected,[]),minutes,nameBox:includeName,classBox:includeClass,paperTier:builderTier,paperCalc:builderCalc,cover,answers:exportMode==="marks"||exportMode==="both",exportMode,teacherSourceMode,performanceGrade,printTeacherStats,renumberStudentQuestions,replaceSourceTotals,numberingMasks,linkedOriginalAssessmentId:shadowParentId||undefined,shadowSet:shadowAssessmentSet||undefined,targetedShadow:targetedInfo});
const saveToAccount=async(asNew=false)=>{
 if(cloudBusy)return;
 const item=currentDraft();if(asNew)item.id="assessment-"+Date.now();
 setCloudBusy(true);setCloudWriteStatus("Saving to your account…");
 try{
  if(saveYearFolder){
   if(isYearFolder(saveYearFolder))item.folder=await ensureAccountYearFolder(saveYearFolder);
   else{
    const names=await loadAccountFolders();
    const existing=names.find(name=>name===saveYearFolder)??(await getCloudAssessments()).find(entry=>entry.item.folder===saveYearFolder)?.item.folder;
    if(!existing)throw new Error("That personal folder is no longer available. Choose a different folder.");
    item.folder=existing;
   }
  }
  const result=await saveVersionedAssessment(item,asNew?undefined:editingCloud??undefined);
  setEditingCloud({...result,folder:item.folder});setSaveYearFolder("");if(saveYearFolder)setSaveFolderOptions(old=>[...old,item.folder]);
  setCloudWriteStatus(saveYearFolder?"Saved to your account · "+item.folder:"Saved to your account");await refreshCloud()
 }
 catch(e){setCloudWriteStatus(e instanceof Error?e.message:"Save failed. Your open assessment has not been discarded.")}
 finally{setCloudBusy(false)}
};
const openCloudForEdit=(entry:CloudAssessment)=>{
 setOriginalTargetedDraft(null);
 if(entry.revision===undefined){setCloudWriteStatus("Cloud revision unavailable. Reload after upgrading the database.");return}
 openSavedAssessment(entry.item);setEditingCloud({cloudId:entry.cloudId,revision:entry.revision,folder:entry.item.folder});
};
const modifyCloudEntry=async(entry:CloudAssessment,patch:Partial<SavedAssessment>)=>{
 if(entry.revision===undefined){setCloudWriteStatus("Reload cloud assessments before editing.");return}
 setCloudBusy(true);setCloudWriteStatus("Saving changes to your account…");
 try{
  const next={...entry.item,...patch};
  const result=await saveVersionedAssessment(next,{cloudId:entry.cloudId,revision:entry.revision});
  if(editingCloud?.cloudId===entry.cloudId)setEditingCloud({...result,folder:next.folder});
  await refreshCloud();
  setCloudWriteStatus("Changes saved to your account.");
 }catch(e){setCloudWriteStatus(e instanceof Error?e.message:"Unable to save changes.");}
 finally{setCloudBusy(false)}
};
const moveCloudEntries=async(ids:string[],name:string)=>{
 if(cloudBusy||!assessmentFolderNames.includes(name))return;
 const entries=cloudItems.filter(entry=>ids.includes(entry.cloudId)&&entry.item.folder!==name);
 if(!entries.length)return;
 setCloudBusy(true);setCloudWriteStatus("Moving selected assessments…");
 const failed:string[]=[];let moved=0;
 try{
  for(const entry of entries){
   try{
    if(entry.revision===undefined)throw new Error("Cloud revision unavailable");
    const next={...entry.item,folder:name};
    const result=await saveVersionedAssessment(next,{cloudId:entry.cloudId,revision:entry.revision});
    if(editingCloud?.cloudId===entry.cloudId)setEditingCloud({...result,folder:name});
    moved++;
   }catch(e){failed.push(entry.item.name+": "+(e instanceof Error?e.message:String(e)))}
  }
  await refreshCloud();
  setCloudWriteStatus(moved+" assessment(s) moved."+ (failed.length?" Could not move "+failed.length+": "+failed.join("; "):""));
 }finally{setCloudBusy(false)}
};
const deleteCloudEntry=async(entry:CloudAssessment)=>{
 if(entry.revision===undefined){setCloudWriteStatus("Reload cloud assessments before deleting.");return}
 if(!window.confirm('Permanently delete "'+entry.item.name+'" from your account?'))return;
 setCloudBusy(true);
 try{await deleteVersionedAssessment(entry.cloudId,entry.revision);if(editingCloud?.cloudId===entry.cloudId){setEditingCloud(null);setSaveYearFolder("");}await refreshCloud();setCloudWriteStatus("Deleted from your account.")}
 catch(e){setCloudWriteStatus(e instanceof Error?e.message:"Delete failed.")}
 finally{setCloudBusy(false)}
};

const reconciliation=reconcileAssessments(saved,cloudItems);

const [cloudBusy,setCloudBusy]=useState(false);
const [cloudMessage,setCloudMessage]=useState("");
const refreshCloud=async()=>{
 setCloudBusy(true);setCloudMessage("");
 try{const [items,folderNames]=await Promise.all([getCloudAssessments(),loadAccountFolders()]);setCloudItems(items);setFolders(folderNames);setCloudMessage("")}
 catch(e){setCloudMessage(e instanceof Error?e.message:"Could not load cloud assessments.")}
 finally{setCloudBusy(false)}
};
useEffect(()=>{if(page==="saved")void refreshCloud()},[page]);
const [libraryFolder,setLibraryFolder]=useState("Unfiled");
const [departmentDraft,setDepartmentDraft]=useState<ShareDraft>();
const assessmentFolderNames=[...new Set(["Unfiled",...folders,...cloudItems.map(x=>x.item.folder)])];
const assessmentFolderCards=assessmentFolderNames
 .map(name=>({key:name,title:name,count:cloudItems.filter(entry=>entry.item.folder===name).length,manage:folders.includes(name)&&name!=="Unfiled"}));
const importMissingBrowserAssessments=async()=>{
 if(cloudBusy)return;
 setCloudBusy(true);setCloudWriteStatus("Checking account copies…");
 let added=0;
 try{
  let remote=await getCloudAssessments();
  const plan=reconcileAssessments(saved,remote);
  if(plan.conflicts.length){setCloudWriteStatus("Resolve different browser and account versions before importing.");return}
  if(!plan.browserOnly.length){setCloudWriteStatus("All browser assessments are already in your account.");return}
  if(!window.confirm(`Import ${plan.browserOnly.length} browser-only assessment(s) into your account?`))return;
  for(const item of plan.browserOnly){
   remote=await getCloudAssessments();
   const fresh=reconcileAssessments([item],remote);
   if(fresh.conflicts.length)throw new Error("A conflicting account copy exists for "+item.name);
   if(!fresh.browserOnly.length)continue;
   await saveVersionedAssessment(item);
   added++;
  }
  await refreshCloud();
  setCloudWriteStatus(`Imported ${added} assessment(s). Browser originals remain unchanged.`);
 }catch(e){setCloudWriteStatus(`Imported ${added} before stopping. ${e instanceof Error?e.message:"Import failed"}`)}
 finally{setCloudBusy(false)}
};
const addFolder=async(newName:string)=>{
 if(cloudBusy)return;setCloudBusy(true);setCloudWriteStatus("");
 try{const createdName=newName.trim();await createAccountFolder(createdName);const names=await loadAccountFolders();setFolders(names);setLibraryFolder(createdName)}
 catch(e){setCloudWriteStatus(e instanceof Error?e.message:"Could not create folder")}
 finally{setCloudBusy(false)}
};
const changeFolderName=async(folder:string)=>{
 if(!folders.includes(folder))return;
 const next=window.prompt("Rename folder",folder)?.trim();if(!next||next===folder)return;
 setCloudBusy(true);try{await changeAccountFolder(folder,next);await refreshCloud();if(libraryFolder===folder)setLibraryFolder(next);setCloudWriteStatus("Folder renamed.")}
 catch(e){setCloudWriteStatus(e instanceof Error?e.message:"Rename failed")}
 finally{setCloudBusy(false)}
};
const removeFolder=async(folder:string)=>{
 if(!folders.includes(folder))return;
 if(!window.confirm('Delete folder "'+folder+'" and move its assessments to Unfiled?'))return;
 setCloudBusy(true);try{await changeAccountFolder(folder,"Unfiled");await refreshCloud();if(libraryFolder===folder)setLibraryFolder("Unfiled");setCloudWriteStatus("Folder deleted.")}
 catch(e){setCloudWriteStatus(e instanceof Error?e.message:"Delete failed")}
 finally{setCloudBusy(false)}
};
const challengeBands=[
 {label:"70–100% average marks",min:70,max:Infinity},
 {label:"45–<70% average marks",min:45,max:70},
 {label:"25–<45% average marks",min:25,max:45},
 {label:"0–<25% average marks",min:-Infinity,max:25}
];
const natural=useMemo(()=>parseNaturalSearch(query),[query]);
const effectiveGrade=natural.values.grade??grade;
const effectiveTier=natural.values.tier??tier;
const effectiveCalc=natural.values.calc??calc;
const effectiveAo=natural.values.ao??ao;
const effectiveSeries=natural.values.series??series;
const effectivePaper=natural.values.paper??paperNumber;
const gradePercentage=(q:Question)=>effectiveGrade==="Any"?null:performanceAtGrade(q,Number(effectiveGrade));
const meetsChallenge=(q:Question)=>{
 if(challenge==="Any"||effectiveGrade==="Any")return true;
 const percent=gradePercentage(q);
 if(percent===null)return false;
 const band=challengeBands.find(b=>b.label===challenge);
 return !!band&&percent>=band.min&&percent<band.max;
};
const questionSkillIndex=useMemo(()=>buildQuestionSkillIndex(bankQuestions),[bankQuestions]);
const bankTopics=qualification==="GCSE Mathematics"?groups:[...new Set(bankQuestions.flatMap(q=>[q.topic,...q.tags]))].sort();
const bankLoading=qualification==="GCSE Mathematics"?loadingQuestions:qualificationLoading;
const bankError=qualification==="GCSE Mathematics"?questionError:qualificationError;
const skillFrequencies=useMemo(()=>page==="bank"&&!loadingQuestions&&!questionError?buildHistoricalSkillFrequency(mathsQuestions,q=>displayedQuestionSkills(q,questionSkillIndex)):null,[page,loadingQuestions,questionError,mathsQuestions,questionSkillIndex]);
const frequencyRanks=useMemo(()=>{
 const ranks=new Map<string,{frequency:number;marks:number;paperCount:number;totalPapers:number;sharedFrequency?:number;otherFrequency?:number}>();
 if(!natural.values.frequency&&!natural.values.crossover)return ranks;
 const {papers,rows}=edexcelFrequencyInputs(questions,questionSkillIndex);
 if(natural.values.crossover){
  const result=calculateExamCrossover(papers,rows,{examBoard:"Edexcel",qualification:"GCSE Mathematics",calculator:effectiveCalc==="Calculator"?"calculator":effectiveCalc==="Non-calculator"?"non-calculator":undefined});
  for(const rank of result.rankings)for(const t of ["Foundation","Higher"]){
   const own=t==="Foundation"?rank.foundation:rank.higher,other=t==="Foundation"?rank.higher:rank.foundation;
   ranks.set(t+":"+rank.key,{frequency:own.paperFrequency,marks:own.averageMarksPerPaper,paperCount:own.paperCount,totalPapers:t==="Foundation"?result.foundationPaperCount:result.higherPaperCount,sharedFrequency:rank.sharedFrequency,otherFrequency:other.paperFrequency});
  }
  return ranks;
 }
 for(const t of ["Foundation","Higher"]){
  if(effectiveTier!=="All"&&effectiveTier!==t)continue;
  const result=calculateExamFrequency(papers,rows,{examBoard:"Edexcel",qualification:"GCSE Mathematics",tier:t,calculator:effectiveCalc==="Calculator"?"calculator":effectiveCalc==="Non-calculator"?"non-calculator":undefined});
  for(const rank of result.rankings)ranks.set(t+":"+rank.key,{frequency:rank.paperFrequency,marks:rank.averageMarksPerPaper,paperCount:rank.paperCount,totalPapers:result.paperCount});
 }
 return ranks;
},[questions,questionSkillIndex,natural.values.frequency,natural.values.crossover,effectiveTier,effectiveCalc]);
const frequencyRankById=useMemo(()=>{
 const result=new Map<string,typeof frequencyRanks extends Map<string,infer R>?R:never>();
 if(!frequencyRanks.size)return result;
 for(const q of questions){
  const best=displayedQuestionSkills(q,questionSkillIndex).map(s=>frequencyRanks.get(q.tier+":"+insightSkillRowKey(s,q.topic,q.tier))).filter((r):r is NonNullable<typeof r>=>!!r).sort((a,b)=>(b.sharedFrequency??b.frequency)-(a.sharedFrequency??a.frequency)||b.marks-a.marks)[0];
  if(best)result.set(q.id,best);
 }
 return result;
},[questions,questionSkillIndex,frequencyRanks]);
const frequencyRank=(q:Question)=>frequencyRankById.get(q.id);
const keywordScore=useMemo(()=>{
 const scores=new Map<string,number>();
 const keyword=natural.keyword;
 return (q:Question)=>{
  if(!keyword.trim())return 1;
  const existing=scores.get(q.id);
  if(existing!==undefined)return existing;
  const score=questionKeywordScore(q,keyword,questionSkillIndex);
  scores.set(q.id,score);
  return score;
 };
},[questions,natural.keyword,questionSkillIndex]);
const filtered=useMemo(()=>bankQuestions.filter(q=>
 (versionFilter==="All versions"||(versionFilter==="Original questions"?!q.shadowPaperId:shadowIsReady(q)))
 &&(effectiveTier==="All"||q.tier===effectiveTier)
 &&(topic==="All"||q.topic===topic||q.tags.includes(topic))
 &&matchesQuestionSkill(q,skill,questionSkillIndex)
 &&(effectiveAo==="All"||q.ao===effectiveAo)
 &&(effectiveGrade==="Any"||performanceAtGrade(q,Number(effectiveGrade))!==null)
 &&meetsChallenge(q)
 &&(effectiveSeries==="All"||q.series===effectiveSeries)
 &&(effectiveCalc==="All"||(effectiveCalc==="Calculator"?q.calculator:!q.calculator))
  &&(effectivePaper==="All"||paperNumberFromCode(q.paperCode)===Number(effectivePaper))
 &&(!natural.values.marks||q.marks===Number(natural.values.marks))
 &&(!(natural.values.frequency||natural.values.crossover)||(q.examBoard==="Edexcel"&&q.qualification==="GCSE Mathematics"&&!q.shadowPaperId&&!q.shadowOfQuestionId&&!!frequencyRank(q)))
 &&!natural.conflicts.length
 &&(!tags.length||(match==="All selected topics"?tags.every(t=>matchesTopicTag(q,t)):tags.some(t=>matchesTopicTag(q,t))))
 &&keywordScore(q)>0
).sort((a,b)=>{
 if((natural.values.frequency||natural.values.crossover)&&(sort==="Automatic"||sort==="Relevance")){
  const ar=frequencyRank(a),br=frequencyRank(b);
  const diff=(br?.sharedFrequency??br?.frequency??0)-(ar?.sharedFrequency??ar?.frequency??0)||(br?.marks??0)-(ar?.marks??0);
  if(diff)return diff;
 }
 const aPct=gradePercentage(a),bPct=gradePercentage(b);
 if(sort==="Relevance"||(sort==="Automatic"&&natural.keyword.trim()))return keywordScore(b)-keywordScore(a);
 if(sort==="Automatic")return (bPct??-1)-(aPct??-1);
 if(sort==="Selected grade: highest % first")return (bPct??-1)-(aPct??-1);
 if(sort==="Selected grade: lowest % first")return (aPct??101)-(bPct??101);
 if(sort==="Question marks: highest first")return b.marks-a.marks;
  if(sort==="Original paper question: lowest first")return compareOriginalQuestionNumber(a,b);
  if(sort==="Original paper question: highest first")return compareOriginalQuestionNumber(a,b,true);
 return a.topic.localeCompare(b.topic);
}),[bankQuestions,questionSkillIndex,tier,topic,skill,ao,grade,challenge,series,calc,paperNumber,versionFilter,tags,match,query,sort,frequencyRankById,keywordScore]);
const [resultPage,setResultPage]=useState(1);
const resultPageSize=25;
const resultPageCount=Math.max(1,Math.ceil(filtered.length/resultPageSize));
const visibleResultPage=Math.min(resultPage,resultPageCount);
const visibleResults=filtered.slice((visibleResultPage-1)*resultPageSize,visibleResultPage*resultPageSize);
useEffect(()=>setResultPage(1),[tier,topic,skill,ao,grade,challenge,series,calc,paperNumber,versionFilter,tags,match,query,sort]);
useEffect(()=>{setTier("All");setTopic("All");setSkill("All");setAo("All");setGrade("Any");setChallenge("Any");setSeries("All");setCalc("All");setPaperNumber("All");setVersionFilter("Original questions");setTags([]);setQuery("");setResultPage(1);setPreviewId(null);setSimilarId(null);},[qualification]);
const chosenAll=useMemo(()=>buildAssessmentGroups(questions,selected),[questions,selected]);
useEffect(()=>{
 if(!chosenAll.length)return;
 const tiers=new Set(chosenAll.map(group=>group.question.tier));
 if(tiers.size!==1)return;
 const onlyTier=chosenAll[0].question.tier;
 if(onlyTier==="Foundation"&&orderSortGrade>5)setOrderSortGrade(5);
 else if(onlyTier==="Higher"&&orderSortGrade<4)setOrderSortGrade(8);
},[chosenAll,orderSortGrade]);
const readyShadowSets=useMemo(()=>[...new Set(questions.filter(shadowIsReady).map(q=>q.shadowSet).filter((value):value is string=>!!value))].sort(),[questions]);
const chosen=chosenAll.filter(group=>((builderTier==="Any"||builderTier==="Crossover")||group.question.tier===builderTier)&&(builderCalc==="Any"||(builderCalc==="Calculator"?group.question.calculator:!group.question.calculator)));
const excluded=chosenAll.length-chosen.length;
const includedIds=new Set(chosenAll.flatMap(group=>group.parts.map(part=>part.id)));
const removeGroup=(key:string)=>setSelected(current=>removeAssessmentGroupIds(questions,current,key));
const moveAssessmentGroup=(from:number,to:number)=>setSelected(current=>moveAssessmentGroupIds(questions,current,from,to));
const sortAssessmentByGrade=()=>setSelected(current=>sortAssessmentGroupIds(questions,current,orderSortMode,orderSortGrade));
const earlyBankQuestions=qualification==="GCSE Mathematics"?initialQuestions:qualificationFirstPages[qualification]||[];
const previewQuestion=questions.find(q=>q.id===previewId)||earlyBankQuestions.find(q=>q.id===previewId);
const candidatePreviewPath=previewKind==="question"?previewQuestion?.questionPath:previewQuestion?.markSchemePath;
const previewPath=isDirectOriginalAsset(candidatePreviewPath,previewQuestion?.shadowPaperId,previewQuestion?.shadowPublicationState)
 ? candidatePreviewPath : undefined;
const bulkPreviewUrl=previewKind==="question"?previewQuestion?.questionUrl:previewQuestion?.markSchemeUrl;
const [priorityPreview,setPriorityPreview]=useState<{path:string;url?:string;error?:string}|null>(null);
const priorityLinks=useRef(new Map<string,{url:string;expiresAt:number}>());
const [previewRetry,setPreviewRetry]=useState(0);
const previewUrl=bulkPreviewUrl||(priorityPreview?.path===previewPath?priorityPreview?.url:undefined);
useEffect(()=>{
 if(!previewPath||bulkPreviewUrl)return;
 const cached=priorityLinks.current.get(previewPath);
 if(cached&&cached.expiresAt>Date.now()){setPriorityPreview({path:previewPath,url:cached.url});return;}
 let active=true;
 setPriorityPreview({path:previewPath});
 const lifetime=isOwner?3600:900;
 void supabase.storage.from("exam-materials-private").createSignedUrls([previewPath],lifetime).then(({data,error})=>{
  if(!active)return;
  const url=data?.find(item=>item.path===previewPath)?.signedUrl;
  if(error||!url){setPriorityPreview({path:previewPath,error:"Could not open this image. Please try again."});return;}
  priorityLinks.current.set(previewPath,{url,expiresAt:Date.now()+(lifetime-60)*1000});
  setPriorityPreview({path:previewPath,url});
 },()=>{if(active)setPriorityPreview({path:previewPath,error:"Could not open this image. Please try again."});});
 return()=>{active=false};
},[previewPath,bulkPreviewUrl,isOwner,previewRetry]);
const bankPapers=useMemo(()=>countInsightPapers(questions),[questions]);
const bankMapped=useMemo(()=>questions.filter(q=>q.topic!=="Unmapped"&&q.skill!=="Unmapped").length,[questions]);
const bankImages=useMemo(()=>questions.filter(q=>q.questionUrl&&q.markSchemeUrl).length,[questions]);
const compactQuestionTitle=(q:Question)=>formatQuestionTitle(q);
const createShadowCopy=()=>{
 const set=readyShadowSets.includes(shadowSetChoice)?shadowSetChoice:readyShadowSets[0];
 if(!set||!chosenAll.length)return;
 const result=convertToShadowAssessment(questions,selected,set);
 if(result.replaced===0){setShadowMessage("No complete, reviewed shadow questions match this assessment for "+set+".");return;}
 if(result.missing.length&& !window.confirm(
  result.replaced+" of "+result.total+" questions have complete shadow matches. "+
  result.missing.length+" unmatched original questions will remain unchanged. Create this mixed shadow copy?"
 ))return;
 const parent=editingCloud?.cloudId||currentAssessmentId;
 setTargetedInfo(undefined);setTargetedOpen(false);setOriginalTargetedDraft(null);
 setShadowParentId(parent||null);
 setShadowAssessmentSet(set);
 setSelected(result.ids);
 setAssessmentTitle(old=>old+" — Shadow "+set);
 setCurrentAssessmentId(null);
 setEditingCloud(null);setSaveYearFolder("");
 setCloudWriteStatus("");
 setShadowMessage("Created a separate draft with "+result.replaced+" shadow substitutions and "+result.missing.length+" unmatched originals. Save to your account when ready.");
};
const generateTargeted=(result:{ids:string[];info:TargetedShadowInfo;totalMarks:number},source?:{ids:string[];title:string;tier:"Higher"|"Foundation"})=>{
 // Validate again against current records and selection, not a stale UI snapshot.
 const originalGroups=source?buildAssessmentGroups(questions,source.ids):chosen;
 const choices=originalGroups.flatMap<TargetedChoice>(group=>{
  const replacement=result.info.replacements.find(choice=>choice.originalKey===group.key);
  if(replacement)return [{originalKey:group.key,replacementKey:replacement.replacementKey}];
  return result.info.unmatchedOriginalIds.some(id=>group.parts.some(part=>part.id===id))?[{originalKey:group.key,replacementKey:null}]:[];
 });
 const validated=createSmartShadowMatcher(questions,source?.ids??selected,[],result.info.targetStudentGrade??null).generate(choices,result.info.difficulty,source?.title??assessmentTitle);
 setOriginalTargetedDraft({item:currentDraft(),editing:editingCloud?{...editingCloud}:null});
 setShadowParentId(source?null:editingCloud?.cloudId||currentAssessmentId||null);setShadowAssessmentSet(null);setTargetedInfo(validated.info);
 setCurrentAssessmentId(null);setEditingCloud(null);setSaveYearFolder("");setSelected(validated.ids);setAssessmentTitle((source?.title??assessmentTitle)+" — Targeted Shadow");
 setBuilderTier("Any");setBuilderCalc("Any");setRenumberStudentQuestions(true);setReplaceSourceTotals(true);setNumberingMasks({});setMaskEditorGroupKey(null);
 setExportMode("both");setPrintTeacherStats(false);setPrintError("");setCloudWriteStatus("");setTargetedOpen(false);setShadowMessage("");navigate("builder");
};
const total=calculateAssessmentMarks(chosen);
// This is an export-only view. Editing and saving always use the unfiltered selection.
const printScope=JSON.stringify([currentAssessmentId,assessmentTitle,selected,chosen.map(g=>g.key),exportMode,renumberStudentQuestions,replaceSourceTotals]);
const printOmissions=partialPrint?.scope===printScope?partialPrint.omitted:[];
const omittedKeys=new Set(printOmissions.map(item=>item.key));
const paperGroups=omittedKeys.size?chosen.filter(g=>!omittedKeys.has(g.key)):chosen;
const paperTotal=omittedKeys.size?calculateAssessmentMarks(paperGroups):total;
const exportReadiness=checkAssessmentExport(paperGroups,exportMode);
const printAssets=assessmentPrintAssets(paperGroups,exportMode,renumberStudentQuestions);
useEffect(()=>{setPartialPrint(null);setPartialPrintReview(null)},[printScope,page]);
const numbering=useAutomaticNumbering(printAssets,numberingMasks,replaceSourceTotals);
const pendingPrintReviews=numbering.unsupported.filter(asset=>asset.kind==="question");
const markNumberingFallbacks=numbering.unsupported.filter(asset=>asset.kind==="mark");
const editingMaskAsset=printAssets.find(asset=>asset.maskKey===maskEditorGroupKey);
useEffect(()=>{
 if(!maskEditorGroupKey)return;
 const frame=requestAnimationFrame(()=>document.querySelector(".builder-mask-editor")?.scrollIntoView({block:"start",behavior:"smooth"}));
 return()=>cancelAnimationFrame(frame);
},[maskEditorGroupKey]);
const unavailableSelected=selected.filter(id=>!questions.some(question=>question.id===id));
const printAssetIdentity=JSON.stringify([printScope,paperGroups.map(g=>g.key),printAssets.map(a=>[a.maskKey,a.src])]);
const paperImagesReady=paperStatus?.identity===printAssetIdentity&&paperStatus.ready;
const failedImageKeys=paperStatus?.identity===printAssetIdentity?paperStatus.failed:[];
useEffect(()=>{
 if(page!=="builder")return;
 const paper=document.querySelector<HTMLElement>("#assessment-preview .paper");
 if(!paper)return;
 const unavailable='[data-image-state="error"],[data-numbering-state="invalid"]';
 const update=()=>{
  const blocks=Array.from(paper.querySelectorAll<HTMLElement>('.assessment-image-block'));
  const failed=[...new Set(blocks.filter(block=>block.querySelector(unavailable)).flatMap(block=>block.dataset.printGroupKey?[block.dataset.printGroupKey]:[]))];
  const ready=blocks.length===printAssets.length&&!paper.querySelector(unavailable+', [data-image-state="loading"],[data-pagination-state="loading"]');
  setPaperStatus(old=>old?.identity===printAssetIdentity&&old.ready===ready&&old.failed.join("|")===failed.join("|")?old:{identity:printAssetIdentity,ready,failed});
 };
 update();
 const observer=new MutationObserver(update);
 observer.observe(paper,{subtree:true,childList:true,attributes:true,attributeFilter:["data-image-state","data-numbering-state","data-pagination-state"]});
 return()=>observer.disconnect();
},[page,printAssetIdentity]);
const exportReady=exportReadiness.ready&&pendingPrintReviews.length===0&&numbering.pending.length===0&&unavailableSelected.length===0&&paperImagesReady;
const printBlockers=paperGroups.flatMap(group=>{
 const availability=checkAssessmentExport([group],exportMode);
 const reasons=[
  ...(availability.missingQuestions.length?["Question image unavailable"]:[]),
  ...(availability.missingMarks.length?["Mark scheme unavailable"]:[]),
  ...(failedImageKeys.includes(group.key)?["Image could not be prepared for printing"]:[]),
  ...(pendingPrintReviews.some(asset=>asset.groupKey===group.key)?["Automatic numbering needs review"]:[]),
 ];
 return reasons.length?[{key:group.key,label:group.label,reason:reasons.join("; ")}]:[];
});
const canPrintRest=printBlockers.length>0&&printBlockers.length<paperGroups.length&&!unavailableSelected.length&&!loadingQuestions&&!paperGroups.some(g=>signingImages[g.question.qualification||"GCSE Mathematics"]);
const printBlockerSignature=JSON.stringify([printScope,printBlockers]);
const reviewingRest=canPrintRest&&partialPrintReview===printBlockerSignature;
const previewPrintRest=()=>{
 if(!reviewingRest)return;
 setPartialPrint({scope:printScope,omitted:[...printOmissions,...printBlockers]});
 setPartialPrintReview(null);setMaskEditorGroupKey(null);setPrintError("");
};
const printAssessment=async()=>{
 if(!exportReady||printing)return;
 setPrinting(true);setPrintError("");
 try{
  const paper=document.querySelector<HTMLElement>("#assessment-preview .paper");
  if(!paper)throw new Error("Assessment preview unavailable.");
  await prepareAssessmentImages(paper);
  window.print();
 }catch(error){setPrintError(error instanceof Error?error.message:String(error))}
 finally{setPrinting(false)}
};
const toggle=(id:string)=>setSelected(current=>{
 const group=buildAssessmentGroups(questions,[id])[0];
 if(!group)return current;
 const alreadyChosen=buildAssessmentGroups(questions,current).some(item=>item.key===group.key);
 return alreadyChosen
  ?removeAssessmentGroupIds(questions,current,group.key)
  :appendAssessmentGroupIds(questions,current,[id]);
});
useEffect(()=>{
 const onPopState=()=>{
  const next=pageFromPath(window.location.pathname,isOwner);
  setTargetedOpen(false);setDepartmentDraft(undefined);
  // History changes only the visible page, not the active assessment draft.
  setPage(next);
 };
 window.addEventListener("popstate",onPopState);
 return()=>window.removeEventListener("popstate",onPopState);
},[isOwner]);
const navigate=(p:Page)=>{
 setTargetedOpen(false);setDepartmentDraft(undefined);
 // Preserve the active draft while teachers browse for more questions.
 // Opening or starting an assessment owns any editing-state reset.
 if(window.location.pathname!==pagePaths[p])window.history.pushState(null,"",pagePaths[p]);
 setPage(p);window.scrollTo(0,0);
};
const openSavedAssessment=(item:SavedAssessment)=>{
 setSaveYearFolder("");
 setPartialPrint(null);setPartialPrintReview(null);setTargetedOpen(false);setTargetedInfo(item.targetedShadow);
 setCurrentAssessmentId(item.id);setAssessmentTitle(item.name);setSelected([...item.ids]);setMinutes(item.minutes);
 setIncludeName(item.nameBox??true);setIncludeClass(item.classBox??false);
 setBuilderTier(item.paperTier==="Higher"||item.paperTier==="Foundation"||item.paperTier==="Crossover"?item.paperTier:"Any");
 setBuilderCalc(item.paperCalc==="Calculator"||item.paperCalc==="Non-calculator"?item.paperCalc:"Any");
 setCover(item.cover??true);
 setRenumberStudentQuestions(item.renumberStudentQuestions===true);
 setReplaceSourceTotals(item.replaceSourceTotals!==false);
 setNumberingMasks(item.numberingMasks||{});setMaskEditorGroupKey(null);
 setPerformanceGrade(item.performanceGrade==="All grades"||/^[1-9]$/.test(item.performanceGrade||"")?item.performanceGrade!:"All grades");
 setPrintTeacherStats(item.printTeacherStats===true);
 setShadowParentId(item.linkedOriginalAssessmentId||null);
 setShadowAssessmentSet(item.shadowSet||null);
 setExportMode(item.exportMode==="questions"||item.exportMode==="marks"||item.exportMode==="both"||item.exportMode==="teacher"?item.exportMode:(item.answers?"both":"questions"));
 setTeacherSourceMode(item.teacherSourceMode==="none"||item.teacherSourceMode==="sheet"?item.teacherSourceMode:"inline");setPrintError("");
 navigate("builder");
};
const shareFromAssessments=(draft:ShareDraft)=>{navigate("ks4department");setDepartmentDraft(draft)};
const shareSavedAssessment=(id:string)=>{
 const entry=cloudItems.find(row=>row.cloudId===id);
 if(entry)shareFromAssessments({title:entry.item.name,category:"Assessment",stage:"GCSE Maths",savedCopy:true,source:entry.revision===undefined?undefined:{kind:"ks4",id:entry.cloudId,version:String(entry.revision),count:entry.item.ids.length}});
};
const reset=()=>{setTier("All");setTopic("All");setSkill("All");setAo("All");setGrade("Any");setChallenge("Any");setSeries("All");setCalc("All");setPaperNumber("All");setVersionFilter("Original questions");setTags([]);setMatch("Any selected topic");setQuery("");setSort("Automatic");setResultPage(1);if(qualification==="GCSE Mathematics"&&!mathsQuestions.length)void reloadQuestions();else if(qualification!=="GCSE Mathematics"&&!bankQuestions.length){setQualificationLoading(true);setQualificationError("");void loadQualification(qualification).catch(e=>setQualificationError(e instanceof Error?e.message:"Could not load qualification questions")).finally(()=>setQualificationLoading(false))}};
const options=(items:string[])=>items.map(x=><option key={x}>{x}</option>);
const departmentParent=page==="department"?"account":page==="ks3department"?"ks3saved":page==="ks4department"?"saved":null;
return <div className="site">
<header className="header site-masthead">
<svg className="masthead-lines" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true" focusable="false">
<g stroke="#ae7795" strokeWidth="1.3" fill="none"><path d="M0 129 L120 0 L295 160 L430 0 L565 160 L742 0 L908 160 L1070 0 L1200 120"/><path d="M0 15 L182 160 L312 0 L520 160 L775 0 L1015 160 L1170 0"/><path d="M90 0 L210 160 L410 0 L630 160 L825 0 L1020 160"/><path d="M0 76 L1200 45 M0 146 L1200 109"/></g>
</svg>
<div className="header-inner"><button type="button" className="brand brand-button" onClick={()=>navigate("bank")} aria-label="Maths Question Bank — Question Bank"><span>Maths <em>Question Bank</em></span><small>Made for mathematics teachers</small></button><span className="header-note">Find questions. Build better assessments.</span></div>
</header>
<nav className="site-nav" aria-label="Main navigation">{navigation.map(item=><button type="button" key={item.page} aria-current={(departmentParent??page)===item.page||(["import","review","insights","audit-export","teacher-insights","teacher-guide"].includes(page)&&item.page==="account")?"page":undefined} onClick={()=>navigate(item.page)}>{item.label}</button>)}</nav>
<main className="main">
{page==="home"?<><section className="hero"><span className="eyebrow">MATHS QUESTION BANK</span><h1>Find questions. Build better assessments.</h1><p>Choose a tool to get started.</p></section><h2 className="dashboard-title">What would you like to do?</h2><div className="dashboard-grid">{tiles.map(t=><button className="dashboard-tile" key={t.page} onClick={()=>navigate(t.page)}><span className="tile-icon">{t.icon}</span><strong>{t.name}</strong><span>{t.desc}</span><span className="tile-arrow">Explore →</span></button>)}</div><div className="notice"><strong>Early preview:</strong> The mapped exam-question metadata is now in your private Supabase database. Use the owner-only Import Exam Papers tool to stage qualification pilot ZIPs or restore existing V6.2 images.</div><section className="owner-info"><h2>Owner tools</h2><div className="dashboard-grid"><button className="dashboard-tile" onClick={()=>navigate("import")}><span className="tile-icon">⇧</span><strong>Import Exam Papers</strong><span>Stage Further Maths and Statistics pilot ZIPs privately, or restore V6.2 images.</span><span className="tile-arrow">Open →</span></button><button className="dashboard-tile" onClick={()=>navigate("review")}><span className="tile-icon">✓</span><strong>Review image crops</strong><span>Check imported question images and mark schemes.</span><span className="tile-arrow">Open →</span></button><button className="dashboard-tile" onClick={()=>navigate("insights")}><span className="tile-icon">▥</span><strong>Question Bank Insights</strong><span>Review question, grade and enhanced skills coverage.</span><span className="tile-arrow">Open →</span></button></div></section></>:
<>{!bankPage&&!departmentParent&&!["builder","saved","ks3saved","teacher-insights","teacher-guide"].includes(page)&&<div className="page-top"><button className="back-link" onClick={()=>navigate("bank")}>← KS4 Question Bank</button><h1>{page==="ks3"?"KS3 Resources":page==="qualifications"?"More Qualifications":page==="account"?"Account":page==="import"?"Import Exam Papers":page==="review"?"Review image crops":page==="audit-export"?"Multipart audit export":"Question Bank Insights"}</h1></div>}
{bankPage&&<><div className="panel wide-filters compact-bank-filters" aria-label="Find questions">
<div className="cb-search"><QuestionSearchInput value={query} suggestionQuery={natural.keyword} onChoose={label=>{setQuery(old=>replaceSearchKeyword(old,label));setSkill("All")}} onChange={value=>{setQuery(value);setSkill("All")}} index={questionSkillIndex}/><button type="button" className="cb-problem" aria-pressed={effectiveAo==="AO3"} onClick={()=>{setQuery(old=>removeSearchFilter(old,"ao"));setAo(effectiveAo==="AO3"?"All":"AO3")}}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M9 18h6m-5 3h4M8 15c0-2-3-3-3-7a7 7 0 0 1 14 0c0 4-3 5-3 7l-1 1H9z"/></svg>Problem solving</button></div>
{qualification==="GCSE Mathematics"&&<details className="cb-quick-searches"><summary>Quick searches</summary><div className="cb-quick-search-options"><p className="hint">Start a new search with these filters. Your basket stays as it is.</p>{["Higher grade 9 problem solving","Most frequent non-calculator","Most frequent calculator","Higher grade 7 reasoning","Crossover skills"].map(preset=><button type="button" className="secondary small" key={preset} onClick={e=>{reset();setQuery(preset);const details=e.currentTarget.closest("details");if(details){details.open=false;details.querySelector("summary")?.focus()}}}>{preset}</button>)}</div></details>}
{natural.filters.length>0&&<div className="cb-natural-filters" aria-label="Recognised search filters"><span>From search:</span>{natural.filters.filter((f,i,all)=>all.findIndex(x=>x.key===f.key)===i).map(f=><button type="button" key={f.key} aria-label={"Remove search filter "+f.label} onClick={()=>{setQuery(old=>removeSearchFilter(old,f.key));if(f.key==="tier")setTier("All");if(f.key==="grade"){setGrade("Any");setChallenge("Any")}if(f.key==="calc")setCalc("All");if(f.key==="ao")setAo("All");if(f.key==="series")setSeries("All");if(f.key==="paper")setPaperNumber("All")}}>{f.label} ×</button>)}</div>}{natural.conflicts.length>0&&<p role="status" className="hint">Conflicting search filters. Use one value per filter.</p>}
<div className="cb-main"><div className="cb-group"><span className="cb-label" id="cb-tier">Tier</span><div className="cb-tier" role="group" aria-labelledby="cb-tier">{(qualification==="GCSE Mathematics"?["All","Foundation","Higher"]:["All"]).map(t=><button type="button" key={t} aria-pressed={effectiveTier===t} onClick={()=>{setQuery(old=>removeSearchFilter(old,"tier"));setTier(t)}}>{t}</button>)}</div></div>
<div className="cb-group cb-topic-group"><span className="cb-label" id="cb-topic">Topic</span><div className="cb-topics" role="group" aria-labelledby="cb-topic">{bankTopics.map(t=><button type="button" key={t} aria-pressed={tags.includes(t)} onClick={()=>{setTopic("All");setTags(old=>old.includes(t)?old.filter(x=>x!==t):[...old,t])}}>{t}</button>)}</div>{tags.length>1&&<label className="cb-match">Match<select value={match} onChange={e=>setMatch(e.target.value)}>{options(["Any selected topic","All selected topics"])}</select></label>}</div></div>
<div className="cb-bottom"><div className="cb-group"><div className="cb-grade-label"><span className="cb-label">Target grade</span><details className="cb-info"><summary aria-label="About target grade">ⓘ</summary><div role="note">Percentages show the average proportion of available marks earned by students who achieved the selected final GCSE grade, not the percentage answering fully correctly. They are historical performance indicators, not assigned question grades or definitive difficulty.</div></details></div><label><select aria-label="Target grade" value={effectiveGrade} onChange={e=>{setQuery(old=>removeSearchFilter(old,"grade"));setGrade(e.target.value);if(e.target.value==="Any")setChallenge("Any")}}>{options(["Any",...studentGrades.map(String)])}</select></label>
</div>{effectiveGrade!=="Any"&&<div className="cb-group"><label>Historical average marks<select value={challenge} disabled={effectiveGrade==="Any"} onChange={e=>setChallenge(e.target.value)}>{options(["Any","70–100% average marks","45–<70% average marks","25–<45% average marks","0–<25% average marks"])}</select></label>
</div>}<div className="cb-actions"><button type="button" className="cb-text" aria-expanded={moreFilters} aria-controls="cb-advanced" onClick={()=>setMoreFilters(v=>!v)}>☷ More filters {moreFilters?"▴":"▾"}{[effectiveAo!=="All",effectiveSeries!=="All",effectiveCalc!=="All",effectivePaper!=="All",versionFilter!=="Original questions",skill!=="All"].filter(Boolean).length>0&&<span className="cb-count">{[effectiveAo!=="All",effectiveSeries!=="All",effectiveCalc!=="All",effectivePaper!=="All",versionFilter!=="Original questions",skill!=="All"].filter(Boolean).length}</span>}</button><button type="button" className="cb-text" onClick={reset}>Reset</button></div></div>
{moreFilters&&<div id="cb-advanced" className="cb-advanced filter-grid"><label>Assessment objective<select value={effectiveAo} onChange={e=>{setQuery(old=>removeSearchFilter(old,"ao"));setAo(e.target.value)}}>{options(["All","AO1","AO2","AO3"])}</select></label>
<label>Series<select value={effectiveSeries} onChange={e=>{setQuery(old=>removeSearchFilter(old,"series"));setSeries(e.target.value)}}>{options(["All",...new Set(bankQuestions.map(q=>q.series))])}</select></label>
<label>Calculator requirement<select value={effectiveCalc} onChange={e=>{setQuery(old=>removeSearchFilter(old,"calc"));setCalc(e.target.value)}}>{options(["All","Calculator","Non-calculator"])}</select></label>
<label>Original exam paper<select value={effectivePaper} onChange={e=>{setQuery(old=>removeSearchFilter(old,"paper"));setPaperNumber(e.target.value)}}><option value="All">All papers</option><option value="1">Paper 1</option><option value="2">Paper 2</option><option value="3">Paper 3</option></select></label>
<label>Question versions<select value={versionFilter} onChange={e=>setVersionFilter(e.target.value)}>{options(["Original questions","Shadow questions","All versions"])}</select></label>
<label>Skill<select value={skill} onChange={e=>setSkill(e.target.value)}><option value="All">All</option><optgroup label="Canonical and retained skills">{questionSkillIndex.labels.map(label=><option key={label} value={label}>{label}</option>)}</optgroup><optgroup label="Original stored labels (exact)">{[...new Set(questions.map(q=>q.skill))].sort().map(raw=><option key={raw} value={"original:"+raw}>{raw}</option>)}</optgroup></select></label>
<p className="hint cb-help">Skill search uses canonical classifications and original labels. Explicit double-bracket searches exclude single-bracket categories. Topic matching uses verified tags; unreviewed additional topics are not treated as verified.</p></div>}</div>{chosenAll.length>0&&<div className="mobile-worksheet-basket" role="region" aria-label="Worksheet basket shortcut"><div role="status" aria-live="polite"><strong>{chosenAll.length} {chosenAll.length===1?"question":"questions"}</strong><span>{calculateAssessmentMarks(chosenAll)} marks</span></div><button className="primary small" onClick={()=>navigate("builder")}>Open assessment builder →</button></div>}<div className="v62-bank-layout"><section className="v62-results"><div className="section-heading results-heading"><div><h2>Results</h2><p>{bankLoading?"Loading questions…":`${filtered.length} question records match your filters`}</p>{natural.values.frequency&&<p className="hint">Historical Edexcel GCSE Maths skill frequency, calculated separately by tier using original papers and the selected calculator scope. Not a prediction of future exams.</p>}</div><div className="cb-sort"><label>Sort results<select value={sort} onChange={e=>setSort(e.target.value)}>{options(["Automatic","Relevance","Selected grade: highest % first","Selected grade: lowest % first","Question marks: highest first","Original paper question: lowest first","Original paper question: highest first","Topic A–Z"])}</select></label></div></div><div className="v62-bulk"><button className="secondary small" disabled={bankLoading} onClick={()=>setSelected(old=>appendAssessmentGroupIds(questions,old,filtered.filter(q=>!q.imagePending).map(q=>q.id)))}>Add all filtered results</button><button className="secondary small" onClick={()=>setSelected([])}>Clear basket</button></div>{bankError&&<div className="panel empty" role="alert">Could not load questions: {bankError}</div>}{qualification==="GCSE Mathematics"&&!bankLoading&&bankQuestions.length===0&&<div className="panel"><p>The database returned no visible questions. This may be a session or access-permission issue. Status: {loadStatus}</p><button className="secondary" onClick={checkDatabase} disabled={checking}>{checking?"Checking…":"Check database connection"}</button>{diagnostics&&<p role="status" className="hint">{diagnostics}</p>}</div>}{bankLoading&&!bankQuestions.length&&earlyBankQuestions.length>0&&<section aria-label="Early question previews"><p role="status" className="hint">First questions ready to preview. Full-bank search, filters and worksheet selection become available when the catalogue finishes loading.</p>{earlyBankQuestions.filter(q=>!q.shadowPaperId).slice(0,25).map(q=><article className="v62-result-card" key={q.id}><div><h3>{compactQuestionTitle(q)}</h3><p className="v62-meta">{q.topic} · {q.marks} {q.marks===1?"mark":"marks"} · {q.tier}</p></div><div className="v62-card-actions"><button className="secondary small" disabled={!q.originalContent&&!q.questionPath&&!q.markSchemePath} onClick={()=>{setPreviewId(q.id);setPreviewKind("question")}}>Preview</button></div></article>)}</section>}{visibleResults.map(q=>{const skills=displayedQuestionSkills(q,questionSkillIndex);
const extraSkillLabels=additionalQuestionSkillLabels(q.skill,skills.map(s=>s.label));
const bracketReview=bracketReviewFor(q);
const historicalSkills=skillFrequencies?historicalSkillFrequenciesFor(q,skillFrequencies,skills):[];const taskDescription=qualification==="GCSE Mathematics"?questionTaskDescription(q):undefined;return <article className="v62-result-card" key={q.id}><div><h3>{compactQuestionTitle(q)}</h3>{taskDescription&&<p className="v62-question-task">{taskDescription}</p>}<p className="v62-meta">{q.topic} · {q.ao} · {q.marks} {q.marks===1?"mark":"marks"} · {q.calculator?"Calculator":"Non-calculator"}</p>{(extraSkillLabels.length>0||!!bracketReview?.skills.length)&&<p className="v62-canonical-skills">{extraSkillLabels.length>0&&`Skills: ${extraSkillLabels.join(" · ")}`}{!!bracketReview?.skills.length&&(extraSkillLabels.length?" · bracket source content checked":"Bracket source content checked")}</p>}{(bracketReview?.needsTeacherReview||skills.some(s=>s.reviewReason?.startsWith("Bracket content")))&&<p className="v62-skill-review">Bracket classification needs teacher review; original labels retained.</p>}{(natural.values.frequency||natural.values.crossover)&&frequencyRank(q)&&<p className="hint">Historical skill frequency: {frequencyRank(q)!.paperCount}/{frequencyRank(q)!.totalPapers} {q.tier} papers ({Math.round(frequencyRank(q)!.frequency*100)}%) · {frequencyRank(q)!.marks.toFixed(1)} average marks per paper{natural.values.crossover&&` · ${q.tier==="Foundation"?"Higher":"Foundation"}: ${Math.round((frequencyRank(q)!.otherFrequency??0)*100)}% of papers`}</p>}<div className="v62-pills"><span>{q.sourceTier||q.tier}</span>{q.examBoard&&<span>{q.examBoard}</span>}{historicalSkills.length>0&&<HistoricalSkillFrequencyBadge entries={historicalSkills}/>} {q.originalContent?<span>Original practice</span>:q.imagePending&&<span>Question image pending</span>}</div><div className="v62-performance" aria-label="Historical average marks by final student grade">{performanceGrades([q],q.tier).map(n=><span key={n} className={Number(effectiveGrade)===n?"target":""}>G{n}: {formatHistoricalGradePercent(performanceAtGrade(q,n))}</span>)}</div></div><div className="v62-card-actions"><button className="secondary small" disabled={!q.originalContent&&!q.questionPath&&!q.markSchemePath&&!q.questionUrl&&!q.markSchemeUrl} onClick={()=>{setPreviewId(q.id);setPreviewKind("question")}}>Preview</button><button className={includedIds.has(q.id)?"added small":"primary small"} disabled={q.imagePending} onClick={()=>toggle(q.id)}>{includedIds.has(q.id)?"✓ Added — remove":"+ Add"}</button><button type="button" className="secondary small" onClick={()=>setSimilarId(q.id)}>Find Similar</button><ShadowQuestionActions original={q} questions={questions} onPreview={id=>{setPreviewId(id);setPreviewKind("question")}} onAdd={toggle}/></div></article>})}{filtered.length>resultPageSize&&<nav aria-label="Question results pagination" className="v62-bulk"><button className="secondary small" disabled={visibleResultPage===1} onClick={()=>setResultPage(visibleResultPage-1)}>Previous</button><span role="status">Showing {(visibleResultPage-1)*resultPageSize+1}–{Math.min(visibleResultPage*resultPageSize,filtered.length)} of {filtered.length} · Page {visibleResultPage} of {resultPageCount}</span><button className="secondary small" disabled={visibleResultPage===resultPageCount} onClick={()=>setResultPage(visibleResultPage+1)}>Next</button></nav>}{bankLoading?<div className="panel empty" role="status">Loading question bank…</div>:!filtered.length&&<div className="panel empty">{bankError?`Unable to load question records: ${bankError}`:bankQuestions.length===0?"No questions loaded. Try Reset.":"No questions match these filters. Try Reset."}</div>}</section><aside className="panel v62-basket"><h2>Worksheet basket <span className="count">{chosenAll.length}</span></h2><p className="hint">{calculateAssessmentMarks(chosenAll)} marks · {chosenAll.length} distinct exam questions</p>{chosenAll.length?chosenAll.map(g=><div className="v62-basket-item" key={g.key}><span>{g.label} — {g.marks} marks</span><button aria-label={`Remove ${g.label}`} onClick={()=>removeGroup(g.key)}>×</button></div>):<p className="hint">Add questions from the results to build a worksheet.</p>}<button className="primary full" disabled={!chosenAll.length} onClick={()=>navigate("builder")}>Open assessment builder →</button></aside></div>{similarId&&<SimilarQuestionsDialog questions={questions} originalId={similarId} initialStudentGrade={/^[1-9]$/.test(effectiveGrade)?Number(effectiveGrade):null} includedIds={includedIds} basketCount={chosenAll.length} basketMarks={calculateAssessmentMarks(chosenAll)} loading={bankLoading} onAdd={id=>setSelected(current=>appendAssessmentGroupIds(questions,current,[id]))} onClose={()=>setSimilarId(null)}/>}{previewQuestion&&<div className="v62-modal" role="presentation" onClick={()=>setPreviewId(null)}><div className="v62-modal-dialog" role="dialog" aria-modal="true" aria-label="Question preview" onClick={e=>e.stopPropagation()}><div className="v62-modal-heading"><h2>{compactQuestionTitle(previewQuestion)}</h2><button className="secondary small" onClick={()=>setPreviewId(null)}>Close ×</button></div><div className="v62-preview-tabs"><button className={previewKind==="question"?"primary small":"secondary small"} onClick={()=>setPreviewKind("question")}>Question</button><button className={previewKind==="mark"?"primary small":"secondary small"} onClick={()=>setPreviewKind("mark")}>Mark scheme</button></div>{previewUrl?<CroppedImage key={previewQuestion.id+previewKind} src={previewUrl} crop={previewQuestion.imageCrops[previewKind]} alt={`${previewQuestion.sourceId||previewQuestion.id} ${previewKind}`}/>:previewQuestion.originalContent?<div className="original-preview"><p>{previewKind==="question"?previewQuestion.prompt:previewQuestion.answer}</p><p className="hint">Original practice question · {previewQuestion.marks} marks</p></div>:previewPath?<div role="status" className="hint">{priorityPreview?.path===previewPath&&priorityPreview.error?<>{priorityPreview.error} <button type="button" className="secondary small" onClick={()=>setPreviewRetry(n=>n+1)}>Retry preview</button></>:"Loading image…"}</div>:<p className="hint">Image not yet available.</p>}{previewKind==="mark"&&<ShadowMarkingGuidance guidance={previewQuestion.shadowMarkingGuidance}/>}</div></div>}</>}
{page==="targetedshadow"&&<section className="targeted-shadow-workflow print-hide" aria-label="Targeted shadow assessment workflow">
 <div className="panel targeted-shadow-entry"><div className="targeted-heading"><div><h2>Create Targeted Shadow Assessment</h2><p>Use anonymised class results to target weaknesses, or select questions manually from your current assessment.</p></div><button type="button" className="secondary small" onClick={()=>{window.history.pushState(null,"",pagePaths.builder);setPage("builder");setTargetedOpen(false);window.scrollTo(0,0)}}>Back to assessment builder</button></div>
 <div className="targeted-entry-options"><QlaShadowUpload questions={questions} loading={loadingQuestions} onGenerate={generateTargeted}/><div><h3>Select questions manually</h3><p>{chosen.length} questions in the current assessment.</p><button type="button" className="primary" disabled={!chosen.length||loadingQuestions} onClick={()=>setTargetedOpen(true)}>Choose questions manually</button></div></div></div>
 {targetedOpen&&<TargetedShadowBuilder initialTargetStudentGrade={/^[1-9]$/.test(performanceGrade)?Number(performanceGrade):/^[1-9]$/.test(grade)?Number(grade):null} questions={questions} excludedIds={selected} ids={chosen.flatMap(group=>group.parts.map(part=>part.id))} title={assessmentTitle} onClose={()=>setTargetedOpen(false)} onGenerate={generateTargeted}/>}
 </section>}
 {page==="builder"&&<div className="builder-workspace builder-clean">
<div className="panel builder-clean-title print-hide"><label>Assessment title<input value={assessmentTitle} onChange={e=>setAssessmentTitle(e.target.value)}/></label><div className="builder-clean-actions"> <button className="secondary builder-save-button" disabled={!chosen.length||cloudBusy} onClick={()=>void saveToAccount()}>{cloudBusy?"Saving…":editingCloud?"Save changes to my account":"Save to my account"}</button>
 <YearFolderSelect existing={[...saveFolderOptions,...folders,...cloudItems.map(entry=>entry.item.folder)]} value={saveYearFolder} onChange={setSaveYearFolder} disabled={!chosen.length||cloudBusy} editing={!!(editingCloud||currentAssessmentId)}/>
 {(editingCloud||currentAssessmentId)&&<button className="secondary" disabled={cloudBusy||!chosen.length} onClick={()=>void saveToAccount(true)}>Save as new assessment</button>}
 {cloudWriteStatus&&<p role="status" className="builder-save-status">{cloudWriteStatus}</p>}
 <button className="secondary builder-new-button" onClick={()=>{setTargetedOpen(false);setTargetedInfo(undefined);setOriginalTargetedDraft(null);setEditingCloud(null);setSaveYearFolder("");setCurrentAssessmentId(null);setAssessmentTitle("Mathematics Assessment");setSelected([]);setMinutes(45);setIncludeName(true);setIncludeClass(false);setBuilderTier("Any");setBuilderCalc("Any");setCover(false);setRenumberStudentQuestions(false);setReplaceSourceTotals(true);setNumberingMasks({});setMaskEditorGroupKey(null);setExportMode("questions");setTeacherSourceMode("inline");setPrintError("");setPerformanceGrade("All grades");setPrintTeacherStats(false);setShadowParentId(null);setShadowAssessmentSet(null);setShadowMessage("")}}>Start new assessment</button><details className="builder-clean-export"><summary>Export ▾</summary><div className="builder-section"><h3>Print & export</h3><fieldset className="builder-choice"><legend>Export format</legend><div className="builder-choice-options export-mode-options">{([{id:"questions",label:"Questions only"},{id:"teacher",label:"Teacher copy"},{id:"marks",label:"Mark scheme only"},{id:"both",label:"Questions + mark scheme"}] as const).map(mode=><button type="button" key={mode.id} className={exportMode===mode.id?"primary small":"secondary small"} aria-pressed={exportMode===mode.id} onClick={()=>setExportMode(mode.id)}>{mode.label}</button>)}</div></fieldset><p className="hint">Questions only creates a student paper. Questions + mark scheme places the matching marking pages after the student paper.</p>
 {exportMode==="teacher"&&<label>Teacher source references<select aria-label="Teacher source references" value={teacherSourceMode} onChange={event=>setTeacherSourceMode(event.target.value as TeacherSourceMode)}><option value="inline">With each question</option><option value="sheet">Separate reference sheet</option><option value="none">Exclude source references</option></select></label>}
 {!printOmissions.length&&<BoundaryWorkbookExport groups={chosen} allQuestions={questions} paperTier={builderTier} title={assessmentTitle}/>}<button className="primary full" disabled={!exportReady||printing} onClick={()=>void printAssessment()}>{printing?"Preparing PDF…":printOmissions.length?"Print partial copy / save PDF":exportMode==="teacher"?"Print teacher copy / save PDF":exportMode==="questions"?"Print questions / save PDF":exportMode==="marks"?"Print mark scheme / save PDF":"Print questions + mark scheme / save PDF"}</button></div></details></div></div>
<div className="panel builder-clean-options print-hide"><fieldset className="builder-choice"><legend>Paper tier</legend><div className="builder-choice-options">{(["Any","Higher","Foundation","Crossover"] as const).map(value=><button type="button" key={value} className={builderTier===value?"primary small":"secondary small"} aria-pressed={builderTier===value} onClick={()=>setBuilderTier(value)}>{value==="Any"?"Mixed":value}</button>)}</div></fieldset><fieldset className="builder-choice"><legend>Calculator requirement</legend><div className="builder-choice-options">{(["Any","Calculator","Non-calculator"] as const).map(value=><button type="button" key={value} className={builderCalc===value?"primary small":"secondary small"} aria-pressed={builderCalc===value} onClick={()=>setBuilderCalc(value)}>{value==="Any"?"Mixed":value}</button>)}</div></fieldset><label>Time allowance (minutes)<input type="number" min="1" value={minutes} onChange={e=>setMinutes(Math.max(1,Number(e.target.value)||1))}/></label></div>
{targetedInfo&&<section className="panel targeted-origin-banner print-hide"><h3>Targeted shadow of {targetedInfo.originalTitle}</h3><p>{targetedInfo.replacements.length} replacement questions · {targetedInfo.difficulty} difficulty. {targetedInfo.targetStudentGrade?`Historical marks for final Grade ${targetedInfo.targetStudentGrade} students. `:"Legacy selection: no target student grade recorded. "}Original assessment preserved.{shadowParentId?" Linked to the original assessment.":" Original account link unavailable because the original was not saved."}</p><details><summary>Original and replacement references</summary>{targetedInfo.replacements.map(choice=><p key={choice.originalKey}>{choice.originalIds.map(id=>questions.find(q=>q.id===id)?.sourceId||id).join(", ")} → {choice.replacementIds.map(id=>questions.find(q=>q.id===id)?.sourceId||id).join(", ")} · {choice.method==="official"?"Official shadow":"Smart alternative"}</p>)}</details></section>}
{originalTargetedDraft&&<button type="button" className="secondary print-hide targeted-return" onClick={()=>{const original=originalTargetedDraft;openSavedAssessment(original.item);setEditingCloud(original.editing);setOriginalTargetedDraft(null)}}>Return to original assessment</button>}

{excluded>0&&<div className="builder-filter-alert print-hide" role="status">{excluded} selected {excluded===1?"question is":"questions are"} excluded by the current paper tier or calculator settings. Change the settings above to include them.</div>}
<div className="builder-clean-main print-hide"><aside className="panel builder-order-sidebar print-hide" aria-label="Question order">
 <div className="builder-order-head">
  
  <h3>Assessment questions <span className="builder-order-count">{chosenAll.length}</span></h3>
  <p>Drag a question to reorder it, or choose a position from its dropdown.</p>
 </div>
 <details className="builder-order-sort"><summary>Sort options</summary>
  
  <div className="builder-order-sort-fields">
   <label>Target student grade<select aria-label="Sort questions by grade" value={orderSortGrade} onChange={e=>setOrderSortGrade(Number(e.target.value))}>{Array.from({length:9},(_,i)=><option key={i+1} value={i+1}>Grade {i+1}</option>)}</select></label>
   <label>Sort by<select aria-label="Sort assessment questions by" value={orderSortMode} onChange={e=>setOrderSortMode(e.target.value as AssessmentSortMode)}><option value="grade-lowest">Selected grade: lowest % first</option><option value="grade-highest">Selected grade: highest % first</option><option value="average-highest">Mean across grade groups: highest % first</option><option value="average-lowest">Mean across grade groups: lowest % first</option><option value="marks-highest">Question marks: highest first</option><option value="paper-lowest">Original paper question: lowest first</option><option value="paper-highest">Original paper question: highest first</option><option value="topic-az">Topic A–Z</option></select></label>
  </div>
  <button className="secondary full" disabled={chosenAll.length<2} onClick={sortAssessmentByGrade}>Sort questions</button>
  <p className="hint">Student-grade sorting uses average % of available marks for students achieving the selected final GCSE grade. The mean across grade groups weights each available student group equally; it is not an overall pupil average, fully-correct rate or definitive difficulty. Available groups and student samples can differ between questions. Multipart scores are weighted by marks; missing data goes last.</p>
 </details>


 <ol className="assessment-order-list builder-order-scroll">
 {chosenAll.map((group,index)=>{return <li key={group.key} className={`assessment-order-row${dropTargetKey===group.key?" is-drop-target":""}${chosen.some(c=>c.key===group.key)?"":" is-excluded"}`}
  draggable
  onDragStart={event=>{draggingGroupKey.current=group.key;event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("text/plain",group.key)}}
  onDragOver={event=>{event.preventDefault();event.dataTransfer.dropEffect="move";if(dropTargetKey!==group.key)setDropTargetKey(group.key)}}
  onDrop={event=>{event.preventDefault();const sourceKey=draggingGroupKey.current;const from=chosenAll.findIndex(item=>item.key===sourceKey);if(from!==-1)moveAssessmentGroup(from,index);draggingGroupKey.current=null;setDropTargetKey(null)}}
  onDragEnd={()=>{draggingGroupKey.current=null;setDropTargetKey(null)}}>
  <span className="assessment-order-grip" aria-hidden="true">⠿</span>
  <span className="builder-order-item-text"><strong>{index+1}. {group.label}</strong><small>{group.marks} {group.marks===1?"mark":"marks"} · {group.question.sourceId || group.question.id}{chosen.some(c=>c.key===group.key)?"":" · Filtered out"}</small></span>
  <label className="assessment-order-jump"><span className="visually-hidden">Move question {index+1} to position</span><select aria-label={`Move question ${index+1} to position`} value={index+1} onChange={event=>moveAssessmentGroup(index,Number(event.target.value)-1)}>{chosenAll.map((_,position)=><option key={position} value={position+1}>{position+1}</option>)}</select></label>
  <button type="button" className="builder-order-remove" draggable={false} title={`Remove question ${index+1} from assessment`} aria-label={`Remove question ${index+1} from assessment: ${group.label}`} onDragStart={event=>{event.preventDefault();event.stopPropagation()}} onClick={()=>removeGroup(group.key)}><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 4v6m4-6v6"/></svg></button>
  {printAssets.filter(asset=>asset.needsReview&&asset.groupKey===group.key).slice(0,1).map(asset=><button type="button" key={asset.maskKey} className="builder-adjust-covers" draggable={false} aria-label={`Adjust original print covers for question ${index+1}`} title="Adjust original print covers" onClick={()=>setMaskEditorGroupKey(asset.maskKey)}>⚙</button>)}
 </li>})}
 </ol>
 {!chosenAll.length&&<div className="builder-order-empty"><p>Add questions from the Question Bank to arrange your paper.</p><button className="primary" onClick={()=>navigate("bank")}>Browse questions</button></div>}</aside><aside className="panel builder-clean-summary"><h3>Paper overview</h3><p>Questions <strong>{chosen.length}</strong></p><p>Total marks <strong>{total}</strong></p><hr/><h4>Topic breakdown</h4>{Array.from(new Set(chosen.map(g=>g.question.topic))).map(topic=><p key={topic}>{topic}<strong>{chosen.filter(g=>g.question.topic===topic).reduce((sum,g)=>sum+g.marks,0)} marks</strong></p>)}{!chosen.length&&<p className="hint">Add questions to see topic coverage.</p>}</aside></div>
<EstimatedGradeBoundaries groups={paperGroups} allQuestions={questions} paperTier={builderTier}/>
<div className="panel builder-clean-tools print-hide"><details className="builder-clean-settings"><summary>Paper settings ▾</summary><div className="builder-clean-settings-grid"><div className="builder-section"><h3>Teacher information</h3>{readyShadowSets.length>0&&<div className="shadow-builder-actions print-hide"><label>Official shadow set<select value={readyShadowSets.includes(shadowSetChoice)?shadowSetChoice:readyShadowSets[0]} onChange={e=>setShadowSetChoice(e.target.value)}>{readyShadowSets.map(name=><option key={name} value={name}>{name}</option>)}</select></label><button className="secondary full" type="button" disabled={!chosenAll.length} onClick={createShadowCopy}>Create Shadow Assessment</button><p className="hint">Creates a separate editable copy and preserves the original. Only fully reviewed linked shadow questions are substituted.</p>{shadowMessage&&<p role="status">{shadowMessage}</p>}</div>}
<label className="print-hide">Historic performance by final student GCSE grade<select value={performanceGrade} onChange={e=>setPerformanceGrade(e.target.value)}>{options(["All grades",...Array.from({length:9},(_,i)=>String(i+1))])}</select></label><label className="check print-hide"><input type="checkbox" checked={printTeacherStats} onChange={e=>setPrintTeacherStats(e.target.checked)}/> Include historic performance on teacher printout</label><details className="builder-info-help print-hide"><summary>About the grade statistics</summary><p>Off by default. When enabled, historic performance prints on the teacher copy or marking pages. Student question pages stay clean.</p><p>Percentages show average available marks earned by pupils who achieved that final grade, not the proportion achieving full marks.</p></details></div><div className="builder-section"><h3>Student paper</h3><label className="check"><input type="checkbox" checked={includeName} onChange={e=>setIncludeName(e.target.checked)}/> Include student name box</label><label className="check"><input type="checkbox" checked={includeClass} onChange={e=>setIncludeClass(e.target.checked)}/> Include class box</label><label className="check"><input type="checkbox" checked={cover} onChange={e=>setCover(e.target.checked)}/> Include cover page</label>
 <div className="builder-numbering-options"><h4>Question numbering</h4>
  <label className="check"><input type="checkbox" checked={renumberStudentQuestions} onChange={e=>setRenumberStudentQuestions(e.target.checked)}/> Hide original question numbers and use the assessment order</label>
  <label className="check"><input type="checkbox" disabled={!renumberStudentQuestions} checked={replaceSourceTotals} onChange={e=>setReplaceSourceTotals(e.target.checked)}/> Replace original total lines with updated question numbers and marks</label>
  <p className="hint">Sequential numbering automatically locates the printed number and total statement. Verified positions are reused across assessments. Images are processed privately in your browser. Advanced adjustment is available for layouts that cannot be identified safely.</p></div></div></div></details><button className="primary" onClick={()=>navigate("bank")}>+ Add questions</button><button type="button" className="secondary" onClick={()=>navigate("targetedshadow")}>Create Targeted Shadow Assessment</button><a className="builder-preview-shortcut" href="#assessment-preview">Preview paper ↓</a></div>
<div className="print-hide"> {printError&&<p role="alert" className="export-warning">{printError}</p>}
 {renumberStudentQuestions&&printAssets.some(asset=>asset.needsReview)&&<p className="automatic-numbering-status hint" role="status">{numbering.pending.length>0?`Locating original print on ${numbering.pending.length} image(s)… New images are processed once; export becomes available automatically.`:pendingPrintReviews.length>0?`${pendingPrintReviews.length} question image(s) need an advanced adjustment or original numbering.`:markNumberingFallbacks.length>0?`${markNumberingFallbacks.length} mark scheme image(s) retain their source numbers beneath the assessment headings. Advanced adjustment is optional.`:Object.values(numbering.results).some(result=>result.status==="manual")?"Numbering ready. Saved adjustments will be reused.":"Automatic numbering ready. Saved positions will be reused."}</p>}
 {!exportReady&&(chosen.length>0||unavailableSelected.length>0)&&<div className="export-warning" role="alert"><strong>PDF not ready</strong>
 {(!exportReadiness.ready||!paperImagesReady)&&<p>Some selected question images or mark schemes are unavailable. Wait for the images to finish loading, or check the source records before printing.</p>}
 {exportReadiness.missingQuestions.length>0&&<p>Missing question images: {exportReadiness.missingQuestions.join("; ")}</p>}{exportReadiness.missingMarks.length>0&&<p>Missing mark schemes: {exportReadiness.missingMarks.join("; ")}</p>}
 {unavailableSelected.length>0&&<p>{unavailableSelected.length} saved question reference(s) are unavailable. Refresh the Question Bank before exporting. The saved selection is retained.</p>}
 {pendingPrintReviews.length>0&&<><p>Automatic numbering could not safely identify original print on {pendingPrintReviews.length} image(s). Use original numbering or adjust this layout once; the correction will be reused.</p>{pendingPrintReviews.map(asset=><p key={asset.maskKey}>{asset.label}: {numbering.results[asset.maskKey].status==="unsupported"?(numbering.results[asset.maskKey] as {reason:string}).reason:""}</p>)}<button className="secondary small" onClick={()=>setMaskEditorGroupKey(pendingPrintReviews[0].maskKey)}>Advanced numbering adjustment</button></>}
 </div>}
 {canPrintRest&&!reviewingRest&&<button type="button" className="secondary small" onClick={()=>setPartialPrintReview(printBlockerSignature)}>Print the rest</button>}
 {reviewingRest&&<section className="panel partial-print-panel" aria-label="Review questions to leave out">
  <h3>Review questions to leave out</h3>
  <ul>{printBlockers.map(item=><li key={item.key}><strong>{item.label}</strong> · {item.reason}</li>)}</ul>
  <p>These whole questions and their mark schemes will be left out of this copy only. Your assessment will stay unchanged.</p>
  <button type="button" className="primary small" onClick={previewPrintRest}>Preview without these questions</button>{" "}
  <button type="button" className="secondary small" onClick={()=>setPartialPrintReview(null)}>Cancel</button>
 </section>}
 {printOmissions.length>0&&<section className="panel partial-print-panel" aria-label="Partial print preview">
  <h3>Partial print preview</h3><p>{paperGroups.length} {paperGroups.length===1?"question":"questions"} · {paperTotal} marks. Your assessment is unchanged.</p>
  <ul>{printOmissions.map(item=><li key={item.key}>Left out: {item.label}</li>)}</ul>
  <button type="button" className="primary small" disabled={!exportReady||printing} onClick={()=>void printAssessment()}>{printing?"Preparing PDF…":"Print partial copy"}</button>{" "}
  <button type="button" className="secondary small" disabled={printing} onClick={()=>{setPartialPrint(null);setPartialPrintReview(null);setPrintError("")}}>Return to full assessment</button>
 </section>}
 </div>
 {editingMaskAsset&&<AssessmentMaskEditor key={editingMaskAsset.maskKey+editingMaskAsset.src} asset={{...editingMaskAsset,key:editingMaskAsset.maskKey}} mask={numberingMasks[editingMaskAsset.maskKey]||numberingMaskProposal(editingMaskAsset,numbering.results[editingMaskAsset.maskKey])} replaceSourceTotals={replaceSourceTotals&&editingMaskAsset.kind==="question"} onChange={mask=>{const corrected=numbering.acceptManual(editingMaskAsset,mask);setNumberingMasks(previous=>({...previous,[editingMaskAsset.maskKey]:corrected}))}} onClose={()=>setMaskEditorGroupKey(null)}/>}
<div className="layout builder-layout"><section className="results builder-preview-section" id="assessment-preview"><div className="section-heading builder-preview-head print-hide"><div><span className="builder-eyebrow">LIVE PAPER PREVIEW</span><h2>Assessment preview</h2><p>{paperGroups.length} distinct questions · {paperTotal} marks · {builderTier==="Any"?"Mixed tiers":builderTier} · {builderCalc==="Any"?"Mixed calculator":builderCalc}</p></div><button className="secondary small" onClick={()=>navigate("bank")}>+ Add questions</button></div> <AssessmentPaper groups={paperGroups} allQuestions={questions} mode={exportMode} sequential={renumberStudentQuestions} cover={cover} title={printOmissions.length?assessmentTitle+" (partial copy)":assessmentTitle} minutes={minutes} total={paperTotal} tier={builderTier} calculator={builderCalc} includeName={includeName} includeClass={includeClass} replaceSourceTotals={replaceSourceTotals} numberingResults={numbering.results} masks={numberingMasks} onReview={asset=>setMaskEditorGroupKey(asset.maskKey)} onRemove={printOmissions.length?undefined:removeGroup} teacherSourceMode={teacherSourceMode} performanceGrade={performanceGrade} printTeacherStats={printTeacherStats}/>
</section></div></div>}
{page==="saved"&&<>
 <PersonalResourceExplorer title="KS4 Assessments" label="assessments" folders={assessmentFolderCards} active={libraryFolder} onSelect={setLibraryFolder}
  onOpenDepartment={()=>navigate("ks4department")} onShare={shareFromAssessments} busy={cloudBusy}
  empty={cloudItems.length?"No assessments in this folder.":"No assessments saved yet. Build an assessment and save it to your account."}
  status={cloudWriteStatus||cloudMessage?<>{cloudWriteStatus&&<p role="status">{cloudWriteStatus}</p>}{cloudMessage&&<p role="alert">{cloudMessage}</p>}</>:undefined}
  onRefresh={()=>void refreshCloud()} onCreate={name=>void addFolder(name)} onRenameFolder={folder=>void changeFolderName(folder)} onRemoveFolder={folder=>void removeFolder(folder)}
  onMoveMany={(ids,name)=>void moveCloudEntries(ids,name)}
  onMove={(id,name)=>{
   const entry=cloudItems.find(row=>row.cloudId===id);
   if(!cloudBusy&&entry&&name!==entry.item.folder&&assessmentFolderNames.includes(name))void modifyCloudEntry(entry,{folder:name});
  }} onShareSaved={shareSavedAssessment} entries={cloudItems.map(entry=>({
   id:entry.cloudId,title:entry.item.name,folder:entry.item.folder,
   details:[`${entry.item.ids.length} question references · ${entry.item.minutes} minutes · ${entry.item.folder}`,
    entry.item.shadowSet?"Linked shadow assessment · "+entry.item.shadowSet:"",
    entry.item.targetedShadow?"Targeted shadow · "+entry.item.targetedShadow.originalTitle:""],
   open:()=>openCloudForEdit(entry),
   rename:()=>{const name=window.prompt("Rename assessment",entry.item.name)?.trim();if(name&&name!==entry.item.name)void modifyCloudEntry(entry,{name})},
   remove:()=>void deleteCloudEntry(entry),
  }))}/>
 {(reconciliation.browserOnly.length>0||reconciliation.conflicts.length>0)&&<div className="panel"><h3>Browser assessments needing attention</h3><p className="hint">These are older assessments saved only in this browser or different from an account copy. They will not be deleted or overwritten automatically.</p>{reconciliation.conflicts.length>0&&<p role="alert">{reconciliation.conflicts.length} browser version(s) differ from an account version. Review before importing.</p>}{reconciliation.browserOnly.length>0&&<button className="secondary small" disabled={cloudBusy} onClick={()=>void importMissingBrowserAssessments()}>Import {reconciliation.browserOnly.length} browser-only assessment(s)</button>}{[...reconciliation.browserOnly,...reconciliation.conflicts.map(x=>x.browser)].map(item=><div className="saved-item" key={item.id}><div><strong>{item.name}</strong><p>{item.ids.length} questions · Browser copy</p></div><button className="secondary small" onClick={()=>{setEditingCloud(null);setSaveYearFolder("");openSavedAssessment(item)}}>Open browser version</button></div>)}</div>}
 </>}
{page==="ks3saved"&&<KS3SavedList onOpenDepartment={()=>navigate("ks3department")} onShare={draft=>{navigate("ks3department");setDepartmentDraft(draft)}} onOpen={row=>{
  setKs3OpenRequest({...row});
  navigate("ks3");
}}/>}
{isOwner&&page==="import"&&<ZipImporter onComplete={()=>{void reloadQuestions()}}/>}{isOwner&&page==="review"&&<CropReviewQueue questions={questions} onUpdate={(id,patch)=>setQuestions(old=>old.map(q=>q.id===id?{...q,...patch}:q))}/>}
{isOwner&&page==="audit-export"&&<MultipartAuditExporter/>}
{isOwner&&page==="insights"&&<><section className="panel saved-panel"><h2>Question bank overview</h2><p className="hint">Private owner statistics, including coverage and image completeness.</p><div className="v62-stats insights-stats"><div><strong>{questions.length}</strong><span>Mapped records</span></div><div><strong>{bankPapers}</strong><span>Exam papers</span></div><div><strong>{questions.length?Math.round(bankMapped/questions.length*100):0}%</strong><span>Mapping coverage</span></div><div><strong>{bankImages} / {questions.length}</strong><span>With both images</span></div></div>{loadingQuestions&&<p role="status" className="hint">Loading statistics…</p>}{questionError&&<p role="alert" className="hint">{questionError}</p>}</section><QuestionBankInsights questions={questions} loading={loadingQuestions} error={questionError}/></>}
{departmentParent&&<DepartmentResources key={page} isOwner={isOwner} draft={departmentDraft} onOpenSnapshot={copy=>{if(copy.kind==="ks3"){setKs3OpenRequest(copy.worksheet);navigate("ks3")}else openCloudForEdit(copy.assessment)}} takeDraft={()=>setDepartmentDraft(undefined)} onBack={()=>navigate(departmentParent)} backLabel={departmentParent==="saved"?"KS4 Assessments":departmentParent==="ks3saved"?"KS3 Worksheets":"Account"}/>}
{page==="teacher-insights"&&<TeacherInsights onBack={()=>navigate("account")} onBank={navigate}/>}
{page==="teacher-guide"&&<TeacherQuickStart onBack={()=>navigate("account")} onOpen={navigate}/>}
{page==="account"&&<section className="panel saved-panel">
<p className="hint">{isOwner?"Manage your departmental pilot and private question bank.":"Your worksheets are saved to your individual account and are not visible to other teachers."}</p>
<div className="teacher-hub-cards">
 <button type="button" className="dashboard-tile" onClick={()=>navigate("department")}><strong>Department Resources</strong><span>Share and download predicted papers, assessments and worksheets.</span></button>
 <button type="button" className="dashboard-tile" onClick={()=>navigate("teacher-insights")}><strong>Teacher Insights</strong><span>See papers added to each bank and historical topic and skill frequencies.</span></button>
 <button type="button" className="dashboard-tile" onClick={()=>navigate("teacher-guide")}><strong>Quick-start Guide</strong><span>Find questions, build an assessment and get classroom-ready copies.</span></button>
</div>
<div className="account-actions">{isOwner&&<>
<button className="secondary" onClick={()=>navigate("import")}>Import exam papers</button>
<button className="secondary" onClick={()=>navigate("review")}>Review question images</button>
<button className="secondary" onClick={()=>navigate("insights")}>View Insights</button>
<button className="secondary" onClick={()=>navigate("audit-export")}>Export multipart audit images</button>
</>}
<button className="secondary" onClick={()=>void supabase.auth.signOut()}>Sign out</button></div>
{isOwner&&<section className="teacher-approvals"><div className="section-heading"><div>
<h2>Teacher access requests</h2>
<p>Approve only verified current staff. Disabling access preserves their saved assessments.</p>
</div><button className="secondary small" disabled={teacherAccountBusy} onClick={()=>void refreshTeachers()}>Refresh requests</button></div>
<TeacherEmailPreapprovals/>
{teacherAccountStatus&&<p className="hint" role="status">{teacherAccountStatus}</p>}
{!teacherAccounts.length&&<p className="hint">No teacher registrations yet.</p>}
{teacherAccounts.map(member=><div className="teacher-approval-row" key={member.user_id}>
<div><strong>{member.email||"Email unavailable"}</strong><p className="hint">{member.approved?"Approved":"Pending or disabled"}</p></div>
<button className={member.approved?"secondary small":"primary small"} disabled={teacherAccountBusy} onClick={()=>void setTeacherApproved(member.user_id,!member.approved)}>{member.approved?"Disable access":"Approve access"}</button>
</div>)}
</section>}
</section>}
{page==="ks3"&&<KS3ProblemSolving openWorksheet={ks3OpenRequest}/>}
{page==="qualifications"&&<div className="dashboard-grid"><button className="dashboard-tile" onClick={()=>navigate("further")}><span className="tile-icon">∑</span><strong>Further Mathematics</strong><span>Browse AQA Level 2 questions</span></button><button className="dashboard-tile" onClick={()=>navigate("statistics")}><span className="tile-icon">▥</span><strong>GCSE Statistics</strong><span>Browse Edexcel Higher questions</span></button></div>}
</>}
<footer>Maths Question Bank · Early preview · Private database-backed preview</footer></main></div>
}
