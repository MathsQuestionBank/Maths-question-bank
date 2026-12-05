import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import JSZip from 'jszip';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {createWorker} from 'tesseract.js';

// Read-only source comparison. Reports signals for review; never approves a crop.
const [pilotPath,aqaQ1,aqaM1,aqaQ2,aqaM2,statsPath,reportPath]=process.argv.slice(2);
if(![pilotPath,aqaQ1,aqaM1,aqaQ2,aqaM2,statsPath].every(Boolean)){
 throw Error('Usage: node tools/verify-qualification-source-fidelity.mjs <pilot.zip> <aqa-1-qp.pdf> <aqa-1-ms.pdf> <aqa-2-qp.pdf> <aqa-2-ms.pdf> <statistics-source.zip> [report.json]');
}
const digest=b=>createHash('sha256').update(b).digest('hex');
const pilotBytes=readFileSync(pilotPath);
const pilot=await JSZip.loadAsync(pilotBytes,{checkCRC32:true});
const manifest=JSON.parse(await pilot.file('intake-manifest.json').async('string'));
const statsBytes=readFileSync(statsPath);
const stats=await JSZip.loadAsync(statsBytes,{checkCRC32:true});
const pdfBytes={
 'AQA/1/question':readFileSync(aqaQ1),'AQA/1/mark':readFileSync(aqaM1),
 'AQA/2/question':readFileSync(aqaQ2),'AQA/2/mark':readFileSync(aqaM2),
 'Edexcel/1H/question':await stats.file('Question-paper/Questionpaper-Paper1H-June2025.pdf').async('nodebuffer'),
 'Edexcel/1H/mark':await stats.file('Mark-scheme/Markscheme-Paper1H-June2025.pdf').async('nodebuffer'),
 'Edexcel/2H/question':await stats.file('Question-paper/Questionpaper-Paper2H-June2025.pdf').async('nodebuffer'),
 'Edexcel/2H/mark':await stats.file('Mark-scheme/Markscheme-Paper2H-June2025.pdf').async('nodebuffer'),
};
const pdfs={};
for(const [key,bytes] of Object.entries(pdfBytes))pdfs[key]=await getDocument({data:new Uint8Array(bytes),useSystemFonts:true}).promise;
const pageCache=new Map();
async function sourceFor(key,slices){
 const pdf=pdfs[key];
 const fragments=[];
 const issues=[];
 for(const [number,top,bottom] of slices){
  if(!Number.isInteger(number)||number<1||number>pdf.numPages){issues.push(`page ${number} is outside source PDF`);continue;}
  let page=pageCache.get(`${key}/${number}`);
  if(!page){
   const p=await pdf.getPage(number),height=p.getViewport({scale:1}).height;
   const text=(await p.getTextContent()).items.filter(x=>typeof x.str==='string').map(x=>({str:x.str,y:height-x.transform[5]}));
   page={height,text};pageCache.set(`${key}/${number}`,page);
  }
  if(!(Number.isFinite(top)&&Number.isFinite(bottom)&&top>=0&&bottom>top&&bottom<=page.height+2))issues.push(`invalid source crop on page ${number}: ${top}-${bottom} / ${page.height}`);
  const words=page.text.filter(x=>x.y>=top-12&&x.y<=bottom+12).map(x=>x.str).join(' ');
  if(words.length<8)issues.push(`little extractable source text on page ${number}`);
  fragments.push(words);
 }
 return {text:fragments.join(' '),issues};
}
const tokens=s=>[...new Set((s.toLowerCase().match(/[a-z]{3,}|\d{2,}/g)??[]).filter(x=>!['the','and','for','with','that','this','you','use','mark','marks','question','total','answer','method'].includes(x)))];
const jobs=[];
for(const paper of manifest.papers)for(const question of paper.questions)for(const kind of ['question','mark'])jobs.push({paper,question,kind});
const results=new Array(jobs.length);
let next=0,done=0;
async function scan(){
 const worker=await createWorker('eng',1,{langPath:'./public/ocr',gzip:true,cacheMethod:'none'});
 try{
  for(;;){
   const i=next++;if(i>=jobs.length)break;
   const {paper,question,kind}=jobs[i],key=`${paper.exam_board}/${paper.paper_code}/${kind}`;
   const asset=kind==='question'?question.question_asset:question.mark_asset;
   const source=await sourceFor(key,asset.slices);
   const bytes=await pilot.file(asset.path).async('nodebuffer');
   const ocr=(await worker.recognize(bytes)).data.text;
   const cropTokens=tokens(ocr),sourceTokens=new Set(tokens(source.text));
   const common=cropTokens.filter(x=>sourceTokens.has(x));
   const score=cropTokens.length?common.length/cropTokens.length:0;
   const flags=[...source.issues];
   if(cropTokens.length>=10&&score<0.3)flags.push('low OCR/source text agreement');
   if(cropTokens.length<3)flags.push('crop has little OCR-readable text; inspect diagram/table');
   results[i]={paper:`${paper.qualification}/${paper.paper_code}`,question:question.number,kind,sourcePages:asset.slices.map(x=>x[0]),imageSha256:asset.sha256,sourceTokenCount:sourceTokens.size,cropTokenCount:cropTokens.length,matchedTokens:common.length,agreement:Number(score.toFixed(3)),flags};
   if(++done%10===0)console.error(`Source fidelity: ${done}/${jobs.length}`);
  }
 }finally{await worker.terminate();}
}
await Promise.all([scan(),scan()]);
const report={pilotSha256:digest(pilotBytes),statisticsSourceSha256:digest(statsBytes),sourcePdfSha256:Object.fromEntries(Object.entries(pdfBytes).map(([k,b])=>[k,digest(b)])),images:results.length,flagged:results.filter(x=>x.flags.length),results};
if(reportPath)writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({images:report.images,flagged:report.flagged.length,flaggedRefs:report.flagged.map(x=>`${x.paper} Q${x.question} ${x.kind}: ${x.flags.join('; ')}`)},null,2));
