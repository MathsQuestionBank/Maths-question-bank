import {calculateExamFrequency,type ExamPaper,type ExamQuestion,type FrequencyScope} from "./examFrequency";

// Match verified canonical identities only. Review-partitioned identities must
// not be collapsed across tiers. Membership keys are supplied by the caller.
export function calculateExamCrossover(papers:ExamPaper[],questions:ExamQuestion[],scope:Omit<FrequencyScope,"tier">){
 const foundation=calculateExamFrequency(papers,questions,{...scope,tier:"Foundation"});
 const higher=calculateExamFrequency(papers,questions,{...scope,tier:"Higher"});
 const higherByKey=new Map(higher.rankings.map(row=>[row.key,row]));
 const rankings=foundation.rankings.flatMap(f=>{
  const h=higherByKey.get(f.key);
  return h?[{key:f.key,label:f.label,foundation:f,higher:h,sharedFrequency:Math.min(f.paperFrequency,h.paperFrequency)}]:[];
 }).sort((a,b)=>b.sharedFrequency-a.sharedFrequency||b.foundation.paperFrequency+b.higher.paperFrequency-a.foundation.paperFrequency-a.higher.paperFrequency||a.key.localeCompare(b.key));
 return {foundationPaperCount:foundation.paperCount,higherPaperCount:higher.paperCount,rankings};
}
