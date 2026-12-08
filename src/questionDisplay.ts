/** A human-readable label is separate from the stable mapping ID used by imports/assessments. */
export type QuestionDisplayInfo = {
  series:string; skill:string; sourceId?:string; paperCode?:string; questionNumber?:string;
};

export function formatQuestionTitle(q:QuestionDisplayInfo):string {
  const source=(q.sourceId??"").trim();
  // Historic question IDs: 2022_3H_Q23a
  const legacy=source.match(/^20\d{2}_([123][FH])_(Q\d+[a-z0-9]*)$/i);
  // Enhanced Mapping IDs: EDX-F-NOVEMBER2022-1F-Q09B (and future exam boards)
  const enhanced=source.match(/^[a-z]+-[FH]-[a-z]+20\d{2}-([123][FH])-(Q\d+[a-z0-9]*)$/i);
  const paper=q.paperCode?.trim()||legacy?.[1]||enhanced?.[1]||"";
  const rawQuestion=legacy?.[2]||enhanced?.[2]||source||q.questionNumber?.trim()||"";
  const normalQuestion=rawQuestion.replace(/^Q0*(\d+)([a-z0-9]*)$/i,(_,number:string,suffix:string)=>`Q${String(Number(number)).padStart(2,"0")}${suffix.toLowerCase()}`);
  const reference=[q.series?.trim(),paper.toUpperCase()].filter(Boolean).join(" ");
  const displayReference=reference&&normalQuestion?`${reference} - ${normalQuestion}`:reference||normalQuestion||"Question";
  const skill=q.skill.replace(/\b[a-z]/g,letter=>letter.toUpperCase());
  return skill?`${displayReference} - ${skill}`:displayReference;
}

// The result heading contains the original skill wording. Hide only exact
// repetitions of its labels, not distinct canonical skills or parent skills.
export function additionalQuestionSkillLabels(titleSkill:string,labels:readonly string[]):string[]{
 const normalise=(label:string)=>label.normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();
 const seen=new Set([normalise(titleSkill),...titleSkill.split(";").map(normalise)]);
 return labels.filter(label=>{
  const key=normalise(label);
  if(!key||seen.has(key))return false;
  seen.add(key);
  return true;
 });
}
