import type {TopicFrequency} from "./historicalTopicFrequency";
import "./historicalTopicFrequencyBadge.css";

export default function HistoricalTopicFrequencyBadge({topic,frequency,skill}:{
 topic:string;frequency:TopicFrequency;skill?:{label:string;frequency:TopicFrequency};
}){
 const {tier,appeared,percentage,series,appearedIn,paperHits}=skill?.frequency??frequency;
 const label=skill?.label??topic,kind=skill?"skill":"topic";
 const count=series.length;
 const summary=`${label} appeared in ${appeared} of ${count} complete exam series (${percentage}%).`;
 const window=count===1?series[0]:`${series[0]} to ${series[count-1]}`;
 const scope=`Edexcel GCSE Maths · ${tier} · Papers 1–3 · ${window}`;
 return <details className="historical-topic-frequency">
  <summary aria-label={`Historical ${kind} frequency: ${percentage}% for ${label}`} title={`${summary} ${scope}. Not a prediction.`}>
   <strong>{percentage}%</strong> historical {kind} frequency
  </summary>
  <div className="historical-topic-frequency-details">
   <p><strong>{summary}</strong></p>
   <p>{scope}</p>
   <p>Paper 1: {paperHits[0]}/{count} · Paper 2: {paperHits[1]}/{count} · Paper 3: {paperHits[2]}/{count}</p>
   {skill&&<p><strong>Broad topic:</strong> {topic} appeared in {frequency.appeared} of {count} complete exam series ({frequency.percentage}%).</p>}
   <p><strong>Series counted:</strong> {series.join(", ")}.</p>
   {appeared!==count&&<p><strong>{skill?"Skill":"Topic"} appeared in:</strong> {appearedIn.join(", ")}.</p>}
   <p>Counts a {kind} once per series if recorded on any of the three papers. {skill?"Uses mapped skill labels; equivalent wording may not always be grouped. ":""}This is not a prediction; search filters don’t change the figures.</p>
  </div>
 </details>;
}
