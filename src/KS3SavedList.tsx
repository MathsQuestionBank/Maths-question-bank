import type {ShareDraft} from "./ResourceFolderCards";
import PersonalResourceExplorer from "./PersonalResourceExplorer";
import {useCallback,useEffect,useState} from "react";
import {deleteKS3Folder,deleteKS3Worksheet,listKS3Folders,listKS3Worksheets,moveKS3Worksheet,renameKS3Worksheet,writeKS3Folder,type KS3WorksheetFolder,type SavedKS3Worksheet} from "./ks3SavedWorksheets";

export default function KS3SavedList({onOpen,onOpenDepartment,onShare}:{onOpen:(item:SavedKS3Worksheet)=>void;onOpenDepartment:()=>void;onShare:(draft:ShareDraft)=>void}){
 const [rows,setRows]=useState<SavedKS3Worksheet[]>([]),[folders,setFolders]=useState<KS3WorksheetFolder[]>([]);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const [active,setActive]=useState("Unfiled");
 const reload=useCallback(async()=>{
  setBusy(true);setError("");
  try{
   const [items,dirs]=await Promise.all([listKS3Worksheets(),listKS3Folders()]);
   setRows(items);setFolders(dirs);
   setActive(key=>key==="All"||dirs.some(dir=>dir.id===key)?key:"Unfiled");
  }catch(e){setError(e instanceof Error?e.message:String(e))}
  finally{setBusy(false)}
 },[]);
 useEffect(()=>{void reload()},[reload]);
 const run=async(operation:()=>Promise<void>,notice:string)=>{
  if(busy)return;
  setBusy(true);setError("");setMessage("");
  try{await operation();await reload();setMessage(notice)}
  catch(e){setError(e instanceof Error?e.message:String(e))}
  finally{setBusy(false)}
 };
 const rename=(row:SavedKS3Worksheet)=>{
  const name=window.prompt("Rename KS3 worksheet",row.title)?.trim();
  if(name&&name!==row.title)void run(()=>renameKS3Worksheet(row.id,name),"KS3 worksheet renamed.");
 };
 const remove=(row:SavedKS3Worksheet)=>{
  if(window.confirm(`Delete KS3 worksheet "${row.title}" from your account?`))
   void run(()=>deleteKS3Worksheet(row.id),"KS3 worksheet deleted.");
 };
 const move=(id:string,key:string)=>{
  const row=rows.find(item=>item.id===id);
  const target=key==="Unfiled"?null:folders.find(folder=>folder.id===key)?.id;
  if(!row||target===undefined||(row.folder_id??null)===target)return;
  void run(()=>moveKS3Worksheet(id,target),"Worksheet moved to "+(target?folders.find(folder=>folder.id===target)?.name:"Unfiled")+".");
 };
 const moveMany=async(ids:string[],key:string)=>{
  const target=key==="Unfiled"?null:folders.find(folder=>folder.id===key)?.id;
  if(busy||target===undefined)return;
  const items=rows.filter(row=>ids.includes(row.id)&&(row.folder_id??null)!==target);
  if(!items.length)return;
  setBusy(true);setError("");setMessage("");
  const failed:string[]=[];let moved=0;
  try{
   for(const item of items){
    try{await moveKS3Worksheet(item.id,target);moved++}catch(e){failed.push(item.title+": "+(e instanceof Error?e.message:String(e)))}
   }
   await reload();
   setMessage(moved+" worksheet(s) moved.");
   if(failed.length)setError("Could not move "+failed.length+": "+failed.join("; "));
  }finally{setBusy(false)}
 };
 const shareSaved=(id:string)=>{
  const row=rows.find(item=>item.id===id);
  if(row)onShare({title:row.title,category:"Worksheet",stage:"KS3",savedCopy:true,source:{kind:"ks3",id:row.id,version:row.updated_at,count:row.question_ids.length}});
 };
 const views=[{key:"Unfiled",title:"Unfiled",count:rows.filter(row=>!row.folder_id).length},
  ...folders.map(folder=>({key:folder.id,title:folder.name,count:rows.filter(row=>row.folder_id===folder.id).length,manage:true}))];
 const renameFolder=(id:string)=>{
  const folder=folders.find(item=>item.id===id);if(!folder)return;
  const name=window.prompt("Rename folder",folder.name)?.trim();
  if(name&&name!==folder.name)void run(async()=>{await writeKS3Folder(name,id)},"Folder renamed.");
 };
 const removeFolder=(id:string)=>{
  const folder=folders.find(item=>item.id===id);if(!folder)return;
  if(window.confirm(`Delete folder "${folder.name}" and move its worksheets to Unfiled?`))
   void run(()=>deleteKS3Folder(id),"Folder deleted. Worksheets are in Unfiled.");
 };
 return <PersonalResourceExplorer title="KS3 Worksheets" label="worksheets" folders={views} active={active} onSelect={setActive}
  onOpenDepartment={onOpenDepartment} onShare={onShare} onShareSaved={shareSaved} busy={busy} onMove={move} onMoveMany={(ids,key)=>void moveMany(ids,key)}
  empty={rows.length?"No worksheets in this folder.":"No KS3 worksheets saved yet. Select questions in KS3 Resources and choose Save to My Worksheets."}
  status={error||message?<>{error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}</>:undefined}
  onCreate={name=>void run(async()=>{const folder=await writeKS3Folder(name);setActive(folder.id)},"Folder created.")}
  onRenameFolder={renameFolder} onRemoveFolder={removeFolder} onRefresh={()=>void reload()}
  entries={rows.map(row=>({id:row.id,title:row.title,folder:row.folder_id??"Unfiled",
   details:[`${row.question_ids.length} KS3 questions · Year ${row.year_group} · Scaffolds ${row.include_scaffolds?"included":"not included"}`],
   open:()=>onOpen(row),rename:()=>rename(row),remove:()=>remove(row)
  }))}/>;
}
