import JSZip from "jszip";
import {estimateGradeBoundaries,type BoundaryTier} from "./gradeBoundaryEstimates";
import type {BankQuestion} from "./questionData";
import type {AssessmentGroup} from "./assessmentGroups";
type Cell=string|number|null|{formula:string;cached?:number};
const esc=(s:string)=>s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
const col=(n:number):string=>n<26?String.fromCharCode(65+n):col(Math.floor(n/26)-1)+col(n%26);
const ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
function worksheet(rows:Cell[][],widths:number[],headerRows:number[],percentColumns:number[]=[]){
 return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join("")+'</cols><sheetData>'+rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{
  if(v===null)return "";
  const ref=col(j)+(i+1),style=headerRows.includes(i)?1:percentColumns.includes(j)&&typeof v!=="string"?2:0;
  const prefix='<c r="'+ref+'" s="'+style+'"';
  if(typeof v==="number")return prefix+'><v>'+v+'</v></c>';
  if(typeof v==="object")return prefix+'><f>'+esc(v.formula)+'</f>'+(v.cached===undefined?'':'<v>'+v.cached+'</v>')+'</c>';
  return prefix+' t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>';
 }).join("")+'</row>').join("")+'</sheetData></worksheet>';
}
export async function buildGradeBoundaryWorkbook(groups:readonly AssessmentGroup[],all:readonly BankQuestion[],tier:BoundaryTier,title:string,includeQla=false){
 const parts=[...new Map(groups.flatMap(g=>g.parts).map(q=>[q.id,q])).values()];
 if(!parts.length)throw Error("Add questions before exporting.");
 const result=estimateGradeBoundaries(parts,tier,all);
 const grades=result.rows.map(r=>r.grade),end=parts.length+1;
 const sourceRows:Cell[][]=[["Original source","Skill","Maximum marks","Performance source",...grades]];
 for(const q of parts){
  const sourceId=result.sources.find(s=>s.id===q.id)?.sourceId;
  const source=sourceId===q.id?q:all.find(s=>s.id===sourceId);
  sourceRows.push([q.series+" "+(q.paperCode||"")+" "+(q.questionNumber||""),q.skill,q.marks,source?source.series+" "+source.paperCode+" "+source.questionNumber+" ("+source.tier+")":"Unavailable",...result.rows.map(r=>{const v=source?.boundaryPerformance?.raw[r.grade];return !r.missing.includes(q.id)&&typeof v==="number"?v:null})]);
 }
 const summary:Cell[][]=[["Grade","Average raw marks","Midpoint","Minimum mark","Boundary %","Covered marks","Teacher override","Final boundary"]];
 result.rows.forEach((r,i)=>{
  const line=i+2,range="'Question data'!"+col(i+4)+"2:"+col(i+4)+end;
  const avg:Cell={formula:'IF(COUNT('+range+')='+parts.length+',ROUND(SUM('+range+'),8),"")',cached:r.total??undefined};
  const mid:Cell=r.grade==="U"?null:{formula:'IF(AND(ISNUMBER(B'+line+'),ISNUMBER(B'+(line+1)+'),B'+line+'>=B'+(line+1)+'),ROUND((B'+line+'+B'+(line+1)+')/2,8),"")',cached:r.midpoint??undefined};
  const min:Cell=r.grade==="U"?null:{formula:'IF(ISNUMBER(C'+line+'),ROUNDUP(C'+line+',0),"")',cached:r.minimumMark??undefined};
  summary.push([r.grade,avg,mid,min,r.grade==="U"?null:{formula:'IF(ISNUMBER(H'+line+'),H'+line+'/'+result.totalMarks+',"")',cached:r.minimumMark===null?undefined:r.minimumMark/result.totalMarks},{formula:'SUMPRODUCT(--ISNUMBER('+range+'),\'Question data\'!C2:C'+end+')',cached:parts.filter(q=>!r.missing.includes(q.id)).reduce((n,q)=>n+q.marks,0)},null,r.grade==="U"?null:{formula:'IF(G'+line+'="",IF(ISNUMBER(D'+line+'),D'+line+',""),
IF(AND(ISNUMBER(G'+line+'),G'+line+'=INT(G'+line+'),G'+line+'>=0,G'+line+'<='+result.totalMarks+'),G'+line+',""))',cached:r.minimumMark??undefined}]);
 });
 summary.push([],["Assessment",title],["Target tier",tier],["Total marks",result.totalMarks],["Notes","Estimates, not official boundaries. Blank means unavailable. U is not an awarded grade."],["Overrides","Enter whole marks in Teacher override; ensure boundaries descend strictly."],...result.warnings.map(w=>["Warning",w]));
 const sheets=[{name:"Grade boundaries",xml:worksheet(summary,[19,22,18,18,16,19,21,18],[0],[4])},{name:"Question data",xml:worksheet(sourceRows,[35,45,18,48,...grades.map(()=>14)],[0])}];
 if(includeQla){
  const awarded=grades.filter(g=>g!=="U"),last=awarded.length+1;
  const qla:Cell[][]=[["Student",...parts.map((q,i)=>"Q"+(i+1)+" · "+q.skill),"Total","Percentage","Grade"],["Maximum marks",...parts.map(q=>q.marks),result.totalMarks,null,null]];
  const start="B",finish=col(parts.length),totalCol=col(parts.length+1),range="'Grade boundaries'!H2:H"+last;
  const orderChecks=awarded.slice(0,-1).map((_,i)=>"'Grade boundaries'!H"+(i+2)+">'Grade boundaries'!H"+(i+3)).join(",");
  for(let i=3;i<=32;i++){
   const entered=start+i+":"+finish+i;
   let grade='"U"';for(let k=awarded.length-1;k>=0;k--)grade='IF('+totalCol+i+'>=\'Grade boundaries\'!H'+(k+2)+',"'+awarded[k]+'",'+grade+')';
   qla.push([null,...parts.map(()=>null),{formula:'IF(AND(COUNT('+entered+')='+parts.length+',MIN('+entered+')>=0,SUMPRODUCT(--('+entered+'>B$2:'+finish+'$2))=0,SUMPRODUCT(--(MOD('+entered+',1)<>0))=0),SUM('+entered+'),"")'},{formula:'IF(ISNUMBER('+totalCol+i+'),'+totalCol+i+'/'+result.totalMarks+',"")'},{formula:'IF(AND(ISNUMBER('+totalCol+i+'),COUNT('+range+')='+awarded.length+(orderChecks?','+orderChecks:'')+'),'+grade+',"")'}]);
  }
  qla.push(["Class average",...parts.map((_,i)=>({formula:'IF(COUNT('+col(i+1)+'3:'+col(i+1)+'32)=0,"",AVERAGE('+col(i+1)+'3:'+col(i+1)+'32))'}))]);
  sheets.push({name:"Class QLA",xml:worksheet(qla,[25,...parts.map(()=>24),15,15,12],[0,1],[parts.length+2])});
 }
 const zip=new JSZip();
 const rel="http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
 zip.file("[Content_Types].xml",'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join("")+'</Types>');
 zip.file("_rels/.rels",'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'officeDocument" Target="xl/workbook.xml"/></Relationships>');
 zip.file("xl/workbook.xml",'<workbook xmlns="'+ns+'" xmlns:r="'+rel.slice(0,-1)+'"><sheets>'+sheets.map((s,i)=>'<sheet name="'+esc(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join("")+'</sheets><calcPr calcMode="auto" fullCalcOnLoad="1"/></workbook>');
 zip.file("xl/_rels/workbook.xml.rels",'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join("")+'<Relationship Id="rId'+(sheets.length+1)+'" Type="'+rel+'styles" Target="styles.xml"/></Relationships>');
 zip.file("xl/styles.xml",'<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF243747"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
 sheets.forEach((s,i)=>zip.file("xl/worksheets/sheet"+(i+1)+".xml",s.xml));
 return zip.generateAsync({type:"uint8array"});
}
export async function downloadGradeBoundaryWorkbook(groups:readonly AssessmentGroup[],all:readonly BankQuestion[],tier:BoundaryTier,title:string,includeQla:boolean){
 const bytes=await buildGradeBoundaryWorkbook(groups,all,tier,title,includeQla);
 const blob=new Blob([new Uint8Array(bytes)],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
 const url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download=(title.replace(/[^a-z0-9 _-]/gi,"").trim()||"Assessment")+" - grade boundaries.xlsx";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
