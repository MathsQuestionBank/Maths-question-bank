import JSZip from "jszip";
import type {BankQuestion} from "./questionData";

export type QlaColumn={id:string;column:string;heading:string;marks:number;answered:number;earned:number;average:number|null};
export type QlaAnalysis={title:string;tier:"Higher"|"Foundation";students:number;columns:QlaColumn[];missing:number;invalid:string[]};
type Value=string|number|null;
type Sheet=Map<string,Value>;
const col=(n:number):string=>n<26?String.fromCharCode(65+n):col(Math.floor(n/26)-1)+col(n%26);
const elements=(node:Document|Element,name:string)=>Array.from(node.getElementsByTagNameNS("*",name));
const parse=(xml:string)=>{if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error("Unsupported workbook XML.");const doc=new DOMParser().parseFromString(xml,"application/xml");if(elements(doc,"parsererror").length)throw Error("Invalid workbook XML.");return doc};
export async function readQlaWorkbook(bytes:ArrayBuffer,questions:readonly BankQuestion[]):Promise<QlaAnalysis>{
 if(bytes.byteLength>5*1024*1024)throw Error("Choose an MQB workbook smaller than 5 MB.");
 const zip=await JSZip.loadAsync(bytes);
 const xml=async(path:string)=>{const file=zip.file(path);if(!file)throw Error("Required workbook sheet is missing. Export a new MQB QLA.");const source=await file.async("string");if(source.length>12_000_000)throw Error("Workbook sheet is too large.");return parse(source)};
 const workbook=await xml("xl/workbook.xml"),rels=await xml("xl/_rels/workbook.xml.rels");
 const shared=zip.file("xl/sharedStrings.xml")?elements(await xml("xl/sharedStrings.xml"),"si").map(si=>elements(si,"t").map(t=>t.textContent||"").join("")):[];
 async function sheet(name:string):Promise<Sheet>{
  const s=elements(workbook,"sheet").find(x=>x.getAttribute("name")===name);
  const id=s?.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id");
  const target=elements(rels,"Relationship").find(x=>x.getAttribute("Id")===id)?.getAttribute("Target");
  const path=target?.startsWith("/")?target.slice(1):"xl/"+target;
  if(!target||!/^xl\/worksheets\/[\w.-]+\.xml$/.test(path))throw Error("Missing "+name+". Export a new MQB QLA with its reference sheet.");
  const cells=new Map<string,Value>();
  for(const c of elements(await xml(path),"c")){
   const ref=c.getAttribute("r")||"",type=c.getAttribute("t"),v=elements(c,"v")[0]?.textContent;
   if(!/^[A-Z]{1,3}[1-9]\d{0,5}$/.test(ref)||cells.has(ref))throw Error("Invalid or duplicate cell reference.");
   let value:Value=null;
   if(elements(c,"f").length)value="Invalid formula";
   else if(type==="inlineStr")value=elements(c,"t").map(t=>t.textContent||"").join("");
   else if(type==="s")value=shared[Number(v)]??"Invalid shared string";
   else if(v!==undefined&&v!==null&&v!=="")value=!type||type==="n"?Number(v):v;
   cells.set(ref,value);
  }
  return cells;
 }
 return analyseQlaSheets(await sheet("QLA import reference"),await sheet("Class QLA"),questions);
}
export function analyseQlaSheets(ref:Sheet,qla:Sheet,questions:readonly BankQuestion[]):QlaAnalysis{
 const fail=()=>{throw Error("The QLA reference or layout has changed. Export a fresh MQB workbook and copy only the student marks.")};
 const title=ref.get("B2"),tier=ref.get("B3"),size=ref.get("B4");
 if(ref.get("A1")!=="MQB QLA schema"||ref.get("B1")!==1||typeof title!=="string"||!title.trim()||(tier!=="Higher"&&tier!=="Foundation")||typeof size!=="number"||!Number.isInteger(size)||size<1||size>300||qla.get("A1")!=="Student"||qla.get("A2")!=="Maximum marks")throw Error("Unsupported QLA format. Use a newly exported MQB QLA with the reference sheet.");
 const byId=new Map(questions.map(q=>[q.id,q])),seen=new Set<string>(),columns:QlaColumn[]=[];
 for(let i=0;i<500;i++){
  const row=i+6,id=ref.get("B"+row),column=col(i+1),marks=ref.get("C"+row),heading=ref.get("E"+row);
  if(id===undefined||id===null||id==="")break;
  if(typeof id!=="string"||seen.has(id)||ref.get("A"+row)!==column||typeof marks!=="number"||!Number.isInteger(marks)||marks<=0||typeof heading!=="string"||qla.get(column+"1")!==heading||qla.get(column+"2")!==marks)throw Error("Question reference mismatch at "+column+".");
  const q=byId.get(id);
  if(!q||q.marks!==marks||ref.get("D"+row)!==q.series+" "+(q.paperCode||"")+" "+(q.questionNumber||"")||heading!=="Q"+(i+1)+" · "+q.skill)throw Error("Question "+(i+1)+" is unavailable or its metadata has changed. Re-export the assessment.");
  seen.add(id);columns.push({id,column,heading,marks,answered:0,earned:0,average:null});
 }
 if(!columns.length||qla.get(col(columns.length+1)+"1")!=="Total"||qla.get(col(columns.length+1)+"2")!==columns.reduce((sum,c)=>sum+c.marks,0))fail();
 if(qla.get("A"+(size+3))!=="Class average %")fail();
 const invalid:string[]=[];let students=0,missing=0;
 const present=(v:Value|undefined)=>v!==undefined&&v!==null&&v!=="";
 for(let row=3;row<=size+2;row++){
  if(!present(qla.get("A"+row))&&!columns.some(c=>present(qla.get(c.column+row))))continue;
  students++;
  for(const c of columns){
   const address=c.column+row,v=qla.get(address);
   if(!present(v)){missing++;continue}
   if(typeof v!=="number"||!Number.isInteger(v)||v<0||v>c.marks){invalid.push(address);continue}
   c.answered++;c.earned+=v;
  }
 }
 for(const c of columns)c.average=c.answered?100*c.earned/(c.answered*c.marks):null;
 return {title,tier,students,columns,missing,invalid};
}
export function weakQlaIds(analysis:QlaAnalysis,threshold:number){return analysis.columns.filter(c=>c.average!==null&&c.average<threshold).map(c=>c.id)}
