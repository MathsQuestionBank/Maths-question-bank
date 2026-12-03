import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {basename, join} from 'node:path';
import JSZip from 'jszip';
import {createCanvas, loadImage} from '@napi-rs/canvas';

// Read-only audit of a private intake archive. The report and contact sheets
// are local review aids; this script never approves, uploads or publishes.
const [archivePath, outputDir] = process.argv.slice(2);
if (!archivePath) throw Error('Usage: node tools/verify-qualification-pilot.mjs <archive.zip> [output-dir]');
const bytes = readFileSync(archivePath);
const sha = value => createHash('sha256').update(value).digest('hex');
const failures = [];
const warnings = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const zip = await JSZip.loadAsync(bytes, {checkCRC32:true});
const manifestFile = zip.file('intake-manifest.json');
if (!manifestFile) throw Error('Missing intake-manifest.json');
const manifest = JSON.parse(await manifestFile.async('string'));
const expected = new Map([
  ['GCSE Statistics/1H', [9,36,80,'Edexcel','1ST0','Higher']],
  ['GCSE Statistics/2H', [13,42,80,'Edexcel','1ST0','Higher']],
  ['Level 2 Further Mathematics/1', [23,28,80,'AQA','8365','Untiered']],
  ['Level 2 Further Mathematics/2', [21,28,80,'AQA','8365','Untiered']],
]);
check(manifest.schema_version===1 && manifest.status==='private-intake-only-not-publishable','Unexpected manifest version or status');
check(manifest.papers?.length===4,'Expected exactly four pilot papers');
const seenPapers = new Set(), seenIds = new Set(), seenPaths = new Set();
const images = [], papers = [];
for (const paper of manifest.papers ?? []) {
  const key = `${paper.qualification}/${paper.paper_code}`;
  const rule = expected.get(key);
  check(!!rule && !seenPapers.has(key),`Unexpected or duplicate paper ${key}`);
  seenPapers.add(key);
  if (!rule) continue;
  const [groups,parts,marks,board,spec,tier] = rule;
  check(paper.exam_board===board && paper.specification_code===spec && paper.tier===tier && paper.series==='June 2025',`${key}: wrong board, specification, tier or series`);
  const rows = paper.questions?.flatMap(q=>q.parts ?? []) ?? [];
  const total = paper.questions?.reduce((n,q)=>n+q.marks,0) ?? 0;
  check(paper.questions?.length===groups && rows.length===parts && total===marks,`${key}: wrong groups, parts or marks`);
  const paperIssues = [];
  for (const [index,group] of (paper.questions ?? []).entries()) {
    check(group.number===index+1 && group.approved===false && group.review_status==='requires-final-visual-review',`${key}: unexpected group numbering or approval at Q${group.number}`);
    check(group.parts.reduce((n,p)=>n+p.marks,0)===group.marks,`${key} Q${group.number}: part marks differ from group total`);
    for (const part of group.parts) {
      const ref = `${key}/${part.question_number}`;
      check(!seenIds.has(part.source_id),`${ref}: duplicate source ID`);
      seenIds.add(part.source_id);
      check(part.source_id===`${spec}/June 2025/${paper.paper_code}/${part.question_number}`,`${ref}: source ID mismatch`);
      check(new RegExp(`^${group.number}(?:[a-z]+)?$`,'i').test(part.question_number),`${ref}: wrong parent number`);
      check(Number.isInteger(part.marks) && part.marks>0,`${ref}: invalid marks`);
      check(typeof part.topic==='string' && !!part.topic.trim() && part.requires_topic_review!==true,`${ref}: unresolved topic`);
      check(typeof part.skill==='string' && !!part.skill.trim(),`${ref}: missing skill`);
      const ao = part.assessment_objective_marks ?? {};
      const allowed = board==='AQA' ? ['AO1','AO2'] : ['AO1','AO2','AO3'];
      check(Object.keys(ao).every(k=>allowed.includes(k) && Number.isInteger(ao[k]) && ao[k]>=0) && Object.values(ao).reduce((n,v)=>n+v,0)===part.marks,`${ref}: invalid AO allocation`);
      check(JSON.stringify(allowed.filter(k=>ao[k]>0))===JSON.stringify(part.assessment_objectives),`${ref}: AO labels disagree with allocation`);
      check(part.calculator===(board==='Edexcel'||paper.paper_code==='2'),`${ref}: wrong calculator classification`);
      const perf = part.grade_performance ?? {};
      check(Object.keys(perf).length===9 && Object.keys(perf).every(k=>/^[1-9]$/.test(k) && (perf[k]===null || Number.isFinite(perf[k]) && perf[k]>=0 && perf[k]<=100)),`${ref}: invalid grade performance`);
      const raw=part.source_raw ?? {};
      const approximately=(a,b)=>Number.isFinite(Number(a)) && Math.abs(Number(a)-Number(b))<0.0001;
      check(String(raw.D).replace(/^Q0*/i,'')===part.question_number,`${ref}: source workbook question reference differs`);
      check(approximately(raw[board==='AQA'?'L':'O'],part.marks),`${ref}: source workbook marks differ`);
      for(const [index,aoKey] of allowed.entries())check(approximately(raw[board==='AQA'?['J','K'][index]:['G','H','I'][index]]??0,ao[aoKey]??0),`${ref}: source workbook ${aoKey} marks differ`);
      for(let grade=board==='AQA'?4:3;grade<=9;grade++){
        const column=board==='AQA'?['AA','Z','Y','X','W','V'][grade-4]:['AE','AC','AA','Y','W','U','S'][grade-3];
        check(approximately(Number(raw[column])* (board==='AQA'?1:100/part.marks),perf[grade]),`${ref}: source workbook Grade ${grade} performance differs`);
      }
      check(approximately(raw[board==='AQA'?'N':'P'],part.mean_pct),`${ref}: source workbook mean performance differs`);
      check(approximately(Number(raw[board==='AQA'?'AB':'AG'])*(board==='AQA'?1:100/part.marks),part.ungraded_pct),`${ref}: source workbook ungraded performance differs`);
      const categories = board==='AQA' ? ['Number','Algebra','Calculus','Geometry'].filter((_,i)=>String(part.source_raw?.[['F','G','H','I'][i]]??'').trim()) : [];
      if (board==='AQA' && (categories.length!==1 || part.topic!==categories[0])) paperIssues.push({ref,topic:part.topic,skill:part.skill,sourceCategories:categories,sourceTopic:part.source_topic});
    }
    for (const [kind,asset] of [['question',group.question_asset],['mark',group.mark_asset]]) {
      const path = `${board==='AQA'?'further':'statistics'}/${paper.paper_code}/Q${String(group.number).padStart(2,'0')}/${kind}.png`;
      check(asset?.path===path && !seenPaths.has(path),`${key} Q${group.number}: wrong or repeated ${kind} path`);
      seenPaths.add(path);
      const entry = zip.file(path);
      if (!entry) { failures.push(`Missing ${path}`); continue; }
      const data = await entry.async('nodebuffer');
      const hash = sha(data);
      check(hash===asset.sha256,`${path}: SHA-256 mismatch`);
      check(data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),`${path}: invalid PNG signature`);
      const width = data.readUInt32BE(16), height = data.readUInt32BE(20);
      check(width===asset.width && height===asset.height && width>=500 && height>=150,`${path}: invalid PNG dimensions`);
      let edgeInk = null, ink = null;
      try {
        const decoded = await loadImage(data);
        check(decoded.width===width && decoded.height===height,`${path}: PNG decoder dimensions disagree`);
        const scale = Math.min(1,512/Math.max(width,height));
        const canvas = createCanvas(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)));
        const ctx = canvas.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.drawImage(decoded,0,0,canvas.width,canvas.height);
        const pixels = ctx.getImageData(0,0,canvas.width,canvas.height).data;
        let dark=0,edge=0;
        for(let y=0;y<canvas.height;y+=2) for(let x=0;x<canvas.width;x+=2){
          const i=(y*canvas.width+x)*4, isDark=pixels[i]+pixels[i+1]+pixels[i+2]<540;
          if(isDark){dark++;if(x<4||y<4||x>=canvas.width-4||y>=canvas.height-4)edge++;}
        }
        ink=dark/Math.ceil(canvas.width/2)/Math.ceil(canvas.height/2);
        edgeInk=edge;
        if(ink<0.001) warnings.push(`${path}: nearly blank image`);
      } catch(error) { failures.push(`${path}: image decode failed: ${error.message}`); }
      images.push({path,sha256:hash,width,height,ink,edgeInk,bytes:data.length});
    }
  }
  papers.push({key,groups:paper.questions.length,parts:rows.length,marks:total,sourceCategoryDifferences:paperIssues});
}
for (const key of expected.keys()) check(seenPapers.has(key),`Missing paper ${key}`);
const actualNames=Object.values(zip.files).filter(x=>!x.dir).map(x=>x.name);
check(images.length===132 && seenPaths.size===132,'Expected 132 distinct verified PNGs');
check(actualNames.length===134 && actualNames.every(n=>seenPaths.has(n)||n==='intake-manifest.json'||n==='README.txt'),'Unexpected ZIP contents');
const report={archive:basename(archivePath),sha256:sha(bytes),bytes:bytes.length,groups:papers.reduce((n,p)=>n+p.groups,0),parts:papers.reduce((n,p)=>n+p.parts,0),marks:papers.reduce((n,p)=>n+p.marks,0),images:images.length,papers,failures,warnings,imageMetrics:images};
if(outputDir){mkdirSync(outputDir,{recursive:true});writeFileSync(join(outputDir,'report.json'),JSON.stringify(report,null,2));}
console.log(JSON.stringify({...report,imageMetrics:undefined},null,2));
if(failures.length)process.exitCode=1;
