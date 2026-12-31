import {digest,type PilotManifest} from "./qualificationPilotIntake";
import {pilotPublicationPlan} from "./qualificationPilotPublicationPlan";
import {qualificationReviewApproval} from "./qualificationReviewApproval";

/** Exact private Test sources already staged and audited. The mixed June 2024
 * bundle contributes Statistics 2H only; its AQA papers remain separate. */
export const STATISTICS_BATCH_SOURCES=[
 {bundle:"057d5613e747740bc8ed5f86b84a3f3543a312b0e24f74fcb36bd458d1e0f860",manifest:"3a9e0d339f6c908e1c9982b3105bc475778cd1039f860d581463c0df609f34af",series:"June 2024",groups:11,parts:37,images:22},
 {bundle:"d8046ff31e651139a5752f5eca19b57b35408e054ba897bfc3b6077cf645870b",manifest:"c8b6e173978dc8e0400304dd2f6c565a0a3dc308074136bad4c196e1c64190d6",series:"June 2023",groups:24,parts:77,images:48},
 {bundle:"ab3f5b6a69be72c524dbfa80f750c29575d77b2771d068bc27ab0a0587373f5d",manifest:"2eeb6e2cb8c739f239fdd66caf47a43ccea51b842c45fba9e7f17e2754fd4520",series:"June 2022",groups:25,parts:72,images:50},
 {bundle:"3921e2aefa4a44bfaff94d602a0d2b2189f599a0dd34fc4b0d34a41c31dcd648",manifest:"82eaafe2ebf2555ad137d56fb3ee654ecaffc85ed4ab09612bcc63656ea3d5e8",series:"November 2020",groups:24,parts:79,images:48},
 {bundle:"bbff86b90c5f4e7ab80e51eb9ee2fafed06710264ed227c4f428eb9dc1d6b28d",manifest:"7aae3d18d72e3c380b4dd2b393dde190f9a7670aa4c3406b7d08fb15acf23533",series:"June 2019",groups:25,parts:82,images:50},
 {bundle:"4b8b6e6c2dabbc3218fb759c0350a9a4b6c7d1311f77154c719c5e44b5d766b5",manifest:"6b2c70e027e686586504581d9b013845a4bf06f4e8f0526bcc45939c512e6f87",series:"June 2026",groups:21,parts:82,images:42},
] as const;

export type StatisticsBatchSource={bundle:string;raw:string;manifest:PilotManifest};
export async function planStatisticsBatch(sources:StatisticsBatchSource[]){
 if(sources.length!==STATISTICS_BATCH_SOURCES.length)throw Error("Expected six exact staged Statistics sources.");
 const plans:ReturnType<typeof pilotPublicationPlan>=[];
 const fingerprints:{bundle_sha256:string;manifest_sha256:string}[]=[];
 for(let index=0;index<STATISTICS_BATCH_SOURCES.length;index++){
  const expected=STATISTICS_BATCH_SOURCES[index],source=sources[index];
  if(source.bundle!==expected.bundle||source.raw!==JSON.stringify(source.manifest))throw Error("Staged Statistics manifest identity differs: "+expected.series);
  const selected=source.manifest.papers.filter(p=>p.exam_board==="Edexcel"&&p.qualification==="GCSE Statistics");
  if(selected.length!==(index===0?1:2)||selected.some(p=>p.series!==expected.series||p.specification_code!=="1ST0"||p.tier!=="Higher"||!["1H","2H"].includes(p.paper_code))||new Set(selected.map(p=>p.paper_code)).size!==selected.length||index===0&&selected[0].paper_code!=="2H")throw Error("Unexpected staged Statistics paper: "+expected.series);
  const plan=pilotPublicationPlan({...source.manifest,papers:selected});
  if(plan.some(p=>p.issues.length)||plan.reduce((n,p)=>n+p.questions,0)!==expected.groups||plan.reduce((n,p)=>n+p.parts,0)!==expected.parts||plan.reduce((n,p)=>n+p.marks,0)!==selected.length*80||plan.reduce((n,p)=>n+p.items.length*2,0)!==expected.images)throw Error("Staged Statistics review differs: "+expected.series);
  plans.push(...plan);
  const manifestHash=await digest(new TextEncoder().encode(source.raw));
  if(manifestHash!==expected.manifest)throw Error("The audited manifest hash differs: "+expected.series);
  fingerprints.push({bundle_sha256:source.bundle,manifest_sha256:manifestHash});
 }
 if(plans.length!==11||plans.reduce((n,p)=>n+p.questions,0)!==130||plans.reduce((n,p)=>n+p.parts,0)!==429||plans.reduce((n,p)=>n+p.marks,0)!==880)throw Error("Incomplete eleven-paper Statistics batch.");
 const approval=qualificationReviewApproval(plans);
 if(approval.exceptions.length||approval.cleanKeys.length!==130)throw Error("The checked Statistics batch contains mapping exceptions.");
 return {plans,fingerprints,approval,groups:130,parts:429,marks:880,images:260,papers:11};
}

type PlannedBatch=Awaited<ReturnType<typeof planStatisticsBatch>>;
export type StatisticsBatchPlan=PlannedBatch;
export function buildStatisticsBatchReview(batch:PlannedBatch,owner:string,approved:Record<string,boolean>){
 if(!owner||batch.plans.length!==11)throw Error("Invalid owner or batch.");
 const sourceBySeries=new Map<string,string>(STATISTICS_BATCH_SOURCES.map((s,i)=>[s.series,batch.fingerprints[i].bundle_sha256]));
 const entries=batch.plans.flatMap(p=>p.items.map(q=>({
  key:p.key+"/Q"+q.number,bundle_sha256:sourceBySeries.get(p.series)!,question_sha256:q.question_asset.sha256,
  mark_sha256:q.mark_asset.sha256,parts:q.parts,approved:approved[p.key+"/Q"+q.number]===true
 })));
 if(entries.length!==130||new Set(entries.map(e=>e.key)).size!==130)throw Error("Incomplete batch review.");
 const complete=entries.every(e=>e.approved);
 return {version:3,status:complete?"owner-reviewed-not-published" as const:"owner-review-in-progress" as const,
  reviewed_by:owner,selection_policy:"whole-parent-only" as const,sources:batch.fingerprints,entries};
}

export async function statisticsBatchIdentity(batch:PlannedBatch){
 const review=buildStatisticsBatchReview(batch,"identity",{});
 return digest(new TextEncoder().encode(JSON.stringify({version:review.version,sources:review.sources,entries:review.entries.map(({approved:_,...entry})=>entry)})));
}

export function restoreStatisticsBatchReview(value:unknown,batch:PlannedBatch,owner:string){
 if(!value||typeof value!=="object")throw Error("Invalid saved Statistics batch review.");
 const saved=value as ReturnType<typeof buildStatisticsBatchReview>;
 if(saved.version!==3||saved.reviewed_by!==owner||saved.selection_policy!=="whole-parent-only"||!Array.isArray(saved.entries)||JSON.stringify(saved.sources)!==JSON.stringify(batch.fingerprints))throw Error("Statistics batch review identity differs.");
 const expected=buildStatisticsBatchReview(batch,owner,{});
 if(saved.entries.length!==expected.entries.length)throw Error("Statistics batch review group count differs.");
 const approvals:Record<string,boolean>={};
 for(let index=0;index<expected.entries.length;index++){
  const current=saved.entries[index],identity=expected.entries[index];
  if(!current||typeof current.approved!=="boolean"||JSON.stringify({...current,approved:false})!==JSON.stringify(identity))throw Error("Statistics batch review content differs.");
  approvals[current.key]=current.approved;
 }
 if(saved.status!==buildStatisticsBatchReview(batch,owner,approvals).status)throw Error("Statistics batch review status differs.");
 return approvals;
}
