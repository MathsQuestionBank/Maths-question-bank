// Render local, unapproved multi-page crop proposals from the supplied PDFs.
import {readFile,writeFile,mkdir} from "node:fs/promises";
import path from "node:path";
import {createHash} from "node:crypto";
import {createCanvas} from "@napi-rs/canvas";
import {getDocument} from "pdfjs-dist/legacy/build/pdf.mjs";

const root=process.argv[2], inventoryPath=process.argv[3];
if(!root||!inventoryPath)throw Error("Usage: node tools/render_edexcel_crops.mjs STAGING_ROOT INVENTORY_JSON");
const inventory=JSON.parse(await readFile(inventoryPath,"utf8"));
const rows=inventory.grids.flatMap(g=>g.sheets.flatMap(s=>s.target_rows));
const hash=data=>createHash("sha256").update(data).digest("hex");
const bounded=value=>Math.max(0,Math.min(1,value));
async function pdfAt(file){
 const data=new Uint8Array(await readFile(file));
 return getDocument({data,useSystemFonts:true,disableFontFace:true}).promise;
}
async function render(pdf,segments,target){
 const scale=1.5;
 const pieces=[];
 for(const segment of segments){
  const page=await pdf.getPage(segment.page);
  const viewport=page.getViewport({scale});
  const canvas=createCanvas(Math.round(viewport.width),Math.round(viewport.height));
  const context=canvas.getContext("2d");
  await page.render({canvasContext:context,viewport}).promise;
  const top=Math.floor(canvas.height*bounded(segment.top));
  const bottom=Math.ceil(canvas.height*bounded(segment.bottom));
  if(bottom-top<12)continue;
  pieces.push({canvas,top,height:bottom-top});
 }
 if(!pieces.length)throw Error("No renderable page segments");
 const width=Math.max(...pieces.map(p=>p.canvas.width));
 const height=pieces.reduce((n,p)=>n+p.height,0);
 if(height>18000)throw Error("Crop proposal is too tall");
 const combined=createCanvas(width,height),output=combined.getContext("2d");
 output.fillStyle="#fff";output.fillRect(0,0,width,height);
 let y=0;
 for(const piece of pieces){
  output.drawImage(piece.canvas,0,piece.top,piece.canvas.width,piece.height,0,y,piece.canvas.width,piece.height);
  y+=piece.height;
 }
 const rgba=output.getImageData(0,0,width,height).data;
 let nonwhite=0,samples=0;
 for(let i=0;i<rgba.length;i+=40){
  samples++;
  if(Math.min(rgba[i],rgba[i+1],rgba[i+2])<220)nonwhite++;
 }
 const inkRatio=nonwhite/samples;
 const png=combined.toBuffer("image/png");
 await mkdir(path.dirname(target),{recursive:true});
 await writeFile(target,png,{flag:"wx"}).catch(async error=>{
  if(error.code!=="EEXIST"||hash(await readFile(target))!==hash(png))throw error;
 });
 return {path:path.basename(target),sha256:hash(png),width,height,ink_ratio:Math.round(inkRatio*10000)/10000};
}
function segments(start,end){
 if(start.page>end.page||start.page===end.page&&start.top>=end.top)throw Error("Invalid crop order");
 const result=[];
 for(let page=start.page;page<=end.page;page++){
  const top=page===start.page?bounded(start.top):.055;
  const bottom=page===end.page?bounded(end.top):.955;
  if(bottom-top>.015)result.push({page,top,bottom});
 }
 return result;
}
for(const batch of inventory.batches){
 const folder=path.join(root,batch.series.toLowerCase().replace(/ /g,"-"));
 try{
  const existing=JSON.parse(await readFile(path.join(folder,"crop-proposals.json"),"utf8"));
  if(existing.qa_patch)throw Error(`${batch.series}: corrected crops are present; the base renderer must not replace this overlay`);
 }catch(error){if(error.code!=="ENOENT")throw error;}
 const qa=JSON.parse(await readFile(path.join(folder,"crop-qa.json"),"utf8"));
 const output={series:batch.series,status:"unapproved-image-proposals",papers:{}};
 for(const code of ["1F","2F","3F","1H","2H","3H"]){
  const paperFolder=path.join(folder,code);
  const source=JSON.parse(await readFile(path.join(paperFolder,"source-lines.json"),"utf8"));
  const mapping=rows.filter(r=>r.series===batch.series&&r.paper===code);
  const byNumber=new Map();
  for(const row of mapping){
   const match=/^Q0*(\d{1,2})/i.exec(row.question);
   if(!match)throw Error(`Unknown part: ${row.question}`);
   const number=Number(match[1]);
   byNumber.set(number,(byNumber.get(number)||0)+Number(row.marks));
  }
  const totals=new Map();
  for(const line of source.question){
   const match=/total\s+for\s+question\s+0*(\d{1,2})\s+is\s+(\d+)\s+marks?/i.exec(line.text);
   if(match&&!totals.has(Number(match[1])))
    totals.set(Number(match[1]),{page:line.page,top:line.top,marks:Number(match[2])});
  }
  const proposals=qa.papers[code].proposals;
  const qPdf=await pdfAt(path.join(paperFolder,"question-paper.pdf"));
  const mPdf=await pdfAt(path.join(paperFolder,"mark-scheme.pdf"));
  const assets=[],flags=[];
  for(let i=0;i<proposals.length;i++){
   const draft=proposals[i],number=draft.number,total=totals.get(number);
   if(!total){flags.push({question:number,kind:"printed-total-not-found"});continue}
   if(total.marks!==byNumber.get(number))
    flags.push({question:number,kind:"source-grid-marks-mismatch",printed:total.marks,grid:byNumber.get(number)});
   const prior=totals.get(number-1);
   const firstAfterPrior=prior?source.question
    .filter(line=>line.page===prior.page&&line.top>prior.top+.045&&line.top<.93&&
     !/do not write|turn over|^\d{1,2}$|total for question/i.test(line.text))
    .sort((a,b)=>a.top-b.top)[0]:null;
   const inferredStart=prior
    ?firstAfterPrior?{page:prior.page,top:firstAfterPrior.top-.02}
     :total.page>prior.page?{page:prior.page+1,top:.065}
     :{page:prior.page,top:prior.top+.055}
    :{page:draft.question.page,top:draft.question.top};
   const start=draft.questionDetected&&
    (draft.question.page<total.page||draft.question.page===total.page&&draft.question.top<total.top)&&
    !(prior&&total.page>prior.page&&draft.question.page===prior.page&&!firstAfterPrior)&&
    (!prior||draft.question.page>prior.page||
    draft.question.page===prior.page&&draft.question.top>prior.top)
    ?{page:draft.question.page,top:draft.question.top}
    :inferredStart;
   let questionSegments;
   try{questionSegments=segments(start,{page:total.page,top:total.top+.042})}
   catch(error){throw Error(`${batch.series} ${code} Q${number}: ${error.message}; start=${JSON.stringify(start)} end=${JSON.stringify(total)}`)}
   const next=proposals[i+1];
   const continuation=next&&next.mark.page>draft.mark.page&&source.mark_scheme
    .some(line=>line.page===next.mark.page&&line.top>.07&&line.top<next.mark.top-.02&&
     !/^(question|answer|marks?|mark scheme|additional guidance|\d{1,2})$/i.test(line.text)&&
     !/^question\s+answer\s+mark/i.test(line.text)&&
     !/^paper:\s*1MA1\//i.test(line.text));
   const markEnd=next
    ?next.mark.page>draft.mark.page&&!continuation
      ?{page:next.mark.page-1,top:.95}
      :{page:next.mark.page,top:next.mark.top-.004}
    :{page:draft.mark.page,top:.95};
   const markSegments=segments({page:draft.mark.page,top:Math.max(.05,draft.mark.top-.01)},markEnd);
   const dir=path.join(paperFolder,"crop-proposals");
   const q=await render(qPdf,questionSegments,path.join(dir,`Q${String(number).padStart(2,"0")}-question.png`));
   const m=await render(mPdf,markSegments,path.join(dir,`Q${String(number).padStart(2,"0")}-mark.png`));
   if(q.ink_ratio<.001||m.ink_ratio<.001)flags.push({question:number,kind:"blank-or-near-blank-image"});
   if(questionSegments.length>1)flags.push({question:number,kind:"multi-page-question",pages:questionSegments.length});
   if(markSegments.length>1)flags.push({question:number,kind:"multi-page-mark-scheme",pages:markSegments.length});
   assets.push({number,grid_marks:byNumber.get(number),question:{...q,segments:questionSegments},
    mark_scheme:{...m,segments:markSegments}});
  }
  await qPdf.destroy();await mPdf.destroy();
  output.papers[code]={
   source_sha256:{
    question:hash(await readFile(path.join(paperFolder,"question-paper.pdf"))),
    mark:hash(await readFile(path.join(paperFolder,"mark-scheme.pdf")))
   },assets,flags};
  process.stdout.write(`${batch.series} ${code}: ${assets.length} crop pairs, ${flags.length} flags\n`);
 }
 await writeFile(path.join(folder,"crop-proposals.json"),JSON.stringify(output,null,2)+"\n");
}
