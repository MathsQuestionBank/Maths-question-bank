import type {PilotManifest,PilotPart} from "./qualificationPilotIntake";

/** Read-only publication planning. This does not approve, upload or publish.
 * Source images are shared by all parts of a parent question until separately
 * cropped and reviewed. Never manufacture an individual-part image. */
export function pilotPublicationPlan(manifest:PilotManifest){
 const paperKeys=new Set<string>();
 return manifest.papers.map(paper=>{
  const further=paper.qualification==="Level 2 Further Mathematics";
  const stats=paper.qualification==="GCSE Statistics";
  if(!(further&&paper.exam_board==="AQA"&&paper.tier==="Untiered"&&/^[12]$/.test(paper.paper_code)||stats&&paper.exam_board==="Edexcel"&&paper.tier==="Higher"&&/^[12]H$/.test(paper.paper_code)))throw Error("Unsupported pilot paper.");
  const key=[paper.specification_code,paper.series,paper.paper_code].join("/");
  if(paperKeys.has(key))throw Error("Duplicate pilot paper.");paperKeys.add(key);
  const seen=new Set<string>();
  let marks=0,parts=0;
  const issues:string[]=[];
  const items=paper.questions.map((question,i)=>{
   if(question.number!==i+1)throw Error("Non-contiguous question numbering.");
   const mapped=question.parts.map((part:PilotPart)=>{
    const ref=part.question_number.toLowerCase();
    if(seen.has(ref)||!new RegExp("^"+question.number+"(?:[a-z](?:i{1,3}|iv|v|vi{0,3}|ix|x)?)?$","i").test(ref))throw Error("Duplicate or mismatched part: "+ref);
    if(question.parts.length>1&&ref===String(question.number))throw Error("Whole-question and part allocations overlap.");
    seen.add(ref);marks+=part.marks;parts++;
    if(!part.topic?.trim()||part.requires_topic_review)issues.push(part.source_id+": topic review required");
    const allowed=further?["AO1","AO2"]:["AO1","AO2","AO3"];
    const aos=part.assessment_objectives??[];
    const allocation=part.assessment_objective_marks??{};
    if(!aos.length||new Set(aos).size!==aos.length||aos.some(ao=>!allowed.includes(ao))||Object.entries(allocation).some(([ao,n])=>!allowed.includes(ao)||!Number.isInteger(n)||n<0||(n>0)!==aos.includes(ao))||aos.some(ao=>!(allocation[ao]>0))||Object.values(allocation).reduce((a,b)=>a+b,0)!==part.marks)issues.push(part.source_id+": assessment-objective allocation requires review");
    const calculator=stats||paper.paper_code==="2";
    if(part.calculator!==calculator)issues.push(part.source_id+": calculator classification requires review");
    return {id:part.source_id,question:part.question_number,marks:part.marks,ao:allowed.filter(ao=>aos.includes(ao)).join(", "),topic:part.topic,skill:part.skill,tags:[...new Set([...(part.tags??[]),...(part.topic?[part.topic]:[])])],spec:typeof part.specification_refs==="string"?part.specification_refs:JSON.stringify(part.specification_refs??{}),source_topic:part.source_topic??null,grade_percent:part.grade_performance,assessment_objective_marks:allocation,calculator,...(stats&&paper.series==="June 2024"&&part.source_mapping?{original_skill:part.source_mapping.skill,mapping_basis:`Pearson Higher Questions row ${part.source_mapping.row}`,mapping_review:part.source_mapping.correction??""}:{})};
   });
   if(mapped.reduce((sum,p)=>sum+p.marks,0)!==question.marks)throw Error("Question mark mismatch.");
   return {number:question.number,approved:false as const,question_asset:question.question_asset,mark_asset:question.mark_asset,selection_policy:"whole-parent-only" as const,parts:mapped};
  });
  if(marks!==80)throw Error("Pilot paper must total 80 marks.");
  return {key,board:paper.exam_board,qualification:paper.qualification,series:paper.series,code:paper.paper_code,tier:paper.tier,questions:items.length,parts,marks,issues,items,publicationStatus:"awaiting-visual-approval" as const};
 });
}
