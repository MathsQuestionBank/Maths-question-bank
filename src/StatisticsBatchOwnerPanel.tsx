import {useState} from "react";
import {archiveApprovedStatisticsBatch,loadStatisticsBatchReview,prepareStatisticsBatchPublication,publishApprovedStatisticsBatch,publishedStatisticsBatchCount,saveStatisticsBatchReview} from "./statisticsBatchClient";
import type {StatisticsBatchPlan} from "./statisticsBatchReview";
import {isMathsQuestionBankTest} from "./supabase";

/** The owner can approve all previously audited, clean Statistics groups in
 * one exact review. Saving this review never publishes a question. */
export default function StatisticsBatchReview(){
 const environment=isMathsQuestionBankTest?"MathsQuestionBank-Test":"Production";
 const [batch,setBatch]=useState<StatisticsBatchPlan|null>(null);
 const [identity,setIdentity]=useState("");
 const [approved,setApproved]=useState<Record<string,boolean>>({});
 const [saved,setSaved]=useState(false);
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState("");
 const [archived,setArchived]=useState(false);
 const [published,setPublished]=useState(false);
 const approvedCount=batch?.approval.cleanKeys.filter(key=>approved[key]===true).length??0;
 const load=async()=>{
  setBusy(true);setStatus("Checking the six private staged manifests…");
  try{
   const result=await loadStatisticsBatchReview();
   const publishedCount=await publishedStatisticsBatchCount(result.batch);
   setBatch(result.batch);setIdentity(result.identity);setApproved(result.approvals);setSaved(result.saved);
   setArchived(false);setPublished(publishedCount>0);
   setStatus(publishedCount===result.batch.papers?`All 11 Statistics batch papers are already published in ${environment}.`:publishedCount>0?`${publishedCount} Statistics batch papers are already published. This exact batch cannot be published again.`:result.saved?"Saved Statistics batch review restored. No questions published.":"Eleven audited Statistics papers are ready for one owner review. Nothing published.");
  }catch(error){setStatus(error instanceof Error?error.message:"Unable to load the staged batch.");}
  finally{setBusy(false);}
 };
 const approve=()=>{
  if(!batch||busy||!window.confirm(`Approve exactly 11 Edexcel GCSE Statistics Higher papers, 130 complete question groups, 429 scored parts, 880 marks and 260 image references across the six staged bundles? No questions will be published by this action.`))return;
  setApproved(Object.fromEntries(batch.approval.cleanKeys.map(key=>[key,true])));setSaved(false);setArchived(false);
  setStatus("All 130 clean groups selected. Save the exact owner review to record your approval.");
 };
 const save=async()=>{
  if(!batch||!identity||busy)return;
  setBusy(true);setStatus("Saving the exact private owner review…");
  try{
   const result=await saveStatisticsBatchReview(batch,identity,approved);
   setSaved(true);setStatus(result.review.status==="owner-reviewed-not-published"?"Complete Statistics batch owner review saved and verified. Nothing published.":"Partial Statistics batch review saved. Nothing published.");
  }catch(error){setStatus(error instanceof Error?error.message:"Unable to save the batch review.");}
  finally{setBusy(false);}
 };
 const archive=async()=>{
  if(!batch||!identity||busy||!saved||approvedCount!==batch.groups)return;
  setBusy(true);setStatus("Verifying saved approval and private source images…");
  try{
   const result=await archiveApprovedStatisticsBatch(batch,identity,setStatus);
   setArchived(true);setStatus(`${result.images} private destination images verified for ${result.papers} papers. No questions published.`);
  }catch(error){setStatus(error instanceof Error?error.message:"Private image archiving failed.");}
  finally{setBusy(false);}
 };
 const verifyPrepared=async()=>{
  if(!batch||!identity||busy||!saved||approvedCount!==batch.groups)return;
  setBusy(true);setStatus(`Verifying the previously prepared private ${environment} images…`);
  try{
   const result=await prepareStatisticsBatchPublication(batch,identity,setStatus);
   setArchived(true);setStatus(`${result.images} prepared private images verified for ${result.papers.length} papers in ${environment}. No questions published.`);
  }catch(error){setArchived(false);setStatus(error instanceof Error?error.message:"Prepared private images could not be verified.");}
  finally{setBusy(false);}
 };
 const publish=async()=>{
  if(!batch||!identity||busy||!saved||!archived||approvedCount!==batch.groups||published)return;
  if(!window.confirm(`Publish exactly 11 approved Edexcel GCSE Statistics Higher papers in ${environment}? This inserts 130 complete question groups, 429 scored parts and 880 marks in one transaction. ${isMathsQuestionBankTest?"Production is unaffected.":"This will make the papers available to approved department users."}`))return;
  setBusy(true);setStatus(`Checking the saved owner review and 260 prepared ${environment} images…`);
  try{
   const result=await publishApprovedStatisticsBatch(batch,identity,setStatus);
   setPublished(true);setStatus(`${result.paperIds.length} Statistics papers published in ${environment} with ${result.marks} marks and ${result.images} private images. Paper IDs: ${result.paperIds.join(", ")}`);
  }catch(error){setStatus(error instanceof Error?error.message:"Batch publication failed.");}
  finally{setBusy(false);}
 };
 return <section className="panel" aria-label="Statistics eleven-paper owner batch" style={{marginTop:20}}>
  <h3>Statistics bulk owner review</h3>
  <p className="hint">Loads six exact private {environment} bundles. June 2024 1H and all June 2025 papers are excluded; the two November 2021 source-only papers and AQA papers remain separate.</p>
  <button type="button" className="secondary" disabled={busy} onClick={()=>void load()}>{busy?"Checking…":"Load staged 11-paper Statistics batch"}</button>
  {status&&<p role="status">{status}</p>}
  {batch&&<div>
   <p><strong>{batch.papers} papers · {batch.groups} complete question groups · {batch.parts} scored parts · {batch.marks} marks · {batch.images} private images</strong></p>
   <ul>{batch.plans.map(p=><li key={p.key}>{p.series} Edexcel Higher {p.code}: {p.questions} groups, {p.parts} parts, {p.marks} marks</li>)}</ul>
   <p>Mapping exceptions: {batch.approval.exceptions.length}. Approved groups: {approvedCount} of {batch.groups}.</p>
   <button type="button" className="secondary" disabled={busy||approvedCount===batch.groups} onClick={approve}>Approve all 130 checked Statistics groups</button>
   <button type="button" className="secondary" disabled={busy||saved} onClick={()=>void save()}>Save exact owner review</button>
   <button type="button" className="secondary" disabled={busy||!saved||approvedCount!==batch.groups||archived||published} onClick={()=>void archive()}>{archived?"Private images verified":"Prepare approved private images"}</button>
   <button type="button" className="secondary" disabled={busy||!saved||approvedCount!==batch.groups||archived||published} onClick={()=>void verifyPrepared()}>Verify prepared {environment} images</button>
   <button type="button" className="secondary" disabled={busy||!saved||!archived||approvedCount!==batch.groups||published} onClick={()=>void publish()}>{published?`Published in ${environment}`:`Publish approved 11-paper batch in ${environment}`}</button>
   <p className="hint">Approval, private image preparation and database publication are separate owner actions. The exact source and review hashes are checked again before publication.</p>
  </div>}
 </section>;
}
