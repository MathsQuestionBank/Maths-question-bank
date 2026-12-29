import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import JSZip from 'jszip';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {parseOfficialMapping} from '../src/officialQualificationMapping.ts';

// Build an unapproved, source-anchored Statistics intake from supplied PDFs.
// Fail closed when the layout no longer has one clear question start per group.
const [sourceZip,cellsFile,series,outputDir,paperSelection]=process.argv.slice(2);
if(!sourceZip||!cellsFile||!series||!outputDir)throw Error('Usage: node tools/buildStatisticsSeries.mjs <source-papers.zip> <mapping-cells.json> <series> <private-output-dir> [1H|2H|source-only]');
if(paperSelection&&!['1H','2H','source-only'].includes(paperSelection))throw Error('Paper selection must be 1H, 2H or source-only');
const sourceOnly=paperSelection==='source-only';
fs.mkdirSync(outputDir,{recursive:true});
const source=await JSZip.loadAsync(fs.readFileSync(sourceZip),{checkCRC32:true});
const mapping=parseOfficialMapping(JSON.parse(fs.readFileSync(cellsFile,'utf8')),'statistics');
// June 2019 1H Q10(a)(i): the supplied grid says 4 marks, but the official
// scheme awards M1, M1, A1 (3). Its AO1 cell already says 3. Preserve this
// exact source correction in the manifest rather than hiding a mark mismatch.
if(series==='June 2019'){
 const row=mapping.rows.find(row=>row.series===series&&row.paper==='1H'&&row.question==='10ai');
 if(!row||row.marks!==4||row.assessmentObjectiveMarks.AO1!==3)throw Error('June 2019 1H Q10ai source correction no longer matches the supplied grid');
 row.marks=3;row.review=null;row.correction='Official 2019 1H Q10(a)(i) scheme awards M1+M1+A1 = 3; workbook mark cell says 4. AO1 cell already says 3.';
}
const sourceFiles=Object.entries(source.files).filter(([name,item])=>!item.dir&&/\.pdf$/i.test(name));
const archive=new JSZip(),paperReports=[],papers=[],allSpans=[];
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');

async function readPdf(bytes){
 const document=await getDocument({data:new Uint8Array(bytes),useSystemFonts:true}).promise;
 const pages=[];
 for(let number=1;number<=document.numPages;number++){
  const page=await document.getPage(number);
  const items=(await page.getTextContent()).items.filter(item=>typeof item.str==='string'&&item.str.trim());
  pages.push({number,view:page.view,items,text:items.map(item=>item.str).join(' ')});
 }
 return pages;
}
function questionStarts(pages,expected){
 const starts=[];
 const firstQuestionPage=pages.find(page=>/Write your answers in the spaces provided/i.test(page.text))?.number??1;
 for(const page of pages){
  if(page.number<firstQuestionPage)continue;
  for(const item of page.items){
  const number=Number(item.str.trim()),x=item.transform?.[4],y=item.transform?.[5];
  if(!Number.isInteger(number)||number<1||number>expected||item.str.trim()!==String(number)||x<40||x>80||y<100||y>830||page.view[3]-y>180)continue;
  // A numeral within a question (for example a labelled diagram) can share
  // the heading's x position. Keep the first occurrence on that page only.
  if(number===starts.length+1&&(starts.length===0||page.number>starts.at(-1).page))starts.push({number,page:page.number,top:Math.max(25,Math.floor(page.view[3]-y-20))});
 }
 }
 if(starts.length!==expected||starts.some((start,index)=>start.number!==index+1||index>0&&start.page<=starts[index-1].page))throw Error('Question starts are ambiguous: '+JSON.stringify(starts));
 return starts;
}
function schemeStarts(pages,expected){
 const starts=[];
 const firstBodyPage=pages.find(page=>/Question\s+number/i.test(page.text))?.number??1;
 for(const page of pages){
  if(page.number<firstBodyPage)continue;
  for(const item of page.items){
   const match=item.str.trim().match(/^(\d{1,2})(?:\s*\([a-z0-9]+\))*$/i),x=item.transform?.[4],y=page.view[3]-item.transform?.[5];
   if(match&&x>=50&&x<=100&&y>=60&&y<=550&&Number(match[1])===starts.length+1)starts.push({number:Number(match[1]),page:page.number,y});
  }
 }
 if(starts.length!==expected||starts.some((start,index)=>start.number!==index+1||index>0&&start.page<starts[index-1].page))throw Error('Mark scheme starts are ambiguous: '+JSON.stringify(starts));
 for(let index=0;index<starts.length;index++)starts[index].top=starts[index].y>180?Math.floor(starts[index].y-40):Math.max(25,Math.min(72,Math.floor(starts[index].y-20)));
 return starts;
}
async function render(pdfBytes,prefix,pages){
 const pdf=path.join(outputDir,prefix+'.pdf'),marker=path.join(outputDir,prefix+'.sha256'),digest=sha(pdfBytes);
 if(!fs.existsSync(marker)||fs.readFileSync(marker,'utf8')!==digest||pages.some(page=>!fs.existsSync(path.join(outputDir,`${prefix}-${String(page.number).padStart(2,'0')}.png`)))){
  fs.writeFileSync(pdf,pdfBytes);
  execFileSync('pdftoppm',['-r','144','-png',pdf,path.join(outputDir,prefix)],{stdio:'pipe'});
  fs.writeFileSync(marker,digest);
 }
 return new Map(await Promise.all(pages.map(async page=>[page.number,await loadImage(path.join(outputDir,`${prefix}-${String(page.number).padStart(2,'0')}.png`))])));
}
function spansFor(starts,index,pages,scheme=false){
 const current=starts[index],next=starts[index+1],last=scheme?(pages.find(page=>page.number>starts.at(-1).page&&/Modifications to the mark scheme/i.test(page.text))?.number??pages.length+1)-1:pages.length;
 const end=next?(scheme&&(next.page===current.page||next.y>180)?next.page:next.page-1):last;
 if(end<current.page)throw Error('Overlapping question starts');
 // Pearson sometimes prints the question total at y=810 on a portrait page.
 // Keep the bottom to 825 so the total and final answer line remain visible.
 return pages.slice(current.page-1,end).filter(page=>!(/\bBLANK PAGE\b/i.test(page.text)&&!scheme)).map((page,j)=>({page:page.number,top:j===0?current.top:scheme?40:30,bottom:scheme&&next?.page===page.number?Math.floor(next.y-30):scheme?555:825}));
}
function crop(images,spans){
 if(!spans.length)throw Error('Empty crop');
 const parts=spans.map(({page,top,bottom})=>({image:images.get(page),top:Math.round(top*2),height:Math.round((bottom-top)*2)}));
 if(parts.some(part=>!part.image||part.top+part.height>part.image.height))throw Error('Crop outside source page: '+JSON.stringify(spans.map((span,index)=>({...span,imageHeight:parts[index].image?.height,top:parts[index].top,height:parts[index].height}))));
 const width=Math.max(...parts.map(part=>part.image.width)),height=parts.reduce((sum,part)=>sum+part.height,0);
 const canvas=createCanvas(width,height),ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,width,height);
 let y=0;for(const part of parts){ctx.drawImage(part.image,0,part.top,part.image.width,part.height,0,y,part.image.width,part.height);y+=part.height;}
 return {bytes:canvas.toBuffer('image/png'),width,height};
}
function sourceOnlyRows(pages,starts,paperCode){
 const rows=[];
 for(let index=0;index<starts.length;index++){
  const number=index+1,next=starts[index+1],events=[];
  for(const page of pages.slice(starts[index].page-1,next?next.page-1:pages.length))for(const item of page.items){
   const value=item.str.trim(),x=item.transform?.[4],y=page.view[3]-item.transform?.[5];
   if(page.number===starts[index].page&&y<starts[index].top)continue;
   if(/^\([a-z]\)$/i.test(value)&&x>=80&&x<=100||/^\((?:i|ii|iii|iv|v)\)$/i.test(value)&&x>100&&x<140||/^\(\d+\)$/.test(value)&&x>490)events.push({value,x});
  }
  let letter='',roman='';const markedRomans=new Set(),parts=[];
  for(const event of events){
   if(/^\([a-z]\)$/i.test(event.value)&&event.x<=100){letter=event.value.slice(1,-1);roman='';continue;}
   if(/^\((?:i|ii|iii|iv|v)\)$/i.test(event.value)&&event.x>100){roman=event.value.slice(1,-1);continue;}
   if(/^\(\d+\)$/.test(event.value)){
    const ref=String(number)+letter+(roman&&(roman==='i'||markedRomans.has(letter+'i'))?roman:'');
    if(roman)markedRomans.add(letter+roman);
    parts.push({ref,marks:Number(event.value.slice(1,-1))});
   }
  }
  const printed=pages.flatMap(page=>page.items.map(item=>item.str.match(new RegExp(`Total\\s+for\\s+Question\\s+${number}\\s+is\\s+(\\d+)\\s+marks?`,'i'))).filter(Boolean).map(match=>Number(match[1])));
  if(printed.length!==1)throw Error(`${series} ${paperCode} Q${number}: missing or duplicate official total`);
  if(!parts.length)parts.push({ref:String(number),marks:printed[0]});
  if(parts.some(part=>part.marks<1)||new Set(parts.map(part=>part.ref)).size!==parts.length||parts.reduce((sum,part)=>sum+part.marks,0)!==printed[0])throw Error(`${series} ${paperCode} Q${number}: scored parts do not match official total: ${JSON.stringify({parts,printed})}`);
  for(const part of parts)rows.push({id:`Edexcel/GCSE Statistics/${series}/${paperCode}/${part.ref}`,question:part.ref,marks:part.marks,topic:null,skills:'Provisional classification — source-only review',sourceTopic:null,gradePercent:{},assessmentObjectiveMarks:{},spec:'',excelRow:0,sourceSkill:'No enhanced skills mapping supplied',sourceSubtopic:'Unclassified',review:'Source-only topic, skill and AO review required',correction:'Scored part and mark derived from official question paper; no historical grade data or AO allocation supplied.'});
 }
 return rows;
}
for(const paperCode of ['1H','2H'].filter(code=>!paperSelection||sourceOnly||paperSelection===code)){
 let rows=mapping.rows.filter(row=>row.series===series&&row.paper===paperCode);
 if(sourceOnly&&rows.length)throw Error(`${series} ${paperCode}: source-only mode cannot ignore existing mapping rows`);
 const match=(kind)=>sourceFiles.filter(([name])=>{
  const base=path.basename(name);
  return new RegExp(`${kind}[- ]?Paper${paperCode}[- ]?${series.replace(' ','')}`,'i').test(base)
   || new RegExp(`1ST0 ${paperCode} ${series} ${kind==='Questionpaper'?'Question Paper':'mark scheme'}`,'i').test(base);
 });
 const q=match('Questionpaper'),m=match('Markscheme');
 if(q.length!==1||m.length!==1)throw Error(`${series} ${paperCode}: expected one question PDF and one mark scheme`);
 const qBytes=await q[0][1].async('nodebuffer'),mBytes=await m[0][1].async('nodebuffer');
 const qPages=await readPdf(qBytes),mPages=await readPdf(mBytes);
 const totalNumbers=qPages.flatMap(page=>page.items.flatMap(item=>{const match=item.str.match(/Total\s+for\s+Question\s+(\d+)\s+is\s+\d+\s+marks?/i);return match?[Number(match[1])]:[];}));
 const count=sourceOnly?totalNumbers.length:Math.max(...rows.map(row=>Number(row.question.match(/^\d+/)?.[0])||0));
 if(sourceOnly&&(count<1||totalNumbers.some((number,index)=>number!==index+1)))throw Error(`${series} ${paperCode}: non-contiguous official question totals`);
 const qStarts=questionStarts(qPages,count),mStarts=schemeStarts(mPages,count);
 if(sourceOnly)rows=sourceOnlyRows(qPages,qStarts,paperCode);
 if(!count||rows.reduce((sum,row)=>sum+row.marks,0)!==80)throw Error(`${series} ${paperCode}: incomplete 80-mark mapping`);
 if(!sourceOnly&&mapping.duplicates.some(id=>id.startsWith(`Edexcel/GCSE Statistics/${series}/${paperCode}/`)))throw Error(`${series} ${paperCode}: duplicate mapping references`);
 const qImages=await render(qBytes,`source-${paperCode}-question`,qPages),mImages=await render(mBytes,`source-${paperCode}-scheme`,mPages);
 const questions=[],spans=[],totalEvidence=[];
 for(let index=0;index<count;index++){
  const number=index+1,parts=rows.filter(row=>Number(row.question.match(/^\d+/)?.[0])===number);
  if(!parts.length)throw Error(`${series} ${paperCode} Q${number}: no mapped parts`);
  const expectedMarks=parts.reduce((sum,row)=>sum+row.marks,0),questionCrops=spansFor(qStarts,index,qPages);
  const printedTotals=qPages.flatMap(page=>page.items.filter(item=>new RegExp(`Total\\s+for\\s+Question\\s+${number}\\s+is\\s+\\d+\\s+marks?`,'i').test(item.str)).map(item=>({page:page.number,marks:Number(item.str.match(/is\s+(\d+)\s+marks?/i)?.[1]),y:Math.round(page.view[3]-item.transform[5])})));
  if(sourceOnly&&printedTotals.length===1){
   const finalPage=questionCrops.find(crop=>crop.page===printedTotals[0].page);
   if(finalPage)finalPage.bottom=Math.min(finalPage.bottom,printedTotals[0].y+25);
  }
  if(printedTotals.length!==1||printedTotals[0].marks!==expectedMarks||!questionCrops.some(crop=>crop.page===printedTotals[0].page&&printedTotals[0].y>=crop.top&&printedTotals[0].y+12<=crop.bottom))throw Error(`${series} ${paperCode} Q${number}: printed total is missing, mismatched or cropped: ${JSON.stringify({printedTotals,questionCrops,start:qStarts[index],next:qStarts[index+1]})}`);
  totalEvidence.push({question:number,...printedTotals[0]});
  const assets={};
  for(const [kind,images,crops] of [['question',qImages,questionCrops],['mark',mImages,spansFor(mStarts,index,mPages,true)]]){
   const {bytes,width,height}=crop(images,crops),asset={path:`statistics/${paperCode}/Q${String(number).padStart(2,'0')}/${kind}.png`,sha256:sha(bytes),width,height};
   archive.file(asset.path,bytes);assets[kind]=asset;spans.push({paper:paperCode,question:number,kind,pages:crops.map(c=>c.page),sha256:asset.sha256,width,height});
  }
  questions.push({number,approved:false,review_status:'requires-final-visual-review',marks:expectedMarks,parts:parts.map(row=>({
   source_id:row.id,question_number:row.question,marks:row.marks,topic:row.topic,skill:row.skills,source_topic:row.sourceTopic,
   grade_performance:row.gradePercent,assessment_objectives:Object.keys(row.assessmentObjectiveMarks).filter(ao=>row.assessmentObjectiveMarks[ao]>0),
   assessment_objective_marks:row.assessmentObjectiveMarks,specification_refs:row.spec,calculator:true,requires_topic_review:Boolean(row.review),
   source_mapping:{worksheet:'Higher Questions',row:row.excelRow,skill:row.sourceSkill,subtopic:row.sourceSubtopic,correction:row.correction}
  })),question_asset:assets.question,mark_asset:assets.mark});
 }
 papers.push({exam_board:'Edexcel',qualification:'GCSE Statistics',specification_code:'1ST0',series,paper_code:paperCode,tier:'Higher',questions});
 allSpans.push(...spans);
 paperReports.push({paper:paperCode,groups:count,parts:rows.length,marks:questions.reduce((sum,item)=>sum+item.marks,0),questionPdfHash:sha(qBytes),schemePdfHash:sha(mBytes),mappingIssues:rows.filter(row=>row.review).map(row=>row.id),printedTotals:totalEvidence});
}
const manifest={schema_version:1,status:'private-intake-only-not-publishable',papers};
archive.file('intake-manifest.json',JSON.stringify(manifest,null,2));
archive.file('README.txt',JSON.stringify({sourceZip:path.basename(sourceZip),series,paperReports,spans:allSpans},null,2));
const bytes=await archive.generateAsync({type:'nodebuffer',compression:'DEFLATE'}),output=path.join(outputDir,`${series.replace(' ','-')}-Statistics${paperSelection?'-'+paperSelection:''}-unapproved-private-intake.zip`);
if(bytes.length>40*1024*1024)throw Error('Archive exceeds 40 MB intake limit');
fs.writeFileSync(output,bytes);
console.log(JSON.stringify({output,sha256:sha(bytes),bytes:bytes.length,papers:paperReports,images:allSpans.length},null,2));
