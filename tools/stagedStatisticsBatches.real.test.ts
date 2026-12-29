import {readFileSync} from "node:fs";
import {expect,it} from "vitest";
import {validateQualificationSeries} from "../src/qualificationPilotIntake";
import {pilotPublicationPlan} from "../src/qualificationPilotPublicationPlan";

const paths=process.env.MAPPED_STATISTICS_ARCHIVES?.split(";").filter(Boolean);
const real=paths?.length===6?it:it.skip;

real("keeps all eleven mapped Statistics papers ready for exact owner review",async()=>{
 const expected=[
  ["June 2024",1,11,37,80,22],
  ["June 2023",2,24,77,160,48],
  ["June 2022",2,25,72,160,50],
  ["November 2020",2,24,79,160,48],
  ["June 2019",2,25,82,160,50],
  ["June 2026",2,21,82,160,42],
 ] as const;
 for(let index=0;index<expected.length;index++){
  const [series,papers,groups,parts,marks,images]=expected[index];
  const result=await validateQualificationSeries(new File([readFileSync(paths![index])],series+".zip"));
  expect([result.manifest.papers.length,result.groups,result.parts,result.marks,result.assets.size]).toEqual([papers,groups,parts,marks,images]);
  expect(result.manifest.papers.every(p=>p.series===series&&p.exam_board==="Edexcel"&&p.qualification==="GCSE Statistics"&&p.tier==="Higher")).toBe(true);
  const plan=pilotPublicationPlan(result.manifest);
  expect(plan.flatMap(p=>p.issues)).toEqual([]);
  expect(plan.flatMap(p=>p.items).every(q=>q.approved===false)).toBe(true);
  if(index===0){
   const q8=result.manifest.papers[0].questions[7];
   expect(q8.number).toBe(8);
   expect(q8.parts[0].topic).toBe("Probability");
   expect(plan[0].items[7].parts[0]).toMatchObject({topic:"Data collection and presentation",skill:"Evaluate plans for data collection and presentation"});
   expect(plan[0].items[7].parts[0].tags).toContain("Normal distribution");
  }
 }
},120_000);
