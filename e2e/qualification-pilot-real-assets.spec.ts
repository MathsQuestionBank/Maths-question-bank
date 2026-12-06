import {readFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import JSZip from 'jszip';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {createCanvas} from '@napi-rs/canvas';

const archivePath=process.env.PILOT_ARCHIVE_PATH;
test.skip(!archivePath,'Set PILOT_ARCHIVE_PATH to run the private real-image regression');

const uid='11111111-1111-4111-8111-111111111111';
const user={id:uid,aud:'authenticated',role:'authenticated',email:'owner@example.test',app_metadata:{provider:'email',providers:['email']},user_metadata:{},created_at:'2026-01-01T00:00:00Z'};
const token=()=>{const enc=(x:object)=>Buffer.from(JSON.stringify(x)).toString('base64url');return `${enc({alg:'HS256',typ:'JWT'})}.${enc({exp:4102444800,sub:uid,role:'authenticated',aud:'authenticated'})}.signature`;};

test('real Statistics and Further Maths images remain separate and print as complete parent questions',async({page},info)=>{
 test.skip(info.project.name!=='chromium','PDF regression runs on desktop Chromium');
 test.setTimeout(90000);
 const zip=await JSZip.loadAsync(readFileSync(archivePath!),{checkCRC32:true});
 const manifest=JSON.parse(await zip.file('intake-manifest.json')!.async('string'));
 const chosen=[{paper:manifest.papers[0],group:manifest.papers[0].questions[7]},{paper:manifest.papers[2],group:manifest.papers[2].questions[0]}];
 const rows=chosen.flatMap(({paper,group})=>group.parts.map((part:any)=>({
  id:`${paper.specification_code}-${paper.paper_code}-${part.question_number}`,paper_id:`${paper.specification_code}-${paper.paper_code}`,question_number:part.question_number,
  topic:part.topic,skill:part.skill,assessment_objective:part.assessment_objectives.join(', '),marks:part.marks,
  question_storage_path:group.question_asset.path,mark_scheme_storage_path:group.mark_asset.path,
  exam_papers:{qualification:paper.qualification,exam_board:paper.exam_board,series:paper.series,paper_code:paper.paper_code,tier:paper.tier},
  metadata:{id:part.source_id,calculator:part.calculator,tags:part.tags,grade_performance:part.grade_performance,mean_pct:part.mean_pct,crop_review:{question:'approved',mark:'approved'}}
 })));
 await page.addInitScript(({user,token})=>localStorage.setItem('sb-ljisttslifnyrbuybfud-auth-token',JSON.stringify({user,access_token:token,refresh_token:'fixture',expires_at:4102444800,expires_in:999999999,token_type:'bearer'})),{user,token:token()});
 const qualificationReads:string[]=[];
 await page.route('https://ljisttslifnyrbuybfud.supabase.co/**',async route=>{
  const url=new URL(route.request().url());
  const reply=(body:unknown)=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
  if(url.pathname==='/auth/v1/user')return reply(user);
  if(url.pathname.startsWith('/rest/v1/profiles'))return reply([{role:'owner',approved:true}]);
  if(url.pathname==='/rest/v1/rpc/is_approved_owner')return reply(true);
  if(url.pathname.endsWith('/intake-manifest.json'))return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(manifest)});
  if(url.pathname.endsWith('/review-progress.json'))return route.fulfill({status:404,body:'No saved review'});
  if(url.pathname==='/rest/v1/exam_papers'){
   const selected=url.searchParams.get('qualification')?.replace(/^eq\./,'');
   return reply([...new Map(rows.filter(r=>r.exam_papers.qualification===selected).map(r=>[r.paper_id,{id:r.paper_id,...r.exam_papers}])).values()]);
  }
  if(url.pathname.startsWith('/rest/v1/questions')){
   const selected=url.searchParams.get('exam_papers.qualification')?.replace(/^eq\./,'');
   const paperIds=url.searchParams.get('paper_id');
   const matching=paperIds?.startsWith('in.(')?rows.filter(r=>paperIds.slice(4,-1).split(',').includes(r.paper_id)):selected?rows.filter(r=>r.exam_papers.qualification===selected):[];
   if(selected)qualificationReads.push(selected);else if(matching.length)qualificationReads.push(matching[0].exam_papers.qualification);
   return reply(matching);
  }
  if(url.pathname.includes('/storage/v1/object/sign/')){
   const {paths}=route.request().postDataJSON() as {paths:string[]};
   return reply(paths.map(path=>({path,signedURL:`/pilot-asset?path=${encodeURIComponent(path)}`})));
  }
  return reply([]);
 });
 await page.route('**/pilot-asset?**',async route=>{
  const path=decodeURIComponent(new URL(route.request().url()).searchParams.get('path')!);
  const entry=zip.file(path);
  if(!entry)return route.fulfill({status:404,body:'Missing fixture image'});
  return route.fulfill({status:200,contentType:'image/png',body:await entry.async('nodebuffer')});
 });
 await page.goto('/import');
 const pilotImporter=page.getByRole('region',{name:'Further Maths and Statistics pilot ZIP importer'});
 await expect(pilotImporter).toBeVisible();
 await expect(pilotImporter.getByRole('button',{name:'Validate pilot ZIP'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Validate pilot ZIP'})).toHaveCount(1);
 await pilotImporter.locator('input[type="file"]').setInputFiles(archivePath!);
 await pilotImporter.getByRole('button',{name:'Validate pilot ZIP'}).click();
 await expect(pilotImporter.getByRole('button',{name:'Approve all 66 audited groups'})).toBeVisible();
 await expect(pilotImporter.getByRole('button',{name:'Publish four approved pilot papers'})).toBeDisabled();
 page.once('dialog',dialog=>dialog.accept());
 await pilotImporter.getByRole('button',{name:'Approve all 66 audited groups'}).click();
 await expect(pilotImporter).toContainText('66 of 66 complete question groups approved');
 await expect(pilotImporter.getByRole('button',{name:'Publish four approved pilot papers'})).toBeDisabled();
 await page.goto('/statistics');
 await expect(page.locator('.v62-result-card')).toHaveCount(chosen[0].group.parts.length);
 await expect(page.locator('.v62-result-card').first().locator('.v62-pills')).toContainText('Higher');
 await page.locator('.v62-result-card').first().getByRole('button',{name:/Add/}).click();
 await page.getByRole('navigation',{name:'Main navigation'}).getByRole('button',{name:'Further Maths'}).click();
 await expect(page.locator('.v62-result-card')).toHaveCount(chosen[1].group.parts.length);
 await expect(page.locator('.v62-result-card').first().locator('.v62-pills')).toContainText('Untiered');
 await page.locator('.v62-result-card').first().getByRole('button',{name:/Add/}).click();
 await page.getByRole('navigation',{name:'Main navigation'}).getByRole('button',{name:'KS4 Assessment Builder'}).click();
 await expect(page.locator('.paper-question')).toHaveCount(2);
 expect(qualificationReads.filter(q=>q==='GCSE Statistics')).toHaveLength(1);
 expect(qualificationReads.filter(q=>q==='Level 2 Further Mathematics')).toHaveLength(1);
 await expect(page.getByRole('heading',{name:'Assessment preview'})).toBeVisible();
 await expect(page.locator('#assessment-preview')).toContainText('Total marks: 18');
 await expect(page.locator('.paper-question').first()).toContainText('1ST0/June 2025/1H/8c');
 await expect(page.locator('.paper-question').last()).toContainText('8365/June 2025/1/1c');
 await expect(page.locator('.assessment-pagination-warning')).toHaveCount(0);
 await expect(page.locator('.paper-question .assessment-image-page').first()).toBeAttached();
 await page.locator('.builder-clean-export>summary').click();
 await expect(page.getByRole('button',{name:/Print .*save PDF/})).toBeEnabled({timeout:20000});
 await page.locator('.paper img').evaluateAll(images=>Promise.all(images.map(image=>(image as HTMLImageElement).decode())));
 await page.emulateMedia({media:'print'});
 const pdf=await page.pdf({format:'A4',printBackground:true,preferCSSPageSize:true});
 const document=await getDocument({data:new Uint8Array(pdf)}).promise;
 expect(document.numPages).toBeGreaterThanOrEqual(3);
 for(let i=1;i<=document.numPages;i++){
  const pdfPage=await document.getPage(i);
  const text=(await pdfPage.getTextContent()).items.flatMap(item=>'str' in item?[item.str]:[]).join(' ');
  expect(text.trim().length,`PDF page ${i} must have a heading or source reference`).toBeGreaterThan(5);
  const viewport=pdfPage.getViewport({scale:1});
  const canvas=createCanvas(Math.ceil(viewport.width),Math.ceil(viewport.height)),ctx=canvas.getContext('2d');
  await pdfPage.render({canvas:canvas as any,canvasContext:ctx as any,viewport}).promise;
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  let dark=0;
  for(let j=0;j<pixels.length;j+=4)if(pixels[j]<150&&pixels[j+1]<150&&pixels[j+2]<150)dark++;
  expect(dark,`PDF page ${i} contains the real question or marking image`).toBeGreaterThan(500);
 }
 await document.destroy();
});
