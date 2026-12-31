import { describe, expect, it, vi } from "vitest";
// Rendering and cover geometry never need a live database client.
vi.mock("./supabase",()=>({supabase:{}}));
import { renderToStaticMarkup } from "react-dom/server";
import AssessmentPaper from "./AssessmentPaper";
import { assessmentPrintAssets } from "./assessmentExport";
import { buildAssessmentGroups } from "./assessmentGroups";
import type { BankQuestion } from "./questionData";

const part=(id:string,suffix:string,marks:number):BankQuestion=>({
 id,sourceId:`2023_1H_Q17${suffix}`,questionNumber:`Q17${suffix}`,marks,originalContent:true,
 topic:"Algebra",skill:"Equations",tier:"Higher",grade:6,calculator:false,series:"June 2023",ao:"AO1",challenge:"Standard",tags:[],gradePerformance:{},
 prompt:`(${suffix}) Solve x² + ${marks} = 7.`,answer:`(${suffix}) Award ${marks} marks for x² = ${7-marks}.`,
 imageCrops:{question:{top:0,right:0,bottom:0,left:0},mark:{top:0,right:0,bottom:0,left:0}},cropReview:{question:"approved",mark:"approved"}
});
describe("multipart text assessment exports",()=>{
 it("keeps every original text part and its marking guidance once under the matching parent number",()=>{
  const questions=[part("a","a",2),part("b","b",3)];
  const groups=buildAssessmentGroups(questions,["b","a"]);
  const html=renderToStaticMarkup(<AssessmentPaper groups={groups} allQuestions={questions} mode="both" sequential cover={false} title="Algebra assessment" minutes={20} total={5} tier="Higher" calculator="Any" includeName={false} includeClass={false} replaceSourceTotals masks={{}} onReview={()=>{}} onRemove={()=>{}} teacherSourceMode="inline" performanceGrade="All grades" printTeacherStats={false}/>);
  for(const question of questions){
   expect(html.split(question.prompt)).toHaveLength(2);
   expect(html.split(question.answer)).toHaveLength(2);
  }
  expect(html.match(/class="assessment-question-number">Question 1</g)).toHaveLength(2);
  expect(html).not.toContain("Question 17");
  expect(html.indexOf(questions[0].prompt)).toBeLessThan(html.indexOf(questions[1].prompt));
 });
});

describe("mark scheme numbering fallback",()=>{
 it("preserves the source image and distinguishes its original number from the assessment number",()=>{
  const question={...part("a","a",2),markSchemeUrl:"https://example.com/mark.png"};
  const groups=buildAssessmentGroups([question],["a"]);
  const assets=assessmentPrintAssets(groups,"marks",true);
  expect(assets).toHaveLength(1);
  const html=renderToStaticMarkup(<AssessmentPaper groups={groups} allQuestions={[question]} mode="marks" sequential cover={false} title="Assessment" minutes={20} total={2} tier="Higher" calculator="Any" includeName={false} includeClass={false} replaceSourceTotals masks={{}} numberingResults={{[assets[0].maskKey]:{status:"unsupported",reason:"Uncertain source number"}}} onReview={()=>{}} onRemove={()=>{}} teacherSourceMode="inline" performanceGrade="All grades" printTeacherStats={false}/>);
  expect(html).toContain('Question 1</strong>');
  expect(html).toContain("Original source question 17");
  expect(html).toContain("https://example.com/mark.png");
  expect(html).toContain("Review original print");
  expect(html).not.toContain("mqb-auto-number-mask");
 });
});

describe("approved shadow marking guidance in exports",()=>{
 it("prints the original crop and corrected guidance once in a mark scheme, never in a student paper",()=>{
  const hash="bf0ef07dbea28e9c66521182d9edd78ce1cdeeb9be69d73048b7fe831fef678a";
  const guidance={version:1 as const,approvalEventId:42,sourceMarkSha256:hash,
   text:"Q1 totals five marks (1 + 2 + 2). M1: 5(3y³ + 2xy²) or y²(15y + 10x). A1: 5y²(3y + 2x)."};
  const parts=[part("a","a",1),part("b","b",2),part("c","c",2)]
   .map(item=>({...item,originalContent:false,shadowMarkingGuidance:guidance,
    markSchemeUrl:`https://example.test/mark-${hash}.png`,markSchemePath:`drafts/Q01/mark-${hash}.png`,
    questionUrl:"https://example.test/question.png",questionPath:"drafts/Q01/question.png"}));
  const groups=buildAssessmentGroups(parts,["a","b","c"]);
  const render=(mode:"marks"|"questions")=>renderToStaticMarkup(<AssessmentPaper groups={groups} allQuestions={parts} mode={mode} sequential={false} cover={false} title="June 2022 2H" minutes={90} total={5} tier="Higher" calculator="Any" includeName={false} includeClass={false} replaceSourceTotals masks={{}} onReview={()=>{}} onRemove={()=>{}} teacherSourceMode="inline" performanceGrade="All grades" printTeacherStats={false}/>);
  const marks=render("marks");
  expect(marks).toContain(`mark-${hash}.png`);
  expect(marks).toContain("5(3y³ + 2xy²)");
  expect(marks).toContain("y²(15y + 10x)");
  expect(marks.match(/Approved teacher marking guidance/g)).toHaveLength(1);
  expect(render("questions")).not.toContain("Approved teacher marking guidance");
 });
});
