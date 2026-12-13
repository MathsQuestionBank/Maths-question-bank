import type {pilotPublicationPlan} from "./qualificationPilotPublicationPlan";

type Plan=ReturnType<typeof pilotPublicationPlan>;

/** Only groups without mapped exceptions are eligible for a single owner
 * confirmation. An issue is kept on its complete parent question. */
export function qualificationReviewApproval(plan:Plan){
 const exceptions:{paper:string;question:number;issues:string[]}[]=[];
 const cleanKeys:string[]=[];
 for(const paper of plan)for(const item of paper.items){
  const ids=new Set(item.parts.map(part=>part.id));
  const issues=paper.issues.filter(issue=>[...ids].some(id=>issue.startsWith(id+":")));
  if(issues.length)exceptions.push({paper:`${paper.qualification} ${paper.series} ${paper.code}`,question:item.number,issues});
  else cleanKeys.push(`${paper.key}/Q${item.number}`);
 }
 const unmatched=plan.flatMap(p=>p.issues).filter(issue=>!exceptions.some(e=>e.issues.includes(issue)));
 if(unmatched.length)throw Error("A mapping exception could not be tied to a complete question group.");
 return {cleanKeys,exceptions};
}
