import {calculateExamFrequency, type ExamPaper, type ExamQuestion} from "./examFrequency";
import {insightSkillRowKey} from "./insightsSkills";
import type {BankQuestion} from "./questionData";
import {displayedQuestionSkills, type buildQuestionSkillIndex} from "./questionSkillSearch";

export function edexcelFrequencyInputs(questions:readonly BankQuestion[], skillIndex:ReturnType<typeof buildQuestionSkillIndex>){
 const papers=new Map<string,ExamPaper>();
 const rows:ExamQuestion[]=[];
 for(const q of questions){
  if(q.examBoard!=="Edexcel"||q.qualification!=="GCSE Mathematics"||!q.paperId||!q.paperCode||
   !/^[123][FH]$/i.test(q.paperCode)||q.originalContent||q.shadowPaperId||q.shadowOfQuestionId||q.shadowPublicationState)continue;
  papers.set(q.paperId,{id:q.paperId,exam_board:"Edexcel",qualification:"GCSE Mathematics",tier:q.tier,series:q.series,paper_code:q.paperCode});
  rows.push({id:q.id,paper_id:q.paperId,question_number:q.questionNumber??q.id,topic:q.topic,skill:q.skill,
   skillMemberships:displayedQuestionSkills(q,skillIndex).map(s=>({key:insightSkillRowKey(s,q.topic,q.tier),label:s.label})),
   marks:q.marks,shadow_paper_id:null,shadow_of_question_id:null});
 }
 return {papers:[...papers.values()],rows};
}

export function teacherPaperFrequency(inputs:ReturnType<typeof edexcelFrequencyInputs>,tier:"Foundation"|"Higher",calculator:"calculator"|"non-calculator"|undefined,level:"topic"|"skill"){
 const result=calculateExamFrequency(inputs.papers,inputs.rows,{examBoard:"Edexcel",qualification:"GCSE Mathematics",tier,calculator},level);
 return {...result,rankings:result.rankings.filter(row=>!/^(unknown|unspecified|unmapped|unclassified)$/i.test(row.label))};
}
