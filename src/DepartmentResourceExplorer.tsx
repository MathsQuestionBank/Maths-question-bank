import {listDepartmentSnapshots,publishDepartmentSnapshot,copySnapshotToAccount,moveDepartmentSnapshot,deleteDepartmentSnapshot,type DepartmentSnapshot} from "./departmentSnapshots";
import {lazy,Suspense,useEffect,useId,useMemo,useRef,useState,type DragEvent,type FormEvent,type KeyboardEvent,type MouseEvent,type ReactNode} from "react";
import {supabase} from "./supabase";
import {prepareDepartmentBatch,departmentBatchMaxFiles} from "./departmentBatch";
import {createDepartmentResourceFolder,downloadDepartmentResource,loadDepartmentResourceFolders,loadDepartmentResources,moveDepartmentResource,moveDepartmentResources,readDepartmentResource,removeDepartmentResource,resourceCategories,resourceStages,shareDepartmentResource,type DepartmentResource} from "./departmentResources";
import type {ShareDraft} from "./ResourceFolderCards";
import "./departmentResourceExplorer.css";

const PdfPreview=lazy(()=>import("./DepartmentResourcePdf"));
const rootName="Department Resources";
const isFileDrop=(e:DragEvent)=>Array.from(e.dataTransfer.types).includes("Files");
const dateFormat=new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeZone:"Europe/London"});

type Menu={row?:DepartmentResource;x:number;y:number;trigger:HTMLElement};
type Dialog={kind:"bulkMove";rows:DepartmentResource[];destination?:string}|{kind:"create"}|{kind:"filters"}|{kind:"delete"|"move"|"details"|"pdf";row:DepartmentResource};
type Batch=ReturnType<typeof prepareDepartmentBatch>&{id:string|null;destination:string};
const pageSize=48;
const internalMoveType="application/x-mqb-department-resource-move";

function ResourceDialog({title,children,onDismiss,busy=false,wide=false,action}:{title:string;children:ReactNode;onDismiss:()=>void;busy?:boolean;wide?:boolean;action?:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null),label=useId();
 useEffect(()=>{
  const dialog=ref.current;
  if(!dialog)return;
  dialog.showModal();
  return()=>{if(dialog.open)dialog.close()};
 },[]);
 return <dialog ref={ref} className={`resource-dialog${wide?" resource-dialog-wide":""}`} aria-labelledby={label}
  onCancel={event=>{event.preventDefault();if(!busy)onDismiss()}}>
  <header><h2 id={label}>{title}</h2><div>{action}<button className="secondary small" type="button" aria-label="Close" title="Close" disabled={busy} onClick={onDismiss}>×</button></div></header>
  <div className="resource-dialog-body">{children}</div>
 </dialog>;
}

function TileIcon({extension}:{extension?:string}){
 return extension
  ?<svg className={`resource-tile-icon resource-icon-${extension}`} aria-hidden="true" width="42" height="42" viewBox="0 0 48 48"><path d="M14 3h16l9 9v31H14a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" fill="#fff" stroke="currentColor" strokeWidth="1.5"/><path d="M30 3v10h9" fill="none" stroke="currentColor" strokeWidth="1.5"/><rect x="5" y="21" width="33" height="15" rx="3" fill="currentColor"/><text x="21.5" y="31.5" fill="#fff" textAnchor="middle" fontSize="9" fontWeight="700">{extension.toUpperCase()}</text></svg>
  :<svg className="resource-tile-icon" aria-hidden="true" width="42" height="42" viewBox="0 0 48 48"><path d="M5 12a3 3 0 0 1 3-3h12l4 5h16a3 3 0 0 1 3 3v21a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="#f8d486" stroke="#996016" strokeWidth="1.5"/><path d="M5 20h38" stroke="#996016" strokeWidth="1.5"/></svg>;
}

export default function DepartmentResources({isOwner,onBack,backLabel="Account",draft,takeDraft,onOpenSnapshot}:{isOwner:boolean;onBack:()=>void;backLabel?:string;draft?:ShareDraft;takeDraft?:()=>void;onOpenSnapshot?:(copy:Awaited<ReturnType<typeof copySnapshotToAccount>>)=>void}){
 const [incoming,setIncoming]=useState(draft),[retry,setRetry]=useState(0);
 const [snapshots,setSnapshots]=useState<DepartmentSnapshot[]|null>(null),[snapshotReview,setSnapshotReview]=useState<DepartmentSnapshot|null>(null);
 const [snapshotConfirmed,setSnapshotConfirmed]=useState(false),[snapshotDestination,setSnapshotDestination]=useState(""),[snapshotError,setSnapshotError]=useState("");
 const snapshotBusy=useRef(false);
 const [userId,setUserId]=useState(""),[files,setFiles]=useState<Awaited<ReturnType<typeof loadDepartmentResources>>>([]);
 const [folders,setFolders]=useState<Awaited<ReturnType<typeof loadDepartmentResourceFolders>>|null>(null);
 const [loaded,setLoaded]=useState(false),[current,setCurrent]=useState<string|null>(null);
 const [search,setSearch]=useState(""),[category,setCategory]=useState("All"),[stage,setStage]=useState("All"),[page,setPage]=useState(0);
 const [menu,setMenu]=useState<Menu|null>(null),[dialog,setDialog]=useState<Dialog|null>(null),[selected,setSelected]=useState("");
 const [selection,setSelection]=useState<Set<string>>(()=>new Set()),[selectMode,setSelectMode]=useState(false);
 const anchor=useRef(""),dragged=useRef<DepartmentResource[]>([]);
 const [busy,setBusy]=useState(""),[error,setError]=useState(draft?.error??""),[notice,setNotice]=useState(""),[actionError,setActionError]=useState("");
 const [dropTarget,setDropTarget]=useState<string|null>(null),[progress,setProgress]=useState("");
 const [batch,setBatch]=useState<Batch|null>(()=>{
  const list=draft?.files??(draft?.file?[draft.file]:[]);
  return list.length?{id:null,destination:rootName,...prepareDepartmentBatch(list,null,rootName)}:null;
 });
 const [pdfBlob,setPdfBlob]=useState<Blob>();
 const picker=useRef<HTMLInputElement>(null),menuRef=useRef<HTMLDivElement>(null),grid=useRef<HTMLElement>(null),toolbar=useRef<HTMLButtonElement>(null);
 const actionTrigger=useRef<HTMLElement|null>(null),submitting=useRef(false);
 const dirs=useMemo(()=>[...(folders??[])].sort((a,b)=>a.name.localeCompare(b.name,"en-GB",{numeric:true})),[folders]);
 const folder=dirs.find(f=>f.id===current),parent=dirs.find(f=>f.id===folder?.parent_id);
 const childFolders=dirs.filter(f=>f.parent_id===current);
 const canCreate=!!folders&&isOwner&&!folder?.parent_id;
 const canManage=(row:DepartmentResource)=>isOwner||row.owner_id===userId;
 const label=(id:string|null)=>{
  const dir=dirs.find(f=>f.id===id);
  if(!dir)return rootName;
  const ancestor=dirs.find(f=>f.id===dir.parent_id);
  return ancestor?ancestor.name+" / "+dir.name:dir.name;
 };
 const snapshotRows=(snapshots??[]).filter(row=>row.folder_id===current&&row.title.toLowerCase().includes(search.trim().toLowerCase())&&(category==="All"||category===(row.kind==="ks3"?"Worksheet":"Assessment"))&&(stage==="All"||stage===(row.kind==="ks3"?"KS3":"GCSE Maths")));
 const snapshotDestinationOptions=()=> <><option value="">Department Resources (main folder)</option>{dirs.map(dir=><option key={dir.id} value={dir.id}>{label(dir.id)}</option>)}</>;
 const openSnapshotReview=(row:DepartmentSnapshot)=>{if(busy)return;setSnapshotReview(row);setSnapshotDestination(row.folder_id??"");setSnapshotError("");setMenu(null)};
 const performSnapshot=async(action:()=>Promise<void>)=>{
  if(snapshotBusy.current||busy)return;
  snapshotBusy.current=true;setBusy("snapshot");setSnapshotError("");
  try{await action()}catch(e){setSnapshotError(e instanceof Error?e.message:"Shared copy action failed.")}
  finally{snapshotBusy.current=false;setBusy("")}
 };
 const folderFiles=useMemo(()=>files.filter(row=>row.folder_id===current),[files,current]);
 const results=useMemo(()=>folderFiles.filter(row=>(category==="All"||row.category===category)&&(stage==="All"||row.stage===stage)&&
  (row.title+" "+row.description).toLowerCase().includes(search.trim().toLowerCase())).sort((a,b)=>a.title.localeCompare(b.title,"en-GB",{numeric:true})),[folderFiles,category,stage,search]);
 const pageIndex=Math.min(page,Math.max(0,Math.ceil(results.length/pageSize)-1));
 const filters=category!=="All"||stage!=="All";
 const pageRows=results.slice(pageIndex*pageSize,(pageIndex+1)*pageSize);
 const canMove=(row:DepartmentResource)=>!!folders&&(current!==null||dirs.length>0)&&canManage(row);
 const selectedRows=pageRows.filter(row=>selection.has(row.id)&&canMove(row));
 const moveTo=(row:DepartmentResource)=>showSelectionMove(selection.has(row.id)?selectedRows:[row]);
 useEffect(()=>{clearSelection()},[search,category,stage,pageIndex,retry]);

 function clearSelection(){
  setSelection(new Set());setSelectMode(false);anchor.current="";
 }
 function selectFile(event:MouseEvent<HTMLButtonElement>,row:DepartmentResource){
  const {shiftKey,ctrlKey,metaKey}=event;
  setMenu(null);
  if(selectMode||shiftKey||ctrlKey||metaKey){
   if(!canMove(row))return;
   if(shiftKey&&anchor.current){
    const start=pageRows.findIndex(r=>r.id===anchor.current),end=pageRows.indexOf(row);
    if(start!==-1&&end!==-1){
     const range=pageRows.slice(Math.min(start,end),Math.max(start,end)+1).filter(canMove);
     setSelection(old=>new Set([...(ctrlKey||metaKey?old:[]),...range.map(r=>r.id)]));
     setSelected("");
     return;
    }
   }
   const prior=selected;
   setSelection(old=>{
    const next=new Set(old);
    if(next.size===0&&prior&&prior!==row.id&&pageRows.some(r=>r.id===prior&&canMove(r)))next.add(prior);
    if(next.has(row.id))next.delete(row.id);else next.add(row.id);
    return next;
   });
   setSelected("");anchor.current=row.id;return;
  }
  setSelection(new Set());anchor.current=canMove(row)?row.id:"";setSelected(row.id);
  if(event.detail===0||("pointerType" in event.nativeEvent&&event.nativeEvent.pointerType==="touch")||window.matchMedia("(pointer: coarse)").matches)openFile(row,event.currentTarget);
 }
 function showSelectionMove(rows:DepartmentResource[],destination?:string,trigger?:HTMLElement){
  if(rows.length&&rows.every(canMove))startDialog({kind:"bulkMove",rows,destination},trigger);
 }
 function startMoveDrag(e:DragEvent,row:DepartmentResource){
  if(busy||dialog||batch||!canMove(row)){e.preventDefault();return}
  dragged.current=selection.has(row.id)?selectedRows:[row];
  e.dataTransfer.effectAllowed="move";
  e.dataTransfer.setData(internalMoveType,"selected-files");
 }
 function acceptsMove(e:DragEvent,id:string|null){
  return id!==null&&id!==current&&dragged.current.length>0&&Array.from(e.dataTransfer.types).includes(internalMoveType);
 }

 useEffect(()=>{takeDraft?.()},[]); // Take this draft only once on entry.
 useEffect(()=>{
  let active=true;
  setLoaded(false);
  if(retry)setError("");
  void Promise.all([loadDepartmentResources(),loadDepartmentResourceFolders().catch(()=>null),supabase.auth.getUser(),listDepartmentSnapshots().catch(()=>null)]).then(([rows,dirs,auth,copies])=>{
   if(!active)return;
   if(!auth.data.user)throw new Error("Please sign in again.");
   setFiles(rows);setSnapshots(copies);setFolders(dirs);setUserId(auth.data.user.id);setLoaded(true);
   if(!dirs)setCurrent(null);
  }).catch(()=>{if(active)setError("Could not load department resources.")});
  return()=>{active=false};
 },[retry]);
 useEffect(()=>{
  if(!menu)return;
  menuRef.current?.querySelector("button")?.focus();
  const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!menuRef.current?.contains(event.target)&&!menu.trigger.contains(event.target))setMenu(null)};
  const close=()=>setMenu(null);
  document.addEventListener("pointerdown",outside);
  window.addEventListener("resize",close);window.addEventListener("scroll",close,true);
  return()=>{document.removeEventListener("pointerdown",outside);window.removeEventListener("resize",close);window.removeEventListener("scroll",close,true)};
 },[menu]);
 useEffect(()=>{
  if(dialog?.kind!=="pdf")return;
  let active=true;
  void readDepartmentResource(dialog.row).then(blob=>{if(active)setPdfBlob(blob)}).catch(()=>{if(active)setActionError("Couldn’t open this file. Refresh the folder and try again.")});
  return()=>{active=false};
 },[dialog]);

 function enterFolder(id:string|null){
  if(submitting.current)return;
  clearSelection();setCurrent(id);setSelected("");setMenu(null);setPage(0);setSearch("");setCategory("All");setStage("All");
  requestAnimationFrame(()=>grid.current?.focus());
 }
 function showMenu(trigger:HTMLElement,row?:DepartmentResource,point?:{x:number;y:number}){
  if(busy||batch||dialog)return;
  const box=trigger.getBoundingClientRect();
  const x=point?.x??box.left,y=point?.y??box.bottom+4;
  const itemCount=row?(row.extension==="pdf"?3:2)+(canManage(row)?(folders?2:1):0):3+(canCreate?1:0);
  setMenu({row,trigger,x:Math.max(6,Math.min(x,window.innerWidth-211)),y:Math.max(6,Math.min(y,window.innerHeight-itemCount*43-16))});
 }
 function context(event:MouseEvent<HTMLElement>,row?:DepartmentResource){
  if(!row&&event.target instanceof Element&&event.target.closest("[data-resource-tile]"))return;
  event.preventDefault();event.stopPropagation();
  const trigger=row?event.currentTarget.querySelector<HTMLButtonElement>(".resource-tile")??event.currentTarget:event.currentTarget;
  showMenu(trigger,row,{x:event.clientX,y:event.clientY});
 }
 function contextKey(event:KeyboardEvent<HTMLElement>,row?:DepartmentResource){
  if(event.target!==event.currentTarget)return;
  if(event.key==="ContextMenu"||(event.shiftKey&&event.key==="F10")){
   event.preventDefault();event.stopPropagation();showMenu(event.currentTarget,row);
  }
 }
 function startDialog(next:Dialog,trigger?:HTMLElement){
  actionTrigger.current=trigger??menu?.trigger??toolbar.current;
  setMenu(null);setActionError("");setPdfBlob(undefined);setDialog(next);
 }
 function restoreFocus(){
  const trigger=actionTrigger.current;actionTrigger.current=null;
  requestAnimationFrame(()=>{if(trigger?.isConnected)trigger.focus();else grid.current?.focus()});
 }
 function closeDialog(){
  setDialog(null);setActionError("");setPdfBlob(undefined);restoreFocus();
 }
 function queueBatch(input:File[],id:string|null){
  if(!loaded||busy||batch||dialog||!input.length)return;
  const destination=label(id),review=prepareDepartmentBatch(input,id,destination);
  if(incoming?.savedCopy&&input.length===1&&review.accepted[0]){
   Object.assign(review.accepted[0].details,{title:incoming.title.slice(0,120)||review.accepted[0].details.title,
    category:incoming.category??review.accepted[0].details.category,stage:incoming.stage??review.accepted[0].details.stage});
  }
  setError("");setNotice("");setActionError("");setMenu(null);setBatch({destination,id,...review});
 }
 function dragOver(e:DragEvent,id:string){
  if(!loaded||busy||batch||dialog)return;
  const internal=acceptsMove(e,id==="current"?null:id);
  if(!internal&&!isFileDrop(e))return;
  e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect=internal?"move":"copy";setDropTarget(id);
 }
 function dragLeave(e:DragEvent,id:string){
  if(!(e.relatedTarget instanceof Node&&e.currentTarget.contains(e.relatedTarget)))setDropTarget(value=>value===id?null:value);
 }
 function drop(e:DragEvent,id:string|null){
  if(acceptsMove(e,id)){
   e.preventDefault();e.stopPropagation();setDropTarget(null);
   const rows=dragged.current;dragged.current=[];
   if(id&&!busy&&!batch&&!dialog)showSelectionMove(rows,id,e.currentTarget as HTMLElement);
   return;
  }
  if(!isFileDrop(e))return;
  e.preventDefault();e.stopPropagation();setDropTarget(null);queueBatch(Array.from(e.dataTransfer.files),id);
 }
 async function shareBatch(){
  if(!batch?.accepted.length||!userId||submitting.current)return;
  submitting.current=true;setBusy("batch");
  const shared:DepartmentResource[]=[],failures:string[]=[];
  try{
   for(const [index,item] of batch.accepted.entries()){
    setProgress(`Uploading ${index+1} of ${batch.accepted.length}…`);
    try{shared.push(await shareDepartmentResource(userId,item.file,item.details))}
    catch(e){failures.push(item.file.name+": "+(e instanceof Error?e.message:"Could not confirm this upload."))}
   }
   const ids=new Set(shared.map(row=>row.id));
   setFiles(old=>[...shared,...old.filter(row=>!ids.has(row.id))]);
   submitting.current=false;enterFolder(batch.id);setIncoming(undefined);setBatch(null);
   setNotice(`${shared.length} of ${batch.accepted.length} files shared with the department.`);
   if(failures.length)setError(failures.join(" ")+" Refresh the folder before selecting any failed files again.");
  }finally{submitting.current=false;setBusy("");setProgress("")}
 }
 async function download(row:DepartmentResource,blob?:Blob){
  if(submitting.current)return;
  submitting.current=true;setMenu(null);setBusy("download");setError("");setActionError("");
  try{await downloadDepartmentResource(row,blob)}
  catch(e){(dialog?setActionError:setError)(e instanceof Error?e.message:"Could not download this file.")}
  finally{submitting.current=false;setBusy("")}
 }
 function openFile(row:DepartmentResource,trigger?:HTMLElement){
  if(busy||batch||dialog)return;
  setSelected(row.id);
  if(row.extension==="pdf")startDialog({kind:"pdf",row},trigger);
  else void download(row);
 }
 async function submitAction(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(!dialog||submitting.current)return;
  const values=new FormData(event.currentTarget);
  submitting.current=true;setBusy(dialog.kind);setActionError("");setError("");setNotice("");
  try{
   if(dialog.kind==="create"&&canCreate){
    const result=await createDepartmentResourceFolder(String(values.get("folderName")??""),current);
    setFolders(old=>[...(old??[]),result]);setNotice("Department folder created.");
   }else if(dialog.kind==="move"&&canManage(dialog.row)){
    const id=String(values.get("destination")??"")||null;
    if(id===dialog.row.folder_id){closeDialog();return}
    if(id&&!dirs.some(f=>f.id===id))throw new Error("Select an existing folder.");
    const folderId=await moveDepartmentResource(dialog.row,id);
    setFiles(old=>old.map(row=>row.id===dialog.row.id?{...row,folder_id:folderId}:row));
    setNotice("File moved to "+label(folderId)+".");
   }else if(dialog.kind==="bulkMove"&&dialog.rows.every(canMove)){
    const value=values.get("destination");
    if(value==="")throw new Error("Select a destination folder.");
    const destination=value==="root"?null:String(value);
    if(destination===current||destination&&!dirs.some(f=>f.id===destination))throw new Error("Select a different folder.");
    const moved=await moveDepartmentResources(dialog.rows,destination);
    const ids=new Set(moved);
    setFiles(old=>old.map(row=>ids.has(row.id)?{...row,folder_id:destination}:row));
    clearSelection();
    if(ids.size===dialog.rows.length)setNotice(`${ids.size} ${ids.size===1?"file":"files"} moved to ${label(destination)}.`);
    else setError(`${ids.size} of ${dialog.rows.length} files moved. The others may have already moved or you may no longer have permission. Refresh the page before retrying.`);
   }else if(dialog.kind==="delete"&&canManage(dialog.row)){
    const cleaned=await removeDepartmentResource(dialog.row);
    setFiles(old=>old.filter(row=>row.id!==dialog.row.id));
    setNotice(cleaned?"Resource removed from the department library.":"Resource unshared. File cleanup could not be confirmed.");
   }
   closeDialog();
  }catch(e){setActionError(e instanceof Error?e.message:"The action did not complete.")}
  finally{submitting.current=false;setBusy("")}
 }
 return <div className="resource-explorer panel" onDragOver={e=>{if(isFileDrop(e))e.preventDefault()}} onDrop={e=>{if(isFileDrop(e))e.preventDefault()}}>
  <header className="resource-explorer-header">
   <button type="button" className="secondary small" disabled={!!busy} onClick={onBack}>← {backLabel}</button>
   <h1>{rootName}</h1>
  </header>
  {loaded&&<div className="resource-explorer-toolbar">
   {folder?<nav aria-label="Department resource folder">
    <button type="button" className="secondary small" onClick={()=>enterFolder(parent?.id??null)}>← {parent?.name??rootName}</button>
    <h2>{folder.name}</h2>
   </nav>:<h2>Shared resources</h2>}
   <div className="resource-explorer-tools">
    <input aria-label="Find a shared file" type="search" placeholder="Find a file…" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}}/>
    {pageRows.some(canMove)&&<button type="button" className="secondary small resource-select-toggle" aria-pressed={selectMode} disabled={!!busy}
     onClick={()=>{if(selectMode)clearSelection();else{setSelected("");anchor.current="";setSelectMode(true)}}}>Select</button>}
    <button ref={toolbar} type="button" className={`secondary small resource-ellipsis${filters?" resource-filter-active":""}`} aria-label={filters?"Folder options, filters active":"Folder options"} aria-expanded={!!menu&&!menu.row} title={filters?"Folder options (filters active)":"Folder options"} disabled={!!busy} onClick={e=>menu&&!menu.row?setMenu(null):showMenu(e.currentTarget)}>⋯</button>
   </div>
  </div>}
  {error&&<p className="resource-explorer-message" role="alert">{error} {!loaded&&<button className="secondary small" type="button" onClick={()=>setRetry(n=>n+1)}>Retry loading</button>}</p>}
  {notice&&<p className="resource-explorer-message" role="status">{notice}</p>}
  {!loaded&&!error&&<p className="resource-explorer-message" role="status">Loading shared resources…</p>}
  {loaded&&folders===null&&<p className="resource-explorer-message hint" role="status">Department folders are temporarily unavailable. You can still use the main folder. <button className="secondary small" type="button" onClick={()=>setRetry(n=>n+1)}>Retry folders</button></p>}
  {loaded&&incoming?.savedCopy&&!incoming.source&&<p className="resource-explorer-message hint">Your original stays private. Export “{incoming.title}” as a PDF, then drop that copy here.</p>}
  <input hidden ref={picker} aria-label="Choose files to upload" type="file" multiple accept=".pdf,.docx,.pptx" disabled={!!busy||!!batch}
   onChange={e=>{const picked=Array.from(e.currentTarget.files??[]);e.currentTarget.value="";queueBatch(picked,current)}}/>
  {(selectMode||selectedRows.length>0)&&<div className="resource-explorer-selection">
   <span aria-live="polite">{selectedRows.length?selectedRows.length+" selected":"Select files to move"}</span>
   <button type="button" className="secondary small" disabled={!!busy||!selectedRows.length} onClick={e=>showSelectionMove(selectedRows,undefined,e.currentTarget)}>Move selected…</button>
   <button type="button" className="secondary small" disabled={!!busy} onClick={clearSelection}>Clear selection</button>
  </div>}
  {loaded&&<section ref={grid} aria-label="Folder contents" tabIndex={0} className={`resource-explorer-area${dropTarget==="current"?" resource-explorer-drop":""}`}
   onContextMenu={e=>context(e)} onKeyDown={e=>{if(e.key==="Escape"&&!menu)clearSelection();contextKey(e)}} onDragOver={e=>dragOver(e,"current")} onDragLeave={e=>dragLeave(e,"current")} onDrop={e=>drop(e,current)}>
   <ul className="resource-explorer-grid">
    {childFolders.map(dir=><li key={dir.id} data-resource-tile>
     <button className={`resource-tile${dropTarget===dir.id?" resource-explorer-drop":""}`} type="button" title={dir.name} disabled={!!busy}
      onClick={()=>enterFolder(dir.id)} onDragOver={e=>dragOver(e,dir.id)} onDragLeave={e=>dragLeave(e,dir.id)} onDrop={e=>drop(e,dir.id)}>
      <TileIcon/><span>{dir.name}</span>
     </button>
    </li>)}
    {snapshotRows.map(row=><li key={row.id} data-resource-tile>
     <button type="button" className="resource-tile" title={row.title+" — shared worksheet copy"} disabled={!!busy} aria-label={row.title+" (shared copy)"} onClick={()=>openSnapshotReview(row)}>
      <TileIcon extension={row.kind}/><span>{row.title}</span><small>Shared copy</small>
     </button>
    </li>)}
    {pageRows.map(row=><li key={row.id} data-resource-tile
     onContextMenu={e=>context(e,row)}>
     <button type="button" className={`resource-tile${selected===row.id||selection.has(row.id)?" resource-tile-selected":""}`} aria-label={row.title+" ("+row.extension.toUpperCase()+")"}
      title={row.title} disabled={!!busy}
      aria-pressed={canMove(row)?selection.has(row.id)||selected===row.id:undefined}
      draggable={canMove(row)&&!busy} onDragStart={e=>startMoveDrag(e,row)} onDragEnd={()=>{dragged.current=[];setDropTarget(null)}}
      onClick={e=>selectFile(e,row)}
      onDoubleClick={e=>{if(!selectMode&&!selection.size&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey)openFile(row,e.currentTarget)}} onKeyDown={e=>contextKey(e,row)}>
      <TileIcon extension={row.extension}/><span>{row.title}</span>
     </button>
     <button type="button" className="secondary small resource-ellipsis resource-tile-more" aria-label={"Options for "+row.title} title={"Options for "+row.title}
      aria-expanded={menu?.row?.id===row.id} disabled={!!busy} onClick={e=>menu?.row?.id===row.id?setMenu(null):showMenu(e.currentTarget,row)}>⋯</button>
    </li>)}
   </ul>
   {!snapshotRows.length&&!results.length&&(folderFiles.length>0||childFolders.length===0)&&<p className="resource-empty">{folderFiles.length?"No files match this search or filter.":folder?"Nothing shared in this folder yet.":"Nothing shared yet."}</p>}
   <div className="resource-explorer-drop-hint">Drop files here or onto a folder</div>
  </section>}
  {results.length>pageSize&&<div className="resource-explorer-pagination">
   <button type="button" className="secondary small" disabled={pageIndex===0} onClick={()=>setPage(pageIndex-1)}>Previous</button>
   <span>Showing {pageIndex*pageSize+1}–{Math.min(results.length,(pageIndex+1)*pageSize)} of {results.length}</span>
   <button type="button" className="secondary small" disabled={(pageIndex+1)*pageSize>=results.length} onClick={()=>setPage(pageIndex+1)}>Next</button>
  </div>}
  {menu&&<div ref={menuRef} className="resource-action-menu" role="group" aria-label={menu.row?"File actions":"Folder actions"} style={{left:menu.x,top:menu.y}}
   onKeyDown={event=>{
    if(event.key==="Escape"){event.preventDefault();setMenu(null);menu.trigger.focus()}
    if(event.key==="ArrowDown"||event.key==="ArrowUp"){
     const buttons=Array.from(event.currentTarget.querySelectorAll("button"));
     const active=buttons.indexOf(document.activeElement as HTMLButtonElement);
     event.preventDefault();buttons[(active+(event.key==="ArrowDown"?1:buttons.length-1))%buttons.length]?.focus();
    }
   }}
   onBlur={e=>{if(e.relatedTarget instanceof Node&&!e.currentTarget.contains(e.relatedTarget)&&e.relatedTarget!==menu.trigger)setMenu(null)}}>
   {menu.row?<>
    {menu.row.extension==="pdf"&&<button type="button" onClick={()=>openFile(menu.row!)}>Open PDF</button>}
    <button type="button" onClick={()=>void download(menu.row!)}>Download</button>
    {canMove(menu.row)&&<button type="button" onClick={()=>selection.has(menu.row!.id)&&selectedRows.length>1?moveTo(menu.row!):startDialog({kind:"move",row:menu.row!})}>{selection.has(menu.row.id)&&selectedRows.length>1?"Move selected…":"Move to folder…"}</button>}
    <button type="button" onClick={()=>startDialog({kind:"details",row:menu.row!})}>File details</button>
    {canManage(menu.row)&&<button type="button" className="resource-delete" onClick={()=>startDialog({kind:"delete",row:menu.row!})}>Delete…</button>}
   </>:<>
    {canCreate&&<button type="button" onClick={()=>startDialog({kind:"create"})}>New folder…</button>}
    <button type="button" onClick={()=>{setMenu(null);picker.current?.click()}}>Choose files to upload…</button>
    <button type="button" onClick={()=>startDialog({kind:"filters"})}>{filters?"Edit filters…":"Filters…"}</button>
   </>}
  </div>}
  {loaded&&incoming?.source&&<ResourceDialog title="Share saved resource" busy={!!busy} onDismiss={()=>{setIncoming(undefined);setSnapshotError("");setSnapshotConfirmed(false)}}>
    <p>Your original stays private. Share a question-reference copy of “{incoming.title}” ({incoming.source.count} question records). Colleagues can copy it to their own account, edit and print there. Manual numbering adjustments and private shadow provenance are not included, so the builder may ask a colleague to review numbering again. For a frozen final layout, use the existing PDF upload option instead. Withdrawn questions stay unavailable.</p>
    {snapshots===null?<p role="alert">Direct sharing is unavailable at the moment. Your original has not changed. Close this dialog to use the existing file upload option.</p>:<>
     <label>Destination<select value={snapshotDestination} onChange={e=>setSnapshotDestination(e.target.value)} disabled={!!busy}>{snapshotDestinationOptions()}</select></label>
     <label><input type="checkbox" checked={snapshotConfirmed} onChange={e=>setSnapshotConfirmed(e.target.checked)} disabled={!!busy}/> I have permission to share this copy with approved staff, and its title and contents contain no pupil names, marks or other personal information.</label>
     <button className="primary" type="button" disabled={!snapshotConfirmed||!!busy} onClick={()=>void performSnapshot(async()=>{
      const dest=snapshotDestination||null;
      const copy=await publishDepartmentSnapshot(incoming.source!,dest,snapshotConfirmed);
      setSnapshots(old=>[copy,...(old??[])].filter((row,i,all)=>all.findIndex(x=>x.id===row.id)===i));
      setIncoming(undefined);setSnapshotConfirmed(false);setCurrent(dest);setPage(0);setSearch("");setCategory("All");setStage("All");setNotice("Shared a copy with approved staff. Your original is unchanged.");
     })}>Share saved copy</button>
    </>}
    {snapshotError&&<p role="alert">{snapshotError}</p>}
   </ResourceDialog>}
   {snapshotReview&&<ResourceDialog title={snapshotReview.title} busy={!!busy} onDismiss={()=>{setSnapshotReview(null);setSnapshotError("")}}>
    <p>{snapshotReview.kind==="ks3"?"KS3 worksheet":"KS4 assessment"} · {snapshotReview.question_ids.length} question records</p>
    <p>Copy this into your personal resources to preview, edit or print it. The shared copy and the original remain untouched. The current question access and numbering checks still apply.</p>
    {onOpenSnapshot&&<button className="primary" type="button" disabled={!!busy} onClick={()=>void performSnapshot(async()=>{const copy=await copySnapshotToAccount(snapshotReview);setSnapshotReview(null);onOpenSnapshot(copy)})}>Copy to my account and open</button>}
    {(snapshotReview.owner_id===userId||isOwner)&&<>
     <label>Move shared copy<select value={snapshotDestination} onChange={e=>setSnapshotDestination(e.target.value)} disabled={!!busy}>{snapshotDestinationOptions()}</select></label>
     <button className="secondary" type="button" disabled={!!busy||(snapshotDestination||null)===snapshotReview.folder_id} onClick={()=>void performSnapshot(async()=>{const dest=snapshotDestination||null;await moveDepartmentSnapshot(snapshotReview,dest);setSnapshots(old=>(old??[]).map(row=>row.id===snapshotReview.id?{...row,folder_id:dest}:row));setSnapshotReview(null);setNotice("Shared copy moved.")})}>Move shared copy</button>
     <button className="secondary resource-delete" type="button" disabled={!!busy} onClick={()=>{if(window.confirm("Remove this shared copy? Personal worksheets and the original will not be deleted."))void performSnapshot(async()=>{await deleteDepartmentSnapshot(snapshotReview);setSnapshots(old=>(old??[]).filter(row=>row.id!==snapshotReview.id));setSnapshotReview(null);setNotice("Shared copy removed.")})}}>Remove shared copy…</button>
    </>}
    {snapshotError&&<p role="alert">{snapshotError}</p>}
   </ResourceDialog>}
  {batch&&loaded&&<ResourceDialog title={"Upload to "+batch.destination} onDismiss={()=>{setBatch(null);restoreFocus()}} busy={!!busy}>
   <section aria-label="Review files to share" className="resource-batch-review">
    <ul>{batch.accepted.map(({file},i)=><li key={i}>{file.name}</li>)}</ul>
    {batch.rejected.length>0&&<div role="alert"><strong>Not included</strong><ul>{batch.rejected.map((message,i)=><li key={i}>{message}</li>)}</ul></div>}
    {batch.accepted.length>0&&<p>By uploading, you confirm you have permission to share these copies with approved staff and they contain no pupil names, marks or other personal information.</p>}
    {progress&&<p role="status">{progress} Keep this page open.</p>}
    <div className="teacher-hub-actions"><button className="secondary" type="button" disabled={!!busy} onClick={()=>{setBatch(null);restoreFocus()}}>Cancel batch</button>
     {batch.accepted.length>0&&<button className="primary" type="button" disabled={!!busy} onClick={()=>void shareBatch()}>Upload {batch.accepted.length} {batch.accepted.length===1?"file":"files"}</button>}
    </div>
   </section>
  </ResourceDialog>}
  {dialog&&<ResourceDialog key={dialog.kind} title={dialog.kind==="create"?"New folder":dialog.kind==="filters"?"Filter files":dialog.kind==="move"?"Move to folder":dialog.kind==="bulkMove"?"Move selected files":dialog.kind==="delete"?"Delete file":dialog.row.title} onDismiss={closeDialog} busy={!!busy} wide={dialog.kind==="pdf"}
   action={dialog.kind==="pdf"?<button type="button" className="secondary small" aria-label="Download PDF" title="Download PDF" disabled={!!busy} onClick={()=>void download(dialog.row,pdfBlob)}><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/></svg></button>:undefined}>
   {actionError&&<p role="alert">{actionError}</p>}
   {dialog.kind==="create"&&<form aria-label="Create a department folder" className="resource-action-form" onSubmit={submitAction}>
    <label>Folder name<input name="folderName" required maxLength={120} disabled={!!busy}/></label>
    <button type="submit" className="primary small" disabled={!!busy}>Create folder</button>
   </form>}
   {dialog.kind==="move"&&<form aria-label="Move file" className="resource-action-form" onSubmit={submitAction}>
    <p>{dialog.row.title}</p>
    <label>Destination<select name="destination" defaultValue={dialog.row.folder_id??""} disabled={!!busy}>
     <option value="">{rootName} (main folder)</option>{dirs.filter(dir=>!dir.parent_id).map(dir=><optgroup key={dir.id} label={dir.name}>
      <option value={dir.id}>{dir.name}</option>{dirs.filter(child=>child.parent_id===dir.id).map(child=><option key={child.id} value={child.id}>{dir.name} / {child.name}</option>)}
     </optgroup>)}
    </select></label>
    <button type="submit" className="primary small" disabled={!!busy}>Move file</button>
   </form>}
   {dialog.kind==="bulkMove"&&<form aria-label="Move selected files" className="resource-action-form" onSubmit={submitAction}>
    <p>{dialog.rows.length} {dialog.rows.length===1?"file":"files"} selected. Moving files does not change who can access them.</p>
    <label>Destination<select name="destination" defaultValue={dialog.destination??""} required disabled={!!busy}>
     <option value="" disabled>Choose a folder</option>
     {current!==null&&<option value="root">{rootName} (main folder)</option>}
     {dirs.filter(dir=>!dir.parent_id).map(dir=><optgroup key={dir.id} label={dir.name}>
      {dir.id!==current&&<option value={dir.id}>{dir.name}</option>}
      {dirs.filter(child=>child.parent_id===dir.id&&child.id!==current).map(child=><option key={child.id} value={child.id}>{dir.name} / {child.name}</option>)}
     </optgroup>)}
    </select></label>
    <button type="submit" className="primary small" disabled={!!busy}>Move {dialog.rows.length} {dialog.rows.length===1?"file":"files"}</button>
   </form>}
   {dialog.kind==="delete"&&<form className="resource-action-form" onSubmit={submitAction}>
    <p>Remove “{dialog.row.title}” from Department Resources? It will no longer be available to staff here.</p>
    <div className="teacher-hub-actions"><button className="secondary small" type="button" disabled={!!busy} onClick={closeDialog}>Keep file</button><button className="primary small" type="submit" disabled={!!busy}>Confirm deletion</button></div>
   </form>}
   {dialog.kind==="filters"&&<div className="resource-action-form">
    <label>Resource type<select value={category} onChange={e=>{setCategory(e.target.value);setPage(0)}}><option value="All">All types</option>{resourceCategories.map(value=><option key={value}>{value}</option>)}</select></label>
    <label>Course or stage<select value={stage} onChange={e=>{setStage(e.target.value);setPage(0)}}><option value="All">All courses</option>{resourceStages.map(value=><option key={value}>{value}</option>)}</select></label>
    <div className="teacher-hub-actions"><button type="button" className="secondary small" onClick={()=>{setCategory("All");setStage("All");setPage(0)}}>Clear filters</button><button type="button" className="primary small" onClick={closeDialog}>Done</button></div>
   </div>}
   {dialog.kind==="details"&&<>
    <p>{dialog.row.category} · {dialog.row.stage} · {dialog.row.extension.toUpperCase()} · {dialog.row.created_at?dateFormat.format(new Date(dialog.row.created_at)):"Date not available"}</p>
    <p>{dialog.row.owner_id===userId?"Shared by you":"Shared with the department"}</p>
    {dialog.row.description&&<p>{dialog.row.description}</p>}
   </>}
   {dialog.kind==="pdf"&&(pdfBlob?<Suspense fallback={<p role="status">Loading PDF viewer…</p>}><PdfPreview blob={pdfBlob}/></Suspense>:!actionError&&<p role="status">Opening file…</p>)}
  </ResourceDialog>}
  <footer className="resource-explorer-footer"><span>Shared with approved department staff</span><span>PDF, Word or PowerPoint · Up to {departmentBatchMaxFiles} files, 20 MB each</span></footer>
 </div>;
}
