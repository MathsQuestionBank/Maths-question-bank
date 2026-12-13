import {readFileSync,writeFileSync} from "node:fs";
import {describe,it,expect} from "vitest";
import {selectUnpublishedQualificationPapers,validateQualificationBatch} from "../src/qualificationBatchIntake";
import {validateQualificationSeries} from "../src/qualificationPilotIntake";
import {enrichStatisticsIntakeFromRows} from "../src/statisticsIntakeMapping";
import {validateQualificationForReview} from "../src/qualificationPublicationProfile";

const archivePath=process.env.STATISTICS_2024_MIXED_ARCHIVE;
const cellsPath=process.env.STATISTICS_2024_MAPPING_CELLS;
const real=archivePath&&cellsPath?it:it.skip;
const published=[{exam_board:"Edexcel",qualification:"GCSE Statistics",series:"June 2024",paper_code:"1H",tier:"Higher"}];

describe("private June 2024 Statistics mixed archive",()=>{
 real("keeps published 1H unchanged and sends only mapped 2H to review",async()=>{
  const archive=new File([readFileSync(archivePath!)],"June-2024-Statistics-1H-2H-mixed-private-intake.zip");
  const cells=JSON.parse(readFileSync(cellsPath!,"utf8")) as string[][];
  const before=await validateQualificationSeries(archive);
  expect(before.manifest.papers.map(p=>p.paper_code)).toEqual(["1H","2H"]);
  const [summary]=await validateQualificationBatch([archive],published);
  expect(summary).toMatchObject({status:"review-required",groups:21,parts:73,marks:160,images:42});
  expect([summary.skippedPaperKeys.length,summary.reviewPaperKeys.length]).toEqual([1,1]);
  const selected=await selectUnpublishedQualificationPapers(archive,published);
  const result=await enrichStatisticsIntakeFromRows(selected.file,cells);
  expect([result.groups,result.parts,result.marks,result.images]).toEqual([11,37,80,22]);
  const after=await validateQualificationSeries(result.file);
  expect(after.manifest.papers.map(p=>p.paper_code)).toEqual(["2H"]);
  expect((await validateQualificationForReview(result.file)).profile).toBe("statistics-2024-2h-review");
  expect(after.manifest.papers[0].questions[7].parts).toHaveLength(1);
  expect(after.manifest.papers[0].questions[7].parts[0]).toMatchObject({question_number:"8",marks:6});
  expect(after.manifest.papers[0].questions.every(q=>q.approved===false&&q.review_status==="requires-final-visual-review")).toBe(true);
  for(const [path,bytes] of after.assets)expect(bytes).toEqual(before.assets.get(path));
  expect([...after.assets.keys()].every(path=>path.startsWith("statistics/2H/"))).toBe(true);
  expect(before.manifest.papers[0].questions.reduce((n,q)=>n+q.marks,0)).toBe(80);
  expect(result.issues).toHaveLength(1);
  expect(result.issues[0]).toMatch(/\/2H\/0?8: topic review required/);
  if(process.env.STATISTICS_2024_REVIEW_OUTPUT)writeFileSync(process.env.STATISTICS_2024_REVIEW_OUTPUT,new Uint8Array(await result.file.arrayBuffer()));
  console.log("2H mapping review issues:",JSON.stringify(result.issues));
 },120_000);
});
