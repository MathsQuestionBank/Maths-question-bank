import {describe,expect,it} from "vitest";
import {parsePearsonGrid} from "./EnhancedMappingImporter";

describe("Pearson enhanced mapping grids",()=>{
 const header=["Select Question","Series","Paper","Calculator Paper","Topic","Question","Spec Reference(s)","AO","Common Question","Exemplar","Skill tested","Mean score","Max score"];
 it("reads a Higher date cell and only grades supplied by the grid",()=>{
  const cells=[
   ["GCSE Maths Higher"],header,
   Array.from({length:29},(_,i)=>({16:"9 (%)",18:"8 (%)",20:"7 (%)",22:"6 (%)",24:"5 (%)",26:"4 (%)",28:"3 (%)"} as Record<number,string>)[i]||""),
   ["","46327","1H","No","Geometry","Q2a","G1","2","","","Pythagoras","1","2","","","","0.84","","0.72","","0.61","","0.5","","0.4","","0.3","","0.2"]
  ];
  // 46327 is June 2026 in the Excel 1900 date system.
  cells[3][1]=String((Date.UTC(2026,5,1)-Date.UTC(1899,11,30))/86400000);
  const rows=parsePearsonGrid(cells,"Higher");
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({series:"June 2026",paper:"1H",question:"Q2A",marks:2,ao:"AO2"});
  expect(rows[0].gradePercent[9]).toBe(84);
  expect(rows[0].gradePercent[1]).toBeNull();
 });
 it("keeps separate Foundation grades and flags combined skills",()=>{
  const cells=[
   [],["Series","Paper","Topic","Question","Spec Reference(s)","AO","Skill tested","Max score","",""],
   ["","","","","","","","","1 (%)","5 (%)"],["November 2025 ","2F","Geometry","Q4b","G11","3","Pythagoras and Trigonometry","2","0.25","0.8"]
  ];
  const rows=parsePearsonGrid(cells,"Foundation");
  expect(rows).toHaveLength(1);
  expect(rows[0].gradePercent).toMatchObject({1:25,5:80,9:null});
  expect(rows[0].review).toMatch(/Review combined/);
 });
 it("applies seven source-checked part skills while retaining Geometry",()=>{
  const cases:[string,string,string,"Foundation"|"Higher",string][]=[
   ["November 2025","1F","Q26","Foundation","Right-angled trigonometry"],
   ["November 2025","2H","Q20","Higher","Pythagoras' theorem; Right-angled trigonometry; Volume of pyramids"],
   ["November 2025","3H","Q8","Higher","Pythagoras' theorem; Right-angled trigonometry"],
   ["June 2026","3F","Q28","Foundation","Pythagoras' theorem; Circumference of a circle; Coordinates"],
   ["June 2026","1H","Q09b","Higher","Pythagoras' theorem; Right-angled trigonometry"],
   ["June 2026","2H","Q21","Higher","Pythagoras' theorem; Right-angled trigonometry"],
   ["June 2026","3H","Q08","Higher","Pythagoras' theorem; Circumference of a circle; Coordinates"]
  ];
  for(const [series,paper,question,tier,skills] of cases){
   const rows=parsePearsonGrid([header,[],["",series,paper,"","Geometry",question,"G20","3","","","Pythagoras’s Theorem and Trigonometry","","4"]],tier);
   expect(rows).toHaveLength(1);
   expect(rows[0]).toMatchObject({topic:"Geometry",strands:"Geometry",skills,review:"Source-checked skill correction"});
  }
 });
});
