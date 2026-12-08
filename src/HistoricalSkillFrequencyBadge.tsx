import type {SkillFrequency} from "./historicalSkillFrequency";
import "./historicalSkillFrequencyBadge.css";

const describe=(label:string,{appeared,series,percentage}:SkillFrequency)=>
 `${label}: ${appeared} of ${series.length} complete series (${percentage}%)`;

export default function HistoricalSkillFrequencyBadge({entries,kind="skill"}:{
 kind?:"skill"|"topic";
 entries:readonly {id:string;label:string;frequency:SkillFrequency}[];
}){
 if(!entries.length)return null;
 const {label,frequency}=entries[0];
 const {tier,series,percentage}=frequency;
 const count=series.length, multiple=entries.length>1;
 const window=count===1?series[0]:`${series[0]} to ${series[count-1]}`;
 const scope=`Edexcel GCSE Maths · ${tier} · Papers 1–3 · ${window}`;
 return <details className="historical-skill-frequency">
  <summary aria-label={multiple?`Historical frequencies for ${entries.length} skills`:`Historical ${kind} frequency: ${percentage}% for ${label}`}
   title={`${entries.map(entry=>describe(entry.label,entry.frequency)).join("; ")}. ${scope}. Not a prediction.`}>
   {multiple?<><strong>{entries.length}</strong> skill frequencies</>:<><strong>{percentage}%</strong> historical {kind} frequency</>}
  </summary>
  <div className="historical-skill-frequency-details">
   <p>{scope}</p>
   {kind==="topic"&&<p>This is the frequency for the whole topic, not the individual skill.</p>}
   <ul>
    {entries.map(({id,label,frequency:{appeared,percentage,paperHits,appearedIn}})=><li key={id}>
     <p><strong>{label}: {percentage}%</strong> ({appeared} of {count} complete series)</p>
     <p>Paper 1: {paperHits[0]}/{count} · Paper 2: {paperHits[1]}/{count} · Paper 3: {paperHits[2]}/{count}</p>
     {appeared!==count&&<p>Appeared in: {appearedIn.join(", ")}.</p>}
    </li>)}
   </ul>
   <p><strong>Series counted:</strong> {series.join(", ")}.</p>
   <p>Counts each mapped {kind} once per series if recorded on any paper. {kind==="skill"&&"Equivalent wording may not always be grouped. "}This is not a prediction; search filters don’t change the figures.</p>
  </div>
 </details>;
}
