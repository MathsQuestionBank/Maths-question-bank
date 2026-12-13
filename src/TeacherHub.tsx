import {useEffect,useMemo,useState,type ReactNode} from "react";
export {default as DepartmentResources} from "./DepartmentResourceExplorer";
import {supabase} from "./supabase";
import {buildHistoricalSkillFrequency} from "./historicalSkillFrequency";
import {buildQuestionSkillIndex,displayedQuestionSkills} from "./questionSkillSearch";
import {loadBankQuestions,type BankQuestion} from "./questionData";
import {edexcelFrequencyInputs,teacherPaperFrequency} from "./teacherHubInsights";
import "./teacherHub.css";

type Back={onBack:()=>void;backLabel?:string};
function HubHeader({onBack,backLabel="Account",title,children}:Back&{title:string;children:ReactNode}){
 return <header className="panel teacher-hub-header"><button type="button" className="secondary small" onClick={onBack}>← {backLabel}</button><h1>{title}</h1><p>{children}</p></header>;
}
const dateFormat=new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"Europe/London"});
function dateLabel(value:string|null){return value?dateFormat.format(new Date(value)):"Date unavailable";}

const banks=[{qualification:"GCSE Mathematics",label:"KS4 Question Bank",page:"bank"},{qualification:"Level 2 Further Mathematics",label:"Further Maths",page:"further"},{qualification:"GCSE Statistics",label:"Statistics",page:"statistics"}] as const;
type PaperInventory={qualification:string;exam_board:string;series:string;paper_code:string;tier:string;last_added:string|null};
type Mode="topic"|"skill"|"series";
const initialReport={papers:null as PaperInventory[]|null,questions:null as BankQuestion[]|null,inventoryError:false,frequencyError:false};
export function TeacherInsights({onBack,onBank}:Back&{onBank:(page:typeof banks[number]["page"])=>void}){
 const [report,setReport]=useState(initialReport),[retry,setRetry]=useState(0),[bankFilter,setBankFilter]=useState("All");
 const [mode,setMode]=useState<Mode>("topic"),[tier,setTier]=useState<"Foundation"|"Higher">("Foundation");
 const [calc,setCalc]=useState<"calculator"|"non-calculator"|undefined>(),[term,setTerm]=useState(""),[page,setPage]=useState(0);
 useEffect(()=>{
  let active=true;
  setReport(initialReport);
  void (async()=>{
   try{
    const papers:PaperInventory[]=[];
    for(let offset=0;;offset+=100){
     const {data,error}=await supabase.rpc("teacher_paper_inventory").range(offset,offset+99);
     if(error)throw error;
     papers.push(...data as PaperInventory[]);
     if(data.length<100)break;
    }
    if(active)setReport(r=>({...r,papers}));
   }catch{if(active)setReport(r=>({...r,inventoryError:true}));}
  })();
  // Metadata only. Do not fetch or sign the images just to compute frequencies.
  void loadBankQuestions().then(questions=>{if(active)setReport(r=>({...r,questions}));})
   .catch(()=>{if(active)setReport(r=>({...r,frequencyError:true}));});
  return()=>{active=false};
 },[retry]);
 const inputs=useMemo(()=>{
  if(!report.questions)return null;
  const index=buildQuestionSkillIndex(report.questions);
  return {index,inputs:edexcelFrequencyInputs(report.questions,index)};
 },[report.questions]);
 const frequency=useMemo(()=>inputs&&teacherPaperFrequency(inputs.inputs,tier,calc,mode==="topic"?"topic":"skill"),[inputs,tier,calc,mode]);
 const seriesReport=useMemo(()=>{
  if(!report.questions||!inputs||mode!=="series")return [];
  const labels=new Map<string,string>();
  const results=buildHistoricalSkillFrequency(report.questions,q=>{
   const skills=displayedQuestionSkills(q,inputs.index);
   for(const skill of skills)labels.set(skill.id,skill.label);
   return skills;
  });
  return [...results[tier]].map(([id,result])=>({id,label:labels.get(id)??id,result})).sort((a,b)=>b.result.appeared-a.result.appeared||a.label.localeCompare(b.label));
 },[inputs,mode,tier,report.questions]);
 const needle=term.toLowerCase().trim();
 const frequencyRows=mode==="series"
  ?seriesReport.map(({id,label,result})=>({key:id,label,count:result.appeared,total:result.series.length,detail:result.paperHits.join(" / ")}))
  :(frequency?.rankings??[]).map(row=>({key:row.key,label:mode==="topic"?row.label.replace(/^./,s=>s.toUpperCase()):row.label,count:row.paperCount,total:frequency!.paperCount,detail:row.averageMarksPerPaper.toFixed(1)}));
 const matches=frequencyRows.filter(row=>row.label.toLowerCase().includes(needle));
 const shownPage=Math.min(page,Math.max(0,Math.ceil(matches.length/12)-1));
 const papers=report.papers?.filter(p=>bankFilter==="All"||p.qualification===bankFilter)??[];
 return <div className="teacher-hub">
  <HubHeader onBack={onBack} title="Teacher Insights">See what’s in the question banks and which topics and skills have appeared in past Edexcel GCSE Maths exams.</HubHeader>
  <section className="panel teacher-hub-panel">
   <h2>Past papers in the question banks</h2>
   <p className="hint">Counts are for eligible original papers with question and mark scheme records available to staff. A paper is counted once, not once per question. Shared resources, shadow papers and private imports are not included.</p>
   {report.inventoryError?<p role="alert">Could not load paper coverage. <button className="secondary small" onClick={()=>setRetry(n=>n+1)}>Retry</button></p>:!report.papers?<p role="status">Loading paper coverage…</p>:<>
    <p><strong>{report.papers.length}</strong> papers across the three banks</p>
    <div className="teacher-hub-cards">{banks.map(bank=><button type="button" key={bank.page} className="dashboard-tile" onClick={()=>onBank(bank.page)}><strong>{bank.label}</strong><span>{report.papers!.filter(p=>p.qualification===bank.qualification).length} papers · Open question bank →</span></button>)}</div>
    <label className="teacher-hub-bank-filter">Question bank<select value={bankFilter} onChange={e=>setBankFilter(e.target.value)}><option value="All">All banks</option>{banks.map(bank=><option key={bank.page} value={bank.qualification}>{bank.label}</option>)}</select></label>
    <ul className="teacher-hub-list">{papers.slice(0,6).map(p=><li key={[p.qualification,p.exam_board,p.series,p.paper_code,p.tier].join("|")}><div><h3>{p.series} · {p.paper_code}</h3><p className="hint">{p.exam_board} · {banks.find(b=>b.qualification===p.qualification)?.label} · {p.tier} · Last records added {dateLabel(p.last_added)}</p></div></li>)}</ul>
    {!papers.length&&<p>No papers to show in this bank.</p>}
    {papers.length>6&&<details className="teacher-hub-details"><summary>Show {papers.length-6} more papers</summary><ul className="teacher-hub-list">{papers.slice(6).map(p=><li key={[p.qualification,p.exam_board,p.series,p.paper_code,p.tier].join("|")}><div><h3>{p.series} · {p.paper_code}</h3><p className="hint">{p.exam_board} · {banks.find(b=>b.qualification===p.qualification)?.label} · {p.tier} · Last records added {dateLabel(p.last_added)}</p></div></li>)}</ul></details>}
   </>}
  </section>
  <section className="panel teacher-hub-panel">
   <h2>Historical topic and skill frequency</h2>
   <p className="hint">Edexcel GCSE Maths originals in the archive available to your account. These are observed frequencies, not predictions. Topic and skill counts can overlap.</p>
   {report.frequencyError?<p role="alert">Could not load frequency data. <button className="secondary small" onClick={()=>setRetry(n=>n+1)}>Retry</button></p>:!report.questions?<p role="status">Calculating historical frequencies…</p>:<>
    <div className="teacher-hub-filters">
     <label>Count by<select value={mode} onChange={e=>{setMode(e.target.value as Mode);setPage(0)}}><option value="topic">Topic by paper</option><option value="skill">Skill by paper</option><option value="series">Skill by series (question badge)</option></select></label>
     <label>Tier<select value={tier} onChange={e=>{setTier(e.target.value as typeof tier);setPage(0)}}><option>Foundation</option><option>Higher</option></select></label>
     {mode!=="series"&&<label>Paper type<select value={calc??""} onChange={e=>{setCalc((e.target.value||undefined) as typeof calc);setPage(0)}}><option value="">All papers</option><option value="non-calculator">Non-calculator</option><option value="calculator">Calculator</option></select></label>}
     <label>Find a {mode==="topic"?"topic":"skill"}<input type="search" value={term} onChange={e=>{setTerm(e.target.value);setPage(0)}}/></label>
    </div>
    <p className="hint">{mode==="series"?seriesReport.length?`Based on ${seriesReport[0].result.series.length} complete three-paper series through June 2025: ${seriesReport[0].result.series.join(", ")}. The final column counts Paper 1 / 2 / 3 appearances.`:"No qualifying series with verified skills in the baseline." : `Based on ${frequency?.paperCount??0} papers with mapped records across ${frequency?.seriesCount??0} series, using the same paper frequency as the question bank search.`}</p>
    {!!matches.length&&<div className="teacher-hub-scroll"><table className="insights-table teacher-hub-table"><caption className="insights-sr-only">Historical {mode==="topic"?"topic":"skill"} frequencies</caption><thead><tr><th scope="col">{mode==="topic"?"Topic":"Skill"}</th><th scope="col">Appeared in</th><th scope="col">{mode==="series"?"Paper 1 / 2 / 3":"Mean marks per paper"}</th></tr></thead><tbody>{matches.slice(shownPage*12,shownPage*12+12).map(row=><tr key={row.key}><th scope="row">{row.label}</th><td>{row.count}/{row.total} {mode==="series"?"series":"papers"} ({Math.round(row.count/row.total*100)}%)</td><td>{row.detail}</td></tr>)}</tbody></table></div>}
    {!matches.length&&<p>No frequencies match this selection.</p>}
    {matches.length>12&&<div className="teacher-hub-actions"><button className="secondary small" disabled={shownPage===0} onClick={()=>setPage(shownPage-1)}>Previous</button><span>Showing {shownPage*12+1}–{Math.min(matches.length,shownPage*12+12)} of {matches.length}</span><button className="secondary small" disabled={(shownPage+1)*12>=matches.length} onClick={()=>setPage(shownPage+1)}>Next</button></div>}
   </>}
  </section>
 </div>;
}

const searchExamples=[
 {query:"higher grade 9 problem solving",meaning:"Higher tier, target grade 9 and AO3 problem solving."},
 {query:"most frequent non-calc questions",meaning:"Non-calculator skills ranked by how often they appeared in the relevant past papers."},
 {query:"higher grade 7 reasoning",meaning:"Higher tier, target grade 7 and AO2 reasoning."},
] as const;

const guide=[
 {title:"Find the right KS4 questions",steps:[
  "Search by the enhanced skill tag, such as ‘solving linear equations’, to find what pupils actually have to do. Use the tier, target grade, assessment objective, calculator and marks filters, or type them together in the search box.",
  "Target-grade search uses historical student performance where available. The historical skill frequency badge shows how often a mapped skill appeared in complete past exam series. Neither figure predicts a pupil’s grade or the next paper.",
 ],button:"Open KS4 Question Bank",page:"bank"},
 {title:"Compare questions with Find Similar",steps:[
  "Open Find Similar on a question to compare the original with alternatives. Similar difficulty is the starting point; try More accessible or More difficult to adjust the challenge.",
  "Check the question and mark scheme in Preview, then use + Add to put the question you want into your basket.",
 ],button:"Open KS4 Question Bank",page:"bank"},
 {title:"Build and print an assessment",steps:[
  "Open KS4 Assessment Builder from your basket. Name the assessment, check the total marks and arrange the questions.",
  "Choose questions, mark scheme or teacher copy. The teacher copy can retain sources; use sequential numbering for the student copy. Choose Print, then Save as PDF if you need a file.",
  "Save the assessment to reopen it from KS4 Assessments. Saved work stays private unless you explicitly share a copy.",
 ],button:"Open Assessment Builder",page:"builder"},
 {title:"Use QLA and estimated grades to plan reteaching",steps:[
  "With questions in the builder, open Excel spreadsheet export, choose the target tier if asked, tick Include class QLA template and enter the number of students. Download the workbook and open Class QLA in Excel.",
  "Enter marks by question. Enter 0 for a scored zero and leave unmarked entries blank. Look for low class averages and use the skill heading to choose what to reteach.",
  "Estimated grade boundaries are guidance, not official boundaries. The Grade column can stay blank if marks are incomplete or thresholds are missing or tied. Class averages are still useful.",
  "For a follow-up assessment, use Create shadow targeted assessment with an anonymised copy of the completed QLA workbook and review the suggested replacements.",
 ],button:"Open Assessment Builder",page:"builder",extra:{button:"Open targeted shadow assessment",page:"targetedshadow"}},
 {title:"Make a KS3 worksheet",steps:[
  "Open KS3 Resources and choose the year group and White Rose unit that matches what pupils have been taught. Select Accessible, Developing or Challenge questions, or switch to Key Skills for fluency practice.",
  "Preview the worksheet, choose whether to include scaffolds, then save it to reopen in KS3 Worksheets.",
 ],button:"Open KS3 Resources",page:"ks3"},
 {title:"Share or find a department file",steps:[
  "Open Predicted 2027 rough guesses for Foundation and Higher early practice papers and worked mark schemes. These are revision materials, not final predictions.",
  "Drop PDFs, Word documents or PowerPoints straight into the folder. On a phone, use the folder’s options to choose files. Share only copies you have permission to use and that contain no pupil information.",
  "Double-click a PDF to preview it, or tap on a phone. Right-click a file or use its options to download. To move several eligible files, Ctrl-click (Windows), Cmd-click (Mac) or Shift-click, then choose Move selected. On a phone, use Select.",
  "Personal folders in KS3 Worksheets and KS4 Assessments stay private. To share saved work, export a copy and drop it into Department Resources.",
 ],button:"Open Department Resources",page:"department"},
 {title:"Use the Further Maths and Statistics banks",steps:[
  "Open AQA Level 2 Further Maths or Edexcel GCSE Statistics Higher to browse the published questions and mark schemes. Both banks are usable now; coverage is still growing.",
 ],button:"Open Further Maths",page:"further",extra:{button:"Open GCSE Statistics",page:"statistics"}},
 {title:"Check paper coverage and past exam frequency",steps:[
  "Open Teacher Insights to see which papers are available and which bank to open. Expand the paper list for older entries.",
  "Compare skills by paper or by complete series, as used on the question badge. Check the tier and archive shown. A historical percentage is not a prediction.",
 ],button:"Open Teacher Insights",page:"teacher-insights"},
] as const;
type GuideItem=typeof guide[number];
type GuidePage=GuideItem["page"]|Extract<GuideItem,{extra:unknown}>["extra"]["page"];
export function TeacherQuickStart({onBack,onOpen}:Back&{onOpen:(page:GuidePage)=>void}){
 return <div className="teacher-hub">
  <HubHeader onBack={onBack} title="Quick-start Guide">Find the right questions, build an assessment, then use the results to decide what to teach next.</HubHeader>
  {guide.map((item,i)=><details key={item.title} open={i===0||undefined} className="panel teacher-hub-details">
   <summary>{item.title}</summary>
   {i===0&&<>
    <h3>Try these searches</h3>
    <ul>{searchExamples.map(({query,meaning})=><li key={query}><strong>{query}</strong>: {meaning}</li>)}</ul>
   </>}
   <ol>{item.steps.map(step=><li key={step}>{step}</li>)}</ol>
   <div className="teacher-hub-actions">
    <button type="button" className="secondary" onClick={()=>onOpen(item.page)}>{item.button}</button>
    {"extra" in item&&<button type="button" className="secondary" onClick={()=>onOpen(item.extra.page)}>{item.extra.button}</button>}
   </div>
  </details>)}
 </div>;
}
