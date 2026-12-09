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

const guide=[
 {title:"Find the right KS4 questions",steps:["Open KS4 Question Bank and search for a skill such as ‘solving linear equations’. Choose Foundation or Higher to narrow the results.","Use Preview to check the question or mark scheme. Try Find Similar to compare alternatives, then select + Add to put a question into your basket."],button:"Open KS4 Question Bank",page:"bank"},
 {title:"Build and print an assessment",steps:["Open KS4 Assessment Builder from your basket. Name the assessment, check the total marks and arrange the questions in the order you want.","Choose questions, mark scheme or teacher copy as needed. The teacher copy can retain sources; use sequential numbering for your student copy. Print and choose Save as PDF in your browser if you need a file.","Save the assessment to reopen it from KS4 Assessments. Saved work isn't automatically shared with colleagues."],button:"Open Assessment Builder",page:"builder"},
 {title:"Make a KS3 worksheet",steps:["Open KS3 Resources, choose the year group and unit, then pick Accessible, Developing or Challenge questions.","Check the worksheet preview and choose whether to include scaffolds. Save it to find again in KS3 Worksheets."],button:"Open KS3 Resources",page:"ks3"},
 {title:"Share or find a department file",steps:["Drop PDFs, Word documents or PowerPoints straight into a folder in Department Resources. On a phone, use the folder’s options to choose files. Only share copies you have permission to use and that contain no pupil information.","Double-click a PDF to preview it on the site, or tap it on a phone. Use right-click or the file’s options to download. To share a saved assessment, first export a copy and then drop it into the folder."],button:"Open Department Resources",page:"department"},
 {title:"Check paper coverage and past exam frequency",steps:["Open Teacher Insights to see which papers are available and which bank to open. Expand the paper list for older entries.","In Historical topic and skill frequency, choose a tier and compare topics or skills. A percentage is how often it was seen in the archive shown, not the chance of it being in the next exam."],button:"Open Teacher Insights",page:"teacher-insights"},
] as const;
export function TeacherQuickStart({onBack,onOpen}:Back&{onOpen:(page:typeof guide[number]["page"])=>void}){
 return <div className="teacher-hub">
  <HubHeader onBack={onBack} title="Quick-start Guide">Start with what you want to do. Each guide opens the right part of the site so you can try it straight away.</HubHeader>
  {guide.map((item,i)=><details key={item.page} open={i===0||undefined} className="panel teacher-hub-details">
   <summary>{item.title}</summary><ol>{item.steps.map(step=><li key={step}>{step}</li>)}</ol>
   <button type="button" className="secondary" onClick={()=>onOpen(item.page)}>{item.button}</button>
  </details>)}
 </div>;
}
