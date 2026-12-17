import {useState} from "react";
import {readMappingWorkbook} from "./mappingWorkbook";
import {parseOfficialMapping,type OfficialFormat} from "./officialQualificationMapping";
import {enrichStatisticsIntake} from "./statisticsIntakeMapping";
import {selectUnpublishedQualificationPapers,type QualificationPaperIdentity} from "./qualificationBatchIntake";
import {enrichFurtherIntake} from "./furtherIntakeMapping";
import {enrichMixedQualificationBatch} from "./qualificationMixedBatchMapping";
import {stageQualificationPilot} from "./stageQualificationPilot";
import {validateQualificationBatch} from "./qualificationBatchIntake";
import {supabase} from "./supabase";

export type MappingRow={id:string;board:string;tier:string;series:string;paper:string;question:string;topic:string;strands:string;skills:string;review:string;correction?:string;excelRow:number;marks:number;ao:string;spec:string;/** Average % available marks by final student GCSE grade; source column wording is retained when parsing. */ gradePercent:Record<number,number|null>};
type Audit={rows:MappingRow[];duplicates:string[];reviewCount:number;issues:string[]};
export async function inspectFoundationMap(file:File,format?:OfficialFormat):Promise<Audit>{
 const cells=await readMappingWorkbook(file,format);
 if(format)return parseOfficialMapping(cells,format);
 const headers=(cells[0]||[]).map(x=>x?.trim().toLowerCase()||"");
 const required=["question id","exam board","tier","series","paper","question","primary strand","all strands","searchable skills","review recommendation"];
 const missing=required.filter(x=>!headers.includes(x));
 if(missing.length)throw Error("Missing required columns: "+missing.join(", "));
 const col=(row:string[],label:string)=>row[headers.indexOf(label)]?.trim()||"";
 const rows:MappingRow[]=cells.slice(1).filter(row=>col(row,"question id")).map((row,i)=>({
  marks:Number(col(row,"maximum marks"))||0,ao:"AO"+col(row,"assessment objective").replace(/^AO/i,""),spec:col(row,"specification refs"),
  gradePercent:Object.fromEntries([1,2,3,4,5].map(g=>{const val=col(row,"grade "+g+" success percent");return [g,val!==""&&Number.isFinite(Number(val))?Number(val):null]})),
  id:col(row,"question id"),board:col(row,"exam board"),tier:col(row,"tier"),series:col(row,"series"),paper:col(row,"paper"),question:col(row,"question"),topic:col(row,"primary strand"),strands:col(row,"all strands"),skills:col(row,"searchable skills"),review:col(row,"review recommendation"),excelRow:Number(col(row,"source excel row"))||i+2
 }));
 const seen=new Set<string>(),duplicates:string[]=[];
 for(const row of rows){const key=row.id.toLowerCase();if(seen.has(key))duplicates.push(row.id);seen.add(key)}
 const issues=rows.filter(x=>!x.board||!x.tier||!x.series||!x.paper||!x.question||!x.topic).slice(0,50).map(x=>x.id+": missing matching details");
 return {rows,duplicates:[...new Set(duplicates)],reviewCount:rows.filter(x=>/review|check|suggest/i.test(x.review)).length,issues};
}
export default function EnhancedMappingImporter(){
 const [format,setFormat]=useState<"foundation"|OfficialFormat|"batch">("foundation");
 const [file,setFile]=useState<File|null>(null);
 const [furtherWorkbook,setFurtherWorkbook]=useState<File|null>(null);
 const [intakeZip,setIntakeZip]=useState<File|null>(null);
 const [prepared,setPrepared]=useState<File|null>(null);
 const [audit,setAudit]=useState<Audit|null>(null);
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState("");
 const [filter,setFilter]=useState("November 2022");
 const inspect=async()=>{
  if(!file)return;setBusy(true);setAudit(null);setStatus("");
  try{const result=await inspectFoundationMap(file,format==="foundation"?undefined:format==="batch"?"statistics":format);setAudit(result);setStatus("Spreadsheet loaded locally. Preview the entries before archiving for mapping review.");}
  catch(e){setStatus(e instanceof Error?e.message:"Could not inspect spreadsheet.");}
  finally{setBusy(false)}
 };
 const archive=async()=>{
  if(!file||!audit)return;
  setBusy(true);
  try{
   // Flag duplicates and incomplete mappings for human review; private staging is still allowed.
   const {data:{user},error:authError}=await supabase.auth.getUser();
   const {data:approved,error:ownerError}=await supabase.rpc("is_approved_owner");
   if(authError||!user||ownerError||approved!==true)throw Error("An approved owner session is required.");
   const path="enhanced-mapping-intake/"+user.id+"/"+Date.now()+"-"+file.name.replace(/[^A-Za-z0-9._-]/g,"_");
   const {error}=await supabase.storage.from("exam-materials-private").upload(path,file,{upsert:false,contentType:file.name.toLowerCase().endsWith(".xlsm")?"application/vnd.ms-excel.sheet.macroEnabled.12":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
   if(error)throw Error(error.message);
   setStatus("Spreadsheet archived privately with its audit warnings for review. Existing question mappings have not been changed.");
   setAudit(null);
  }catch(e){setStatus(e instanceof Error?e.message:"Could not archive the mapping.");}
  finally{setBusy(false)}
 };
 const mapArchive=async()=>{
  if(!file||!intakeZip||format==="foundation")return;
  setBusy(true);setStatus("");setPrepared(null);
  try{
   const {data:{user},error:authError}=await supabase.auth.getUser();
   const {data:owner,error:ownerError}=await supabase.rpc("is_approved_owner");
   if(authError||!user||ownerError||owner!==true)throw Error("An approved owner session is required.");
   const {data:published,error:catalogueError}=await supabase.from("exam_papers").select("exam_board,qualification,series,paper_code,tier");
   if(catalogueError||!published)throw Error("Published paper catalogue unavailable; no archive was prepared.");
   if(format==="batch"&&!furtherWorkbook)throw Error("Select the AQA QLAPD workbook for the mixed batch.");
   const selected=format==="batch"?null:await selectUnpublishedQualificationPapers(intakeZip,published as QualificationPaperIdentity[]);
   const result=format==="batch"?await enrichMixedQualificationBatch(intakeZip,published as QualificationPaperIdentity[],file,furtherWorkbook!):await (format==="statistics"?enrichStatisticsIntake:enrichFurtherIntake)(selected!.file,file);
   setPrepared(result.file);
   const url=URL.createObjectURL(result.file);
   const link=document.createElement("a");link.href=url;link.download=result.file.name;
   document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
   const summary=`${result.groups} questions, ${result.parts} parts, ${result.marks} marks and ${result.images} images. ${result.corrections.length} documented correction${result.corrections.length===1?"":"s"}.`;
   const skipped=selected?.skippedPaperKeys??(result as Awaited<ReturnType<typeof enrichMixedQualificationBatch>>).skippedPaperKeys;
   const reviewing=selected?.reviewPaperKeys??(result as Awaited<ReturnType<typeof enrichMixedQualificationBatch>>).reviewPaperKeys;
   setStatus(`Unapproved archive downloaded. ${skipped.length} already-published paper${skipped.length===1?"":"s"} skipped unchanged; ${reviewing.length} new paper${reviewing.length===1?"":"s"} enters review. ${summary} ${result.issues.length?`Review required: ${result.issues.slice(0,5).join("; ")}`:"No mapping exceptions found."} Nothing was uploaded.`);
  }catch(e){setStatus(e instanceof Error?e.message:"Could not prepare the qualification archive.");}
  finally{setBusy(false)}
 };
 const stagePrepared=async()=>{
  if(!prepared||busy)return;
  setBusy(true);setStatus("Checking the current catalogue and staging new papers privately…");
  try{
   const {data:published,error}=await supabase.from("exam_papers").select("exam_board,qualification,series,paper_code,tier");
   if(error||!published)throw Error("Published paper catalogue unavailable; staging stopped.");
   const [entry]=await validateQualificationBatch([prepared],published as QualificationPaperIdentity[]);
   if(entry.status==="blocked"||entry.skippedPaperKeys.length)throw Error("A paper in this prepared archive is now published. Rebuild the batch to skip it.");
   const staged=await stageQualificationPilot(prepared,setStatus);
   setStatus(`${staged.count} images verified in private storage for ${entry.reviewPaperKeys.length} new papers. Bundle ${staged.hash}. Nothing published. Open the downloaded mapped ZIP in owner review to save approvals.`);
  }catch(e){setStatus(e instanceof Error?e.message:"Private staging failed.");}
  finally{setBusy(false);}
 };
 const visible=audit?.rows.filter(x=>!filter||[x.series,x.paper,x.id].join(" ").toLowerCase().includes(filter.toLowerCase())).slice(0,30)||[];
 return <section className="panel" style={{padding:22}}>
 <h2>Import Enhanced Skills Mapping</h2>
 <p className="hint">Upload the selected official mapping workbook or existing GCSE Maths mapping. Macros are not executed. Review identifiers and suggested classifications before storing the source privately. This stage does not overwrite published question data.</p>
 <label>Mapping format<select value={format} disabled={busy} onChange={e=>{setFormat(e.target.value as "foundation"|OfficialFormat|"batch");setAudit(null);setIntakeZip(null);setPrepared(null);setStatus("");setFilter("");}}><option value="foundation">Existing GCSE Maths mapping</option><option value="statistics">Edexcel Statistics Higher</option><option value="further">AQA Further Maths QLAPD</option><option value="batch">Statistics and Further Maths batch</option></select></label>
 <label>{format==="batch"?"Pearson Statistics Higher mapping (.xlsx)":"Enhanced Skills Mapping (.xlsx or .xlsm)"}<input aria-label="Enhanced Skills Mapping spreadsheet" type="file" accept=".xlsx,.xlsm" disabled={busy} onChange={e=>{setFile(e.target.files?.[0]||null);setAudit(null);setPrepared(null);setStatus("");}}/></label>
 {format==="batch"&&<label>AQA QLAPD workbook (.xlsm)<input aria-label="AQA QLAPD workbook" type="file" accept=".xlsm,.xlsx" disabled={busy} onChange={e=>{setFurtherWorkbook(e.target.files?.[0]||null);setPrepared(null);setStatus("");}}/></label>}
 <div className="row" style={{display:"flex",gap:12,flexWrap:"wrap"}}>
 <button className="secondary" disabled={busy||!file} onClick={()=>void inspect()}>Inspect spreadsheet</button>
 <button className="primary" disabled={busy||!audit} onClick={()=>void archive()}>Archive mapping for review</button>
 </div>
 {format!=="foundation"&&<div style={{marginTop:12}}>
  <label>Unapproved {format==="statistics"?"Statistics":format==="batch"?"mixed qualification":"Further Maths"} intake ZIP<input aria-label={format==="statistics"?"Unapproved Statistics intake ZIP":format==="batch"?"Unapproved mixed qualification intake ZIP":"Unapproved Further Maths intake ZIP"} type="file" accept=".zip" disabled={busy} onChange={e=>{setIntakeZip(e.target.files?.[0]||null);setPrepared(null);setStatus("");}}/></label>
  <button className="secondary" disabled={busy||!file||!intakeZip||(format==="batch"&&!furtherWorkbook)} onClick={()=>void mapArchive()}>Download mapped {format==="statistics"?"Statistics":format==="batch"?"mixed qualification":"Further Maths"} archive</button>
  {prepared&&<button className="secondary" disabled={busy} onClick={()=>void stagePrepared()}>Stage prepared papers privately for owner review</button>}
  <p className="hint">Checks the published catalogue, skips already-live papers in one archive, and maps only new papers on this device. The output stays unapproved.</p>
 </div>}
 {audit&&<div style={{marginTop:12}}>
 <p role="status"><strong>{audit.rows.length}</strong> entries · <strong>{audit.duplicates.length}</strong> duplicate IDs · <strong>{audit.reviewCount}</strong> flagged for review · <strong>{audit.issues.length}</strong> incomplete entries</p>
 {audit.duplicates.length>0&&<p role="alert">Duplicate question IDs: {audit.duplicates.slice(0,12).join(", ")}</p>}
 {audit.issues.length>0&&<p role="alert">{audit.issues.length} audit warnings need attention: {audit.issues.slice(0,10).join("; ")}</p>}
 <label>Filter preview by series, paper or ID<input aria-label="Filter mapping preview" value={filter} onChange={e=>setFilter(e.target.value)}/></label>
 <div style={{overflowX:"auto",maxHeight:350,overflowY:"auto"}}><table><thead><tr><th>Question ID</th><th>Series</th><th>Paper</th><th>Primary strand</th><th>All strands</th><th>Skill</th><th>Review</th></tr></thead><tbody>{visible.map((row,i)=><tr key={row.id+"-"+i}><td>{row.id}</td><td>{row.series}</td><td>{row.paper}</td><td>{row.topic}</td><td>{row.strands}</td><td>{row.skills}</td><td>{row.review||row.correction}</td></tr>)}</tbody></table></div>
 </div>}
 {status&&<p role="status">{status}</p>}
 </section>;
}
