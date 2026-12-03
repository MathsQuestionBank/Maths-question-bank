import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import KS3MathText,{parseKS3MathText} from "./KS3MathText";

const fractions=(value:string)=>parseKS3MathText(value).filter(t=>t.type==="fraction");
describe("KS3 stacked fraction renderer",()=>{
 it("displays numeric fractions in addition and misconception prompts",()=>{
  expect(fractions("Calculate 1/3 + 1/6.")).toEqual([
   {type:"fraction",numerator:"1",denominator:"3"},
   {type:"fraction",numerator:"1",denominator:"6"}
  ]);
  expect(fractions("A pupil says 2/3 + 3/4 = 5/7.")).toHaveLength(3);
 });
 it("displays algebraic fractions and mixed numbers in prompts and worked solutions",()=>{
  expect(fractions("Simplify a/5 + 2a/5.")).toEqual([
   {type:"fraction",numerator:"a",denominator:"5"},
   {type:"fraction",numerator:"2a",denominator:"5"}
  ]);
  expect(fractions("3x/4 − x/8 = 5x/8")).toHaveLength(3);
  expect(fractions("1 5/12 and 23/6")).toEqual([
   {type:"fraction",numerator:"5",denominator:"12"},
   {type:"fraction",numerator:"23",denominator:"6"}
  ]);
 });
 it("preserves ordinary slashes used for academic years, dates, units, URLs and division chains",()=>{
  for(const value of ["2026/27","29/11/2026","m/s","km/h","n/a","https://mathsquestionbank.uk/","1/2/3","7.11/7.12"]){
   expect(fractions(value),value).toHaveLength(0);
  }
  expect(fractions("120/360 of a circle")).toHaveLength(1);
 });
 it("retains text exactly when splitting it into display tokens",()=>{
  const input="Write 2 3/5 as 13/5. Then explain.";
  expect(parseKS3MathText(input).map(t=>t.type==="text"?t.value:`${t.numerator}/${t.denominator}`).join("")).toBe(input);
 });
 it("renders accessible maths and printable stacked numerator/denominator elements",()=>{
  const markup=renderToStaticMarkup(<p><KS3MathText text="Calculate 1/3 + a/5"/></p>);
  expect(markup).toContain('class="ks3-math-fraction"');
  expect(markup).toContain('aria-label="1 over 3"');
  expect(markup).toContain('aria-label="a over 5"');
  expect(markup).toContain('class="ks3-math-fraction-numerator"');
  expect(markup).toContain('class="ks3-math-fraction-denominator"');
  expect(markup).not.toContain("1/3");
 });
});
