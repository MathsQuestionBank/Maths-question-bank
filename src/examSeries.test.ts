import {describe,expect,it} from "vitest";
import {examSeriesOptions} from "./examSeries";

describe("exam series selector",()=>{
 it("groups June before November, newest first within each, without changing the input",()=>{
  const input=["June 2022","June 2026","November 2025","June 2024","June 2017","November 2017","June 2022"];
  expect(examSeriesOptions(input)).toEqual(["All","June 2026","June 2024","June 2022","June 2017","November 2025","November 2017"]);
  expect(input[0]).toBe("June 2022");
 });
 it("handles all months, abbreviations and unknown labels without dropping them",()=>{
  expect(examSeriesOptions(["Unknown","Jun 2025","January 2025","Nov 2025","Unspecified","All","Sept 2024","Oct 2024"]))
   .toEqual(["All","Jun 2025","Nov 2025","January 2025","Oct 2024","Sept 2024","Unknown","Unspecified"]);
  expect(examSeriesOptions([])).toEqual(["All"]);
 });
});
