import JSZip from "jszip";
import {estimateGradeBoundaries,type BoundaryTier} from "./gradeBoundaryEstimates";
import type {BankQuestion} from "./questionData";
import type {AssessmentGroup} from "./assessmentGroups";
type Cell=string|number|null|{formula:string;cached?:number};
const esc=(s:string)=>s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
const col=(n:number):string=>n<26?String.fromCharCode(65+n):col(Math.floor(n/26)-1)+col(n%26);
const ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
function worksheet(rows:Cell[][],widths:number[],headerRows:number[],percentColumns:number[]=[],qlaParts=0,classSize=30){
 const last=col(qlaParts),lastStudent=classSize+2,averageRow=lastStudent+1;
 const rule=(id:number,formula:string)=>'<cfRule type="expression" dxfId="'+id+'" priority="'+(id+1)+'" stopIfTrue="1"><formula>'+esc(formula)+'</formula></cfRule>';
 const valid="IFERROR(AND(NOT(ISBLANK(B3)),ISNUMBER(B3),B3>=0,B3<=B$2,MOD(B3,1)=0),FALSE)";
 const formatting=qlaParts?'<conditionalFormatting sqref="B3:'+last+lastStudent+'">'+rule(0,"IFERROR(AND(NOT(ISBLANK(B3)),NOT("+valid+")),TRUE)")+rule(1,"AND("+valid+",B3=B$2)")+rule(2,"AND("+valid+",B3=0)")+rule(3,"AND("+valid+",B3>0,B3<B$2)")+'</conditionalFormatting><conditionalFormatting sqref="B'+averageRow+':'+last+averageRow+'"><cfRule type="colorScale" priority="5"><colorScale><cfvo type="num" val="0"/><cfvo type="num" val="0.5"/><cfvo type="num" val="1"/><color rgb="FFF8696B"/><color rgb="FFFFEB84"/><color rgb="FF63BE7B"/></colorScale></cfRule></conditionalFormatting>':"";
 return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0">'+(qlaParts?'<pane xSplit="1" ySplit="2" topLeftCell="B3" activePane="bottomRight" state="frozen"/>':'<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>')+'</sheetView></sheetViews><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join("")+'</cols><sheetData>'+rows.map((row,i)=>'<row r="'+(i+1)+'"'+(qlaParts&&i===0?' ht="240" customHeight="1"':'')+'>'+row.map((v,j)=>{
  if(v===null)return qlaParts&&i>=2&&i<lastStudent&&j>=1&&j<=qlaParts?'<c r="'+col(j)+(i+1)+'" s="0"/>':"";
  const ref=col(j)+(i+1),style=qlaParts&&i===0&&j>=1&&j<=qlaParts?3:headerRows.includes(i)?1:(percentColumns.includes(j)||qlaParts&&i===averageRow-1&&j>=1&&j<=qlaParts)&&typeof v!=="string"?2:0;
  const prefix='<c r="'+ref+'" s="'+style+'"';
  if(typeof v==="number")return prefix+'><v>'+v+'</v></c>';
  if(typeof v==="object")return prefix+'><f>'+esc(v.formula)+'</f>'+(v.cached===undefined?'':'<v>'+v.cached+'</v>')+'</c>';
  return prefix+' t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>';
 }).join("")+'</row>').join("")+'</sheetData>'+formatting+'</worksheet>';
}
export async function buildGradeBoundaryWorkbook(groups:readonly AssessmentGroup[],all:readonly BankQuestion[],tier:BoundaryTier,title:string,includeQla=false,classSize=30){
 if(includeQla&&(!Number.isInteger(classSize)||classSize<1||classSize>300))throw Error("Class size must be a whole number from 1 to 300.");
 const parts=[...new Map(groups.flatMap(g=>g.parts).map(q=>[q.id,q])).values()];
 if(!parts.length)throw Error("Add questions before exporting.");
 const result=estimateGradeBoundaries(parts,tier,all);
 const grades=result.rows.map(r=>r.grade),end=parts.length+1;
 const sourceRows:Cell[][]=[["Original source","Skill","Maximum marks","Performance source",...grades,"Question ID"]];
 for(const q of parts){
  const sourceId=result.sources.find(s=>s.id===q.id)?.sourceId;
  const source=sourceId===q.id?q:all.find(s=>s.id===sourceId);
  sourceRows.push([q.series+" "+(q.paperCode||"")+" "+(q.questionNumber||""),q.skill,q.marks,source?source.series+" "+source.paperCode+" "+source.questionNumber+" ("+source.tier+")":"Unavailable",...result.rows.map(r=>{const v=source?.boundaryPerformance?.raw[r.grade];return !r.missing.includes(q.id)&&typeof v==="number"?v:null}),q.id]);
 }
 const summary:Cell[][]=[["Grade","Average raw marks","Midpoint","Minimum mark","Boundary %","Covered marks","Teacher override","Final boundary"]];
 result.rows.forEach((r,i)=>{
  const line=i+2,range="'Question data'!"+col(i+4)+"2:"+col(i+4)+end;
  const avg:Cell={formula:'IF(COUNT('+range+')='+parts.length+',ROUND(SUM('+range+'),8),"")',cached:r.total??undefined};
  const mid:Cell=r.grade==="U"?null:{formula:'IF(AND(ISNUMBER(B'+line+'),ISNUMBER(B'+(line+1)+'),B'+line+'>=B'+(line+1)+'),ROUND((B'+line+'+B'+(line+1)+')/2,8),"")',cached:r.midpoint??undefined};
  const min:Cell=r.grade==="U"?null:{formula:'IF(ISNUMBER(C'+line+'),ROUNDUP(C'+line+',0),"")',cached:r.minimumMark??undefined};
  summary.push([r.grade,avg,mid,min,r.grade==="U"?null:{formula:'IF(ISNUMBER(H'+line+'),H'+line+'/'+result.totalMarks+',"")',cached:r.minimumMark===null?undefined:r.minimumMark/result.totalMarks},{formula:'SUMPRODUCT(--ISNUMBER('+range+'),\'Question data\'!C2:C'+end+')',cached:parts.filter(q=>!r.missing.includes(q.id)).reduce((n,q)=>n+q.marks,0)},null,r.grade==="U"?null:{formula:'IF(G'+line+'="",IF(ISNUMBER(D'+line+'),D'+line+',""),IF(AND(ISNUMBER(G'+line+'),G'+line+'=INT(G'+line+'),G'+line+'>=0,G'+line+'<='+result.totalMarks+'),G'+line+',""))',cached:r.minimumMark??undefined}]);
 });
 summary.push([],["Assessment",title],["Target tier",tier],["Total marks",result.totalMarks],["Notes","Estimates, not official boundaries. Blank means unavailable. U is not an awarded grade."],["Overrides","Enter whole marks in Teacher override; ensure boundaries descend strictly."],...result.warnings.map(w=>["Warning",w]));
 const sheets=[{name:"Grade boundaries",xml:worksheet(summary,[19,22,18,18,16,19,21,18],[0],[4])},{name:"Question data",xml:worksheet(sourceRows,[35,45,18,48,...grades.map(()=>14),40],[0])}];
 if(includeQla){
  const manifest:Cell[][]=[["MQB QLA schema",1],["Assessment",title],["Tier",tier],["Student rows",classSize],["QLA column","Question ID","Maximum marks","Original source","Expected heading"]];
  parts.forEach((q,i)=>manifest.push([col(i+1),q.id,q.marks,q.series+" "+(q.paperCode||"")+" "+(q.questionNumber||""),"Q"+(i+1)+" · "+q.skill]));
  const awarded=grades.filter(g=>g!=="U"),last=awarded.length+1;
  const qla:Cell[][]=[["Student",...parts.map((q,i)=>"Q"+(i+1)+" · "+q.skill),"Total","Percentage","Grade"],["Maximum marks",...parts.map(q=>q.marks),result.totalMarks,null,null]];
  const start="B",finish=col(parts.length),totalCol=col(parts.length+1),range="'Grade boundaries'!H2:H"+last;
  const orderChecks=awarded.slice(0,-1).map((_,i)=>"'Grade boundaries'!H"+(i+2)+">'Grade boundaries'!H"+(i+3)).join(",");
  const lastStudent=classSize+2;
  for(let i=3;i<=lastStudent;i++){
   const entered=start+i+":"+finish+i;
   const checks=parts.length>60?'MIN('+entered+')>=0,SUMPRODUCT(--('+entered+'>B$2:'+finish+'$2))=0,SUMPRODUCT(--(MOD('+entered+',1)<>0))=0':parts.map((_,j)=>{const cell=col(j+1)+i,max=col(j+1)+"$2";return 'IFERROR(AND(ISNUMBER('+cell+'),'+cell+'>=0,'+cell+'<='+max+',MOD('+cell+',1)=0),FALSE)';}).join(',');
   let grade='"U"';for(let k=awarded.length-1;k>=0;k--)grade='IF('+totalCol+i+'>=\'Grade boundaries\'!H'+(k+2)+',"'+awarded[k]+'",'+grade+')';
   qla.push([null,...parts.map(()=>null),{formula:'IFERROR(IF(AND(COUNT('+entered+')='+parts.length+','+checks+'),SUM('+entered+'),""),"")'},{formula:'IF(ISNUMBER('+totalCol+i+'),'+totalCol+i+'/'+result.totalMarks+',"")'},{formula:'IF(AND(ISNUMBER('+totalCol+i+'),COUNT('+range+')='+awarded.length+(orderChecks?','+orderChecks:'')+'),'+grade+',"")'}]);
  }
  qla.push(["Class average %",...parts.map((_,i)=>{
   const c=col(i+1),r=c+"3:"+c+lastStudent,m=c+"$2";
   const valid='IFERROR(ISNUMBER('+r+')*('+r+'>=0)*('+r+'<='+m+')*(MOD('+r+',1)=0),0)';
   return {formula:'IFERROR(SUMPRODUCT(IFERROR('+valid+'*'+r+',0))/SUMPRODUCT('+valid+')/'+m+',"")'};
  })]);
  qla.push(["Key: blue = invalid; green = full; red = zero; amber = partial. Blank = not entered."]);
  sheets.push({name:"Class QLA",xml:worksheet(qla,[25,...parts.map(()=>7),15,15,12],[0,1],[parts.length+2],parts.length,classSize)});
  sheets.push({name:"QLA import reference",xml:worksheet(manifest,[25,44,20,40,65],[0,4],[])});
 }
 const zip=new JSZip();
 const rel="http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
 zip.file("[Content_Types].xml",'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join("")+'</Types>');
 zip.file("_rels/.rels",'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'officeDocument" Target="xl/workbook.xml"/></Relationships>');
 zip.file("xl/workbook.xml",'<workbook xmlns="'+ns+'" xmlns:r="'+rel.slice(0,-1)+'"><sheets>'+sheets.map((s,i)=>'<sheet name="'+esc(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join("")+'</sheets><calcPr calcMode="auto" fullCalcOnLoad="1"/></workbook>');
 zip.file("xl/_rels/workbook.xml.rels",'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join("")+'<Relationship Id="rId'+(sheets.length+1)+'" Type="'+rel+'styles" Target="styles.xml"/></Relationships>');
 zip.file("xl/styles.xml",'<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF243747"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyAlignment="1" applyFont="1" applyFill="1"><alignment horizontal="center" vertical="bottom" textRotation="90" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="4">'+["FF00B0F0","FF92D050","FFFF0000","FFFFC000"].map(rgb=>'<dxf><fill><patternFill><bgColor rgb="'+rgb+'"/></patternFill></fill></dxf>').join("")+'</dxfs></styleSheet>');
 sheets.forEach((s,i)=>zip.file("xl/worksheets/sheet"+(i+1)+".xml",s.xml));
 return zip.generateAsync({type:"uint8array"});
}
export async function downloadGradeBoundaryWorkbook(groups:readonly AssessmentGroup[],all:readonly BankQuestion[],tier:BoundaryTier,title:string,includeQla:boolean,classSize=30){
 const bytes=await buildGradeBoundaryWorkbook(groups,all,tier,title,includeQla,classSize);
 const blob=new Blob([new Uint8Array(bytes)],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
 const url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download=(title.replace(/[^a-z0-9 _-]/gi,"").trim()||"Assessment")+" - grade boundaries.xlsx";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
