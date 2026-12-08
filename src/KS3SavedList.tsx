import {DepartmentFolder} from "./TeacherHub";
import { useCallback, useEffect, useState } from "react";
import { deleteKS3Worksheet, listKS3Worksheets, renameKS3Worksheet, type SavedKS3Worksheet } from "./ks3SavedWorksheets";
export default function KS3SavedList({onOpen,onOpenDepartment}:{onOpen:(item:SavedKS3Worksheet)=>void;onOpenDepartment:()=>void}){
  const [rows,setRows]=useState<SavedKS3Worksheet[]>([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const reload=useCallback(async()=>{
    setBusy(true);setError("");
    try{setRows(await listKS3Worksheets())}
    catch(e){setError(e instanceof Error?e.message:String(e))}
    finally{setBusy(false)}
  },[]);
  useEffect(()=>{void reload()},[reload]);
  const rename=async(row:SavedKS3Worksheet)=>{
    const name=window.prompt("Rename KS3 worksheet",row.title)?.trim();
    if(!name||name===row.title)return;
    setBusy(true);setError("");setMessage("");
    try{await renameKS3Worksheet(row.id,name);setMessage("KS3 worksheet renamed.");await reload()}
    catch(e){setError(e instanceof Error?e.message:String(e));setBusy(false)}
  };
  const remove=async(row:SavedKS3Worksheet)=>{
    if(!window.confirm(`Delete KS3 worksheet "${row.title}" from your account?`))return;
    setBusy(true);setError("");setMessage("");
    try{await deleteKS3Worksheet(row.id);setMessage("KS3 worksheet deleted.");await reload()}
    catch(e){setError(e instanceof Error?e.message:String(e));setBusy(false)}
  };
  return <section className="panel saved-panel ks3-saved-list">
    <DepartmentFolder onOpen={onOpenDepartment}/>
    <div className="row" style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}>
      <div><p className="hint">Your saved KS3 questions and student scaffold settings. These are private to your account.</p></div>
      <button type="button" className="secondary small" disabled={busy} onClick={()=>void reload()}>{busy?"Refreshing…":"Refresh KS3 worksheets"}</button>
    </div>
    {error&&<p role="alert">{error}</p>}
    {message&&<p role="status">{message}</p>}
    {!busy&&!rows.length&&<p className="hint">No KS3 worksheets saved yet. Select questions in KS3 Resources and choose Save to My Worksheets.</p>}
    {rows.map(row=><div className="saved-item library-item" key={row.id}>
      <div><strong>{row.title}</strong><p>{row.question_ids.length} KS3 questions · Year {row.year_group} · Scaffolds {row.include_scaffolds?"included":"not included"}</p></div>
      <div className="library-actions">
        <button className="secondary small" type="button" disabled={busy} onClick={()=>onOpen(row)}>Open / Edit</button>
        <button className="secondary small" type="button" disabled={busy} onClick={()=>void rename(row)}>Rename</button>
        <button className="remove" type="button" disabled={busy} onClick={()=>void remove(row)}>Delete</button>
      </div>
    </div>)}
  </section>;
}
