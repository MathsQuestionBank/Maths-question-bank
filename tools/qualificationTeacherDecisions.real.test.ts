import {readFileSync} from "node:fs";
import {expect,it} from "vitest";
import {validateQualificationSeries} from "../src/qualificationPilotIntake";
import {pilotPublicationPlan} from "../src/qualificationPilotPublicationPlan";

const path=process.env.JUNE_2024_MIXED_REVIEW_ARCHIVE;
const real=path?it:it.skip;

real("applies the owner teacher decisions to the staged archive without altering its images",async()=>{
 const result=await validateQualificationSeries(new File([readFileSync(path!)],"staged-review.zip"));
 const before=JSON.stringify(result.manifest);
 const imageHashes=[...result.assets.keys()].sort();
 const plan=pilotPublicationPlan(result.manifest);
 expect(plan.map(p=>[p.code,p.questions,p.parts,p.marks])).toEqual([["2H",11,37,80],["1",23,26,80],["2",22,26,80]]);
 expect(plan.flatMap(p=>p.issues)).toEqual([]);
 expect([plan[1].items[15].parts[0],plan[1].items[19].parts[0],plan[2].items[11].parts.find(p=>p.question==="12b")].map(p=>[p?.topic,p?.skill])).toEqual([
  ["Geometry","Circle theorems"],
  ["Algebra","Solve a quadratic graphically"],
  ["Algebra","Line/circle intersection by solving quadratic and substituting"],
 ]);
 expect(JSON.stringify(result.manifest)).toBe(before);
 expect([...result.assets.keys()].sort()).toEqual(imageHashes);
 expect(result.assets.size).toBe(112);
},120_000);
