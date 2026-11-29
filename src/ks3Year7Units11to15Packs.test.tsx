import {describe,it,expect,vi} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
vi.mock("./supabase",()=>({supabase:{}}));
import {year7Units11to15Packs,year7Units11to15Phases,units11to15PhaseId} from "./ks3Year7Units11to15Packs";
import {year7DepartmentMiniSteps,year7MiniStepQuestions} from "./ks3Year7DepartmentMiniSteps";
import {year7OriginalQuestions} from "./ks3OriginalYear7Questions";
import {year7ReasoningExpansion} from "./ks3Year7ReasoningExpansion";
import {year7StepPacks} from "./ks3Year7StepPacks";
import {year7EqualityFdpPacks} from "./ks3Year7EqualityFdpPacks";
import {year7Units6to10Packs} from "./ks3Year7Units6to10Packs";
import {validateKS3QuestionIds} from "./ks3SavedWorksheets";
import {visualForQuestion} from "./ks3QuestionVisualData";
import {ks3LateGeometryVisuals} from "./KS3Year7LateGeometry";
import KS3Year7LateGeometry from "./KS3Year7LateGeometry";

describe("Year 7 final 7.11–7.15 differentiated packs",()=>{
 const all=[...year7OriginalQuestions,...year7ReasoningExpansion,...year7MiniStepQuestions,...year7StepPacks,...year7EqualityFdpPacks,...year7Units6to10Packs,...year7Units11to15Packs];
 const answer=(id:string)=>year7Units11to15Packs.find(q=>q.id===id)?.solution??"";
 it("adds exactly 38 original questions with 264 unique total IDs",()=>{
  expect(year7Units11to15Packs).toHaveLength(38);
  expect(all).toHaveLength(264);
  expect(new Set(all.map(q=>q.id)).size).toBe(264);
  expect(year7Units11to15Packs.reduce((total,q)=>total+q.marks,0)).toBeGreaterThan(70);
  for(const q of year7Units11to15Packs){
   expect(q.rights).toBe("original");
   expect(q.prompt.length).toBeGreaterThan(35);
   expect(q.solution.length).toBeGreaterThan(15);
   expect(q.scaffold.length).toBeGreaterThan(15);
  }
 });
 it("fills Accessible, Developing and Challenge for every remaining 19 school phases",()=>{
  const phases=year7DepartmentMiniSteps.filter(p=>[11,12,13,14,15].includes(Number(p.unit.split(".")[1])));
  expect(phases).toHaveLength(19);
  expect(new Set(year7Units11to15Phases)).toEqual(new Set(phases.map(p=>p.id)));
  for(const p of phases){
   const starter=year7MiniStepQuestions.find(q=>q.id===`ks3-phase-${p.unit.replace(".","-")}-${p.phase}`);
   const extras=year7Units11to15Packs.filter(q=>units11to15PhaseId(q.id)===p.id);
   expect(extras).toHaveLength(2);
   expect(new Set([starter?.difficulty,...extras.map(q=>q.difficulty)])).toEqual(new Set(["Accessible","Developing","Challenge"]));
  }
 });
 it("retains support for saved private worksheets and phase filtering",()=>{
  expect(()=>validateKS3QuestionIds(year7Units11to15Packs.map(q=>q.id))).not.toThrow();
  expect(units11to15PhaseId("ks3-step-pack-7-12-3-developing")).toBe("7.12-p3");
  expect(units11to15PhaseId("ks3-step-pack-7-15-6-accessible")).toBe("7.15-p6");
  expect(units11to15PhaseId("ks3-step-pack-7-10-3-accessible")).toBeNull();
 });
 it("checks representative solutions across all five units",()=>{
  expect(answer("ks3-step-pack-7-11-1-developing")).toContain("65 mm");
  expect(answer("ks3-step-pack-7-11-4-challenge")).toContain("Impossible");
  expect(answer("ks3-step-pack-7-11-5-developing")).toContain("150°");
  expect(answer("ks3-step-pack-7-12-1-developing")).toContain("70°");
  expect(answer("ks3-step-pack-7-12-1-challenge")).toContain("150°");
  expect(answer("ks3-step-pack-7-12-2-challenge")).toContain("116°");
  expect(answer("ks3-step-pack-7-12-3-accessible")).toContain("100°");
  expect(answer("ks3-step-pack-7-12-3-developing")).toContain("110°");
  expect(answer("ks3-step-pack-7-13-1-challenge")).toContain("900");
  expect(answer("ks3-step-pack-7-13-2-challenge")).toContain("240");
  expect(answer("ks3-step-pack-7-14-2-challenge")).toContain("6");
  expect(answer("ks3-step-pack-7-14-3-developing")).toContain("2/3");
  expect(answer("ks3-step-pack-7-15-2-challenge")).toContain("48 seconds");
  expect(answer("ks3-step-pack-7-15-4-challenge")).toContain("18");
  expect(answer("ks3-step-pack-7-15-5-developing")).toContain("5a(3a + 2)");
 });
 it("provides correct geometry diagrams, Venn and pie visuals without showing missing answers",()=>{
  expect(Object.keys(ks3LateGeometryVisuals)).toHaveLength(8);
  for(const [id,visual] of Object.entries(ks3LateGeometryVisuals)){
   expect(all.some(q=>q.id===id)).toBe(true);
   expect(visualForQuestion(id)).toEqual(visual);
   expect(visual.label.length).toBeGreaterThan(25);
  }
  expect(visualForQuestion("ks3-step-pack-7-11-5-accessible")).toMatchObject({type:"pie",blank:true});
  expect(visualForQuestion("ks3-step-pack-7-14-2-challenge")).toMatchObject({type:"venn",total:35});
  expect(visualForQuestion("ks3-step-pack-7-14-3-developing")?.type).toBe("table");
 });
 it("draws and labels BC, extended CD, and both angle arcs on new exterior proofs",()=>{
  for(const id of ["ks3-step-pack-7-12-3-accessible","ks3-step-pack-7-12-3-developing"]){
   const markup=renderToStaticMarkup(<KS3Year7LateGeometry visual={ks3LateGeometryVisuals[id]}/>);
   for(const point of [">A<",">B<",">C<",">D<"])expect(markup).toContain(point);
   expect(markup).toContain("H 470");
   expect(markup).toContain("x°");
   expect(markup).not.toContain(">100°<");
   expect(markup).not.toContain(">110°<");
  }
 });
 it("renders clear arcs for all newly drawn straight, parallel and around-point angles",()=>{
  for(const id of ["ks3-step-pack-7-12-1-developing","ks3-step-pack-7-12-1-challenge","ks3-step-pack-7-12-2-accessible","ks3-step-pack-7-12-2-challenge"]){
   const markup=renderToStaticMarkup(<KS3Year7LateGeometry visual={ks3LateGeometryVisuals[id]}/>);
   expect(markup).toContain("x°");
   expect((markup.match(/stroke-width="2(?:\\.2)?"/g)??[]).length).toBeGreaterThanOrEqual(2);
  }
 });
});
