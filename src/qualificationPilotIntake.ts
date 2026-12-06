import JSZip from "jszip";

type Asset={path:string;sha256:string;width:number;height:number};
export type PilotPart={source_id:string;question_number:string;marks:number;topic:string|null;requires_topic_review?:boolean;skill:string;grade_performance:Record<string,number|null>;assessment_objectives?:string[];assessment_objective_marks?:Record<string,number>;specification_refs?:string|Record<string,string>;source_topic?:string|null;tags?:string[];calculator?:boolean;source_mapping?:{worksheet:string;row:number;skill:string;subtopic:string;correction?:string}};
type Group={number:number;approved:false;review_status:string;marks:number;parts:PilotPart[];question_asset:Asset;mark_asset:Asset};
type Paper={exam_board:string;qualification:string;specification_code:string;series:string;paper_code:string;tier:string;questions:Group[]};
export type PilotManifest={schema_version:1;status:string;papers:Paper[]};
export async function digest(bytes:Uint8Array):Promise<string>{
 const copy=new Uint8Array(bytes.length);copy.set(bytes);
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",copy.buffer))).map(x=>x.toString(16).padStart(2,"0")).join("");
}
export async function validateQualificationPilot(file:File){
 return validateQualificationIntake(file,false);
}

/** Read-only validation for one series. Does not enable staging or publication.
 * Keeping each series in its own bounded ZIP preserves the v1 asset namespace. */
export async function validateQualificationSeries(file:File){
 return validateQualificationIntake(file,true);
}

async function validateQualificationIntake(file:File,allowOtherSeries:boolean){
 if(file.size>40*1024*1024)throw Error("ZIP exceeds 40 MB.");
 const zip=await JSZip.loadAsync(file,{checkCRC32:true});
 const entry=zip.file("intake-manifest.json");
 if(!entry)throw Error("Missing intake manifest.");
 const manifest=JSON.parse(await entry.async("string")) as PilotManifest;
 if(manifest.schema_version!==1||manifest.status!=="private-intake-only-not-publishable"||!Array.isArray(manifest.papers)||!manifest.papers.length||manifest.papers.length>4)throw Error("Unsupported private intake manifest.");
 const assets=new Map<string,Uint8Array>();const papers=new Set<string>();const ids=new Set<string>();
 let groups=0,parts=0,marks=0;
 const series=manifest.papers[0]?.series;
 if(typeof series!=="string"||! /^(June|November) 20[0-9]{2}$/.test(series)||(!allowOtherSeries&&series!=="June 2025"))throw Error("Unsupported intake series.");
 for(const p of manifest.papers){
 const stats=p.exam_board==="Edexcel"&&p.qualification==="GCSE Statistics"&&p.specification_code==="1ST0"&&p.tier==="Higher"&&/^[12]H$/.test(p.paper_code);
 const further=p.exam_board==="AQA"&&p.qualification==="Level 2 Further Mathematics"&&p.specification_code==="8365"&&p.tier==="Untiered"&&/^[12]$/.test(p.paper_code);
 if((!stats&&!further)||p.series!==series||!Array.isArray(p.questions)||!p.questions.length||p.questions.length>50)throw Error("Unsupported pilot paper.");
 const key=p.specification_code+"/"+p.paper_code;if(papers.has(key))throw Error("Duplicate paper.");papers.add(key);
 let total=0;
 for(const [i,q] of p.questions.entries()){
 if(q.number!==i+1||q.approved!==false||q.review_status!=="requires-final-visual-review"||!Array.isArray(q.parts)||!q.parts.length||!Number.isInteger(q.marks)||q.marks<1)throw Error("Invalid or approved question group.");
 let subtotal=0;
 for(const part of q.parts){
 if(typeof part.source_id!=="string"||!part.source_id||ids.has(part.source_id)||typeof part.question_number!=="string"||!new RegExp("^"+q.number+"(?:[a-z]+)?$","i").test(part.question_number)||!Number.isInteger(part.marks)||part.marks<1||((typeof part.topic!=="string"||!part.topic.trim())&&!(part.topic===null&&part.requires_topic_review===true))||typeof part.skill!=="string"||!part.skill.trim())throw Error("Invalid mapped part.");
 if(!part.grade_performance||Object.entries(part.grade_performance).some(([k,v])=>!/^[1-9]$/.test(k)||(v!==null&&(typeof v!=="number"||!Number.isFinite(v)||v<0||v>100))))throw Error("Invalid historic performance.");
 ids.add(part.source_id);subtotal+=part.marks;parts++;
 }
 if(subtotal!==q.marks)throw Error("Question mark mismatch.");
 for(const [kind,asset] of [["question",q.question_asset],["mark",q.mark_asset]] as const){
 const expected=(stats?"statistics":"further")+"/"+p.paper_code+"/Q"+String(q.number).padStart(2,"0")+"/"+kind+".png";
 if(!asset||asset.path!==expected||assets.has(expected)||!/^[a-f0-9]{64}$/.test(asset.sha256))throw Error("Invalid asset path or hash.");
 const item=zip.file(expected);if(!item)throw Error("Missing image: "+expected);
 const bytes=await item.async("uint8array");
 if(bytes.length<24||bytes.length>15*1024*1024||Array.from(bytes.slice(0,8)).join(",")!=="137,80,78,71,13,10,26,10")throw Error("Invalid PNG: "+expected);
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(view.getUint32(16)!==asset.width||view.getUint32(20)!==asset.height||await digest(bytes)!==asset.sha256)throw Error("Image integrity mismatch: "+expected);
 assets.set(expected,bytes);
 }
 groups++;total+=q.marks;
 }
 if(total!==80)throw Error("Paper must total 80 marks.");marks+=total;
 }
 const extras=Object.values(zip.files).filter(x=>!x.dir&&!assets.has(x.name)&&x.name!=="intake-manifest.json"&&x.name!=="README.txt");
 if(extras.length)throw Error("Unexpected archive entries.");
 return {manifest,assets,groups,parts,marks};
}
