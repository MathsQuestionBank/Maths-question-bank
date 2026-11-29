import {describe,it,expect} from "vitest";
import JSZip from "jszip";
import {buildGradeBoundaryWorkbook} from "./gradeBoundaryWorkbook";
import type {BankQuestion} from "./questionData";
import type {AssessmentGroup} from "./assessmentGroups";
const q:BankQuestion={id:"a",topic:"Ratio",grade:0,calculator:false,ao:"AO1",challenge:"Standard",prompt:"Test question",answer:"Test answer",tags:[],gradePerformance:{},imageCrops:{question:{top:0,right:0,bottom:0,left:0},mark:{top:0,right:0,bottom:0,left:0}},cropReview:{question:"unreviewed",mark:"unreviewed"},tier:"Higher",series:"June 2024",paperCode:"1H",questionNumber:"Q01",examBoard:"Edexcel",marks:4,skill:"Ratio & proportion",boundaryPerformance:{raw:{"9":3.8,"8":3.2},tier:"Higher",series:"June 2024",paper:"1H",question:"Q1",marks:4,common:false}};
const group={key:"a",question:q,parts:[q],marks:4,label:"Q1"} as AssessmentGroup;
describe("boundary Excel export",()=>{
 it("includes raw data, exact midpoint, and formulas with incomplete data guards",async()=>{
  const zip=await JSZip.loadAsync(await buildGradeBoundaryWorkbook([group],[q],"Higher","Test & assessment"));
  const workbook=await zip.file("xl/workbook.xml")!.async("string");
  const summary=await zip.file("xl/worksheets/sheet1.xml")!.async("string");
  const source=await zip.file("xl/worksheets/sheet2.xml")!.async("string");
  expect(workbook).toContain('name="Grade boundaries"');
  expect(workbook).not.toContain("Class QLA");
  expect(summary).toContain("<v>3.5</v>");
  expect(summary).toContain("ISNUMBER");
  expect(summary).toContain("Teacher override");
  expect(source).toContain("Ratio &amp; proportion");
  expect(source).not.toContain('r="G2"');
 });
 it("optionally includes class QLA and checks complete valid marks and ordered boundaries",async()=>{
  const zip=await JSZip.loadAsync(await buildGradeBoundaryWorkbook([group],[q],"Higher","Test",true));
  const sheet=await zip.file("xl/worksheets/sheet3.xml")!.async("string");
  expect(sheet).toContain("Class average");
  expect(sheet).toContain("COUNT(B3:B3)");
  expect(sheet).toContain("MOD(");
  expect(sheet).toContain("Grade boundaries");
 });
});
