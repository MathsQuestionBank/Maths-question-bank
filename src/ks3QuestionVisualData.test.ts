import {describe,expect,it} from "vitest";
import {visualForQuestion,ks3Visuals} from "./ks3QuestionVisualData";
import {year7AppliedQuestions} from "./ks3Year7AppliedProblemSolving";
import {year7OriginalQuestions} from "./ks3OriginalYear7Questions";
import {year7ReasoningExpansion} from "./ks3Year7ReasoningExpansion";
import {year7MiniStepQuestions} from "./ks3Year7DepartmentMiniSteps";
import {year7StepPacks} from "./ks3Year7StepPacks";
import {year7EqualityFdpPacks} from "./ks3Year7EqualityFdpPacks";
import {year7Units6to10Packs} from "./ks3Year7Units6to10Packs";
import {year7Units11to15Packs} from "./ks3Year7Units11to15Packs";
import {year8OpeningQuestions} from "./ks3Year8OpeningQuestions";
import {year8RatioDepthQuestions} from "./ks3Year8RatioDepthQuestions";
import {year8FractionsCartesianDepthQuestions} from "./ks3Year8FractionsCartesianDepthQuestions";
import {year8DeepPractice5to8} from "./ks3Year8DeepPractice5to8";
import {year8DeepPractice9to12} from "./ks3Year8DeepPractice9to12";
import {year8DeepPractice13to16} from "./ks3Year8DeepPractice13to16";
import {year9StraightLineQuestions} from "./ks3Year9StraightLineQuestions";
import {year9Pack2} from "./ks3Year9Pack2";
import {year9Pack3} from "./ks3Year9Pack3";
import {year9Pack4} from "./ks3Year9Pack4";
import {year9Pack5} from "./ks3Year9Pack5";
import {year9Pack6} from "./ks3Year9Pack6";
import {year9Pack7} from "./ks3Year9Pack7";
import {year9Pack8} from "./ks3Year9Pack8";
import {year9Pack9} from "./ks3Year9Pack9";
import {year9Pack10} from "./ks3Year9Pack10";
import {year9Pack11} from "./ks3Year9Pack11";
import {year9Pack12} from "./ks3Year9Pack12";
import {year9Pack13} from "./ks3Year9Pack13";
import {year9Pack14} from "./ks3Year9Pack14";
import {year9Pack15} from "./ks3Year9Pack15";
import {year9Pack16} from "./ks3Year9Pack16";
import {year9Pack17} from "./ks3Year9Pack17";
import {year8FractionsQuestions} from "./ks3Year8FractionsQuestions";
import {year8CartesianQuestions} from "./ks3Year8CartesianQuestions";
import {year8Units5to7Questions} from "./ks3Year8Units5to7Questions";
import {year8Units8to10Questions} from "./ks3Year8Units8to10Questions";
import {year8Units11to13Questions} from "./ks3Year8Units11to13Questions";
import {year8Units14to16Questions} from "./ks3Year8Units14to16Questions";
const all=[...year7AppliedQuestions,...year7OriginalQuestions,...year7ReasoningExpansion,...year7MiniStepQuestions,...year7StepPacks,...year7EqualityFdpPacks,...year7Units6to10Packs,...year7Units11to15Packs,...year8OpeningQuestions,...year8RatioDepthQuestions,...year8FractionsCartesianDepthQuestions,...year8DeepPractice5to8,...year8DeepPractice9to12,...year8DeepPractice13to16,...year9StraightLineQuestions,...year9Pack2,...year9Pack3,...year9Pack4,...year9Pack5,...year9Pack6,...year9Pack7,...year9Pack8,...year9Pack9,...year9Pack10,...year9Pack11,...year9Pack12,...year9Pack13,...year9Pack14,...year9Pack15,...year9Pack16,...year9Pack17,...year8FractionsQuestions,...year8CartesianQuestions,...year8Units5to7Questions,...year8Units8to10Questions,...year8Units11to13Questions,...year8Units14to16Questions];
describe("KS3 visual assets for Sequences and Algebra",()=>{
 it("each asset belongs to a real question and has a useful accessible description",()=>{
  const known=new Set(all.map(q=>q.id));
  for(const [id,v] of Object.entries(ks3Visuals)){
   expect(known.has(id),id).toBe(true);
   expect(v.label.length).toBeGreaterThanOrEqual(10);
   expect(all.find(q=>q.id===id)?.unit).toMatch(/^(?:7\.(?:[1-9]|1[0-5])|8\.(?:[1-9]|1[0-6])|9\.(?:[1-9]|1[0-7]))$/);
  }
  expect(Object.keys(ks3Visuals).length).toBeGreaterThanOrEqual(30);
 });
 it("growing patterns never reveal a requested next stage",()=>{
  expect(visualForQuestion("ks3-phase-7-1-1")).toMatchObject({type:"pattern",counts:[3,5,7]});
  expect(visualForQuestion("ks3-step-pack-7-1-1-developing")).toMatchObject({type:"pattern",counts:[4,7,10]});
 });
 it("uses deliberately blank values instead of prefilled answers",()=>{
  const sequence=visualForQuestion("ks3-phase-7-1-2");
  expect(sequence).toMatchObject({type:"table"});
  if(sequence?.type!=="table")throw Error("Table missing");
  expect(sequence.rows[sequence.rows.length-1]?.[1]).toBeNull();
  const missing=visualForQuestion("ks3-step-pack-7-1-3-accessible");
  expect(missing).toMatchObject({type:"strip",values:[12,16,null,24,28]});
  const xgraph=visualForQuestion("ks3-phase-7-2-8");
  expect(xgraph).toMatchObject({type:"graph",points:[],xLabel:"x",yLabel:"y"});
 });
 it("includes plotted points only when already given in the question",()=>{
  const v=visualForQuestion("ks3-step-pack-7-1-2-challenge");
  expect(v).toMatchObject({type:"graph",points:[[1,7],[2,11],[3,15],[4,19]]});
  if(v?.type!=="graph")throw Error("Missing graph");
  expect(v.points.every(p=>p[0]!==10)).toBe(true);
 });
 it("keeps algebra machines blank at the output when asked to calculate it",()=>{
  const v=visualForQuestion("ks3-phase-7-2-5");
  expect(v?.type).toBe("machine");
  if(v?.type!=="machine")throw Error("Missing function machine");
  expect(v.machines).toHaveLength(2);
  expect(v.machines.map(x=>x.operations)).toEqual([["×2","+5"],["+5","×2"]]);
  expect(v.machines.map(x=>x.output)).toEqual(["?","?"]);
 });
 it("renders a separate answer box for each input on the accessible ×4 machine question",()=>{
  const v=visualForQuestion("ks3-phase-7-2-1");
  expect(v?.type).toBe("machine");
  if(v?.type!=="machine")throw Error("Expected function machine");
  expect(v.machines.map(m=>m.input)).toEqual(["3","7","10"]);
  expect(v.machines.map(m=>m.operations)).toEqual([["×4"],["×4"],["×4"]]);
  expect(v.machines.map(m=>m.output)).toEqual(["?","?","?"]);
 });
});
