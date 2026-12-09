import {useEffect,useRef,useState} from "react";
import type {PDFDocumentProxy,RenderTask} from "pdfjs-dist";
// The compatibility build also covers school-managed browsers without the
// newer platform APIs the main PDF.js distribution expects.
import {getDocument,GlobalWorkerOptions} from "pdfjs-dist/legacy/build/pdf.mjs";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
GlobalWorkerOptions.workerSrc=workerUrl;

export default function DepartmentResourcePdf({blob}:{blob:Blob}){
 const [pdf,setPdf]=useState<PDFDocumentProxy>();
 const [page,setPage]=useState(1),[painted,setPainted]=useState(0),[error,setError]=useState(false);
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  let active=true,task:ReturnType<typeof getDocument>|undefined;
  void blob.arrayBuffer().then(buffer=>{
   if(!active)return;
   const data=new Uint8Array(buffer);
   if(data.length<5||String.fromCharCode(...data.slice(0,5))!=="%PDF-")throw new Error("Not a PDF.");
   task=getDocument({data,isEvalSupported:false});
   return task.promise.then(result=>{if(active)setPdf(result)});
  }).catch(()=>{if(active)setError(true)});
  return()=>{active=false;if(task)void task.destroy().catch(()=>undefined)};
 },[blob]);
 useEffect(()=>{
  if(!pdf)return;
  let active=true,task:RenderTask|undefined;
  void pdf.getPage(page).then(source=>{
   const target=canvas.current;
   if(!active||!target)return;
   const natural=source.getViewport({scale:1});
   const viewport=source.getViewport({scale:Math.min(1.8,1400/Math.max(natural.width,natural.height))});
   target.width=Math.ceil(viewport.width);target.height=Math.ceil(viewport.height);
   task=source.render({canvas:target,viewport});
   return task.promise.then(()=>{if(active)setPainted(page)});
  }).catch(()=>{if(active)setError(true)});
  return()=>{active=false;task?.cancel()};
 },[pdf,page]);
 if(error)return <p role="alert">This PDF couldn’t be previewed. Try downloading it instead.</p>;
 return <>
  {pdf&&pdf.numPages>1&&<div className="resource-preview-pages" aria-label="PDF page controls">
   <button type="button" className="secondary small" disabled={page===1||painted!==page} onClick={()=>setPage(page-1)}>Previous page</button>
   <span aria-live="polite">Page {page} of {pdf.numPages}</span>
   <button type="button" className="secondary small" disabled={page===pdf.numPages||painted!==page} onClick={()=>setPage(page+1)}>Next page</button>
  </div>}
  {painted!==page&&<p role="status">Loading PDF…</p>}
  <canvas ref={canvas} hidden={painted!==page} aria-label={"PDF page "+page}/>
 </>;
}
