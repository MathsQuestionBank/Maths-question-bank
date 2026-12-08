import {SavedFolderLayout,type ShareDraft} from "./ResourceFolderCards";
import {useCallback,useEffect,useState} from "react";
import {deleteKS3Folder,deleteKS3Worksheet,listKS3Folders,listKS3Worksheets,moveKS3Worksheet,renameKS3Worksheet,writeKS3Folder,type KS3WorksheetFolder,type SavedKS3Worksheet} from "./ks3SavedWorksheets";

export default function KS3SavedList({onOpen,onOpenDepartment,onShare}:{onOpen:(item:SavedKS3Worksheet)=>void;onOpenDepartment:()=>void;onShare:(draft:ShareDraft)=>void}){
 const [rows,setRows]=useState<SavedKS3Worksheet[]>([]),[folders,setFolders]=useState<KS3WorksheetFolder[]>([]);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const [active,setActive]=useState("Unfiled"),[newName,setNewName]=useState("");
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
 const shareSaved=(id:string)=>{
  const row=rows.find(item=>item.id===id);
  if(row)onShare({title:row.title,category:"Worksheet",stage:"KS3",savedCopy:true});
 };
 const activeFolder=folders.find(item=>item.id===active);
 const views=[{key:"All",title:"All worksheets",count:rows.length},
  {key:"Unfiled",title:"Unfiled",count:rows.filter(row=>!row.folder_id).length},
  ...folders.map(folder=>({key:folder.id,title:folder.name,count:rows.filter(row=>row.folder_id===folder.id).length}))];
 const visible=rows.filter(row=>active==="All"||(row.folder_id??"Unfiled")===active);
 return <section className="panel saved-panel ks3-saved-list">
  <SavedFolderLayout folders={views} active={active} onSelect={setActive} onOpenDepartment={onOpenDepartment} onShare={onShare}
   move={move} shareSaved={shareSaved} busy={busy} resourceLabel="worksheets">
  {dragHandle=><>
   <form className="library-toolbar" onSubmit={event=>{event.preventDefault();if(newName.trim())void run(async()=>{
    const folder=await writeKS3Folder(newName);setNewName("");setActive(folder.id);
   },"Folder created.")}}>
    <label>Create folder <input aria-label="New KS3 folder name" value={newName} onChange={event=>setNewName(event.target.value)} placeholder="e.g. Year 8" maxLength={100}/></label>
    <button type="submit" className="secondary small" disabled={busy||!newName.trim()}>Add folder</button>
    {activeFolder&&<>
     <button type="button" className="secondary small" disabled={busy} onClick={()=>{
      const name=window.prompt("Rename folder",activeFolder.name)?.trim();
      if(name&&name!==activeFolder.name)void run(async()=>{await writeKS3Folder(name,activeFolder.id)},"Folder renamed.");
     }}>Rename folder</button>
     <button type="button" className="remove" disabled={busy} onClick={()=>{
      if(window.confirm(`Delete folder "${activeFolder.name}" and move its worksheets to Unfiled?`))
       void run(()=>deleteKS3Folder(activeFolder.id),"Folder deleted. Worksheets are in Unfiled.");
     }}>Delete folder</button>
    </>}
    <button type="button" className="secondary small" disabled={busy} onClick={()=>void reload()}>{busy?"Refreshing…":"Refresh KS3 worksheets"}</button>
   </form>
   {error&&<p role="alert">{error}</p>}
   {message&&<p role="status">{message}</p>}
   {!busy&&!error&&!visible.length&&<p className="hint">{rows.length?"No worksheets in this folder.":"No KS3 worksheets saved yet. Select questions in KS3 Resources and choose Save to My Worksheets."}</p>}
   {visible.map(row=><div className="saved-item library-item" key={row.id}>
    <div className="folder-resource-summary">{dragHandle(row.id,row.title)}
     <div><strong>{row.title}</strong><p>{row.question_ids.length} KS3 questions · Year {row.year_group} · Scaffolds {row.include_scaffolds?"included":"not included"}</p></div>
    </div>
    <div className="library-actions">
     <button className="secondary small" type="button" disabled={busy} onClick={()=>onOpen(row)}>Open / Edit</button>
     <button className="secondary small" type="button" disabled={busy} onClick={()=>rename(row)}>Rename</button>
     <label className="library-folder-picker"><span>Folder</span><select aria-label={`Folder for worksheet ${row.title}`} disabled={busy} value={row.folder_id??"Unfiled"} onChange={event=>move(row.id,event.target.value)}>
      <option value="Unfiled">Unfiled</option>{folders.map(folder=><option value={folder.id} key={folder.id}>{folder.name}</option>)}
     </select></label>
     <button className="secondary small" type="button" disabled={busy} onClick={()=>shareSaved(row.id)}>Share a copy</button>
     <button className="remove" type="button" disabled={busy} onClick={()=>remove(row)}>Delete</button>
    </div>
   </div>)}
  </>}
  </SavedFolderLayout>
 </section>;
}
