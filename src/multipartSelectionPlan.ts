// Pure planning core. No production caller until trusted review loading and
// verified rendering are implemented. Legacy selection remains whole-family.
export type Part = {id:string;marks:number;requires:readonly string[]|null;resources:readonly string[]|null;dependencyApproved:boolean;questionCropApproved:boolean;markCropApproved:boolean};
export type Resource = {id:string;approved:boolean;producerId?:string};
export type Family = {revision:string;parts:readonly Part[];resources:readonly Resource[]};
export type Selection = {mode:"whole"|"parts";requestedIds:string[];assessedIds:string[];prerequisiteIds:string[];resourceIds:string[];marks:number;revision:string;reason?:string};
export function planMultipartSelection(family:Family,requested:readonly string[],mode:"whole"|"parts"="whole",savedRevision?:string):Selection{
 const {parts,resources,revision}=family;
 const byId=new Map(parts.map(p=>[p.id,p])),order=new Map(parts.map((p,i)=>[p.id,i])),byResource=new Map(resources.map(r=>[r.id,r]));
 if(!parts.length||!revision||byId.size!==parts.length||byResource.size!==resources.length||parts.some(p=>!p.id||!Number.isInteger(p.marks)||p.marks<=0)||resources.some(r=>!r.id))throw Error("Invalid family inventory");
 const wanted=[...new Set(requested)];
 if(!wanted.length||wanted.some(id=>!byId.has(id)))throw Error("Unknown or empty selection");
 if(savedRevision!==undefined&&savedRevision!==revision)throw Error("Saved part review is stale; explicit repair required");
 const whole=(reason?:string):Selection=>({mode:"whole",requestedIds:wanted,assessedIds:parts.map(p=>p.id),prerequisiteIds:[],resourceIds:[],marks:parts.reduce((s,p)=>s+p.marks,0),revision,reason});
 if(mode==="whole")return whole();
 const included=new Set<string>(),used=new Set<string>();
 function visit(id:string){
  if(included.has(id))return;
  const p=byId.get(id);
  if(!p||!p.dependencyApproved||!p.questionCropApproved||!p.markCropApproved||!Array.isArray(p.requires)||!Array.isArray(p.resources))throw Error("Part review or crop approval missing");
  function requireEarlier(dep:string){
   if(!byId.has(dep)||order.get(dep)!>=order.get(id)!)throw Error("Prerequisite is unknown or not earlier");
   visit(dep);
  }
  for(const dep of p.requires)requireEarlier(dep);
  for(const key of p.resources){
   const resource=byResource.get(key);
   if(!resource?.approved)throw Error("Shared resource not approved");
   if(resource.producerId!==undefined)requireEarlier(resource.producerId);
   used.add(key);
  }
  included.add(id);
 }
 try{for(const id of wanted)visit(id)}
 catch(e){if(savedRevision!==undefined)throw e;return whole(e instanceof Error?e.message:"Unverified part selection")}
 const assessed=parts.filter(p=>included.has(p.id));
 return {mode:"parts",requestedIds:parts.filter(p=>wanted.includes(p.id)).map(p=>p.id),assessedIds:assessed.map(p=>p.id),prerequisiteIds:assessed.filter(p=>!wanted.includes(p.id)).map(p=>p.id),resourceIds:resources.filter(r=>used.has(r.id)).map(r=>r.id),marks:assessed.reduce((s,p)=>s+p.marks,0),revision};
}
