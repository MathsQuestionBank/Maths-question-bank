import {describe,it,expect} from "vitest";
import {matchesAssessmentObjective,paperNumbersForQualification,paperNumberFromCode,compareOriginalQuestionNumber,weightedGradePerformance,performanceAtGrade,averageQuestionPerformance,formatHistoricalGradePercent} from "./teacherQuestionStats";
const q=(questionNumber:string,id=questionNumber)=>({id,questionNumber,sourceId:`2022_2H_${questionNumber}`,series:"November 2022",paperCode:"2H"});
describe("paper filter and original question ordering",()=>{
 it("recognises paper 1, 2, 3 across tiers",()=>{
  expect(paperNumberFromCode("1F")).toBe(1);
  expect(paperNumberFromCode("2H")).toBe(2);
  expect(paperNumberFromCode("3F")).toBe(3);
  expect(paperNumberFromCode("Unknown")).toBe(null);
 });
 it("sorts question numbers numerically and lettered subparts correctly",()=>{
  const items=[q("Q10"),q("Q21b"),q("Q02"),q("Q21a"),q("Q05")];
  expect(items.sort((a,b)=>compareOriginalQuestionNumber(a,b)).map(x=>x.questionNumber)).toEqual(["Q02","Q05","Q10","Q21a","Q21b"]);
  expect(items.sort((a,b)=>compareOriginalQuestionNumber(a,b,true)).map(x=>x.questionNumber)).toEqual(["Q21b","Q21a","Q10","Q05","Q02"]);
 });
 it("keeps unknown question numbers at the end",()=>{
  const unknown={id:"unknown",sourceId:undefined,questionNumber:undefined,series:"June 2022",paperCode:"1F"};
  expect(compareOriginalQuestionNumber(unknown,q("Q03"))).toBeGreaterThan(0);
  expect(compareOriginalQuestionNumber(unknown,q("Q03"),true)).toBeGreaterThan(0);
 });
});
describe("historic grade performance",()=>{
 it("weights complete multipart data by available marks",()=>{
  expect(weightedGradePerformance([{marks:2,gradePerformance:{9:80}},{marks:3,gradePerformance:{9:60}}],9)).toBe(68);
 });
 it("does not imply a complete-question mean when data is missing",()=>{
  expect(weightedGradePerformance([{marks:2,gradePerformance:{9:80}},{marks:3,gradePerformance:{9:null}}],9)).toBeNull();
  expect(weightedGradePerformance([{marks:2,gradePerformance:{9:null}}],9)).toBeNull();
 });
 it("retains real zero percentages",()=>{
  expect(weightedGradePerformance([{marks:2,gradePerformance:{9:0}}],9)).toBe(0);
 });
});

describe("student-result performance semantics",()=>{
 it("preserves a full reported grade 1–9 profile and treats g7 = 25 as average mark share",()=>{
  const values=[0,1,3,8,12,18,25,48,72],part={marks:5,gradePerformance:Object.fromEntries(values.map((v,i)=>[i+1,v]))},before=JSON.stringify(part);
  for(let grade=1;grade<=9;grade++)expect(weightedGradePerformance([part],grade)).toBe(values[grade-1]);
  expect(performanceAtGrade(part,7)).toBe(25);expect(JSON.stringify(part)).toBe(before);
  expect(averageQuestionPerformance([part],"Higher")).toBe(20.8); // unweighted across all 9 reported groups, never a pupil-weighted mean
 });
 it("rejects invalid percentages, student grades and part marks without replacing true zero",()=>{
  for(const value of [NaN,Infinity,-1,101])expect(performanceAtGrade({gradePerformance:{7:value}},7)).toBeNull();
  for(const grade of [0,10,6.5,NaN])expect(weightedGradePerformance([{marks:2,gradePerformance:{[grade]:50}}],grade)).toBeNull();
  for(const marks of [0,-1,Infinity,NaN])expect(weightedGradePerformance([{marks,gradePerformance:{7:50}}],7)).toBeNull();
 });
});


describe("historical percentage display",()=>{
 it("rounds display to at most two decimal places without padding or mutating precision",()=>{
  const raw=77.8559249786871, part={gradePerformance:{4:raw}};
  expect(formatHistoricalGradePercent(performanceAtGrade(part,4))).toBe("77.86%");
  expect(formatHistoricalGradePercent(2.33)).toBe("2.33%");
  expect(formatHistoricalGradePercent(72.5)).toBe("72.5%");
  expect(formatHistoricalGradePercent(44)).toBe("44%");
  expect(formatHistoricalGradePercent(0)).toBe("0%");
  expect(formatHistoricalGradePercent(100)).toBe("100%");
  expect(performanceAtGrade(part,4)).toBe(raw);
 });
 it("keeps unknown and invalid data distinct from real zero",()=>{
  for(const value of [NaN,Infinity,-1,101,null]) expect(formatHistoricalGradePercent(value)).toBe("—");
  expect(formatHistoricalGradePercent(null,"No data")).toBe("No data");
 });
});


describe("qualification-aware paper and AO filters",()=>{
 it("accepts only qualification-specific normalized paper identifiers",()=>{
  expect(paperNumberFromCode(" 2 ","Level 2 Further Mathematics")).toBe(2);
  expect(paperNumberFromCode("1","Level 2 Further Mathematics")).toBe(1);
  expect(paperNumberFromCode("2h","GCSE Statistics")).toBe(2);
  expect(paperNumberFromCode("1H","Level 2 Further Mathematics")).toBeNull();
  expect(paperNumberFromCode("3H","GCSE Statistics")).toBeNull();
  expect(paperNumberFromCode("1","GCSE Mathematics")).toBeNull();
  expect(paperNumbersForQualification("GCSE Mathematics")).toEqual([1,2,3]);
  expect(paperNumbersForQualification("GCSE Statistics")).toEqual([1,2]);
  expect(paperNumbersForQualification("Level 2 Further Mathematics")).toEqual([1,2]);
 });
 it("includes exactly mapped AO tokens without substring matches",()=>{
  for(const selected of ["AO1","AO2","AO3"])expect(matchesAssessmentObjective("AO1, AO2, AO3",selected)).toBe(true);
  expect(matchesAssessmentObjective("AO1, AO2","AO3")).toBe(false);
  expect(matchesAssessmentObjective("AO30","AO3")).toBe(false);
  expect(matchesAssessmentObjective("Unmapped","AO3")).toBe(false);
  expect(matchesAssessmentObjective("","All")).toBe(true);
 });
});
