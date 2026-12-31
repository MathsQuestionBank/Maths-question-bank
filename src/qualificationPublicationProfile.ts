import {digest,validateQualificationSeries,type PilotManifest} from "./qualificationPilotIntake";
import {pilotPublicationPlan} from "./qualificationPilotPublicationPlan";
import {buildPilotReview} from "./qualificationPilotReviewState";

export const PILOT_2025_ARCHIVE="64cb428d584f6bb9eccda220630e5874279c8a11045e2552a8f4304b01932e49";
export const STATISTICS_2024_REVIEW_FINGERPRINT="096ca9179e87489af93eced4118a4071457e460febbafd7f5df23e1d6f076101";
export type QualificationPublicationProfile="pilot-2025"|"statistics-2024-1h"|"statistics-2024-2h-review"|"batch-review";
export function assertQualificationPublicationEnabled(profile:QualificationPublicationProfile){
 if(profile==="statistics-2024-2h-review"||profile==="batch-review")throw Error("This qualification batch is review-only. Publication is not enabled.");
}

export function qualificationPublicationProfile(manifest:PilotManifest):QualificationPublicationProfile{
 if(manifest.papers.every(p=>p.series==="June 2025"))return "pilot-2025";
 const p=manifest.papers[0];
 if(manifest.papers.length===1&&p.exam_board==="Edexcel"&&p.qualification==="GCSE Statistics"&&p.specification_code==="1ST0"
  &&p.series==="June 2024"&&p.paper_code==="1H"&&p.tier==="Higher"&&p.questions.length===10
  &&p.questions.reduce((n,q)=>n+q.parts.length,0)===36)return "statistics-2024-1h";
 if(manifest.papers.length===1&&p.exam_board==="Edexcel"&&p.qualification==="GCSE Statistics"&&p.specification_code==="1ST0"
  &&p.series==="June 2024"&&p.paper_code==="2H"&&p.tier==="Higher"&&p.questions.length===11
  &&p.questions.reduce((n,q)=>n+q.parts.length,0)===37)return "statistics-2024-2h-review";
 if(manifest.papers.every(p=>p.series===manifest.papers[0].series&&/^(June|November) 20[0-9]{2}$/.test(p.series)))return "batch-review";
 throw Error("Unsupported qualification review batch.");
}

/** Fingerprint immutable reviewed content, not ZIP timestamps or an owner's approval.
 * The constant neutral owner/bundle values are not used for any Storage or RPC call. */
export async function statisticsReviewFingerprint(manifest:PilotManifest){
 const plan=pilotPublicationPlan(manifest);
 if(plan.some(p=>p.issues.length))throw Error("Resolve mapping issues before using the June 2024 publisher.");
 const entries=buildPilotReview(plan,{},"0".repeat(64),"fingerprint-only").entries.map(({approved:_,...entry})=>entry);
 return digest(new TextEncoder().encode(JSON.stringify(entries)));
}

export async function validateQualificationForReview(file:File){
 const result=await validateQualificationSeries(file);
 const profile=qualificationPublicationProfile(result.manifest);
 if(profile==="pilot-2025")return {...result,profile};
 if(profile==="statistics-2024-2h-review"){
  if(result.assets.size!==22||result.marks!==80)throw Error("The June 2024 Statistics 2H review archive needs 11 groups, 37 parts, 80 marks and 22 images.");
  return {...result,profile};
 }
 if(profile==="batch-review"){
  pilotPublicationPlan(result.manifest);
  return {...result,profile};
 }
 if(result.assets.size!==20||await statisticsReviewFingerprint(result.manifest)!==STATISTICS_2024_REVIEW_FINGERPRINT)
  throw Error("Select the audited mapped June 2024 Statistics Higher Paper 1 archive. Its images or mappings differ.");
 return {...result,profile};
}
