import {year7AppliedQuestions,year7AppliedPhaseIds,year7AppliedPhaseId,isYear7AppliedQuestion} from "./ks3Year7AppliedProblemSolving";
import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { useAccountRole } from "./AuthGate";
import KS3QuestionVisual from "./KS3QuestionVisual";
import KS3MathText from "./KS3MathText";
import { visualForQuestion } from "./ks3QuestionVisualData";
import { saveKS3Worksheet, ensureKS3YearFolder, listKS3Folders, type SavedKS3Worksheet } from "./ks3SavedWorksheets";
import YearFolderSelect, {isYearFolder} from "./YearFolderSelect";
import KS3ResourceImporter from "./KS3ResourceImporter";
import KS3BulkSources from "./KS3BulkSources";
import KS3QuestionExtractionReview from "./KS3QuestionExtractionReview";
import { year7OriginalQuestions, year7Units, type KS3Level } from "./ks3OriginalYear7Questions";
import {keySkillsForYear,keySkillsQuestionIds,weeklyKeySkillsIds} from "./ks3KeySkills";
import {year7KeySkillsQuestions,year7KeySkillsPhaseId} from "./ks3Year7KeySkillsQuestions";
import {ks3KeySkillsDepthQuestions,ks3KeySkillsDepthPhaseId} from "./ks3KeySkillsDepthQuestions";
import {year9KeySkillsDepthQuestions,year9KeySkillsDepthPhaseId} from "./ks3Year9KeySkillsDepthQuestions";
import { year7ReasoningExpansion } from "./ks3Year7ReasoningExpansion";
import { year7StepPacks, stepPackPhaseId } from "./ks3Year7StepPacks";
import { year7EqualityFdpPacks, equalityFdpPackPhaseId } from "./ks3Year7EqualityFdpPacks";
import { year7Units6to10Packs, units6to10PhaseId } from "./ks3Year7Units6to10Packs";
import { year7Units11to15Packs, units11to15PhaseId } from "./ks3Year7Units11to15Packs";
import { year7DepartmentMiniSteps, year7MiniStepQuestions, miniStepForQuestionId } from "./ks3Year7DepartmentMiniSteps";
import {year8Units, year8DepartmentMiniSteps} from "./ks3Year8Curriculum";
import {year9Units,year9DepartmentMiniSteps} from "./ks3Year9Curriculum";
import {year9StraightLineQuestions,year9QuestionPhaseId} from "./ks3Year9StraightLineQuestions";
import {year9Pack2} from "./ks3Year9Pack2";
import {year9Pack3} from "./ks3Year9Pack3";
import {year9Pack4} from "./ks3Year9Pack4";
import {year9Pack5} from "./ks3Year9Pack5";
import {year9Pack6} from "./ks3Year9Pack6";
import {year9Pack7} from "./ks3Year9Pack7";
import {year9Pack8} from "./ks3Year9Pack8";
import {year9Pack9} from "./ks3Year9Pack9";
import {year9Pack10} from "./ks3Year9Pack10";
import {year9Pack11} from "./ks3Year9Pack11";
import {year9Pack12} from "./ks3Year9Pack12";
import {year9Pack13} from "./ks3Year9Pack13";
import {year9Pack14} from "./ks3Year9Pack14";
import {year9Pack15} from "./ks3Year9Pack15";
import {year9Pack16} from "./ks3Year9Pack16";
import {year9Pack17} from "./ks3Year9Pack17";
import {year8OpeningQuestions,year8QuestionPhaseId} from "./ks3Year8OpeningQuestions";
import {year8RatioDepthQuestions} from "./ks3Year8RatioDepthQuestions";
import {year8FractionsCartesianDepthQuestions} from "./ks3Year8FractionsCartesianDepthQuestions";
import {year8DeepPractice5to8} from "./ks3Year8DeepPractice5to8";
import {year8DeepPractice9to12} from "./ks3Year8DeepPractice9to12";
import {year8DeepPractice13to16} from "./ks3Year8DeepPractice13to16";
import {year8FractionsQuestions} from "./ks3Year8FractionsQuestions";
import {year8CartesianQuestions} from "./ks3Year8CartesianQuestions";
import {year8Units5to7Questions} from "./ks3Year8Units5to7Questions";
import {year8Units8to10Questions} from "./ks3Year8Units8to10Questions";
import {year8Units11to13Questions} from "./ks3Year8Units11to13Questions";
import {year8Units14to16Questions} from "./ks3Year8Units14to16Questions";

const topicLookup = new Map(year7Units.map(u=>[u.code,u.topic]));
const allYear7Questions = [...ks3KeySkillsDepthQuestions.filter(q=>q.year===7),...year7OriginalQuestions, ...year7ReasoningExpansion,...year7KeySkillsQuestions,
  ...year7MiniStepQuestions.map(q=>({...q,topic:topicLookup.get(q.unit)??q.unit})),
  ...year7StepPacks.map(q=>({...q,topic:topicLookup.get(q.unit)??q.unit})),
  ...year7EqualityFdpPacks.map(q=>({...q,topic:topicLookup.get(q.unit)??q.unit})),
  ...year7Units6to10Packs.map(q=>({...q,topic:topicLookup.get(q.unit)??q.unit})),
  ...year7Units11to15Packs.map(q=>({...q,topic:topicLookup.get(q.unit)??q.unit}))];
const allYear8Questions=[...ks3KeySkillsDepthQuestions.filter(q=>q.year===8),...year8OpeningQuestions,...year8RatioDepthQuestions,...year8FractionsCartesianDepthQuestions,...year8DeepPractice5to8,...year8DeepPractice9to12,...year8DeepPractice13to16,...year8FractionsQuestions,...year8CartesianQuestions,...year8Units5to7Questions,...year8Units8to10Questions,...year8Units11to13Questions,...year8Units14to16Questions];
const allYear9Questions=[...year9KeySkillsDepthQuestions,...ks3KeySkillsDepthQuestions.filter(q=>q.year===9),...year9StraightLineQuestions,...year9Pack2,...year9Pack3,...year9Pack4,...year9Pack5,...year9Pack6,...year9Pack7,...year9Pack8,...year9Pack9,...year9Pack10,...year9Pack11,...year9Pack12,...year9Pack13,...year9Pack14,...year9Pack15,...year9Pack16,...year9Pack17];
const keySkillsPool=[...allYear7Questions,...allYear8Questions,...allYear9Questions];
const allQuestions=[...keySkillsPool,...year7AppliedQuestions];
const questionPhaseId=(id:string)=>year7AppliedPhaseId(id)??year9KeySkillsDepthPhaseId(id)??ks3KeySkillsDepthPhaseId(id)??year7KeySkillsPhaseId(id)??year9QuestionPhaseId(id)??year8QuestionPhaseId(id)??miniStepForQuestionId(id)??stepPackPhaseId(id)??equalityFdpPackPhaseId(id)??units6to10PhaseId(id)??units11to15PhaseId(id);
const allPhases=[...year7DepartmentMiniSteps,...year8DepartmentMiniSteps,...year9DepartmentMiniSteps];

const levels: KS3Level[] = ["Accessible", "Developing", "Challenge"];

export default function KS3ProblemSolving({openWorksheet}:{openWorksheet?:SavedKS3Worksheet|null}) {
  const owner = useAccountRole() === "owner";
  const [year, setYear] = useState<7|8|9>(7);
  const [libraryView,setLibraryView]=useState<"topics"|"skills">("topics");
  const [keyCollectionId,setKeyCollectionId]=useState("");
  const [keySkillId,setKeySkillId]=useState("all");
  const [weeklyVersion,setWeeklyVersion]=useState(0);
  const [unit, setUnit] = useState("all");
  const [level, setLevel] = useState<KS3Level|"all">("all");
  const [miniStep, setMiniStep] = useState("all");
  const [search, setSearch] = useState("");
  const [includePreviousPractice,setIncludePreviousPractice]=useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [onlySelected, setOnlySelected] = useState(false);
  const [teacherCopy, setTeacherCopy] = useState(false);
  const [includeScaffolds,setIncludeScaffolds] = useState(false);
  const [worksheetTitle,setWorksheetTitle] = useState("Year 7 Maths Worksheet");
  const [editingKS3Id,setEditingKS3Id] = useState<string|null>(null);
  const [saveYearFolder,setSaveYearFolder]=useState("");
  const [saveFolderOptions,setSaveFolderOptions]=useState<string[]>([]);
  useEffect(()=>{
    if(!onlySelected)return;
    let active=true;
    void listKS3Folders().then(folders=>{if(active)setSaveFolderOptions(folders.map(folder=>folder.name));},()=>{if(active)setSaveFolderOptions([])});
    return()=>{active=false};
  },[onlySelected]);
  const [saveBusy,setSaveBusy] = useState(false);
  const [saveMessage,setSaveMessage] = useState("");
  const [saveError,setSaveError] = useState("");
  useEffect(()=>{
    if(!openWorksheet)return;
    setSelected(openWorksheet.question_ids);
    setYear(openWorksheet.year_group===9?9:openWorksheet.year_group===8?8:7);
    setUnit("all");setMiniStep("all");setLevel("all");setSearch("");setLibraryView("topics");setKeyCollectionId("");setKeySkillId("all");
    setOnlySelected(true);setTeacherCopy(false);
    setIncludeScaffolds(openWorksheet.include_scaffolds);
    setWorksheetTitle(openWorksheet.title);
    setEditingKS3Id(openWorksheet.id);setSaveYearFolder("");
    setSaveMessage("");setSaveError("");
  },[openWorksheet]);
  const saveToAccount=async()=>{
    if(!selected.length||saveBusy)return;
    setSaveBusy(true);setSaveMessage("");setSaveError("");
    try {
      const folder=saveYearFolder?(isYearFolder(saveYearFolder)?await ensureKS3YearFolder(saveYearFolder):(await listKS3Folders()).find(folder=>folder.name===saveYearFolder)):undefined;
      if(saveYearFolder&&!folder)throw new Error("That personal folder is no longer available. Choose a different folder.");
      const saved=await saveKS3Worksheet({id:editingKS3Id??undefined,title:worksheetTitle,questionIds:selected,includeScaffolds,yearGroup:year,folderId:folder?.id});
      setEditingKS3Id(saved.id);setSaveYearFolder("");if(folder)setSaveFolderOptions(old=>[...old,folder.name]);
      setSaveMessage(folder?"Saved to KS3 Worksheets · "+folder.name+".":"Saved to KS3 Worksheets. You can reopen it from the KS3 Worksheets tab.");
    } catch(e){setSaveError(e instanceof Error?e.message:String(e))}
    finally{setSaveBusy(false)}
  };

  const [expandedHints, setExpandedHints] = useState<string[]>([]);
  const [expandedSolutions, setExpandedSolutions] = useState<string[]>([]);
  const availableKeyCollections=keySkillsForYear(year);
  const keyCollection=availableKeyCollections.find(c=>c.id===keyCollectionId)??availableKeyCollections[0];
  const keySkillIds=new Set(keyCollection?keySkillsQuestionIds(keyCollection,keySkillsPool,questionPhaseId,keySkillId==="all"?undefined:keySkillId):[]);
  const keySkillCoverage=keyCollection?.skills.map(skill=>({
    id:skill.id,title:skill.title,
    count:keySkillsQuestionIds(keyCollection,keySkillsPool,questionPhaseId,skill.id).length
  }))??[];
  const keySkillNeedsExpansion=keySkillCoverage.filter(skill=>skill.count<4);
  const weeklyEligible=keyCollection?keySkillsQuestionIds(keyCollection,keySkillsPool,questionPhaseId).length>=10:false;
  const filtered = useMemo(() => allQuestions.filter(q =>
    (libraryView!=="skills" || keySkillIds.has(q.id)) &&
    q.year === year &&
    (libraryView==="skills" || year!==7 || includePreviousPractice || isYear7AppliedQuestion(q.id)) &&
    (libraryView==="skills" || unit === "all" || q.unit === unit) &&
    (libraryView==="skills" || level === "all" || q.difficulty === level) &&
    (libraryView==="skills" || miniStep === "all" || questionPhaseId(q.id) === miniStep) &&
    (!search.trim() || [q.topic,q.step,q.prompt,q.unit, allPhases.find(p=>p.id===questionPhaseId(q.id))?.intention??""].join(" ").toLowerCase().includes(search.trim().toLowerCase()))
  ).sort((a,b)=>Number(isYear7AppliedQuestion(b.id))-Number(isYear7AppliedQuestion(a.id))),[year,unit,miniStep,level,search,libraryView,keyCollectionId,keySkillId,includePreviousPractice]);
  const picked = allQuestions.filter(q => selected.includes(q.id));
  const visible = onlySelected ? picked : filtered;
  const toggle = (id:string) => setSelected(current=>current.includes(id)?current.filter(x=>x!==id):[...current,id]);
  const toggleArray = (id:string,setter:Dispatch<SetStateAction<string[]>>) =>
    setter(current=>current.includes(id)?current.filter(x=>x!==id):[...current,id]);
  const print = (withSolutions:boolean) => {
    if (!selected.length) return;
    setTeacherCopy(withSolutions);
    setOnlySelected(true);
    window.setTimeout(()=>window.print(),80);
  };

  return <>
    <section className="panel ks3-area ks3-library" aria-label="KS3 Question Library">
      {!onlySelected && <div className="print-hide ks3-library-intro">
        <p>Browse original questions by department topic or differentiated Key Skills. Select the questions you need and print a student worksheet or a teacher copy with answers.</p>
        <p className="hint">Year 7: <strong>{allYear7Questions.length+year7AppliedQuestions.length} original questions</strong> across <strong>{year7Units.length} topics</strong>. Year 8: <strong>{allYear8Questions.length} questions</strong> across <strong>{year8Units.length} curriculum topics</strong> and <strong>{year8DepartmentMiniSteps.length} teaching phases</strong>; all 56 Year 8 phases now have differentiated question packs. Year 9: <strong>{allYear9Questions.length} questions</strong> in <strong>{year9Units.length} available topic</strong> with <strong>{year9DepartmentMiniSteps.length} teaching phases</strong>. All questions are independently written; White Rose resources remain private.</p>
      </div>}
      {!onlySelected && <div className="print-hide" role="group" aria-label="KS3 resource type" style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:16}}>
        <button type="button" className={libraryView==="topics"?"primary small":"secondary small"} aria-pressed={libraryView==="topics"} onClick={()=>setLibraryView("topics")}>Topics & mini-phases</button>
        <button type="button" className={libraryView==="skills"?"primary small":"secondary small"} aria-pressed={libraryView==="skills"} onClick={()=>setLibraryView("skills")}>Key Skills</button>
      </div>}
      {!onlySelected && year===7 && libraryView==="topics" && <div className="print-hide" style={{marginBottom:12}}>
        <p className="hint">New problem-solving sets cover {year7AppliedPhaseIds.size} teaching phases: scaffolded entry, application and reasoning. Previous practice remains available; saved worksheets are unchanged.</p>
        <label><input type="checkbox" checked={includePreviousPractice} onChange={e=>setIncludePreviousPractice(e.target.checked)}/> Include previous practice questions</label>
      </div>}
      {!onlySelected && <div className="ks3-filters print-hide">
        <label>Year group
          <select value={year} onChange={e=>{setYear(Number(e.target.value) as 7|8|9);setKeyCollectionId("");setKeySkillId("all");setUnit("all");setMiniStep("all");setSelected([]);setEditingKS3Id(null);setSaveYearFolder("");setWorksheetTitle(`Year ${e.target.value} Maths Worksheet`);setOnlySelected(false);}}>
            <option value={7}>Year 7</option><option value={8}>Year 8</option><option value={9}>Year 9</option>
          </select>
        </label>
        {libraryView==="topics" && <label>Department topic
          <select value={unit} onChange={e=>{setUnit(e.target.value);setMiniStep("all");setOnlySelected(false);}} >
            <option value="all">All Year {year} topics</option>
            {(year===9?year9Units:year===8?year8Units:year7Units).map(u=><option value={u.code} key={u.code}>{u.code} · {u.topic}</option>)}
          </select>
        </label>}
        {libraryView==="topics" && <label>Teaching mini-step
          <select value={miniStep} onChange={e=>{setMiniStep(e.target.value);setOnlySelected(false);}} disabled={year===9}>
            <option value="all">All mini-steps</option>
            {(year===9?year9DepartmentMiniSteps:year===8?year8DepartmentMiniSteps:year7DepartmentMiniSteps).filter(p=>unit==="all"||p.unit===unit).map(p=>
              <option value={p.id} key={p.id}>{p.unit} · Phase {p.phase} — {p.intention}</option>
            )}
          </select>
        </label>}
        {libraryView==="topics" && <label>Difficulty
          <select value={level} onChange={e=>{setLevel(e.target.value as KS3Level|"all");setOnlySelected(false);}}>
            <option value="all">All difficulties</option>
            {levels.map(v=><option key={v} value={v}>{v}</option>)}
          </select>
        </label>}
        {libraryView==="skills" && (availableKeyCollections.length===0
          ? <p role="status" className="hint">Pilot Key Skills are available for Year 7 and Year 9. Choose either year to view them.</p>
          : <>
            <label>Checkpoint and difficulty
              <select aria-label="Key Skills collection" value={keyCollection?.id??""} onChange={e=>{setKeyCollectionId(e.target.value);setKeySkillId("all");}}>
                {availableKeyCollections.map(c=><option key={c.id} value={c.id}>{c.checkpoint} · {c.calculator} · {c.difficulty}</option>)}
              </select>
            </label>
            <label>Key skill
              <select aria-label="Key skill" value={keySkillId} onChange={e=>setKeySkillId(e.target.value)}>
                <option value="all">All key skills</option>
                {keyCollection?.skills.map(skill=><option key={skill.id} value={skill.id}>{skill.title}</option>)}
              </select>
            </label>
          </>)}
        <label>Search
          <input aria-label="Search KS3 questions" placeholder="Search a skill or question…" value={search} onChange={e=>{setSearch(e.target.value);setOnlySelected(false);}}/>
        </label>
      </div>}
      {!onlySelected && libraryView==="skills" && keyCollection && <div className="print-hide" style={{marginBottom:14}}>
        <p className="hint">{keyCollection.checkpoint} · {keyCollection.calculator} · {keyCollection.difficulty}: {keyCollection.skills.length} curriculum-linked skills, {keySkillIds.size} original questions in the current selection.</p>
        {owner && <details className="ks3-key-skills-audit" style={{marginBottom:12}}>
          <summary>Key Skills coverage audit · {keySkillNeedsExpansion.length} skills need more variety</summary>
          <p className="hint">Counts show existing questions at this difficulty. Fewer than four questions is flagged for further development; this is a coverage audit, not a guarantee that every answer or diagram has been reviewed.</p>
          <ul>
            {keySkillCoverage.map(skill=><li key={skill.id}>{skill.title}: <strong>{skill.count} question{skill.count===1?"":"s"}</strong>{skill.count<4?" · Expand":""}</li>)}
          </ul>
        </details>}
        {!weeklyEligible && <p role="status" className="hint">This collection has fewer than 10 distinct questions. Add more questions before creating a weekly worksheet.</p>}
        <button type="button" className="primary small" onClick={()=>{
          const version=weeklyVersion+1;setWeeklyVersion(version);
          const ids=weeklyKeySkillsIds(keyCollection,keySkillsPool,questionPhaseId,version);
          setSelected(ids);setEditingKS3Id(null);setSaveYearFolder("");
          setWorksheetTitle("Year "+year+" "+keyCollection.checkpoint+" "+keyCollection.difficulty+" Key Skills — Week "+version);
          setTeacherCopy(false);setOnlySelected(true);
        }} disabled={!weeklyEligible}>Create 10-question weekly worksheet</button>
      </div>}
      {!onlySelected && <div className="ks3-toolbar print-hide">
        <strong>{onlySelected ? picked.length : filtered.length} questions shown · {selected.length} selected</strong>
        <button type="button" className="secondary small" disabled={!filtered.length} onClick={()=>setSelected(current=>[...new Set([...current,...filtered.map(q=>q.id)])])}>Add all shown</button>
        <button type="button" className="secondary small" disabled={!selected.length} onClick={()=>setSelected([])}>Clear selection</button>
        <button type="button" className="secondary small" disabled={!selected.length} onClick={()=>{setOnlySelected(true);setTeacherCopy(false);}}>Preview worksheet</button>
        <button type="button" className="secondary small" disabled={!selected.length} onClick={()=>print(false)}>Print student copy</button>
        <button type="button" className="secondary small" disabled={!selected.length} onClick={()=>print(true)}>Print teacher copy</button>
      </div>}
      {onlySelected && <div className="ks3-preview-toolbar print-hide" role="region" aria-label="Worksheet preview controls">
        <div><strong>Worksheet preview</strong><p>{picked.length} selected questions · {picked.reduce((total,q)=>total+q.marks,0)} total marks</p></div>
        <div className="ks3-preview-actions">
          <button type="button" className="secondary small" onClick={()=>setOnlySelected(false)}>← Back to question library</button>
          <button type="button" className="secondary small" onClick={()=>setTeacherCopy(false)} aria-pressed={!teacherCopy}>Student copy</button>
          <button type="button" className="secondary small" onClick={()=>setTeacherCopy(true)} aria-pressed={teacherCopy}>Teacher answers</button>
          <button type="button" className="primary small" onClick={()=>print(teacherCopy)}>Print this worksheet</button>
        </div>
      </div>}
      {onlySelected && <div className="ks3-preview-settings print-hide">
        <label>Worksheet title <input aria-label="KS3 worksheet title" maxLength={150} value={worksheetTitle} onChange={e=>setWorksheetTitle(e.target.value)}/></label>
        <label className="ks3-scaffold-option"><input type="checkbox" checked={includeScaffolds} onChange={e=>setIncludeScaffolds(e.target.checked)}/> Include scaffolds on student worksheets</label>
        <button type="button" className="primary small" onClick={()=>void saveToAccount()} disabled={saveBusy||!selected.length}>{saveBusy?"Saving…":editingKS3Id?"Update KS3 worksheet":"Save to KS3 Worksheets"}</button>
        <YearFolderSelect existing={saveFolderOptions} value={saveYearFolder} onChange={setSaveYearFolder} disabled={saveBusy||!selected.length} editing={!!editingKS3Id}/>
        {saveMessage&&<p role="status">{saveMessage}</p>}
        {saveError&&<p role="alert">{saveError}</p>}
      </div>}
      <div className={onlySelected?"ks3-worksheet-preview":"ks3-question-browser"}>
      <div className="ks3-print-title"><h2>{worksheetTitle} — {teacherCopy?"Teacher answers":"Student questions"}</h2><p>Name: _________________________ Class: __________ Date: __________</p></div>
      {!visible.length && <p className="ks3-empty">{onlySelected ? "No questions selected. Return to browsing and tick questions to build a worksheet." : "No questions match these filters. Try another topic or difficulty."}</p>}
      <div className="ks3-question-list">
        {visible.map((q,index)=><article key={q.id} className="ks3-question">
          <div className="ks3-question-header">
            <strong>Question {index+1} · {q.marks} marks</strong>
            {!onlySelected && <label className="print-hide"><input type="checkbox" checked={selected.includes(q.id)} onChange={()=>toggle(q.id)}/> Include in worksheet</label>}
          </div>
          {!onlySelected && <p className="ks3-question-meta print-hide">{q.unit} · {q.topic} · {questionPhaseId(q.id) ? `Phase ${allPhases.find(p=>p.id===questionPhaseId(q.id))?.phase}: ` : ""}{q.step} · <span className="ks3-level">{q.difficulty}</span>{isYear7AppliedQuestion(q.id)&&<span className="ks3-level"> · Problem solving</span>}</p>}
          <p className="ks3-prompt"><KS3MathText text={q.prompt}/></p>
          <KS3QuestionVisual visual={visualForQuestion(q.id)}/>
          {!onlySelected && <div className="ks3-question-actions print-hide">
            <button type="button" className="secondary small" onClick={()=>toggleArray(q.id,setExpandedHints)}>{expandedHints.includes(q.id)?"Hide":"Show"} scaffold</button>
            <button type="button" className="secondary small" onClick={()=>toggleArray(q.id,setExpandedSolutions)}>{expandedSolutions.includes(q.id)?"Hide":"Show"} answer</button>
          </div>}
          {!onlySelected && expandedHints.includes(q.id)&&<p className="ks3-scaffold print-hide"><strong>Scaffold:</strong> <KS3MathText text={q.scaffold}/></p>}
          {!onlySelected && expandedSolutions.includes(q.id)&&<p className="ks3-solution print-hide"><strong>Answer:</strong> <KS3MathText text={q.solution}/></p>}
          {onlySelected && includeScaffolds && <p className="ks3-student-scaffold"><strong>Hint:</strong> <KS3MathText text={q.scaffold}/></p>}
          {onlySelected && teacherCopy && <p className="ks3-print-solution"><strong>Answer:</strong> <KS3MathText text={q.solution}/></p>}
        </article>)}
      </div>
      </div>
      <p className="print-hide ks3-rights-note">All questions shown above are independently authored MathsQuestionBank starter content. Resource alignment does not imply White Rose endorsement.</p>
    </section>
    {owner&&<details className="panel ks3-admin-tools print-hide" style={{marginTop:20,padding:20}}>
      <summary style={{cursor:"pointer",fontWeight:700,fontSize:17}}>KS3 administration — source uploads and question review</summary>
      <p style={{marginTop:14}}>Owner-only tools. Your Year 7 source files are already privately staged. These materials are not automatically added to the question library.</p>
      <KS3BulkSources/>
      <KS3QuestionExtractionReview/>
      <KS3ResourceImporter/>
    </details>}
  </>;
}
