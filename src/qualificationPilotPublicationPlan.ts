import type {PilotManifest,PilotPart} from "./qualificationPilotIntake";

// Explicit teacher decisions for the already-staged June 2024 AQA archive.
// Match both the immutable source ID and its previous mapping so a different
// archive cannot silently inherit a decision intended for these questions.
const furtherTeacherDecisions:Record<string,{fromTopic:string;fromSkill:string;topic:string;skill:string}>= {
 "AQA/Level 2 Further Mathematics/June 2024/1/16":{fromTopic:"Number",fromSkill:"Circle Theorem ratio",topic:"Geometry",skill:"Circle theorems"},
 "AQA/Level 2 Further Mathematics/June 2024/1/20":{fromTopic:"Algebra",fromSkill:"Graphical solution of quadratic and linear",topic:"Algebra",skill:"Solve a quadratic graphically"},
 "AQA/Level 2 Further Mathematics/June 2024/2/12b":{fromTopic:"Number",fromSkill:"Solve quadratic equation",topic:"Algebra",skill:"Line/circle intersection by solving quadratic and substituting"},
};
const statisticsTeacherDecisions:Record<string,{fromTopic:string;fromSkill:string;topic:string;skill:string;secondary:string}>= {
 "Edexcel/GCSE Statistics/June 2024/2H/08":{fromTopic:"Probability",fromSkill:"Characteristics of a normal distribution",topic:"Data collection and presentation",skill:"Evaluate plans for data collection and presentation",secondary:"Normal distribution"},
};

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
    const decision=further&&paper.series==="June 2024"?furtherTeacherDecisions[part.source_id]:undefined;
    const statsDecision=stats&&paper.series==="June 2024"?statisticsTeacherDecisions[part.source_id]:undefined;
    const unresolvedStats=!!statsDecision&&part.topic===statsDecision.fromTopic&&part.skill===statsDecision.fromSkill&&part.requires_topic_review===true;
    const resolvedStats=!!statsDecision&&part.topic===statsDecision.topic&&part.skill===statsDecision.skill&&part.requires_topic_review!==true&&part.source_mapping?.skill===statsDecision.fromSkill&&part.source_mapping?.correction?.startsWith("Owner decision for Pearson June 2024 1ST0/2H Q8:");
    if(decision&&(part.topic!==decision.fromTopic||part.skill!==decision.fromSkill||!part.requires_topic_review)||statsDecision&&!unresolvedStats&&!resolvedStats)throw Error("The recorded teacher decision no longer matches the staged mapping: "+part.source_id);
    const topic=decision?.topic??(unresolvedStats?statsDecision?.topic:undefined)??part.topic,skill=decision?.skill??(unresolvedStats?statsDecision?.skill:undefined)??part.skill;
    if(!topic?.trim()||part.requires_topic_review&&!decision&&!statsDecision)issues.push(part.source_id+": topic review required");
    const allowed=further?["AO1","AO2"]:["AO1","AO2","AO3"];
    const aos=part.assessment_objectives??[];
    const allocation=part.assessment_objective_marks??{};
    if(!aos.length||new Set(aos).size!==aos.length||aos.some(ao=>!allowed.includes(ao))||Object.entries(allocation).some(([ao,n])=>!allowed.includes(ao)||!Number.isInteger(n)||n<0||(n>0)!==aos.includes(ao))||aos.some(ao=>!(allocation[ao]>0))||Object.values(allocation).reduce((a,b)=>a+b,0)!==part.marks)issues.push(part.source_id+": assessment-objective allocation requires review");
    const calculator=stats||paper.paper_code==="2";
    if(part.calculator!==calculator)issues.push(part.source_id+": calculator classification requires review");
    return {id:part.source_id,question:part.question_number,marks:part.marks,ao:allowed.filter(ao=>aos.includes(ao)).join(", "),topic,skill,tags:[...new Set([...(part.tags??[]),...(topic?[topic]:[]),...(statsDecision?[statsDecision.secondary]:[])])],spec:typeof part.specification_refs==="string"?part.specification_refs:JSON.stringify(part.specification_refs??{}),source_topic:part.source_topic??null,grade_percent:part.grade_performance,assessment_objective_marks:allocation,calculator,...(decision?{original_skill:part.skill,mapping_review:"Owner teacher decision for the staged June 2024 AQA paper"}:statsDecision?{original_skill:part.source_mapping?.skill??part.skill,mapping_basis:`Pearson Higher Questions row ${part.source_mapping?.row??"unknown"}`,mapping_review:part.source_mapping?.correction??"Owner decision: Data collection and presentation primary; Normal distribution secondary"}:stats&&paper.series==="June 2024"&&part.source_mapping?{original_skill:part.source_mapping.skill,mapping_basis:`Pearson Higher Questions row ${part.source_mapping.row}`,mapping_review:part.source_mapping.correction??""}:{})};
   });
   if(mapped.reduce((sum,p)=>sum+p.marks,0)!==question.marks)throw Error("Question mark mismatch.");
   return {number:question.number,approved:false as const,question_asset:question.question_asset,mark_asset:question.mark_asset,selection_policy:"whole-parent-only" as const,parts:mapped};
  });
  if(marks!==80)throw Error("Pilot paper must total 80 marks.");
  return {key,board:paper.exam_board,qualification:paper.qualification,series:paper.series,code:paper.paper_code,tier:paper.tier,questions:items.length,parts,marks,issues,items,publicationStatus:"awaiting-visual-approval" as const};
 });
}
