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
 it("sizes mark formatting and grade formulas to the requested class",async()=>{
  const zip=await JSZip.loadAsync(await buildGradeBoundaryWorkbook([group],[q],"Higher","Test",true,12));
  const sheet=await zip.file("xl/worksheets/sheet3.xml")!.async("string");
  const styles=await zip.file("xl/styles.xml")!.async("string");
  expect(sheet).toContain('sqref="B3:B14"');
  expect(sheet).toContain('sqref="B15:B15"');
  expect(sheet).toContain('r="E14"');
  expect(sheet).not.toContain('r="E15"');
  expect(sheet).toContain("B3:B14");
  expect(sheet).toContain('stopIfTrue="1"');
  expect(sheet).toContain('dxfId="0" priority="1"');
  expect(sheet).toContain("ISBLANK");
  expect(sheet).toContain('xSplit="1" ySplit="2"');
  expect(styles).toContain('rgb="FF00B0F0"');
  expect(styles).toContain('textRotation="90"');
  expect(sheet).toContain("Grade boundaries");
 });
 it("rejects invalid class sizes",async()=>{
  for(const size of [0,1.5,301])await expect(buildGradeBoundaryWorkbook([group],[q],"Higher","Test",true,size)).rejects.toThrow("Class size");
 });
 it("writes Excel differential background colours and leaves mark cells empty",async()=>{
  const zip=await JSZip.loadAsync(await buildGradeBoundaryWorkbook([group],[q],"Higher","Test",true,12));
  const sheet=await zip.file("xl/worksheets/sheet3.xml")!.async("string");
  const styles=await zip.file("xl/styles.xml")!.async("string");
  expect(styles).toContain('<dxf><fill><patternFill><bgColor rgb="FF00B0F0"/></patternFill></fill></dxf>');
  expect(sheet).toContain('<c r="B3" s="0"/>');
  expect(sheet).toContain('NOT(ISBLANK(B3))');
  expect(sheet).toContain('MOD(B3,1)=0');
 });
 it("embeds stable IDs and versioned column references in QLA exports",async()=>{
 const zip=await JSZip.loadAsync(await buildGradeBoundaryWorkbook([group],[q],"Higher","Test",true,12));
 const manifest=await zip.file("xl/worksheets/sheet4.xml")!.async("string");
 expect(manifest).toContain("MQB QLA schema");
 expect(manifest).toContain("Student rows");
 expect(manifest).toContain("Question ID");
 expect(manifest).toContain('r="B6"');
 expect(manifest).toContain(">a</t>");
 expect(manifest).toContain("Q1 · Ratio &amp; proportion");
 });
});
