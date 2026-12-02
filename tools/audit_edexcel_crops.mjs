// Read-only PDF text-anchor audit. Proposals are never treated as crop approval.
import {readFile,writeFile} from "node:fs/promises";
import path from "node:path";
import {getDocument} from "pdfjs-dist/legacy/build/pdf.mjs";
import {makeReviewDrafts} from "../src/paperExtraction.ts";

const root=process.argv[2];
const inventoryPath=process.argv[3];
if(!root||!inventoryPath)throw Error("Usage: node tools/audit_edexcel_crops.mjs STAGING_ROOT INVENTORY_JSON");
const inventory=JSON.parse(await readFile(inventoryPath,"utf8"));
const allRows=inventory.grids.flatMap(grid=>grid.sheets.flatMap(sheet=>sheet.target_rows));
async function linesFor(file){
 const bytes=await readFile(file);
 const pdf=await getDocument({data:new Uint8Array(bytes),useSystemFonts:true,disableFontFace:true}).promise;
 const lines=[];
 for(let number=1;number<=pdf.numPages;number++){
  const page=await pdf.getPage(number);
  const view=page.getViewport({scale:1});
  const content=await page.getTextContent();
  const raw=content.items.filter(item=>"str" in item&&"transform" in item)
   .map(item=>({text:item.str.trim(),left:item.transform[4]/view.width,top:1-item.transform[5]/view.height}));
  const grouped=[];
  for(const item of raw){
   if(!item.text)continue;
   let line=grouped.find(group=>Math.abs(group.top-item.top)<.0035);
   if(!line){line={top:item.top,left:item.left,parts:[]};grouped.push(line)}
   line.left=Math.min(line.left,item.left);line.parts.push({x:item.left,text:item.text});
  }
  for(const line of grouped){
   const text=line.parts.sort((a,b)=>a.x-b.x).map(item=>item.text).join(" ").replace(/\s+/g," ").trim();
   if(text)lines.push({page:number,top:line.top,left:line.left,text});
  }
  page.cleanup();
 }
 await pdf.destroy();
 return lines;
}
for(const batch of inventory.batches){
 const folder=path.join(root,batch.series.toLowerCase().replace(/ /g,"-"));
 const audit={series:batch.series,papers:{},status:"crop-proposals-only"};
 for(const code of ["1F","2F","3F","1H","2H","3H"]){
  const source=path.join(folder,code);
  const qp=await linesFor(path.join(source,"question-paper.pdf"));
  const ms=await linesFor(path.join(source,"mark-scheme.pdf"));
  await writeFile(path.join(source,"source-lines.json"),JSON.stringify({question:qp,mark_scheme:ms}));
  const rows=allRows.filter(row=>row.series===batch.series&&row.paper===code)
   .map(row=>({question:row.question,id:row.question}));
  const drafts=makeReviewDrafts(rows,qp,ms);
  const flags=[];
  for(const draft of drafts){
   if(!draft.questionDetected)flags.push({question:draft.number,kind:"question-anchor-missing"});
   if(!draft.markDetected)flags.push({question:draft.number,kind:"mark-anchor-missing"});
   if(draft.question.bottom-draft.question.top<.025)flags.push({question:draft.number,kind:"question-crop-too-small"});
   if(draft.mark.bottom-draft.mark.top<.025)flags.push({question:draft.number,kind:"mark-crop-too-small"});
   const printed=new RegExp(`\\btotal\\s+for\\s+question\\s+0*${draft.number}\\b`,"i");
   const ends=qp.filter(line=>printed.test(line.text));
   if(ends.some(line=>line.page>draft.question.page))
    flags.push({question:draft.number,kind:"question-spans-pages"});
  }
  audit.papers[code]={
   complete_questions:drafts.length,parts:rows.length,
   question_anchors:drafts.filter(d=>d.questionDetected).length,
   mark_anchors:drafts.filter(d=>d.markDetected).length,
   question_lines:qp.length,mark_lines:ms.length,
   flags,
   proposals:drafts.map(d=>({number:d.number,question:d.question,mark:d.mark,
    questionDetected:d.questionDetected,questionInferred:d.questionInferred,markDetected:d.markDetected}))
  };
  process.stdout.write(`${batch.series} ${code}: ${drafts.length} Q, ${flags.length} flags\n`);
 }
 await writeFile(path.join(folder,"crop-qa.json"),JSON.stringify(audit,null,2)+"\n");
}
