import {useEffect,useId,useMemo,useRef,useState,type DragEvent,type FormEvent,type KeyboardEvent,type MouseEvent,type ReactNode} from "react";
import {shareDraftForFile,type ShareDraft} from "./ResourceFolderCards";
import "./departmentResourceExplorer.css";
import "./personalResourceExplorer.css";

type Folder={key:string;title:string;count:number;manage?:boolean};
type FileItem={id:string;title:string;folder:string;details:string[];open:()=>void;rename:()=>void;remove:()=>void};
type Menu={target:HTMLElement;file?:FileItem;folder?:Folder;x:number;y:number};
type Pending={kind:"create"}|{kind:"detail"|"move";file:FileItem};
type Props={
 title:string;label:"worksheets"|"assessments";folders:Folder[];active:string;onSelect:(key:string)=>void;
 entries:FileItem[];busy:boolean;empty:string;status?:ReactNode;
 onCreate:(name:string)=>void;onRenameFolder:(key:string)=>void;onRemoveFolder:(key:string)=>void;onRefresh:()=>void;
 onOpenDepartment:()=>void;onShare:(draft:ShareDraft)=>void;onShareSaved:(id:string)=>void;onMove:(id:string,key:string)=>void;
};
const privateDrag="application/x-mqb-saved-resource";
function Icon({kind}:{kind:"folder"|"shared"|"file"}){
 if(kind==="file")return <svg className="resource-tile-icon personal-document-icon" aria-hidden="true" viewBox="0 0 48 48" width="42" height="42" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M14 3h16l9 9v31H14a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" fill="#f1f7fc"/><path d="M30 3v10h9M17 22h16m-16 6h16m-16 6h10" strokeLinecap="round"/></svg>;
 return <svg className="resource-tile-icon" aria-hidden="true" viewBox="0 0 48 48" width="42" height="42">
  <path d="M5 12a3 3 0 0 1 3-3h12l4 5h16a3 3 0 0 1 3 3v21a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill={kind==="shared"?"#eedce9":"#f8d486"} stroke={kind==="shared"?"#85436c":"#996016"} strokeWidth="1.5"/>
  <path d="M5 20h38" stroke={kind==="shared"?"#85436c":"#996016"} strokeWidth="1.5"/>
 </svg>;
}

export default function PersonalResourceExplorer({title,label,folders,active,onSelect,entries,busy,empty,status,onCreate,onRenameFolder,onRemoveFolder,onRefresh,onOpenDepartment,onShare,onShareSaved,onMove}:Props){
 const [query,setQuery]=useState(""),[selected,setSelected]=useState(""),[menu,setMenu]=useState<Menu|null>(null),[pending,setPending]=useState<Pending|null>(null);
 const [over,setOver]=useState("");
 const drag=useRef<string|null>(null),menuRef=useRef<HTMLDivElement>(null),dialog=useRef<HTMLDialogElement>(null),area=useRef<HTMLElement>(null),restore=useRef<HTMLElement|null>(null);
 const id=useId();
 const current=folders.find(folder=>folder.key===active);
 const root=active==="Unfiled";
 const sorted=useMemo(()=>[...entries].sort((a,b)=>a.title.localeCompare(b.title,"en-GB",{numeric:true})),[entries]);
 const visible=sorted.filter(item=>(active==="All"||active===item.folder)&&item.title.toLowerCase().includes(query.trim().toLowerCase()));
 const privateFolders=folders.filter(x=>x.key!=="Unfiled").sort((a,b)=>a.title.localeCompare(b.title,"en-GB",{numeric:true}));
 useEffect(()=>{
  if(!menu)return;
  const popup=menuRef.current;
  popup?.querySelector("button")?.focus();
  const onOutside=(event:PointerEvent)=>{
   if(event.target instanceof Node&&!popup?.contains(event.target)&&!menu.target.contains(event.target))setMenu(null);
  };
  const close=()=>setMenu(null);
  document.addEventListener("pointerdown",onOutside);window.addEventListener("resize",close);window.addEventListener("scroll",close,true);
  return()=>{document.removeEventListener("pointerdown",onOutside);window.removeEventListener("resize",close);window.removeEventListener("scroll",close,true)};
 },[menu]);
 useEffect(()=>{
  const element=dialog.current;
  if(!pending||!element)return;
  element.showModal();
  return()=>{if(element.open)element.close()};
 },[pending]);
 function enter(key:string){
  if(busy)return;
  setMenu(null);setQuery("");setSelected("");onSelect(key);
  requestAnimationFrame(()=>area.current?.focus());
 }
 function showOptions(target:HTMLElement,entry?:FileItem,folder?:Folder,point?:{x:number;y:number}){
  if(busy||pending)return;
  const box=target.getBoundingClientRect();
  const count=entry?6:folder?3:(current?.manage?5:3);
  setMenu({target,file:entry,folder,x:Math.max(6,Math.min(point?.x??box.left,innerWidth-207)),y:Math.max(6,Math.min(point?.y??box.bottom+4,innerHeight-count*42-12))});
 }
 function context(e:MouseEvent<HTMLElement>,entry?:FileItem,folder?:Folder){
  if(!entry&&!folder&&e.target instanceof Element&&e.target.closest("[data-resource-tile]"))return;
  e.preventDefault();e.stopPropagation();showOptions(e.currentTarget,entry,folder,{x:e.clientX,y:e.clientY});
 }
 function keys(e:KeyboardEvent<HTMLElement>,entry?:FileItem,folder?:Folder){
  if(e.target===e.currentTarget&&(e.key==="ContextMenu"||(e.shiftKey&&e.key==="F10"))){
   e.preventDefault();e.stopPropagation();showOptions(e.currentTarget,entry,folder);
  }
 }
 const activate=(task:()=>void,focusBack=true)=>{
  const trigger=menu?.target;
  setMenu(null);task();
  if(focusBack)requestAnimationFrame(()=>{if(trigger?.isConnected)trigger.focus();else area.current?.focus()});
 };
 const showDialog=(next:Pending)=>{restore.current=menu?.target??null;setMenu(null);setPending(next)};
 const finishDialog=()=>{
  setPending(null);
  requestAnimationFrame(()=>{if(restore.current?.isConnected)restore.current.focus();else area.current?.focus();restore.current=null});
 };
 function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(!pending||busy)return;
  const values=new FormData(event.currentTarget);
  if(pending.kind==="create"){
   const name=String(values.get("name")??"").trim();
   if(!name)return;onCreate(name);setQuery("");
  }else if(pending.kind==="move"){
   const key=String(values.get("folder")??"");
   if(!folders.some(folder=>folder.key===key))return;
   if(key!==pending.file.folder)onMove(pending.file.id,key);
  }
  finishDialog();
 }
 const externalFiles=(e:DragEvent)=>Array.from(e.dataTransfer.types).includes("Files");
 const personalDrop=(e:DragEvent)=>!!drag.current&&Array.from(e.dataTransfer.types).includes(privateDrag);
 function dropHandlers(key:string,allow:(event:DragEvent)=>boolean,drop:(event:DragEvent)=>void){
  return {
   onDragOver:(event:DragEvent<HTMLButtonElement>)=>{
    if((busy&&key!=="shared")||!allow(event))return;
    event.preventDefault();event.stopPropagation();
    event.dataTransfer.dropEffect=key==="shared"?"copy":"move";setOver(key);
   },
   onDragLeave:(event:DragEvent<HTMLButtonElement>)=>{
    if(!(event.relatedTarget instanceof Node&&event.currentTarget.contains(event.relatedTarget)))setOver(prev=>prev===key?"":prev);
   },
   onDrop:(event:DragEvent<HTMLButtonElement>)=>{
    setOver("");if((busy&&key!=="shared")||!allow(event))return;
    event.preventDefault();event.stopPropagation();drop(event);
   },
  };
 }
 function dragId(e:DragEvent){
  const raw=e.dataTransfer.getData(privateDrag);
  return raw&&raw===drag.current?raw:null;
 }
 function toShared(e:DragEvent){
  if(externalFiles(e)){
   const files=Array.from(e.dataTransfer.files);
   if(files.length===1)onShare(shareDraftForFile(files[0]));
   else if(files.length>1)onShare({title:"",files});
  }else{
   const fileId=dragId(e);if(fileId)onShareSaved(fileId);
  }
 }
 return <div className="resource-explorer personal-resource-explorer panel">
  <header className="resource-explorer-header"><h1>{title}</h1></header>
  <div className="resource-explorer-toolbar">
   {root?<h2>Personal resources</h2>:<nav aria-label="Personal resource folder">
    <button type="button" className={`secondary small${over==="unfiled"?" resource-explorer-drop":""}`} onClick={()=>enter("Unfiled")}
     {...dropHandlers("unfiled",personalDrop,e=>{const fileId=dragId(e);if(fileId)onMove(fileId,"Unfiled")})}>← Personal resources</button>
    <h2>{active==="All"?"All "+label:current?.title??"Personal resources"}</h2>
   </nav>}
   <div className="resource-explorer-tools">
    <input type="search" value={query} aria-label={"Find saved "+label} placeholder={label==="assessments"?"Find an assessment…":"Find a worksheet…"} onChange={e=>setQuery(e.target.value)}/>
    <button type="button" className="secondary small resource-ellipsis" title="Folder options" aria-label="Personal folder options" aria-expanded={!!menu&&!menu.file&&!menu.folder} disabled={busy}
     onClick={e=>menu&&!menu.file&&!menu.folder?setMenu(null):showOptions(e.currentTarget)}>⋯</button>
   </div>
  </div>
  {status&&<div className="resource-explorer-message personal-resource-status">{status}</div>}
  <section ref={area} tabIndex={0} className="resource-explorer-area" aria-label="Personal folder contents" onContextMenu={context} onKeyDown={keys}
   onDragOver={e=>{if(externalFiles(e))e.preventDefault()}} onDrop={e=>{if(externalFiles(e))e.preventDefault()}}>
   <ul className="resource-explorer-grid">
    <li data-resource-tile><button type="button" className={`resource-tile personal-shared-tile${over==="shared"?" resource-explorer-drop":""}`}
     aria-label="Department Resources Shared with the department" title="Department Resources (shared)" onClick={onOpenDepartment}
     {...dropHandlers("shared",e=>externalFiles(e)||personalDrop(e),toShared)}>
     <Icon kind="shared"/><span>Department Resources</span><small>Shared</small>
    </button></li>
    {root&&privateFolders.map(folder=><li key={folder.key} data-resource-tile>
     <button type="button" className={`resource-tile${over===folder.key?" resource-explorer-drop":""}`} disabled={busy}
      aria-label={folder.title+" ("+folder.count+" "+(folder.count===1?"item":"items")+")"} title={folder.title}
      onClick={()=>enter(folder.key)} onContextMenu={e=>context(e,undefined,folder)} onKeyDown={e=>keys(e,undefined,folder)}
      {...dropHandlers(folder.key,personalDrop,e=>{const fileId=dragId(e);if(fileId)onMove(fileId,folder.key)})}>
      <Icon kind="folder"/><span>{folder.title}</span>
     </button>
     {folder.manage&&<button type="button" className="secondary small resource-ellipsis resource-tile-more" aria-label={"Folder options for "+folder.title}
      aria-expanded={menu?.folder?.key===folder.key} title={"Folder options for "+folder.title} onClick={e=>showOptions(e.currentTarget,undefined,folder)} disabled={busy}>⋯</button>}
    </li>)}
    {visible.map(entry=><li key={entry.id} data-resource-tile>
     <button type="button" className={`resource-tile personal-file-open${selected===entry.id?" resource-tile-selected":""}`} disabled={busy} title={entry.title}
      aria-label={entry.title} draggable={!busy}
      onClick={e=>{setSelected(entry.id);setMenu(null);if(e.detail===0||("pointerType" in e.nativeEvent&&e.nativeEvent.pointerType==="touch")||window.matchMedia("(pointer: coarse)").matches)entry.open()}}
      onDoubleClick={entry.open} onContextMenu={e=>context(e,entry)} onKeyDown={e=>keys(e,entry)}
      onDragStart={e=>{drag.current=entry.id;e.dataTransfer.effectAllowed="copyMove";e.dataTransfer.setData(privateDrag,entry.id)}} onDragEnd={()=>{drag.current=null;setOver("")}}>
      <Icon kind="file"/><span>{entry.title}</span>
     </button>
     <button type="button" className="secondary small resource-ellipsis resource-tile-more" aria-label={"Options for "+entry.title} title={"Options for "+entry.title}
      disabled={busy} aria-expanded={menu?.file?.id===entry.id} onClick={e=>menu?.file?.id===entry.id?setMenu(null):showOptions(e.currentTarget,entry)}>⋯</button>
    </li>)}
   </ul>
   {!busy&&visible.length===0&&(query||!root||!privateFolders.length)&&<p className="resource-empty">{query?"No matching "+label+".":empty}</p>}
   {busy&&visible.length===0&&<p className="resource-empty" role="status">Loading saved {label}…</p>}
  </section>
  <footer className="resource-explorer-footer"><span>Personal work stays private unless you explicitly share a copy.</span><span>{visible.length} {visible.length===1?label.slice(0,-1):label}</span></footer>
  {menu&&<div className="resource-action-menu" ref={menuRef} role="group" style={{left:menu.x,top:menu.y}} aria-label={menu.file?"Personal file actions":"Personal folder actions"}
   onBlur={e=>{if(e.relatedTarget instanceof Node&&!e.currentTarget.contains(e.relatedTarget)&&e.relatedTarget!==menu.target)setMenu(null)}}
   onKeyDown={e=>{
    if(e.key==="Escape"){e.preventDefault();setMenu(null);menu.target.focus()}
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){
     const buttons=Array.from(e.currentTarget.querySelectorAll("button")),idx=buttons.indexOf(document.activeElement as HTMLButtonElement);
     e.preventDefault();buttons[(idx+(e.key==="ArrowDown"?1:buttons.length-1))%buttons.length]?.focus();
    }
   }}>
   {menu.file?<>
    <button type="button" onClick={()=>activate(menu.file!.open,false)}>Open / Edit</button>
    <button type="button" onClick={()=>showDialog({kind:"move",file:menu.file!})}>Move to folder…</button>
    <button type="button" onClick={()=>activate(menu.file!.rename)}>Rename…</button>
    <button type="button" onClick={()=>showDialog({kind:"detail",file:menu.file!})}>File details</button>
    <button type="button" onClick={()=>activate(()=>onShareSaved(menu.file!.id),false)}>Share a copy…</button>
    <button type="button" className="resource-delete" onClick={()=>activate(menu.file!.remove)}>Delete…</button>
   </>:menu.folder?<>
    <button type="button" onClick={()=>enter(menu.folder!.key)}>Open folder</button>
    {menu.folder.manage&&<>
     <button type="button" onClick={()=>activate(()=>onRenameFolder(menu.folder!.key))}>Rename folder…</button>
     <button type="button" className="resource-delete" onClick={()=>activate(()=>onRemoveFolder(menu.folder!.key))}>Delete folder…</button>
    </>}
   </>:<>
    <button type="button" onClick={()=>showDialog({kind:"create"})}>New folder…</button>
    <button type="button" onClick={()=>enter(active==="All"?"Unfiled":"All")}>{active==="All"?"Show personal folders":"Show all "+label}</button>
    {current?.manage&&<>
     <button type="button" onClick={()=>activate(()=>onRenameFolder(current.key))}>Rename folder…</button>
     <button type="button" className="resource-delete" onClick={()=>activate(()=>onRemoveFolder(current.key))}>Delete folder…</button>
    </>}
    <button type="button" onClick={()=>activate(onRefresh)}>Refresh</button>
   </>}
  </div>}
  {pending&&<dialog ref={dialog} aria-labelledby={id} className="resource-dialog" onCancel={e=>{e.preventDefault();finishDialog()}}>
   <header><h2 id={id}>{pending.kind==="create"?"New folder":pending.kind==="move"?"Move to folder":pending.file.title}</h2><div><button className="secondary small" type="button" aria-label="Close" onClick={finishDialog}>×</button></div></header>
   <div className="resource-dialog-body">
    {pending.kind==="create"?<form className="resource-action-form" onSubmit={submit}>
     <label>Folder name<input name="name" maxLength={100} required/></label><button type="submit" className="primary small" disabled={busy}>Create folder</button>
    </form>:pending.kind==="move"?<form className="resource-action-form" onSubmit={submit}>
     <p>{pending.file.title}</p><label>Destination<select name="folder" defaultValue={pending.file.folder}>
      <option value="Unfiled">Unfiled (main folder)</option>{privateFolders.map(folder=><option key={folder.key} value={folder.key}>{folder.title}</option>)}
     </select></label><button type="submit" className="primary small" disabled={busy}>Move file</button>
    </form>:pending.file.details.filter(Boolean).map((detail,i)=><p key={i}>{detail}</p>)}
   </div>
  </dialog>}
 </div>;
}
