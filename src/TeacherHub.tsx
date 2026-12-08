import {prepareDepartmentBatch,departmentBatchMaxFiles,type BatchFile} from "./departmentBatch";
import {FolderCard,shareDraftForFile,type ShareDraft} from "./ResourceFolderCards";
import {useEffect,useMemo,useRef,useState,type DragEvent,type FormEvent,type ReactNode} from "react";
import {supabase} from "./supabase";
import {createDepartmentResourceFolder,downloadDepartmentResource,loadDepartmentResourceFolders,loadDepartmentResources,removeDepartmentResource,resourceCategories,resourceStages,shareDepartmentResource,type DepartmentResource,type DepartmentResourceFolder} from "./departmentResources";
import {buildHistoricalSkillFrequency} from "./historicalSkillFrequency";
import {buildQuestionSkillIndex,displayedQuestionSkills} from "./questionSkillSearch";
import {loadBankQuestions,type BankQuestion} from "./questionData";
import {edexcelFrequencyInputs,teacherPaperFrequency} from "./teacherHubInsights";
import "./teacherHub.css";

type Back={onBack:()=>void;backLabel?:string};
function HubHeader({onBack,backLabel="Account",title,children}:Back&{title:string;children:ReactNode}){
 return <header className="panel teacher-hub-header"><button type="button" className="secondary small" onClick={onBack}>← {backLabel}</button><h1>{title}</h1><p>{children}</p></header>;
}
const dateFormat=new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"Europe/London"});
function dateLabel(value:string|null){return value?dateFormat.format(new Date(value)):"Date unavailable";}

export function DepartmentResources({isOwner,onBack,backLabel,draft,takeDraft}:Back&{isOwner:boolean;draft?:ShareDraft;takeDraft?:()=>void}){
 const [initialDraft,setInitialDraft]=useState(draft);
 const [file,setFile]=useState<File|undefined>(draft?.file);
 const [shareOpen,setShareOpen]=useState(!!draft&&!draft.files);
 const [fileDrag,setFileDrag]=useState(false);
 const formRef=useRef<HTMLFormElement>(null);
 const batchRef=useRef<HTMLElement>(null);
 const activeBatch=useRef(false);
 const [quickOver,setQuickOver]=useState(false);
 const [progress,setProgress]=useState("");
 type Review={destination:string;id:string|null;accepted:BatchFile[];rejected:string[]};
 const reviewFiles=(files:File[],id:string|null,destination:string):Review=>({id,destination,...prepareDepartmentBatch(files,id,destination)});
 const rootName="Department Resources";
 const [batch,setBatch]=useState<Review|null>(()=>draft?.files?.length?reviewFiles(draft.files,null,rootName):null);
 useEffect(()=>{takeDraft?.()},[]); // Keep the draft inside this mounted page only.
 const [list,setList]=useState<DepartmentResource[]>([]),[userId,setUserId]=useState("");
 const [folders,setFolders]=useState<DepartmentResourceFolder[]>([]);
 const [foldersAvailable,setFoldersAvailable]=useState(false);
 const [currentFolderId,setCurrentFolderId]=useState<string|null>(null);
 const [uploadFolderId,setUploadFolderId]=useState("");
 const currentFolder=folders.find(folder=>folder.id===currentFolderId);
 const parentFolder=currentFolder?.parent_id?folders.find(folder=>folder.id===currentFolder.parent_id):undefined;
 const childFolders=useMemo(()=>folders.filter(folder=>folder.parent_id===currentFolderId)
  .sort((a,b)=>a.name.localeCompare(b.name,"en-GB",{numeric:true})),[folders,currentFolderId]);
 const rootFolders=useMemo(()=>folders.filter(folder=>folder.parent_id===null)
  .sort((a,b)=>a.name.localeCompare(b.name,"en-GB",{numeric:true})),[folders]);
 const canCreateFolder=isOwner&&!currentFolder?.parent_id;
 const [error,setError]=useState(""),[notice,setNotice]=useState(""),[ready,setReady]=useState(false);
 const [retry,setRetry]=useState(0),[busy,setBusy]=useState(""),[pendingRemoval,setPendingRemoval]=useState("");
 const [category,setCategory]=useState("All"),[stage,setStage]=useState("All"),[search,setSearch]=useState(""),[page,setPage]=useState(0);
 useEffect(()=>{
  let active=true;
  setReady(false);setError(retry===0?(initialDraft?.error??""):"");
  Promise.all([loadDepartmentResources(),loadDepartmentResourceFolders().catch(()=>null),supabase.auth.getUser()]).then(([rows,dirs,auth])=>{
   if(!active)return;
   if(!auth.data.user)throw new Error("Please sign in again.");
   setList(rows);setFolders(dirs??[]);setFoldersAvailable(dirs!==null);
   if(!dirs){setCurrentFolderId(null);setUploadFolderId("");}
   setUserId(auth.data.user.id);setReady(true);
  }).catch(()=>{if(active)setError("Could not load department resources.");});
  return()=>{active=false};
 },[retry]);
 const folderRows=useMemo(()=>list.filter(row=>(row.folder_id??null)===currentFolderId),[list,currentFolderId]);
 const matches=useMemo(()=>folderRows.filter(row=>(category==="All"||row.category===category)&&(stage==="All"||row.stage===stage)
   &&(row.title+" "+row.description).toLowerCase().includes(search.trim().toLowerCase())),[folderRows,category,stage,search]);
 const shownPage=Math.min(page,Math.max(0,Math.ceil(matches.length/12)-1));
 function openFolder(id:string|null){
  setCurrentFolderId(id);setUploadFolderId(id??"");
  setSearch("");setCategory("All");setStage("All");setPage(0);setPendingRemoval("");
 }
 function destinationFor(id:string|null){
  const folder=folders.find(f=>f.id===id);
  if(!folder)return rootName;
  const parent=folders.find(f=>f.id===folder.parent_id);
  return parent?parent.name+" / "+folder.name:folder.name;
 }
 function queueBatch(files:File[],id:string|null){
  if(busy||batch||!files.length)return;
  setError("");setNotice("");
  setBatch(reviewFiles(files,id,destinationFor(id)));
 }
 useEffect(()=>{if(batch)batchRef.current?.focus()},[batch]);
 const fileDrop=(event:DragEvent)=>Array.from(event.dataTransfer.types).includes("Files");
 async function shareBatch(){
  if(!batch||!batch.accepted.length||busy||activeBatch.current||!userId)return;
  activeBatch.current=true;setBusy("batch");setNotice("");setError("");
  const failures:string[]=[];
  const shared:DepartmentResource[]=[];
  try{
   for(const [index,item] of batch.accepted.entries()){
    setProgress(`Sharing file ${index+1} of ${batch.accepted.length}…`);
    try{
     shared.push(await shareDepartmentResource(userId,item.file,item.details));
    }catch(e){
     failures.push(item.file.name+": "+(e instanceof Error?e.message:"Could not confirm this upload."));
    }
   }
   const ids=new Set(shared.map(row=>row.id));
   setList(old=>[...shared,...old.filter(row=>!ids.has(row.id))]);
   openFolder(batch.id);
   setNotice(`${shared.length} of ${batch.accepted.length} files shared with the department.`);
   if(failures.length)setError(failures.join(" ")+" Refresh the folder before selecting any failed files again.");
   setBatch(null);
  }finally{activeBatch.current=false;setBusy("");setProgress("")}
 }
 async function createFolder(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!canCreateFolder||busy)return;
  const form=event.currentTarget;
  const name=String(new FormData(form).get("folderName")??"").trim();
  setError("");setNotice("");setBusy("folder");
  try{
   const folder=await createDepartmentResourceFolder(name,currentFolderId);
   setFolders(old=>[...old,folder]);
   form.reset();setNotice("Department folder created.");
  }catch(e){setError(e instanceof Error?e.message:"Could not create the folder.")}
  finally{setBusy("");}
 }
 async function share(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!userId||busy)return;
  const form=event.currentTarget, values=new FormData(form);
  const title=String(values.get("title")??"").trim(),description=String(values.get("description")??"").trim();
  const category=resourceCategories.find(value=>value===values.get("category"));
  const stage=resourceStages.find(value=>value===values.get("stage"));
  if(!title||!category||!stage||!(file instanceof File)){setError("Add a title, resource type, course and file.");return;}
  if(values.get("permission")!=="on"){setError("Confirm that you have permission to share this copy.");return;}
  setError("");setNotice("");setBusy("share");
  try{
   const row=await shareDepartmentResource(userId,file,{title,description,category,stage,folder_id:uploadFolderId||null});
   setList(old=>[row,...old.filter(item=>item.id!==row.id)]);openFolder(row.folder_id??null);
   form.reset();setInitialDraft(undefined);setFile(undefined);setShareOpen(false);setNotice("Resource shared with the department.");
  }catch(e){setError(e instanceof Error?e.message:"Could not share this resource.");}
  finally{setBusy("");}
 }
 async function resourceAction(row:DepartmentResource,action:"download"|"remove"){
  if(busy)return;
  setError("");setNotice("");setBusy(action+row.id);
  try{
   if(action==="download")await downloadDepartmentResource(row);
   else {
    const cleaned=await removeDepartmentResource(row);
    setList(items=>items.filter(item=>item.id!==row.id));setPendingRemoval("");
    setNotice(cleaned?"Resource removed from the department library.":"Resource unshared. File cleanup could not be confirmed.");
   }
  }catch(e){setError(e instanceof Error?e.message:"The resource action did not complete.");}
  finally{setBusy("");}
 }
 return <div className="teacher-hub" onDragOver={event=>{if(fileDrop(event))event.preventDefault()}} onDrop={event=>{if(fileDrop(event))event.preventDefault()}}>
  <HubHeader onBack={()=>{if(!busy)onBack()}} backLabel={backLabel} title="Department Resources">A shared space for approved department staff. Your own saved assessments and worksheets stay private unless you export and share a copy here.</HubHeader>
  {error&&<p className="panel" role="alert">{error} {!ready&&<button type="button" className="secondary small" onClick={()=>setRetry(n=>n+1)}>Retry loading</button>}</p>}
  {notice&&<p className="panel" role="status">{notice}</p>}
  {!ready&&!error&&<p className="panel" role="status">Loading shared resources…</p>}
  {ready&&<>
   {!foldersAvailable&&<p className="panel hint" role="status">Department folders are temporarily unavailable. You can still use the main folder. <button className="secondary small" type="button" onClick={()=>setRetry(n=>n+1)}>Retry folders</button></p>}
   {foldersAvailable&&currentFolder&&<nav className="panel department-folder-breadcrumb" aria-label="Department resource folder">
    <button type="button" className="secondary small" disabled={!!busy} onClick={()=>openFolder(parentFolder?.id??null)}>← {parentFolder?.name??"Department Resources"}</button>
    <span>{currentFolder.name}</span>
   </nav>}
   {foldersAvailable&&(childFolders.length>0||canCreateFolder)&&<section className="panel teacher-hub-panel department-subfolders" aria-label={currentFolder?"Subfolders":"Department folders"}>
    <h2>{currentFolder?"Subfolders":"Department folders"}</h2>
    {childFolders.length>0&&<div className="department-subfolders-grid">{childFolders.map(folder=><FolderCard key={folder.id} title={folder.name} description="Shared with the department" action="Open folder →" disabled={!!busy} onClick={()=>openFolder(folder.id)}
     acceptsDrop={event=>!batch&&!busy&&fileDrop(event)?"copy":false}
     onDrop={event=>queueBatch(Array.from(event.dataTransfer.files),folder.id)}/>)}</div>}
    {canCreateFolder&&<details key={currentFolderId??"root"} className="teacher-hub-details department-create-folder"><summary>Create a folder</summary><form onSubmit={createFolder} aria-label="Create a department folder">
     <label>Folder name<input type="text" name="folderName" maxLength={120} required placeholder="e.g. Revision resources" disabled={!!busy}/></label>
     <button type="submit" className="secondary" disabled={!!busy}>{busy==="folder"?"Creating…":"Create folder"}</button>
    </form></details>}
   </section>}
   <section className={`panel teacher-hub-panel quick-department-share${quickOver?" folder-drop-active":""}`} aria-label="Quick share files"
    onDragOver={event=>{if(!busy&&!batch&&fileDrop(event)){event.preventDefault();event.dataTransfer.dropEffect="copy";setQuickOver(true)}}}
    onDragLeave={event=>{if(!(event.relatedTarget instanceof Node&&event.currentTarget.contains(event.relatedTarget)))setQuickOver(false)}}
    onDrop={event=>{if(fileDrop(event)){event.preventDefault();event.stopPropagation();setQuickOver(false);queueBatch(Array.from(event.dataTransfer.files),currentFolderId)}}}>
    <h2>Quick share files</h2>
    <p className="hint">Drop files here or onto a folder card. On a phone, choose the files together. PDFs, Word and PowerPoint; up to {departmentBatchMaxFiles} files, 20 MB each.</p>
    <label className="department-batch-picker">Choose files to share
     <input aria-label="Choose files to share" type="file" multiple accept=".pdf,.docx,.pptx" disabled={!!busy||!!batch}
      onChange={event=>{const files=Array.from(event.currentTarget.files??[]);event.currentTarget.value="";queueBatch(files,currentFolderId)}}/>
    </label>
   </section>
   {batch&&<section className="panel teacher-hub-panel department-batch-review" aria-label="Review files to share" tabIndex={-1} ref={batchRef}>
    <h2>Share to {batch.destination}</h2>
    <ul>{batch.accepted.map(({file,details},index)=><li key={index}><strong>{details.title}</strong><span className="hint"> {details.category} · {details.stage}</span><span className="hint batch-source-name"> {file.name}</span></li>)}</ul>
    {batch.rejected.length>0&&<div role="alert"><strong>Not included</strong><ul>{batch.rejected.map((message,i)=><li key={i}>{message}</li>)}</ul></div>}
    {batch.accepted.length>0&&<p>Approved department staff will be able to download these files. By sharing, you confirm that you have permission and the files contain no pupil names, marks or other personal information.</p>}
    {progress&&<p role="status">{progress} Keep this page open until sharing finishes.</p>}
    <div className="teacher-hub-actions"><button type="button" className="secondary" disabled={!!busy} onClick={()=>setBatch(null)}>Cancel batch</button>
    {batch.accepted.length>0&&<button type="button" className="primary" disabled={!!busy} onClick={()=>void shareBatch()}>Share {batch.accepted.length} {batch.accepted.length===1?"file":"files"}</button>}</div>
   </section>}
   <details className="panel teacher-hub-details" open={shareOpen} onToggle={event=>setShareOpen(event.currentTarget.open)}>
    <summary>Share a resource</summary>
    <form ref={formRef} onSubmit={share}>
     <fieldset disabled={!!busy} className="teacher-hub-form">
      <label>Title<input name="title" defaultValue={initialDraft?.title.slice(0,120)} placeholder="e.g. June 2027 Higher Paper 1 – Early practice" maxLength={120} required/></label>
      <label>Resource type<select name="category" required defaultValue={initialDraft?.category??""}><option value="" disabled>Choose a type</option>{resourceCategories.map(value=><option key={value}>{value}</option>)}</select></label>
      <label>Course or stage<select name="stage" required defaultValue={initialDraft?.stage??""}><option value="" disabled>Choose a course</option>{resourceStages.map(value=><option key={value}>{value}</option>)}</select></label>
      {folders.length>0&&<label>Share in<select name="folder" value={uploadFolderId} onChange={e=>setUploadFolderId(e.target.value)}>
       <option value="">Department Resources (main folder)</option>{rootFolders.map(folder=><optgroup key={folder.id} label={folder.name}>
        <option value={folder.id}>{folder.name}</option>{folders.filter(child=>child.parent_id===folder.id).map(child=><option key={child.id} value={child.id}>{folder.name} / {child.name}</option>)}
       </optgroup>)}
      </select></label>}
      {initialDraft?.savedCopy&&<p className="hint hub-wide">Your original stays private. Export this saved resource as a PDF, then attach the copy you want the department to see.</p>}
      <div className={`resource-file-drop hub-wide${fileDrag?" folder-drop-active":""}`}
       onDragOver={event=>{if(!busy&&Array.from(event.dataTransfer.types).includes("Files")){event.preventDefault();event.dataTransfer.dropEffect="copy";setFileDrag(true)}}}
       onDragLeave={event=>{if(!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)))setFileDrag(false)}}
       onDrop={event=>{
        if(!Array.from(event.dataTransfer.types).includes("Files"))return;
        event.preventDefault();event.stopPropagation();setFileDrag(false);if(busy)return;
        const incoming=event.dataTransfer.files;
        if(incoming.length!==1){queueBatch(Array.from(incoming),uploadFolderId||null);return}
        const next=shareDraftForFile(incoming[0]);
        const title=formRef.current?.elements.namedItem("title") as HTMLInputElement|null;
        if(title&&!title.value.trim())title.value=next.title;
        const input=formRef.current?.elements.namedItem("file") as HTMLInputElement|null;
        if(input)input.value="";
        setFile(next.file);setError("");
       }}>
       <label>File (PDF, DOCX or PPTX, up to 20 MB)<input name="file" type="file" accept=".pdf,.docx,.pptx" required={!file} onChange={event=>setFile(event.currentTarget.files?.[0])}/></label>
       <p className="hint">{file?`Selected: ${file.name}`:"Drop one file here, or choose it from your computer."}</p>
      </div>
      <label className="hub-wide">Notes (optional)<textarea name="description" rows={2} maxLength={400} placeholder="For example: early practice, or pairs with a separate mark scheme."/></label>
      <label className="hub-check hub-wide"><input type="checkbox" name="permission" required/> I have permission to share this file with the department. It contains no pupil names, marks or other personal information.</label>
      <div><button type="submit" className="primary">{busy==="share"?"Sharing…":"Share with department"}</button></div>
     </fieldset>
    </form>
   </details>
   <section className="panel teacher-hub-panel">
    <h2>{currentFolder?.name??"Shared resources"}</h2>
    <div className="teacher-hub-filters">
     <label>Find a shared file<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}}/></label>
     <label>Resource type<select value={category} onChange={e=>{setCategory(e.target.value);setPage(0)}}><option value="All">All types</option>{resourceCategories.map(value=><option key={value}>{value}</option>)}</select></label>
     <label>Course or stage<select value={stage} onChange={e=>{setStage(e.target.value);setPage(0)}}><option value="All">All courses</option>{resourceStages.map(value=><option key={value}>{value}</option>)}</select></label>
    </div>
    {!matches.length&&<p>{folderRows.length?"No resources match those filters.":currentFolder?"Nothing shared in this folder yet.":"Nothing shared yet. Add an original practice paper, assessment or worksheet to get started."}</p>}
    <ul className="teacher-hub-list">{matches.slice(shownPage*12,shownPage*12+12).map(row=><li key={row.id}>
     <div><h3>{row.title}</h3><p className="hint">{row.category} · {row.stage} · {row.extension.toUpperCase()} · {dateLabel(row.created_at)}{row.owner_id===userId?" · Shared by you":""}</p>{row.description&&<p>{row.description}</p>}</div>
     <div className="teacher-hub-actions"><button type="button" className="secondary small" disabled={!!busy} aria-label={"Download "+row.title} onClick={()=>void resourceAction(row,"download")}>{busy==="download"+row.id?"Downloading…":"Download"}</button>
      {(isOwner||row.owner_id===userId)&&pendingRemoval!==row.id&&<button type="button" className="secondary small" disabled={!!busy} aria-label={"Remove "+row.title} onClick={()=>setPendingRemoval(row.id)}>Remove</button>}
      {pendingRemoval===row.id&&<><button type="button" className="secondary small" disabled={!!busy} onClick={()=>setPendingRemoval("")}>Keep file</button><button type="button" className="primary small" disabled={!!busy} onClick={()=>void resourceAction(row,"remove")}>Confirm removal</button></>}
     </div>
    </li>)}</ul>
    {matches.length>12&&<div className="teacher-hub-actions"><button type="button" className="secondary small" disabled={shownPage===0} onClick={()=>setPage(shownPage-1)}>Previous</button><span>Showing {shownPage*12+1}–{Math.min(matches.length,shownPage*12+12)} of {matches.length}</span><button type="button" className="secondary small" disabled={(shownPage+1)*12>=matches.length} onClick={()=>setPage(shownPage+1)}>Next</button></div>}
   </section>
  </>}
 </div>;
}

const banks=[{qualification:"GCSE Mathematics",label:"KS4 Question Bank",page:"bank"},{qualification:"Level 2 Further Mathematics",label:"Further Maths",page:"further"},{qualification:"GCSE Statistics",label:"Statistics",page:"statistics"}] as const;
type PaperInventory={qualification:string;exam_board:string;series:string;paper_code:string;tier:string;last_added:string|null};
type Mode="topic"|"skill"|"series";
const initialReport={papers:null as PaperInventory[]|null,questions:null as BankQuestion[]|null,inventoryError:false,frequencyError:false};
export function TeacherInsights({onBack,onBank}:Back&{onBank:(page:typeof banks[number]["page"])=>void}){
 const [report,setReport]=useState(initialReport),[retry,setRetry]=useState(0),[bankFilter,setBankFilter]=useState("All");
 const [mode,setMode]=useState<Mode>("topic"),[tier,setTier]=useState<"Foundation"|"Higher">("Foundation");
 const [calc,setCalc]=useState<"calculator"|"non-calculator"|undefined>(),[term,setTerm]=useState(""),[page,setPage]=useState(0);
 useEffect(()=>{
  let active=true;
  setReport(initialReport);
  void (async()=>{
   try{
    const papers:PaperInventory[]=[];
    for(let offset=0;;offset+=100){
     const {data,error}=await supabase.rpc("teacher_paper_inventory").range(offset,offset+99);
     if(error)throw error;
     papers.push(...data as PaperInventory[]);
     if(data.length<100)break;
    }
    if(active)setReport(r=>({...r,papers}));
   }catch{if(active)setReport(r=>({...r,inventoryError:true}));}
  })();
  // Metadata only. Do not fetch or sign the images just to compute frequencies.
  void loadBankQuestions().then(questions=>{if(active)setReport(r=>({...r,questions}));})
   .catch(()=>{if(active)setReport(r=>({...r,frequencyError:true}));});
  return()=>{active=false};
 },[retry]);
 const inputs=useMemo(()=>{
  if(!report.questions)return null;
  const index=buildQuestionSkillIndex(report.questions);
  return {index,inputs:edexcelFrequencyInputs(report.questions,index)};
 },[report.questions]);
 const frequency=useMemo(()=>inputs&&teacherPaperFrequency(inputs.inputs,tier,calc,mode==="topic"?"topic":"skill"),[inputs,tier,calc,mode]);
 const seriesReport=useMemo(()=>{
  if(!report.questions||!inputs||mode!=="series")return [];
  const labels=new Map<string,string>();
  const results=buildHistoricalSkillFrequency(report.questions,q=>{
   const skills=displayedQuestionSkills(q,inputs.index);
   for(const skill of skills)labels.set(skill.id,skill.label);
   return skills;
  });
  return [...results[tier]].map(([id,result])=>({id,label:labels.get(id)??id,result})).sort((a,b)=>b.result.appeared-a.result.appeared||a.label.localeCompare(b.label));
 },[inputs,mode,tier,report.questions]);
 const needle=term.toLowerCase().trim();
 const frequencyRows=mode==="series"
  ?seriesReport.map(({id,label,result})=>({key:id,label,count:result.appeared,total:result.series.length,detail:result.paperHits.join(" / ")}))
  :(frequency?.rankings??[]).map(row=>({key:row.key,label:mode==="topic"?row.label.replace(/^./,s=>s.toUpperCase()):row.label,count:row.paperCount,total:frequency!.paperCount,detail:row.averageMarksPerPaper.toFixed(1)}));
 const matches=frequencyRows.filter(row=>row.label.toLowerCase().includes(needle));
 const shownPage=Math.min(page,Math.max(0,Math.ceil(matches.length/12)-1));
 const papers=report.papers?.filter(p=>bankFilter==="All"||p.qualification===bankFilter)??[];
 return <div className="teacher-hub">
  <HubHeader onBack={onBack} title="Teacher Insights">See what’s in the question banks and which topics and skills have appeared in past Edexcel GCSE Maths exams.</HubHeader>
  <section className="panel teacher-hub-panel">
   <h2>Past papers in the question banks</h2>
   <p className="hint">Counts are for eligible original papers with question and mark scheme records available to staff. A paper is counted once, not once per question. Shared resources, shadow papers and private imports are not included.</p>
   {report.inventoryError?<p role="alert">Could not load paper coverage. <button className="secondary small" onClick={()=>setRetry(n=>n+1)}>Retry</button></p>:!report.papers?<p role="status">Loading paper coverage…</p>:<>
    <p><strong>{report.papers.length}</strong> papers across the three banks</p>
    <div className="teacher-hub-cards">{banks.map(bank=><button type="button" key={bank.page} className="dashboard-tile" onClick={()=>onBank(bank.page)}><strong>{bank.label}</strong><span>{report.papers!.filter(p=>p.qualification===bank.qualification).length} papers · Open question bank →</span></button>)}</div>
    <label className="teacher-hub-bank-filter">Question bank<select value={bankFilter} onChange={e=>setBankFilter(e.target.value)}><option value="All">All banks</option>{banks.map(bank=><option key={bank.page} value={bank.qualification}>{bank.label}</option>)}</select></label>
    <ul className="teacher-hub-list">{papers.slice(0,6).map(p=><li key={[p.qualification,p.exam_board,p.series,p.paper_code,p.tier].join("|")}><div><h3>{p.series} · {p.paper_code}</h3><p className="hint">{p.exam_board} · {banks.find(b=>b.qualification===p.qualification)?.label} · {p.tier} · Last records added {dateLabel(p.last_added)}</p></div></li>)}</ul>
    {!papers.length&&<p>No papers to show in this bank.</p>}
    {papers.length>6&&<details className="teacher-hub-details"><summary>Show {papers.length-6} more papers</summary><ul className="teacher-hub-list">{papers.slice(6).map(p=><li key={[p.qualification,p.exam_board,p.series,p.paper_code,p.tier].join("|")}><div><h3>{p.series} · {p.paper_code}</h3><p className="hint">{p.exam_board} · {banks.find(b=>b.qualification===p.qualification)?.label} · {p.tier} · Last records added {dateLabel(p.last_added)}</p></div></li>)}</ul></details>}
   </>}
  </section>
  <section className="panel teacher-hub-panel">
   <h2>Historical topic and skill frequency</h2>
   <p className="hint">Edexcel GCSE Maths originals in the archive available to your account. These are observed frequencies, not predictions. Topic and skill counts can overlap.</p>
   {report.frequencyError?<p role="alert">Could not load frequency data. <button className="secondary small" onClick={()=>setRetry(n=>n+1)}>Retry</button></p>:!report.questions?<p role="status">Calculating historical frequencies…</p>:<>
    <div className="teacher-hub-filters">
     <label>Count by<select value={mode} onChange={e=>{setMode(e.target.value as Mode);setPage(0)}}><option value="topic">Topic by paper</option><option value="skill">Skill by paper</option><option value="series">Skill by series (question badge)</option></select></label>
     <label>Tier<select value={tier} onChange={e=>{setTier(e.target.value as typeof tier);setPage(0)}}><option>Foundation</option><option>Higher</option></select></label>
     {mode!=="series"&&<label>Paper type<select value={calc??""} onChange={e=>{setCalc((e.target.value||undefined) as typeof calc);setPage(0)}}><option value="">All papers</option><option value="non-calculator">Non-calculator</option><option value="calculator">Calculator</option></select></label>}
     <label>Find a {mode==="topic"?"topic":"skill"}<input type="search" value={term} onChange={e=>{setTerm(e.target.value);setPage(0)}}/></label>
    </div>
    <p className="hint">{mode==="series"?seriesReport.length?`Based on ${seriesReport[0].result.series.length} complete three-paper series through June 2025: ${seriesReport[0].result.series.join(", ")}. The final column counts Paper 1 / 2 / 3 appearances.`:"No qualifying series with verified skills in the baseline." : `Based on ${frequency?.paperCount??0} papers with mapped records across ${frequency?.seriesCount??0} series, using the same paper frequency as the question bank search.`}</p>
    {!!matches.length&&<div className="teacher-hub-scroll"><table className="insights-table teacher-hub-table"><caption className="insights-sr-only">Historical {mode==="topic"?"topic":"skill"} frequencies</caption><thead><tr><th scope="col">{mode==="topic"?"Topic":"Skill"}</th><th scope="col">Appeared in</th><th scope="col">{mode==="series"?"Paper 1 / 2 / 3":"Mean marks per paper"}</th></tr></thead><tbody>{matches.slice(shownPage*12,shownPage*12+12).map(row=><tr key={row.key}><th scope="row">{row.label}</th><td>{row.count}/{row.total} {mode==="series"?"series":"papers"} ({Math.round(row.count/row.total*100)}%)</td><td>{row.detail}</td></tr>)}</tbody></table></div>}
    {!matches.length&&<p>No frequencies match this selection.</p>}
    {matches.length>12&&<div className="teacher-hub-actions"><button className="secondary small" disabled={shownPage===0} onClick={()=>setPage(shownPage-1)}>Previous</button><span>Showing {shownPage*12+1}–{Math.min(matches.length,shownPage*12+12)} of {matches.length}</span><button className="secondary small" disabled={(shownPage+1)*12>=matches.length} onClick={()=>setPage(shownPage+1)}>Next</button></div>}
   </>}
  </section>
 </div>;
}

const guide=[
 {title:"Find the right KS4 questions",steps:["Open KS4 Question Bank and search for a skill such as ‘solving linear equations’. Choose Foundation or Higher to narrow the results.","Use Preview to check the question or mark scheme. Try Find Similar to compare alternatives, then select + Add to put a question into your basket."],button:"Open KS4 Question Bank",page:"bank"},
 {title:"Build and print an assessment",steps:["Open KS4 Assessment Builder from your basket. Name the assessment, check the total marks and arrange the questions in the order you want.","Choose questions, mark scheme or teacher copy as needed. The teacher copy can retain sources; use sequential numbering for your student copy. Print and choose Save as PDF in your browser if you need a file.","Save the assessment to reopen it from KS4 Assessments. Saved work isn't automatically shared with colleagues."],button:"Open Assessment Builder",page:"builder"},
 {title:"Make a KS3 worksheet",steps:["Open KS3 Resources, choose the year group and unit, then pick Accessible, Developing or Challenge questions.","Check the worksheet preview and choose whether to include scaffolds. Save it to find again in KS3 Worksheets."],button:"Open KS3 Resources",page:"ks3"},
 {title:"Share or find a department file",steps:["Open Department Resources and choose Share a resource. Add a title, the resource type and course, then attach a PDF, Word or PowerPoint file you have permission to share. Check it contains no pupil information.","To find someone else’s resource, use the search and filters, then choose Download. To share a saved assessment, first export a copy, then upload it here."],button:"Open Department Resources",page:"department"},
 {title:"Check paper coverage and past exam frequency",steps:["Open Teacher Insights to see which papers are available and which bank to open. Expand the paper list for older entries.","In Historical topic and skill frequency, choose a tier and compare topics or skills. A percentage is how often it was seen in the archive shown, not the chance of it being in the next exam."],button:"Open Teacher Insights",page:"teacher-insights"},
] as const;
export function TeacherQuickStart({onBack,onOpen}:Back&{onOpen:(page:typeof guide[number]["page"])=>void}){
 return <div className="teacher-hub">
  <HubHeader onBack={onBack} title="Quick-start Guide">Start with what you want to do. Each guide opens the right part of the site so you can try it straight away.</HubHeader>
  {guide.map((item,i)=><details key={item.page} open={i===0||undefined} className="panel teacher-hub-details">
   <summary>{item.title}</summary><ol>{item.steps.map(step=><li key={step}>{step}</li>)}</ol>
   <button type="button" className="secondary" onClick={()=>onOpen(item.page)}>{item.button}</button>
  </details>)}
 </div>;
}
