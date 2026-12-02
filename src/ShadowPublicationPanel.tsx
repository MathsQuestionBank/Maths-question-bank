import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { QaEvent } from "./shadowQa";

type PublicationEvent = {
 request_id: string;
 actor_id: string;
 created_at: string;
 action: "publish" | "withdraw";
 numbers: number[];
 reason: string;
 run_id: number;
};
type Action = PublicationEvent["action"];
const label = (number: number) => "Q" + String(number).padStart(2, "0");

export function eligiblePublicationNumbers(events: QaEvent[]): number[] {
 const run = [...events].reverse().find(event => event.kind === "run");
 if (!run?.payload.batchVerified) return [];
 const later = events.filter(event => event.id > run.id);
 if (later.some(event => event.kind === "audit" && event.payload.outcome === "substantive-error")) return [];
 const batch = later.find(event => event.kind === "batch")?.payload.numbers ?? [];
 return (run.payload.questions ?? []).filter(question => {
  const decision = [...later].reverse().find(event => event.kind === "decision" && event.payload.number === question.number);
  if (decision) return decision.payload.outcome === "approved" &&
   question.mathematics.state === "pass" && question.skill.state === "pass" &&
   question.links.length > 0 && question.links.every(link => link.kind !== "unsuitable");
  return question.status === "qa-passed" && batch.includes(question.number) &&
   question.links.length > 0 && question.links.every(link => link.kind !== "unsuitable");
 }).map(question => question.number);
}

async function readHistory(intake: string) {
 const history: PublicationEvent[] = [];
 for (let offset = 0; ; offset += 1000) {
  const {data,error} = await supabase.from("shadow_publication_events")
   .select("request_id,actor_id,created_at,action,numbers,reason,run_id").eq("intake_id",intake)
   .order("id").range(offset,offset+999);
  if (error) throw Error(error.message);
  const page = (data ?? []) as PublicationEvent[];
  history.push(...page);
  if (page.length < 1000) return history;
 }
}

export default function ShadowPublicationPanel({intake,events,total,exceptions,onChange}:{
 intake:string;events:QaEvent[];total:number;exceptions:number;onChange?:()=>void;
}) {
 const [history,setHistory]=useState<PublicationEvent[]>();
 const [selected,setSelected]=useState<number[]>([]);
 const [reason,setReason]=useState("");
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState("");
 const [pending,setPending]=useState<{id:string;action:Action;numbers:number[];reason:string;expected:number}>();
 useEffect(()=>{
  let active=true;
  readHistory(intake).then(rows=>{if(active)setHistory(rows);})
   .catch(()=>{if(active)setStatus("Publication is unavailable. Check migration and access status.");});
  return ()=>{active=false;};
 },[intake]);

 const approved=eligiblePublicationNumbers(events);
 const latestRun=[...events].reverse().find(event=>event.kind==="run")?.id;
 const states=new Map<number,PublicationEvent>();
 for(const event of history??[]) for(const number of event.numbers)states.set(number,event);
 const published=[...states].filter(([,event])=>event.action==="publish").map(([number])=>number);
 const withdraw=selected.length>0&&selected.every(number=>published.includes(number));
 const publish=selected.length>0&&selected.every(number=>approved.includes(number)&&!published.includes(number));

 async function submit(action:Action) {
  const expected=events[events.length-1]?.id;
  if (!expected || !reason.trim() || !window.confirm(action==="publish" ?
   "Publish the selected questions and make their paired images available to eligible teachers?" :
   "Withdraw the selected questions from new access? Existing signed links may work for up to five minutes.")) return;
  const numbers=[...selected].sort((a,b)=>a-b);
  const note=reason.trim();
  const request=pending?.action===action&&pending.reason===note&&pending.expected===expected&&
   pending.numbers.join(",")===numbers.join(",") ? pending : {id:crypto.randomUUID(),action,numbers,reason:note,expected};
  setPending(request);
  setBusy(true);setStatus("");
  try {
   const {error}=await supabase.rpc("set_shadow_publication",{
    p_intake:intake,p_expected:expected,p_request:request.id,p_action:action,p_numbers:numbers,p_reason:note,
   });
   if(error)throw Error(error.message);
   setSelected([]);setReason("");setPending(undefined);
   setHistory(await readHistory(intake));
   setStatus(action==="publish"?"Published selected questions.":"Withdrew selected questions.");
   onChange?.();
  }catch(error){setStatus(error instanceof Error?error.message:"Publication request failed.");}
  finally{setBusy(false);}
 }

 return <section aria-label="Shadow publication" className="panel" style={{padding:16}}>
  <h4>Publication</h4>
  <p>{total} total · {approved.length} QA approved for publication · {exceptions} unresolved · {history ? published.length : "—"} published</p>
  {status&&<p role="status">{status}</p>}
  {history&&<>
   <p className="hint">A verifier must bind the current attested manifest. Resolve changes in a new QA run before publishing.</p>
   <fieldset disabled={busy}><legend>Select questions</legend>
    {[...new Set([...approved,...states.keys()])].sort((a,b)=>a-b).map(number=><label key={number} style={{display:"block"}}>
     <input type="checkbox" checked={selected.includes(number)} disabled={!approved.includes(number)&&!published.includes(number)}
      onChange={event=>setSelected(values=>event.target.checked?[...values,number]:values.filter(value=>value!==number))}/>
     {label(number)} · {states.get(number)?.action==="publish"?(states.get(number)?.run_id===latestRun?"Published":"Published · superseded QA") : states.get(number)?.action==="withdraw"?"Withdrawn":"Ready to publish"}
    </label>)}
    <label>Publication or withdrawal reason <textarea value={reason} maxLength={4000} rows={2}
     onChange={event=>setReason(event.target.value)}/></label>
    <div className="row">
     <button type="button" disabled={!publish||!reason.trim()} onClick={()=>void submit("publish")}>Publish selected</button>
     <button type="button" className="secondary" disabled={!withdraw||!reason.trim()} onClick={()=>void submit("withdraw")}>Withdraw selected</button>
    </div>
   </fieldset>
   <details><summary>Publication history</summary>
    <ol>{history.map(event=><li key={event.request_id}>{new Date(event.created_at).toLocaleString()} · {event.action} · {event.numbers.map(label).join(", ")} · QA run {event.run_id} · {event.actor_id} · {event.reason}</li>)}</ol>
   </details>
  </>}
 </section>;
}
