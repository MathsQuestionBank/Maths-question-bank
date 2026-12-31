import {readFileSync} from "node:fs";
import {expect,it} from "vitest";
import {validateQualificationSeries} from "../src/qualificationPilotIntake";
import {buildStatisticsBatchReview,planStatisticsBatch,restoreStatisticsBatchReview,statisticsBatchIdentity,STATISTICS_BATCH_SOURCES} from "../src/statisticsBatchReview";

const paths=process.env.MAPPED_STATISTICS_ARCHIVES?.split(";").filter(Boolean);
const real=paths?.length===6?it:it.skip;

real("binds one exact unapproved owner review to the six staged sources",async()=>{
 const sources=[];
 for(let index=0;index<paths!.length;index++){
  const bytes=readFileSync(paths![index]);
  const result=await validateQualificationSeries(new File([bytes],"staged.zip"));
  sources.push({bundle:STATISTICS_BATCH_SOURCES[index].bundle,raw:JSON.stringify(result.manifest),manifest:result.manifest});
 }
 const batch=await planStatisticsBatch(sources);
 expect([batch.papers,batch.groups,batch.parts,batch.marks,batch.images]).toEqual([11,130,429,880,260]);
 const owner="11111111-1111-4111-8111-111111111111",unapproved=buildStatisticsBatchReview(batch,owner,{});
 expect(unapproved.status).toBe("owner-review-in-progress");
 expect(unapproved.entries).toHaveLength(130);
 expect(unapproved.entries.every(entry=>entry.approved===false)).toBe(true);
 const approved=Object.fromEntries(batch.approval.cleanKeys.map(key=>[key,true]));
 const reviewed=buildStatisticsBatchReview(batch,owner,approved);
 expect(reviewed.status).toBe("owner-reviewed-not-published");
 expect(restoreStatisticsBatchReview(reviewed,batch,owner)).toEqual(approved);
 expect(await statisticsBatchIdentity(batch)).toMatch(/^[a-f0-9]{64}$/);
 expect(new Set(reviewed.entries.map(entry=>entry.bundle_sha256))).toEqual(new Set(STATISTICS_BATCH_SOURCES.map(s=>s.bundle)));
 const tamperedReview=structuredClone(reviewed);tamperedReview.entries[0].parts[0].skill="Tampered";
 expect(()=>restoreStatisticsBatchReview(tamperedReview,batch,owner)).toThrow("content differs");
 const altered=structuredClone(sources);altered[0].manifest.papers[0].questions[0].parts[0].skill="Tampered";
 await expect(planStatisticsBatch(altered)).rejects.toThrow("manifest identity differs");
 const missing=sources.slice(1);
 await expect(planStatisticsBatch(missing)).rejects.toThrow("six exact");
},120_000);
