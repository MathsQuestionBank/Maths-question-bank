import type {pilotPublicationPlan} from "./qualificationPilotPublicationPlan";

type Plan=ReturnType<typeof pilotPublicationPlan>;
type Parts=Plan[number]["items"][number]["parts"];
export type ReviewEntry={key:string;question_sha256:string;mark_sha256:string;parts:Parts;approved:boolean};
export type PilotReview={version:2;status:"owner-reviewed-not-published"|"owner-review-in-progress";bundle_sha256:string;reviewed_by:string;entries:ReviewEntry[];selection_policy:"whole-parent-only"};

export function buildPilotReview(plan:Plan,approved:Record<string,boolean>,bundle:string,owner:string):PilotReview{
 if(!/^[a-f0-9]{64}$/.test(bundle)||!owner)throw Error("Invalid review identity.");
 if(!plan.length)throw Error("A complete pilot plan is required.");
 const entries=plan.flatMap(p=>p.items.map(q=>({key:p.key+"/Q"+q.number,question_sha256:q.question_asset.sha256,mark_sha256:q.mark_asset.sha256,parts:q.parts,approved:approved[p.key+"/Q"+q.number]===true})));
 const complete=entries.length>0&&entries.every(e=>e.approved)&&!plan.some(p=>p.issues.length);
 return {version:2,status:complete?"owner-reviewed-not-published":"owner-review-in-progress",bundle_sha256:bundle,reviewed_by:owner,entries,selection_policy:"whole-parent-only"};
}

/** Restore only an exact match of owner, bundle, group keys and image hashes.
 * Partial progress is never interpreted as final approval. */
export function restorePilotReview(value:unknown,plan:Plan,bundle:string,owner:string):Record<string,boolean>{
 if(!value||typeof value!=="object")throw Error("Invalid saved review.");
 const r=value as PilotReview;
 if(r.version!==2||r.bundle_sha256!==bundle||r.reviewed_by!==owner||r.selection_policy!=="whole-parent-only"||!Array.isArray(r.entries))throw Error("Saved review identity does not match.");
 const expected=buildPilotReview(plan,{},bundle,owner).entries;
 if(r.entries.length!==expected.length)throw Error("Saved review group count does not match.");
 const entries=new Map(r.entries.map(e=>[e.key,e]));
 if(entries.size!==expected.length)throw Error("Duplicate saved review groups.");
 const approved:Record<string,boolean>={};
 for(const item of expected){
  const saved=entries.get(item.key);
  if(!saved||saved.question_sha256!==item.question_sha256||saved.mark_sha256!==item.mark_sha256||JSON.stringify(saved.parts)!==JSON.stringify(item.parts)||typeof saved.approved!=="boolean")throw Error("Saved review does not match current images and mappings.");
  approved[item.key]=saved.approved;
 }
 const rebuilt=buildPilotReview(plan,approved,bundle,owner);
 if(r.status!==rebuilt.status)throw Error("Saved review status does not match its approvals.");
 return approved;
}
