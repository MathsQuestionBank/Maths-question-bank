import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';
import JSZip from 'jszip';import {createCanvas,loadImage} from '@napi-rs/canvas';
// Source PDFs and map cells stay outside Git. Run after exporting the supplied
// QLAPD Questions worksheet to JSON; see private-audit-exports/further-2024/export-map.ps1.
// These source-anchored spans were corrected against AQA's PDF table boundaries.
// Keep the output unapproved until the image QA and teacher-topic flags pass.
const [qp,ms,cellsPath,dir]=process.argv.slice(2);
if(!qp||!ms||!cellsPath||!dir)throw Error('Usage: node tools/buildFurther2024Paper1.mjs <question.pdf> <scheme.pdf> <qlapd-cells.json> <private-output-dir>');
fs.mkdirSync(dir,{recursive:true});
for(const [source,first,last,prefix] of [[qp,2,22,'qp'],[ms,5,24,'ms']])execFileSync('pdftoppm',['-f',String(first),'-l',String(last),'-r','144','-png',source,path.join(dir,prefix)]);
const qstarts=[[2,711],[2,411],[3,756],[3,568],[4,755],[4,412],[5,755],[6,763],[7,765],[8,765],[9,763],[10,757],[11,765],[12,764],[13,765],[14,765],[15,757],[16,765],[17,764],[18,763],[20,757],[21,755],[22,764]];
const questionSpans=qstarts.map(([page,y],i)=>{
 const [nextPage,nextY]=qstarts[i+1]??[23,765];const spans=[];
 for(let p=page;p<=Math.min(nextPage,22);p++){
  const top=p===page?Math.max(60,842-y-16):60;
  const bottom=p===nextPage?Math.min(780,842-nextY-18):780;
  if(bottom>top+25)spans.push([p,top,bottom]);
 }
 return spans;
});
const markSpans=[
 [[5,75,370]],[[5,370,577]],[[5,577,780]],[[6,75,780]],[[7,75,780]],[[8,75,780]],[[9,75,780]],[[10,75,420]],[[10,420,780]],[[11,75,780]],[[12,75,780],[13,75,780]],[[14,75,320]],[[14,320,780]],[[15,75,780]],[[16,75,780]],[[17,75,780]],[[18,75,780]],[[19,75,780]],[[20,75,780]],[[21,75,780]],[[22,75,780]],[[23,75,780]],[[24,75,780]]
];
async function stitch(prefix,spans){
 const rendered=[];for(const [page,top,bottom] of spans){const image=await loadImage(path.join(dir,`${prefix}-${String(page).padStart(2,'0')}.png`));rendered.push({image,top:Math.round(top*2),height:Math.round((bottom-top)*2)});}
 const width=Math.max(...rendered.map(r=>r.image.width)),height=rendered.reduce((n,r)=>n+r.height,0);
 const canvas=createCanvas(width,height),ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,width,height);
 let y=0;for(const r of rendered){ctx.drawImage(r.image,0,r.top,r.image.width,r.height,0,y,r.image.width,r.height);y+=r.height;}
 return {bytes:canvas.toBuffer('image/png'),width,height};
}
const rows=JSON.parse(fs.readFileSync(cellsPath,'utf8'));
const {parseOfficialMapping}=await import('../src/officialQualificationMapping.ts');
const mapped=parseOfficialMapping(rows,'further').rows.filter(r=>r.series==='June 2024'&&r.paper==='1');
if(mapped.length!==26||mapped.reduce((n,r)=>n+r.marks,0)!==80)throw Error('QLAPD shape differs');
const zip=new JSZip(),questions=[];
for(let n=1;n<=23;n++){
 const parts=mapped.filter(r=>Number(r.question.match(/^\d+/)?.[0])===n).map(r=>({source_id:`AQA/Level 2 Further Mathematics/June 2024/1/${r.question}`,question_number:r.question,marks:r.marks,topic:null,skill:'Awaiting AQA mapping',grade_performance:{},requires_topic_review:true,calculator:false}));
 const assets={};
 for(const [kind,prefix,spans] of [['question','qp',questionSpans[n-1]],['mark','ms',markSpans[n-1]]]){
  const {bytes,width,height}=await stitch(prefix,spans),asset={path:`further/1/Q${String(n).padStart(2,'0')}/${kind}.png`,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),width,height};
  zip.file(asset.path,bytes);assets[kind]=asset;fs.writeFileSync(path.join(dir,`Q${String(n).padStart(2,'0')}-${kind}.png`),bytes);
 }
 questions.push({number:n,approved:false,review_status:'requires-final-visual-review',marks:parts.reduce((a,b)=>a+b.marks,0),parts,question_asset:assets.question,mark_asset:assets.mark});
}
const manifest={schema_version:1,status:'private-intake-only-not-publishable',papers:[{exam_board:'AQA',qualification:'Level 2 Further Mathematics',specification_code:'8365',series:'June 2024',paper_code:'1',tier:'Untiered',questions}]};
zip.file('intake-manifest.json',JSON.stringify(manifest,null,2));
const bytes=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'}),output=path.join(dir,'June-2024-Further-Paper1-private-intake-provisional.zip');fs.writeFileSync(output,bytes);
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
console.log({output,groups:questions.length,parts:mapped.length,marks:questions.reduce((n,q)=>n+q.marks,0),images:46,bytes:bytes.length,hash:sha(output),questionPdfHash:sha(qp),schemePdfHash:sha(ms),mappingCellsHash:sha(cellsPath)});
