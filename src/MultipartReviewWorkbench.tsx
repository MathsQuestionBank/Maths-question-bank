import {useEffect,useState} from "react";
import {useAccountRole} from "./AuthGate";
import {loadMultipartReviewFamily,requireAuditOwner} from "./multipartAuditExport";
type Loaded=Awaited<ReturnType<typeof loadMultipartReviewFamily>>;
type Draft={requires:string[];context:string;notes:string;classification:"uncertain"|"independent"|"dependent"|"shared_resource"};
const blank=():Draft=>({requires:[],context:"",notes:"",classification:"uncertain"});
export default function MultipartReviewWorkbench({paperId,number}:{paperId:string;number:number}){
 return useAccountRole()==="owner"?<Review key={paperId+":"+number} paperId={paperId} number={number}/>:null;
}
function Review({paperId,number}:{paperId:string;number:number}){
 const [loaded,setLoaded]=useState<Loaded|null>(null),[urls,setUrls]=useState<Record<string,string>>({}),[drafts,setDrafts]=useState<Record<string,Draft>>({}),[error,setError]=useState(""),[busy,setBusy]=useState(true);
 useEffect(()=>{
  const controller=new AbortController(),created:string[]=[];
  void loadMultipartReviewFamily(paperId,number,controller.signal).then(result=>{
   if(controller.signal.aborted)return;
   const next:Record<string,string>={};
   for(const image of result.images){const url=URL.createObjectURL(image.blob);created.push(url);next[image.id]=url}
   setUrls(next);setLoaded(result);
  }).catch(e=>{if(!controller.signal.aborted)setError(e instanceof Error?e.message:"Could not load original images.")}).finally(()=>{if(!controller.signal.aborted)setBusy(false)});
  return()=>{controller.abort();created.forEach(url=>URL.revokeObjectURL(url))};
 },[paperId,number]);
 const group=loaded?.manifest.groups[0],parts=group?.parts??[];
 const change=(id:string,patch:Partial<Draft>)=>setDrafts(old=>({...old,[id]:{...(old[id]??blank()),...patch}}));
 const download=async()=>{
  try{
   await requireAuditOwner();
   if(!loaded||!group)return;
   const data={format:"mathsquestionbank.multipart-review-draft",version:1,status:"draft_not_approved",paper:loaded.manifest.paper,group,assets:loaded.manifest.assets,parts:parts.map(p=>({id:p.database_record_id,...(drafts[p.database_record_id]??blank()),question_crop_verified:false,mark_crop_verified:false}))};
   const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
   const a=document.createElement("a");a.href=url;a.download="multipart-review-"+paperId+"-Q"+number+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(e){setError(e instanceof Error?e.message:"Could not export draft.")}
 };
 return <section className="panel multipart-review-workbench" aria-label="Multipart review workbench">
 <h2>Review original Q{number}</h2><p className="hint">Draft review only. Images are original stored assets. No part is approved for independent selection, and no data is written to the database.</p>
 {busy&&<p role="status">Loading original private images…</p>}{error&&<p role="alert">{error}</p>}
 {loaded&&group&&<>
 <div className="multipart-review-images">{(["question_asset","mark_scheme_asset"] as const).map(kind=><div key={kind}><h3>{kind==="question_asset"?"Question images":"Mark scheme images"}</h3>{[...new Set(parts.map(p=>p[kind]))].map(id=><figure key={id}><a href={urls[id!]} target="_blank" rel="noreferrer"><img src={urls[id!]} alt={kind==="question_asset"?"Original question image":"Original marking image"}/></a><figcaption>{loaded.manifest.assets.find(a=>a.id===id)?.width} × {loaded.manifest.assets.find(a=>a.id===id)?.height} pixels · click to enlarge</figcaption></figure>)}</div>)}</div>
 <h3>Part-by-part dependency draft</h3>
 {parts.map((p,i)=>{const id=p.database_record_id,d=drafts[id]??blank();return <fieldset className="multipart-review-part" key={id}><legend>{p.stored_question_reference} · {p.marks??"Unknown"} marks</legend>
 <label>Classification<select value={d.classification} onChange={e=>change(id,{classification:e.target.value as Draft["classification"],requires:[]})}><option value="uncertain">Uncertain / not reviewed</option><option value="independent">Independent</option><option value="dependent">Requires earlier work</option><option value="shared_resource">Shared supplied context</option></select></label>
 {d.classification==="dependent"&&<div><strong>Required earlier assessed tasks</strong>{parts.slice(0,i).map(prev=><label key={prev.database_record_id}><input type="checkbox" checked={d.requires.includes(prev.database_record_id)} onChange={e=>change(id,{requires:e.target.checked?[...d.requires,prev.database_record_id]:d.requires.filter(x=>x!==prev.database_record_id)})}/>{prev.stored_question_reference}</label>)}{!i&&<p>First mapped part: check for missing earlier records.</p>}</div>}
 <label>Required supplied context<textarea value={d.context} onChange={e=>change(id,{context:e.target.value})} placeholder="Tables, diagrams, givens; no student-produced answers"/></label>
 <label>Evidence and crop notes<textarea value={d.notes} onChange={e=>change(id,{notes:e.target.value})} placeholder="Explain dependency and identify required question / marking regions"/></label>
 </fieldset>})}
 <button className="secondary" onClick={()=>void download()}>Download dependency review draft (JSON)</button><p className="hint">Drafts are held only while this review is open. Download before switching question. Crop approval and production activation are separate future steps.</p>
 </>}
 </section>
}
