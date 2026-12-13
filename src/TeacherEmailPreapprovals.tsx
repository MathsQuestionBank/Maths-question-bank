import {useEffect,useState,type FormEvent} from "react";
import {supabase} from "./supabase";

type Entry={email:string;expires_at:string};
const dateLabel=new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"Europe/London"});

export default function TeacherEmailPreapprovals(){
 const [emails,setEmails]=useState(""),[rows,setRows]=useState<Entry[]>([]);
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
 const [opened,setOpened]=useState(false);
 const reload=async()=>{
  const {data,error}=await supabase.from("teacher_email_preapprovals").select("email,expires_at").order("email");
  if(error)throw new Error("Could not load preapproved addresses.");
  setRows(data??[]);
 };
 useEffect(()=>{if(opened)void reload().catch(e=>setError(e.message))},[opened]);
 async function submit(event:FormEvent){
  event.preventDefault();if(busy)return;
  const input=[...new Set(emails.split(/[\s,;]+/).map(email=>email.trim().toLowerCase()).filter(Boolean))];
  if(!input.length||input.length>100||input.some(email=>email.length>254||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email))){
   setError("Enter 1 to 100 valid email addresses, one per line.");return;
  }
  setBusy(true);setError("");setNotice("");
  try{
   const {data,error}=await supabase.rpc("preapprove_teacher_emails",{p_emails:input});
   if(error)throw new Error(error.message||"Could not preapprove these addresses.");
   setEmails("");setNotice(data===0?"These addresses were already preapproved.":`${data} email ${data===1?"address":"addresses"} preapproved. No invitations were sent.`);
   await reload();
  }catch(e){setError(e instanceof Error?e.message:"Could not preapprove these addresses.")}
  finally{setBusy(false)}
 }
 async function cancel(email:string){
  if(busy)return;
  setBusy(true);setError("");setNotice("");
  try{
   const {data,error}=await supabase.from("teacher_email_preapprovals").delete().eq("email",email).select("email");
   if(error)throw new Error("Could not remove this preapproval.");
   setNotice(data?.length?"Unused preapproval removed.":"This preapproval is no longer pending. Check the registered accounts below.");
   await reload();
  }catch(e){setError(e instanceof Error?e.message:"Could not remove this preapproval.")}
  finally{setBusy(false)}
 }
 return <details className="teacher-preapproval" open={opened} onToggle={event=>setOpened(event.currentTarget.open)}>
  <summary>Preapprove teachers before they sign up</summary>
  <p>Add the exact school email addresses teachers will use. They’ll still need to create an account and verify the address. No invitation is sent, and unused preapprovals expire after 30 days.</p>
  <form onSubmit={submit}>
   <label>Teacher email addresses (one per line)<textarea required rows={3} maxLength={25500} value={emails} onChange={e=>setEmails(e.target.value)}/></label>
   <button type="submit" className="secondary small" disabled={busy||!emails.trim()}>Preapprove email addresses</button>
  </form>
  {notice&&<p role="status">{notice}</p>}
  {error&&<p role="alert">{error}</p>}
  <ul>{rows.map(row=><li key={row.email} className="teacher-approval-row">
   <div><strong>{row.email}</strong><p className="hint">Expires {dateLabel.format(new Date(row.expires_at))}</p></div>
   <button type="button" className="secondary small" aria-label={`Remove preapproval for ${row.email}`} disabled={busy} onClick={()=>void cancel(row.email)}>Remove</button>
  </li>)}</ul>
 </details>
}
