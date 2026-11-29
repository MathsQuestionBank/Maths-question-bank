export type BoundaryTier="Foundation"|"Higher";
export type BoundaryPerformance={raw:Record<string,unknown>;tier:string;series:string;paper:string;question:string;marks:number;common:boolean};
export type BoundaryPart={id:string;tier:BoundaryTier;marks:number;series:string;paperCode?:string;questionNumber?:string;examBoard?:string;shadowPaperId?:string;boundaryPerformance?:BoundaryPerformance};
export type VerifiedCrossover={foundationId:string;higherId:string};
export function readBoundaryPerformance(value:unknown):BoundaryPerformance|undefined{
 if(!value||typeof value!=="object")return undefined;
 const p=value as BoundaryPerformance;
 if(!p.raw||typeof p.raw!=="object"||Array.isArray(p.raw)||!["Foundation","Higher"].includes(p.tier)||typeof p.series!=="string"||typeof p.paper!=="string"||typeof p.question!=="string"||!Number.isInteger(p.marks)||p.marks<=0||typeof p.common!=="boolean")return undefined;
 return p;
}
const normalized=(q:string)=>q.trim().toUpperCase().replace(/^Q0*/,"Q");
function validPerformance(q:BoundaryPart,tier:BoundaryTier){
 const p=q.boundaryPerformance;
 return !q.shadowPaperId&&q.examBoard==="Edexcel"&&q.tier===tier&&p&&p.tier===tier&&p.series===q.series&&p.paper===q.paperCode&&p.marks===q.marks&&normalized(p.question)===normalized(q.questionNumber||"")?p:undefined;
}
export function estimateGradeBoundaries(parts:readonly BoundaryPart[],tier:BoundaryTier,all:readonly BoundaryPart[]=parts,verified:readonly VerifiedCrossover[]=[]){
 const grades=tier==="Foundation"?["5","4","3","2","1","U"]:["9","8","7","6","5","4","3","U"];
 const byId=new Map(all.map(q=>[q.id,q]));
 const unique=[...new Map(parts.map(q=>[q.id,q])).values()];
 const sources=unique.map(q=>{
  let source=q;
  if(q.tier!==tier){
   const links=verified.filter(l=>q.tier==="Foundation"?l.foundationId===q.id:l.higherId===q.id);
   const l=links.length===1?links[0]:undefined;
   const other=l?byId.get(tier==="Foundation"?l.foundationId:l.higherId):undefined;
   if(!other||!validPerformance(q,q.tier)?.common||!validPerformance(other,tier)?.common||other.series!==q.series||other.marks!==q.marks||other.paperCode?.[0]!==q.paperCode?.[0]||verified.filter(x=>tier==="Foundation"?x.foundationId===other.id:x.higherId===other.id).length!==1)return {id:q.id,sourceId:null,performance:undefined};
   source=other;
  }
  const performance=validPerformance(source,tier);
  return {id:q.id,sourceId:performance?source.id:null,performance};
 });
 const totals=grades.map(grade=>{
  let total=0;const missing:string[]=[];
  for(const s of sources){const v=s.performance?.raw[grade];if(typeof v!=="number"||!Number.isFinite(v)||v<0||v>(s.performance?.marks??0))missing.push(s.id);else total+=v;}
  return {grade,total:unique.length&&!missing.length?Math.round(total*1e8)/1e8:null,missing};
 });
 const rows=totals.map((r,i)=>{
  const below=totals[i+1]?.total;
  const midpoint=r.grade!=="U"&&r.total!==null&&typeof below==="number"&&r.total>=below?Math.round((r.total+below)/2*1e8)/1e8:null;
  return {...r,midpoint,minimumMark:midpoint===null?null:Math.ceil(midpoint)};
 });
 const warnings:string[]=[];
 if(!unique.length)warnings.push("No questions selected.");
 if(rows.some(r=>r.missing.length))warnings.push("Missing or unverified tier-specific data; affected boundaries are unavailable.");
 if(totals.some((r,i)=>r.total!==null&&typeof totals[i+1]?.total==="number"&&r.total<totals[i+1].total!))warnings.push("Historical grade totals are not ordered; affected boundaries are unavailable.");
 const available=rows.filter(r=>r.minimumMark!==null);
 if(available.some((r,i)=>i>0&&r.minimumMark===available[i-1].minimumMark))warnings.push("Some grades share a whole-mark threshold.");
 return {tier,totalMarks:unique.reduce((n,q)=>n+q.marks,0),rows,sources:sources.map(({id,sourceId})=>({id,sourceId})),warnings};
}
