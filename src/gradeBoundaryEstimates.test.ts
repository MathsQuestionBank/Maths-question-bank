import {describe,it,expect} from "vitest";
import {estimateGradeBoundaries,readBoundaryPerformance,type BoundaryPart,type BoundaryTier} from "./gradeBoundaryEstimates";
function part(id:string,tier:BoundaryTier,raw:Record<string,number>,marks=4):BoundaryPart{
 const paper=tier==="Higher"?"1H":"1F";
 return {id,tier,marks,series:"June 2024",paperCode:paper,questionNumber:"Q01a",examBoard:"Edexcel",boundaryPerformance:{raw,tier,series:"June 2024",paper,question:"Q1A",marks,common:true}};
}
const row=(result:ReturnType<typeof estimateGradeBoundaries>,grade:string)=>result.rows.find(r=>r.grade===grade);
describe("estimated grade boundaries",()=>{
 it("sums raw marks for multipart records without rounding each part or duplicating IDs",()=>{
  const a=part("a","Higher",{"9":3.81,"8":3.21},4),b=part("b","Higher",{"9":1.21,"8":0.91},2);
  const result=estimateGradeBoundaries([a,b,a],"Higher");
  expect(result.totalMarks).toBe(6);
  expect(row(result,"9")).toMatchObject({total:5.02,midpoint:4.57,minimumMark:5});
 });
 it("uses U for the lowest awarded grade in both tiers",()=>{
  expect(row(estimateGradeBoundaries([part("a","Higher",{"3":1.2,U:0.4})],"Higher"),"3")).toMatchObject({midpoint:0.8,minimumMark:1});
  expect(row(estimateGradeBoundaries([part("a","Foundation",{"1":1.2,U:0.4})],"Foundation"),"1")).toMatchObject({midpoint:0.8,minimumMark:1});
 });
 it("keeps a verified crossover's target cohort separate",()=>{
  const f=part("f","Foundation",{"5":1.4,"4":0.6}),h=part("h","Higher",{"5":3.4,"4":2.6});
  const links=[{foundationId:"f",higherId:"h"}];
  expect(row(estimateGradeBoundaries([f],"Higher",[f,h],links),"5")?.midpoint).toBe(3);
  expect(row(estimateGradeBoundaries([h],"Foundation",[f,h],links),"5")?.midpoint).toBe(1);
  expect(row(estimateGradeBoundaries([f],"Higher",[f,h]),"5")?.total).toBeNull();
 });
 it("rejects ambiguous crossover links and incompatible papers",()=>{
  const f=part("f","Foundation",{"5":1}),h=part("h","Higher",{"5":2}),h2=part("h2","Higher",{"5":3});
  expect(row(estimateGradeBoundaries([f],"Higher",[f,h,h2],[{foundationId:"f",higherId:"h"},{foundationId:"f",higherId:"h2"}]),"5")?.total).toBeNull();
  expect(row(estimateGradeBoundaries([f],"Higher",[f,{...h,paperCode:"2H"}],[{foundationId:"f",higherId:"h"}]),"5")?.total).toBeNull();
 });
 it("does not substitute zero for missing or out-of-range values, but accepts genuine zero",()=>{
  const a=part("a","Foundation",{"5":5,"4":0,"3":1});
  const r=estimateGradeBoundaries([a],"Foundation");
  expect(row(r,"5")?.total).toBeNull();
  expect(row(r,"4")?.total).toBe(0);
  expect(row(r,"4")?.midpoint).toBeNull();
  expect(row(r,"2")?.total).toBeNull();
 });
 it("rejects shadow data and mismatched original identity",()=>{
  const a=part("a","Higher",{"9":4});
  expect(row(estimateGradeBoundaries([{...a,shadowPaperId:"shadow"}],"Higher"),"9")?.total).toBeNull();
  expect(row(estimateGradeBoundaries([{...a,questionNumber:"Q2"}],"Higher"),"9")?.total).toBeNull();
 });
 it("handles an empty assessment and invalid metadata",()=>{
  expect(estimateGradeBoundaries([],"Higher").rows.every(r=>r.total===null)).toBe(true);
  expect(readBoundaryPerformance({raw:[]})).toBeUndefined();
 });
 it("does not round an exact integer midpoint upwards from floating point noise",()=>{
  const a=part("a","Foundation",{"5":0.3,"4":0.1}),b=part("b","Foundation",{"5":1.1,"4":0.5});
  expect(row(estimateGradeBoundaries([a,b],"Foundation"),"5")?.minimumMark).toBe(1);
 });
});
