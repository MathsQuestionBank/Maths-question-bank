import {readFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
import {validateQualificationPilot} from '../src/qualificationPilotIntake';
import {pilotPublicationPlan} from '../src/qualificationPilotPublicationPlan';
import {buildPilotReview,restorePilotReview} from '../src/qualificationPilotReviewState';

// Run with PILOT_ARCHIVE_PATH=<corrected private ZIP> to test a real resource
// without putting licensed images or a machine-specific path in the repo.
describe.skipIf(!process.env.PILOT_ARCHIVE_PATH)('real qualification pilot archive',()=>{
 it('passes the application validator and publication planning gates',async()=>{
  const data=readFileSync(process.env.PILOT_ARCHIVE_PATH!);
  const file=new File([data],'pilot.zip',{type:'application/zip'});
  const checked=await validateQualificationPilot(file);
  expect({groups:checked.groups,parts:checked.parts,marks:checked.marks,images:checked.assets.size}).toEqual({groups:66,parts:134,marks:320,images:132});
  const plan=pilotPublicationPlan(checked.manifest);
  expect(plan.map(p=>[p.questions,p.parts,p.marks])).toEqual([[9,36,80],[13,42,80],[23,28,80],[21,28,80]]);
  expect(plan.flatMap(p=>p.issues)).toEqual([]);
  const approvals=Object.fromEntries(plan.flatMap(p=>p.items.map(q=>[p.key+'/Q'+q.number,true])));
  const review=buildPilotReview(plan,approvals,'c'.repeat(64),'synthetic-owner');
  expect(review.entries).toHaveLength(66);
  expect(new TextEncoder().encode(JSON.stringify(review)).byteLength).toBeLessThan(250000);
  expect(restorePilotReview(review,plan,'c'.repeat(64),'synthetic-owner')).toEqual(approvals);
 });
});
