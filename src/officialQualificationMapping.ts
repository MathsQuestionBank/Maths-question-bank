export type OfficialFormat = "statistics" | "further";
export type OfficialRow = {id:string;board:string;qualification:string;tier:string;series:string;paper:string;question:string;topic:string;strands:string;skills:string;review:string;excelRow:number;marks:number;ao:string;spec:string;gradePercent:Record<number,number|null>;meanPct:number|null;ungradedPct:number|null;calculator:boolean;sourceTopic:string};
const cell=(r:string[],i:number)=>(r[i]??"").trim();
function pct(raw:string,scale=1):number|null {
 if(!raw)return null;
 const n=Number(raw)*scale;
 return Number.isFinite(n)&&n>=0&&n<=100?n:null;
}
function seriesDate(raw:string){
 if(!/^\d{5}$/.test(raw))return raw;
 const d=new Date(Date.UTC(1899,11,30)+Number(raw)*86400000);
 return d.toLocaleString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"});
}
export function parseOfficialMapping(cells:string[][],format:OfficialFormat){
 const stats=format==="statistics";
 const header=cells[1]??[], sub=cells[2]??[];
 const required=stats?[[1,"Series"],[2,"Paper"],[3,"Question"],[11,"Skill"],[14,"Total Marks available"]]:[[1,"Series"],[2,"Paper"],[3,"Question Number"],[4,"Topic"],[11,"Max Mark"]];
 if(required.some(([i,label])=>cell(header,Number(i))!==label)||cell(sub,stats?19:21)!==(stats?"9 (%)":"9"))throw Error("Unexpected official mapping headers; review workbook version.");
 const rows:OfficialRow[]=[],issues:string[]=[],duplicates:string[]=[],seen=new Set<string>(),totals=new Map<string,number>();
 for(let i=3;i<cells.length;i++){
 const r=cells[i],rawQ=cell(r,3),rawSeries=cell(r,1);
 if(!rawQ&&!rawSeries)continue;
 const series=seriesDate(rawSeries),paper=cell(r,2),question=rawQ.replace(/^Q/i,"").replace(/^0+(?=\d)/,"").toLowerCase();
 const board=stats?"Edexcel":"AQA",qualification=stats?"GCSE Statistics":"Level 2 Further Mathematics",tier=stats?"Higher":"Untiered";
 const id=[board,qualification,series,paper,question].join("/");
 const marks=Number(cell(r,stats?14:11));
 if(!/^\d+[a-z0-9()]*$/i.test(question)||! /^(June|November|May|January|March|October|Summer|Autumn) 20\d{2}$/.test(series)||!(stats?["1H","2H"]:["1","2"]).includes(paper)||!Number.isInteger(marks)||marks<=0){issues.push("Row "+(i+1)+": invalid matching details or marks");continue;}
 if(seen.has(id))duplicates.push(id);seen.add(id);
 const categories=["Number","Algebra","Calculus","Geometry"].filter((_,j)=>cell(r,j+5));
 const sourceTopic=cell(r,4);
 const topic=stats?cell(r,12):categories[0]||"Unmapped";
 const skills=stats?cell(r,11):sourceTopic;
 const spec=stats?cell(r,5):categories.map(c=>c+": "+cell(r,5+["Number","Algebra","Calculus","Geometry"].indexOf(c))).join("; ");
 const gradePercent=Object.fromEntries(Array.from({length:9},(_,j)=>{const g=j+1;return [g,g<(stats?3:4)?null:pct(cell(r,stats?19+2*(9-g):21+9-g),stats?100:1)]}));
 const ao=Array.from({length:stats?3:2},(_,j)=>j+1).filter(j=>Number(cell(r,(stats?5:8)+j))>0).map(j=>"AO"+j).join(", ");
 const meanPct=pct(cell(r,stats?15:13));
 const review=!topic||!skills||!ao?"Review missing classification":"";
 if(review)issues.push(id+": "+review);
 rows.push({id,board,qualification,tier,series,paper,question,topic:topic||"Unmapped",strands:stats?sourceTopic:categories.join("; "),skills,review,excelRow:i+1,marks,ao,spec,gradePercent,meanPct,ungradedPct:pct(cell(r,stats?33:27),stats?100:1),calculator:stats||paper==="2",sourceTopic});
 const key=series+" "+paper;totals.set(key,(totals.get(key)||0)+marks);
 }
 for(const [key,total] of totals)if(total!==80)issues.push(key+": "+total+" marks (expected 80)");
 if(!rows.length)throw Error("No official question records found.");
 return {rows,duplicates:[...new Set(duplicates)],issues,reviewCount:rows.filter(r=>r.review).length};
}
