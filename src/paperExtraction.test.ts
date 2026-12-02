import {describe,it,expect} from "vitest";
import {makeReviewDrafts,isReviewable,findQuestionAnchors,findMarkSchemeStartPage,totalMarks,type TextLine} from "./paperExtraction";
import type {MappingRow} from "./EnhancedMappingImporter";
const row=(code:string,marks:number):MappingRow=>({id:"EDX-F-NOVEMBER2022-1F-"+code.toUpperCase(),board:"Edexcel",tier:"Foundation",series:"November 2022",paper:"1F",question:code,topic:"Number",strands:"Number; Ratio",skills:"Ratio and algebra",review:"Mapped",excelRow:2,marks,ao:"AO2",spec:"R1",gradePercent:{1:24,2:43,3:60,4:77,5:88}});
describe("staged question extraction proposals",()=>{
 it("groups multipart mappings and preserves marks",()=>{
  const lines:TextLine[]=[{page:3,top:.12,left:.1,text:"7 Use this information"},{page:4,top:.18,left:.08,text:"8 Work out the answer"}];
  const drafts=makeReviewDrafts([row("Q07a",1),row("Q07bi",1),row("Q07bii",2),row("Q08",3)],lines,lines);
  expect(drafts.map(x=>x.number)).toEqual([7,8]);
  expect(drafts[0].parts).toHaveLength(3);
  expect(totalMarks(drafts)).toBe(7);
  expect(drafts[0].question.page).toBe(3);
  expect(drafts[0].questionDetected).toBe(true);
  expect(drafts[0].approved).toBe(false);
 });
 it("skips Pearson's numbered examiner guidance and starts marking at the actual table",()=>{
  const paper:TextLine[]=[{page:2,top:.12,left:.09,text:"1 Write 0.3 as a fraction."},{page:2,top:.35,left:.09,text:"2 Work out 3 squared."}];
  const scheme:TextLine[]=[
   {page:3,top:.15,left:.08,text:"1 All candidates must receive the same treatment."},
   {page:3,top:.42,left:.09,text:"2 All the marks on the mark scheme are designed to be awarded"},
   {page:4,top:.20,left:.08,text:"8 Probability"},
   {page:5,top:.18,left:.07,text:"M method mark"},
   {page:6,top:.08,left:.08,text:"Paper: 1MA1/1F"},
   {page:6,top:.13,left:.07,text:"Question Answer Mark Mark scheme Additional guidance"},
   {page:6,top:.17,left:.09,text:"1 3/10 B1 for 3/10"},
   {page:6,top:.33,left:.09,text:"2 9 B1 cao"}
  ];
  expect(findMarkSchemeStartPage(scheme)).toBe(6);
  const draft=makeReviewDrafts([row("Q01",1),row("Q02",1)],paper,scheme);
  expect(draft[0].mark.page).toBe(6);
  expect(draft[0].mark.top).toBeCloseTo(.152);
  expect(draft[0].mark.bottom).toBeCloseTo(.308);
  expect(draft[0].markDetected).toBe(true);
  expect(draft[1].mark.page).toBe(6);
  expect(makeReviewDrafts([row("Q01",1)],paper,scheme,6)[0].mark.page).toBe(6);
 });
 it("fails closed on schemes without a mark-table header",()=>{
  const guidance:TextLine[]=[{page:3,top:.16,left:.1,text:"1 All candidates must receive equal treatment."}];
  expect(findMarkSchemeStartPage(guidance)).toBeNull();
  const d=makeReviewDrafts([row("Q01",1)],[],guidance)[0];
  expect(d.markDetected).toBe(false);
 });
 it("does not treat an answer-column factor as the next question",()=>{
  const paper:TextLine[]=[{page:2,top:.2,left:.09,text:"2 Factorise"},{page:2,top:.5,left:.09,text:"3 Solve"}];
  const scheme:TextLine[]=[
   {page:6,top:.13,left:.09,text:"Question Answer Mark Mark scheme Additional guidance"},
   {page:6,top:.24,left:.095,text:"2 2 × 2 × 3 M1"},
   {page:6,top:.27,left:.187,text:"3 × 5 × 7 3 marks only"},
   {page:6,top:.62,left:.096,text:"3 x = 4 B1"}
  ];
  const drafts=makeReviewDrafts([row("Q02",2),row("Q03",1)],paper,scheme);
  expect(drafts[0].mark.bottom).toBeCloseTo(.598);
  expect(drafts[1].mark.top).toBeCloseTo(.602);
 });
 it("recovers missing Q5 from the printed total-for-question line on the page before Q6",()=>{
  const paper:TextLine[]=[
   {page:2,top:.46,left:.08,text:"4 Write down a factor of 60"},
   {page:2,top:.71,left:.12,text:"(Total for Question 4 is 1 mark)"},
   {page:3,top:.145,left:.51,text:"Simplify 3 × w × 5 × t"},
   {page:3,top:.33,left:.13,text:"(Total for Question 5 is 1 mark)"},
   {page:3,top:.42,left:.09,text:"6 Fay is planning a trip to a theme park"},
   {page:3,top:.91,left:.13,text:"(Total for Question 6 is 4 marks)"}
  ];
  const scheme:TextLine[]=[
   {page:6,top:.08,left:.06,text:"Question Answer Mark"},
   {page:6,top:.30,left:.09,text:"5 15wt B1"},
   {page:6,top:.47,left:.09,text:"6 108 B4"}
  ];
  const drafts=makeReviewDrafts([row("Q04",1),row("Q05",1),row("Q06",4)],paper,scheme);
  const q5=drafts.find(d=>d.number===5)!;
  expect(q5.questionDetected).toBe(false);
  expect(q5.questionInferred).toBe(true);
  expect(q5.question.page).toBe(3);
  expect(q5.question.top).toBeGreaterThan(.09);
  expect(q5.question.bottom).toBeLessThan(.42);
  expect(q5.markDetected).toBe(true);
  expect(isReviewable(q5,24,20)).toBe(true);
 });
 it("never defaults to a cover page or permits approving an unlocated question",()=>{
  const paper:TextLine[]=[
   {page:2,top:.18,left:.08,text:"4 Write a fraction"},
   {page:3,top:.41,left:.08,text:"6 Find the amount"}
  ];
  const scheme:TextLine[]=[
   {page:6,top:.08,left:.08,text:"Question Answer Mark"},
   {page:6,top:.19,left:.08,text:"4 one B1"},
   {page:6,top:.32,left:.08,text:"5 two B1"},
   {page:6,top:.50,left:.08,text:"6 three B1"}
  ];
  const q5=makeReviewDrafts([row("Q04",1),row("Q05",1),row("Q06",1)],paper,scheme)[1];
  expect(q5.question.page).toBe(3);
  expect(q5.questionInferred).toBe(false);
  expect(isReviewable(q5,24,20)).toBe(false);
  expect(isReviewable({...q5,questionManuallyAdjusted:true},24,20)).toBe(true);
 });
 it("ignores footer numbers and requires complete valid crops before approval",()=>{
  const lines:TextLine[]=[{page:1,top:.99,left:.02,text:"7"},{page:2,top:.1,left:.1,text:"7 Test"}];
  expect(findQuestionAnchors(lines,[7]).get(7)?.page).toBe(2);
  const d=makeReviewDrafts([row("Q07",2)],lines,[])[0];
  expect(d.markDetected).toBe(false);
  expect(isReviewable(d,10,10)).toBe(false);
  expect(isReviewable({...d,markManuallyAdjusted:true},10,10)).toBe(true);
  expect(isReviewable({...d,question:{page:30,top:0,bottom:1}},10,10)).toBe(false);
 });
});
