import {describe,it,expect} from "vitest";
import {analyseQlaSheets,weakQlaIds} from "./qlaImport";
import type {BankQuestion} from "./questionData";
const questions=[{id:"a",marks:4,skill:"Ratio",series:"June 2024",paperCode:"1H",questionNumber:"Q1"},{id:"b",marks:2,skill:"Angles",series:"June 2024",paperCode:"1H",questionNumber:"Q2"}] as BankQuestion[];
function fixture(){
 const ref=new Map<string,string|number|null>(Object.entries({A1:"MQB QLA schema",B1:1,B2:"Test",B3:"Higher",B4:3,A6:"B",B6:"a",C6:4,D6:"June 2024 1H Q1",E6:"Q1 · Ratio",A7:"C",B7:"b",C7:2,D7:"June 2024 1H Q2",E7:"Q2 · Angles"}));
 const qla=new Map<string,string|number|null>(Object.entries({A1:"Student",A2:"Maximum marks",B1:"Q1 · Ratio",B2:4,C1:"Q2 · Angles",C2:2,D1:"Total",D2:6,A3:"S1",B3:0,C3:2,A4:"S2",B4:2,A6:"Class average %"}));
 return {ref,qla};
}
describe("QLA analysis",()=>{
 it("counts zero, excludes missing and ignores cached totals",()=>{const {ref,qla}=fixture();qla.set("D3",999);const a=analyseQlaSheets(ref,qla,questions);expect(a.students).toBe(2);expect(a.missing).toBe(1);expect(a.columns.map(c=>c.average)).toEqual([25,100]);expect(weakQlaIds(a,50)).toEqual(["a"]);expect(weakQlaIds(a,25)).toEqual([]);expect(JSON.stringify(a)).not.toContain("S1")});
 it("flags invalid marks by cell without retaining values",()=>{const {ref,qla}=fixture();qla.set("B3",5);qla.set("C4","Invalid formula");expect(analyseQlaSheets(ref,qla,questions).invalid).toEqual(["B3","C4"])});
 it("rejects changed order, missing reference or stale marks",()=>{const {ref,qla}=fixture();qla.set("B1","Q2 · Angles");expect(()=>analyseQlaSheets(ref,qla,questions)).toThrow("mismatch");qla.set("B1","Q1 · Ratio");expect(()=>analyseQlaSheets(ref,qla,[{...questions[0],marks:5},questions[1]])).toThrow("metadata");ref.set("B1",2);expect(()=>analyseQlaSheets(ref,qla,questions)).toThrow("Unsupported")});
});
