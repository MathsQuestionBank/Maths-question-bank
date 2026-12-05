import {createInterface} from 'node:readline';
import {createClient} from '@supabase/supabase-js';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import JSZip from 'jszip';
import {pilotPublicationPlan} from '../src/qualificationPilotPublicationPlan.ts';
import {buildPilotReview} from '../src/qualificationPilotReviewState.ts';

// Test-project-only interactive fixture. A separately provisioned temporary
// identity signs in through Auth; the JWT never leaves this process.
const lines=createInterface({input:process.stdin,crlfDelay:Infinity});
const url=process.env.MQB_TEST_SUPABASE_URL;
const key=process.env.MQB_TEST_SUPABASE_PUBLISHABLE_KEY;
if(!/^https:\/\/pyetsddztbxjmwdnqbnm\.supabase\.co\/?$/.test(url))throw Error('Refusing any non-test Supabase project.');
const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
if(!key||!process.env.MQB_TEST_FIXTURE_EMAIL||!process.env.MQB_TEST_FIXTURE_PASSWORD)throw Error('Temporary test Auth credentials missing.');
const signin=await client.auth.signInWithPassword({email:process.env.MQB_TEST_FIXTURE_EMAIL,password:process.env.MQB_TEST_FIXTURE_PASSWORD});
if(signin.error||!signin.data.user||!signin.data.session)throw Error('Genuine test-project Auth sign-in failed.');
const userId=signin.data.user.id;
const whoami=await client.auth.getUser();
const role=await client.rpc('is_approved_owner');
if(whoami.error||whoami.data.user?.id!==userId||role.error||role.data!==true)throw Error('Valid approved-owner JWT required.');
console.log('AUTH_FIXTURE_PHASE authenticated-owner');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const archivePath=process.env.MQB_TEST_PILOT_ARCHIVE_PATH;
if(!archivePath)throw Error('Local corrected archive required.');
const zipBytes=await readFile(archivePath);
const bundle=sha(zipBytes);
if(bundle!=='64cb428d584f6bb9eccda220630e5874279c8a11045e2552a8f4304b01932e49')throw Error('Wrong corrected pilot archive.');
const zip=await JSZip.loadAsync(zipBytes);
const manifest=JSON.parse(await zip.file('intake-manifest.json').async('string'));
const plan=pilotPublicationPlan(manifest);
const approvals=Object.fromEntries(plan.flatMap(p=>p.items.map(q=>[p.key+'/Q'+q.number,true])));
const review=buildPilotReview(plan,approvals,bundle,userId);
const reviewRaw=JSON.stringify(review);
const reviewBase=`qualification-pilot-intake/${userId}/${bundle}/`;
const reviewPath=reviewBase+`owner-review-${sha(Buffer.from(reviewRaw))}.json`;
const publication=plan.map(p=>{
 const prefix='published-qualifications/'+p.qualification.toLowerCase().replace(/\s+/g,'-')+'/'+p.board.toLowerCase()+'/'+p.series.toLowerCase().replace(/\s+/g,'-')+'/'+p.code.toLowerCase()+'/'+userId+'/';
 return {...p,items:p.items.map(q=>{const base=prefix+'Q'+String(q.number).padStart(2,'0')+'/';return {...q,approved:true,question_path:base+'question-'+q.question_asset.sha256+'.png',mark_path:base+'mark-'+q.mark_asset.sha256+'.png'};})};
});
const payload=publication.map(p=>({p_board:p.board,p_qualification:p.qualification,p_series:p.series,p_code:p.code,p_tier:p.tier,p_review_path:reviewPath,p_items:p.items.map(q=>({number:q.number,approved:q.approved,question_path:q.question_path,mark_path:q.mark_path,parts:q.parts}))}));
const assets=publication.flatMap(p=>p.items.flatMap(q=>[[q.question_asset,q.question_path],[q.mark_asset,q.mark_path]]));
const storage=client.storage.from('exam-materials-private');
const source=async asset=>{const entry=zip.file(asset.path);if(!entry)throw Error('Source asset missing');const bytes=Buffer.from(await entry.async('uint8array'));if(sha(bytes)!==asset.sha256)throw Error('Source hash mismatch');return bytes;};
const upload=async(path,bytes,contentType='image/png')=>{const result=await storage.upload(path,bytes,{contentType,upsert:false});if(result.error&&!/already exists|duplicate/i.test(result.error.message))throw Error('Upload failed: '+result.error.message);const read=await storage.download(path);if(read.error||!read.data||sha(Buffer.from(await read.data.arrayBuffer()))!==sha(bytes))throw Error('Readback differs: '+path);};
const rpc=async papers=>client.rpc('publish_qualification_pilot_bundle',{p_papers:papers,p_review_raw:reviewRaw});
const reject=async(label,papers)=>{const result=await rpc(papers);if(!result.error)throw Error(label+' accepted');console.log(label+' rejected');};
for await(const line of lines){
 const command=line.trim();
 if(command==='exit')break;
 try{
 if(command==='stage'){
  let n=0;for(const [asset] of assets){await upload(reviewBase+asset.path,await source(asset));n++;}
  await upload(reviewBase+'intake-manifest.json',Buffer.from(JSON.stringify(manifest)),'application/json');
  console.log('STAGED_AND_VERIFIED '+n);
 }
 if(command==='review'){
  await upload(reviewPath,Buffer.from(reviewRaw),'application/json');
  await upload(reviewBase+'review-progress.json',Buffer.from(reviewRaw),'application/json');
  console.log('REVIEW_SAVED '+review.entries.length);
 }
 if(command==='archive'){
  let n=0;for(const [asset,path] of assets){
   const staged=await storage.download(reviewBase+asset.path);
   if(staged.error||!staged.data)throw Error('Staged image unreadable');
   const bytes=Buffer.from(await staged.data.arrayBuffer());
   if(sha(bytes)!==asset.sha256)throw Error('Staged hash mismatch');
   await upload(path,bytes);n++;
  }
  console.log('ARCHIVED_AND_VERIFIED '+n);
 }
 if(command==='negative'){
  const changed=structuredClone(payload);changed[0].p_items[0].parts[0].topic='tampered topic';await reject('TAMPERED_MAPPING',changed);
  const unapproved=structuredClone(payload);unapproved[0].p_items[0].approved=false;await reject('UNAPPROVED_QUESTION',unapproved);
  const reviewChanged=await client.rpc('publish_qualification_pilot_bundle',{p_papers:payload,p_review_raw:reviewRaw+' '});
  if(!reviewChanged.error)throw Error('Changed review bytes accepted');console.log('TAMPERED_REVIEW rejected');
 }
 if(command==='unauthorised'){
  const role=await client.rpc('is_approved_owner');
  if(role.error||role.data!==false)throw Error('Fixture profile must first be downgraded by test SQL');
  const denied=await rpc(payload);if(!denied.error)throw Error('Non-owner publication accepted');
  const image=await storage.download(reviewBase+assets[0][0].path);
  if(!image.error)throw Error('Non-owner private staged read accepted');
  console.log('NON_OWNER_RPC_AND_STORAGE rejected');
 }
 if(command==='rollback'){
  const last=publication.at(-1).items.at(-1);const removed=await storage.remove([last.mark_path]);
  if(removed.error)throw Error('Fourth-paper image delete failed: '+removed.error.message);
  try{await reject('FOURTH_PAPER_MISSING_IMAGE',payload);}finally{await upload(last.mark_path,await source(last.mark_asset));}
  console.log('FOURTH_PAPER_DESTINATION_RESTORED');
 }
 if(command==='publish'){
  const result=await rpc(payload);if(result.error)throw Error('Publication RPC failed: '+result.error.message);
  if(!Array.isArray(result.data)||result.data.length!==4)throw Error('Unexpected publication ID count');
  console.log('PUBLISHED_TEST_PAPERS '+result.data.length);await reject('DUPLICATE_PUBLICATION',payload);
 }
 if(command==='cleanup_storage'){
  const paths=[...assets.map(([asset])=>reviewBase+asset.path),reviewBase+'intake-manifest.json',reviewPath,reviewBase+'review-progress.json',...assets.map(([,path])=>path)];
  for(let i=0;i<paths.length;i+=100){const removed=await storage.remove(paths.slice(i,i+100));if(removed.error)throw Error('Storage cleanup failed: '+removed.error.message);}
  console.log('REMOVED_STORAGE_PATHS '+paths.length);
 }
 }catch(error){console.error('FIXTURE_STEP_FAILED '+command+' '+error.message);}
 if(line.trim()==='whoami'){
  const {data:check,error:checkError}=await client.auth.getUser();
  console.log('AUTH_FIXTURE_STATUS '+JSON.stringify({authenticated:!checkError&&check.user?.id===userId}));
 }
}
await client.auth.signOut();
lines.close();
