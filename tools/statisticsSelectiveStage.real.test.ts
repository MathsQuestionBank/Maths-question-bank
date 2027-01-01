import {readFileSync} from "node:fs";
import {expect,it} from "vitest";
import {digest} from "../src/qualificationPilotIntake";
import {validateQualificationForReview} from "../src/qualificationPublicationProfile";
import {STATISTICS_BATCH_SOURCES} from "../src/statisticsBatchReview";
import {privateStageAssets} from "../src/stageQualificationPilot";

const path=process.env.STATISTICS_MIXED_ARCHIVE;
(path?it:it.skip)("stages only the 22 Statistics images from the exact audited mixed archive",async()=>{
 const file=new File([readFileSync(path!)],"mixed.zip");
 const validated=await validateQualificationForReview(file);
 const hash=await digest(new Uint8Array(await file.arrayBuffer()));
 expect(hash).toBe(STATISTICS_BATCH_SOURCES[0].bundle);
 const assets=await privateStageAssets(validated,hash);
 expect(assets.size).toBe(22);
 expect([...assets.keys()].every(key=>key.startsWith("statistics/2H/"))).toBe(true);
 expect(await digest(new TextEncoder().encode(JSON.stringify(validated.manifest)))).toBe(STATISTICS_BATCH_SOURCES[0].manifest);
 await expect(privateStageAssets({...validated,profile:"pilot-2025"},hash)).rejects.toThrow("differs");
});
