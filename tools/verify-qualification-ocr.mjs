import {readFileSync} from 'node:fs';
import JSZip from 'jszip';
import {createWorker} from 'tesseract.js';

// OCR is advisory. It detects discrepancies between printed and mapped totals;
// unclear text stays in the review queue instead of being auto-approved.
const archive=process.argv[2];
if(!archive)throw Error('Usage: node tools/verify-qualification-ocr.mjs <archive.zip>');
const zip=await JSZip.loadAsync(readFileSync(archive),{checkCRC32:true});
const manifest=JSON.parse(await zip.file('intake-manifest.json').async('string'));
const queue=manifest.papers.flatMap(p=>p.questions.map(q=>({paper:p,group:q})));
const findings=[];
let next=0;
async function scan(){
 const worker=await createWorker('eng',1,{langPath:'./public/ocr',gzip:true});
 try {
  for(;;){
   const index=next++; if(index>=queue.length)break;
   const {paper,group}=queue[index];
   const bytes=await zip.file(group.question_asset.path).async('nodebuffer');
   const {data:{text}}=await worker.recognize(bytes);
   const normalized=text.replace(/\s+/g,' ');
   const stats=paper.exam_board==='Edexcel';
   const printed=stats ? [...normalized.matchAll(/Total\s+for\s+Question\s+\d+\s+is\s+(\d+)\s+marks?/gi)].map(m=>Number(m[1])) : [];
   const labels=stats ? [] : [...normalized.matchAll(/\[\s*(\d+)\s+marks?\s*\]/gi)].map(m=>Number(m[1]));
   findings[index]={paper:`${paper.qualification}/${paper.paper_code}`,question:group.number,mapped:group.marks,printedTotal:printed,partLabels:labels,status:stats?(printed.length===1&&printed[0]===group.marks?'matched':'review'):(labels.length>0&&labels.reduce((a,b)=>a+b,0)===group.marks?'matched':'review')};
  }
 } finally {await worker.terminate();}
}
await Promise.all([scan(),scan()]);
console.log(JSON.stringify({count:findings.length,matched:findings.filter(f=>f.status==='matched').length,review:findings.filter(f=>f.status==='review')},null,2));
