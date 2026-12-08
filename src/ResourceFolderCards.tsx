import {useRef,useState,type DragEvent,type ReactNode} from "react";
import type {resourceCategories,resourceStages} from "./departmentResources";

export type ShareDraft={title:string;file?:File;files?:File[];category?:typeof resourceCategories[number];stage?:typeof resourceStages[number];savedCopy?:true;error?:string};
export function shareDraftForFile(file:File):ShareDraft{
 return {title:file.name.replace(/\.[^.]+$/,"").slice(0,120),file};
}

const savedType="application/x-mqb-saved-resource";
const hasFiles=(event:DragEvent)=>Array.from(event.dataTransfer.types).includes("Files");

export function FolderCard({title,description,action,onClick,selected,personal=false,disabled=false,acceptsDrop,onDrop}:{
 title:string;description:string;action:string;onClick:()=>void;selected?:boolean;personal?:boolean;disabled?:boolean;
 acceptsDrop?:(event:DragEvent)=>"copy"|"move"|false;onDrop?:(event:DragEvent)=>void;
}){
 const [over,setOver]=useState(false);
 return <button type="button" disabled={disabled} aria-pressed={selected} onClick={onClick}
  className={`department-folder${personal?" personal-folder":""}${over?" folder-drop-active":""}`}
  onDragOver={event=>{
   const effect=acceptsDrop?.(event);
   if(!effect)return;
   event.preventDefault();event.dataTransfer.dropEffect=effect;setOver(true);
  }}
  onDragLeave={event=>{if(!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)))setOver(false)}}
  onDrop={event=>{
   setOver(false);if(!acceptsDrop?.(event))return;event.preventDefault();event.stopPropagation();onDrop?.(event);
  }}>
  <svg aria-hidden="true" viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 10h18"/></svg>
  <span><strong>{title}</strong><small>{description}</small></span>
  <span className="department-folder-arrow" aria-hidden="true">{action}</span>
 </button>;
}

export function DepartmentFolder({onOpen,onShare,onShareSaved,acceptsSavedDrop}:{onOpen:()=>void;onShare?:(draft:ShareDraft)=>void;
 onShareSaved?:(event:DragEvent)=>void;acceptsSavedDrop?:(event:DragEvent)=>boolean}){
 return <FolderCard title="Department Resources" description="Shared with the department" action="Open folder →" onClick={onOpen}
  acceptsDrop={event=>((onShare&&hasFiles(event))||acceptsSavedDrop?.(event))?"copy":false}
  onDrop={event=>{
   if(hasFiles(event)&&onShare){
    const files=event.dataTransfer.files;
    if(files.length===1)onShare(shareDraftForFile(files[0]));
    else if(files.length>1)onShare({title:"",files:Array.from(files)});
   }else onShareSaved?.(event);
  }}/>;
}

type Folder={key:string;title:string;count:number};
export function SavedFolderLayout({folders,active,onSelect,onOpenDepartment,onShare,move,shareSaved,busy,children,resourceLabel}:{
 folders:Folder[];active:string;onSelect:(key:string)=>void;onOpenDepartment:()=>void;onShare:(draft:ShareDraft)=>void;
 move:(id:string,folder:string)=>void;shareSaved:(id:string)=>void;busy:boolean;
 resourceLabel:string;children:(dragHandle:(id:string,title:string)=>ReactNode)=>ReactNode;
}){
 const drag=useRef<string|null>(null);
 const accepts=(event:DragEvent)=>!busy&&!!drag.current&&Array.from(event.dataTransfer.types).includes(savedType);
 const read=(event:DragEvent)=>{
  const id=event.dataTransfer.getData(savedType);
  return id&&id===drag.current?id:null;
 };
 return <>
  <DepartmentFolder onOpen={onOpenDepartment} onShare={onShare} acceptsSavedDrop={accepts}
   onShareSaved={event=>{const id=read(event);if(id)shareSaved(id)}}/>
  <section className="personal-folder-section" aria-label="Personal folders">
   <h2>Personal folders</h2>
   <p className="hint">Drag {resourceLabel} to a folder, or use the folder menu. To share, drop onto Department Resources and review the copy before posting.</p>
   <div className="personal-folder-grid">
    {folders.map(folder=><FolderCard key={folder.key} title={folder.title} description={`${folder.count} ${folder.count===1?"item":"items"} · Private`}
     action={active===folder.key?"Open now":"Open →"} selected={active===folder.key} personal onClick={()=>onSelect(folder.key)}
     acceptsDrop={event=>folder.key!=="All"&&accepts(event)?"move":false}
     onDrop={event=>{const id=read(event);if(id)move(id,folder.key)}}/>)}
   </div>
  </section>
  {children((id,title)=><span className="resource-drag-handle" draggable={!busy} title={`Drag ${title} to a folder`} aria-hidden="true"
   onDragStart={event=>{if(busy){event.preventDefault();return}drag.current=id;event.dataTransfer.effectAllowed="copyMove";event.dataTransfer.setData(savedType,id)}}
   onDragEnd={()=>{drag.current=null}}>
   <svg width="16" height="22" viewBox="0 0 16 22" aria-hidden="true" fill="currentColor">{[5,11,17].flatMap(y=>[5,11].map(x=><circle key={`${x}-${y}`} cx={x} cy={y} r="1.5"/>))}</svg>
  </span>)}
 </>;
}
