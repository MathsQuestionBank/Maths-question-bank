import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import JSZip from 'jszip';
import {pilotPublicationPlan} from '../src/qualificationPilotPublicationPlan.ts';
import {buildPilotReview} from '../src/qualificationPilotReviewState.ts';

// Emits a private test-only SQL fixture to stdout. It never approves or uploads
// the source archive and must not be used as a production review record.
const [archivePath,owner]=process.argv.slice(2);
if(!archivePath||!/^[a-f0-9-]{36}$/.test(owner))throw Error('Usage: node tools/prepare-qualification-pilot-test-fixture.mjs <archive.zip> <test-owner-uuid>');
const bytes=readFileSync(archivePath),bundle=createHash('sha256').update(bytes).digest('hex');
const zip=await JSZip.loadAsync(bytes,{checkCRC32:true});
const manifest=JSON.parse(await zip.file('intake-manifest.json').async('string'));
const plan=pilotPublicationPlan(manifest);
if(plan.length!==4||plan.some(p=>p.issues.length))throw Error('Pilot plan is not ready for synthetic transaction testing.');
const approved=Object.fromEntries(plan.flatMap(p=>p.items.map(q=>[p.key+'/Q'+q.number,true])));
const reviewRaw=JSON.stringify(buildPilotReview(plan,approved,bundle,owner));
const reviewHash=createHash('sha256').update(reviewRaw).digest('hex');
const reviewPath=`qualification-pilot-intake/${owner}/${bundle}/owner-review-${reviewHash}.json`;
const papers=plan.map(p=>{
 const prefix=`published-qualifications/${p.qualification.toLowerCase().replace(/\s+/g,'-')}/${p.board.toLowerCase()}/${p.series.toLowerCase().replace(/\s+/g,'-')}/${p.code.toLowerCase()}/${owner}/`;
 return {p_board:p.board,p_qualification:p.qualification,p_series:p.series,p_code:p.code,p_tier:p.tier,p_review_path:reviewPath,p_items:p.items.map(q=>{
  const base=prefix+`Q${String(q.number).padStart(2,'0')}/`;
  return {number:q.number,approved:true,question_path:base+`question-${q.question_asset.sha256}.png`,mark_path:base+`mark-${q.mark_asset.sha256}.png`,parts:q.parts};
 })};
});
process.stdout.write(JSON.stringify({bundle,reviewRaw,papers}));
