import { createContext, useContext, useEffect, useId, useState, type ReactNode, type FormEvent } from "react";
import { supabase } from "./supabase";

export type AccountRole = "owner" | "teacher";
const AccountContext = createContext<AccountRole>("teacher");
export function useAccountRole(): AccountRole { return useContext(AccountContext); }

type Status = "loading" | "signed-out" | "pending" | "owner" | "teacher" | "setup";

/** Keep the logged-out experience visually aligned with the signed-in site, without exposing navigation. */
function AuthShell({children,wide=false}:{children:ReactNode;wide?:boolean}){
 return <div className="auth-site">
  <header className="auth-masthead">
   <svg className="auth-masthead-lines" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <g stroke="#ae7795" strokeWidth="1.3" fill="none">
     <path d="M0 129 L120 0 L295 160 L430 0 L565 160 L742 0 L908 160 L1070 0 L1200 120"/>
     <path d="M0 15 L182 160 L312 0 L520 160 L775 0 L1015 160 L1170 0"/>
     <path d="M90 0 L210 160 L410 0 L630 160 L825 0 L1020 160"/>
     <path d="M0 76 L1200 45 M0 146 L1200 109"/>
    </g>
   </svg>
   <div className="auth-masthead-inner">
    <div className="auth-brand-wrap">
     <h1 className="auth-wordmark">Maths <em>Question Bank</em></h1>
     <span className="auth-brand-tagline">MADE FOR MATHEMATICS TEACHERS</span>
    </div>
    <span className="auth-masthead-note">Find questions. Build better assessments.</span>
   </div>
  </header>
  <div className="auth-nav-edge" aria-hidden="true"/>
  <main className={wide?"auth-page auth-page-wide":"auth-page auth-page-compact"}>{children}</main>
  <footer className="auth-footer">Maths Question Bank · Restricted staff access</footer>
 </div>;
}

/** Reveal only on explicit request; each field has independent, initially masked state. */
function PasswordField({label,value,onChange,autoComplete,minLength}:{label:string;value:string;onChange:(value:string)=>void;autoComplete:"current-password"|"new-password";minLength?:number}){
 const id=useId();
 const [visible,setVisible]=useState(false);
 return <div className="auth-password-field">
  <label htmlFor={id} id={id+"-label"}>{label}</label>
  <div className="auth-password-control">
   <input id={id} required type={visible?"text":"password"} minLength={minLength} autoComplete={autoComplete} value={value} onChange={e=>onChange(e.target.value)}/>
   <button type="button" className="auth-password-toggle" aria-label={visible?"Hide characters":"Show characters"} aria-describedby={id+"-label"} aria-controls={id} title={visible?"Hide password":"Show password"} onClick={()=>setVisible(shown=>!shown)}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
     <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/>
     <circle cx="12" cy="12" r="3"/>
     {visible&&<path d="m3 3 18 18"/>}
    </svg>
   </button>
  </div>
 </div>;
}

export default function AuthGate({children}:{children:ReactNode}){
 const [status,setStatus]=useState<Status>("loading");
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [confirmPassword,setConfirmPassword]=useState("");
 const [register,setRegister]=useState(false);
 const [recover,setRecover]=useState(false);
 const [resetComplete,setResetComplete]=useState(false);
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const [newPassword,setNewPassword]=useState("");

 useEffect(()=>{
  let active=true;
  const linkType=new URLSearchParams(window.location.hash.slice(1)).get("type");
  let setup=linkType==="invite"||linkType==="recovery";
  if(setup)setStatus("setup");
  let inFlight=false;
  let rerun=false;
  const check=async()=>{
   if(!active||setup)return;
   if(inFlight){rerun=true;return;}
   inFlight=true;
   const started=performance.now();
   try{
   const {data:{user}}=await supabase.auth.getUser();
   if(!active||setup)return;
   if(!user){setStatus("signed-out");return;}
   const {data,error}=await supabase.from("profiles").select("role,approved").eq("user_id",user.id).maybeSingle();
   if(!active||setup)return;
   if(!error&&data?.role==="member"&&!data.approved&&user.email_confirmed_at){
    const claim=await supabase.rpc("claim_teacher_preapproval");
    if(!active||setup)return;
    if(!claim.error&&claim.data===true){setStatus("teacher");return;}
   }
   setStatus(!error&&data?.approved===true?(data.role==="owner"?"owner":data.role==="member"?"teacher":"pending"):"pending");
   }finally{
    inFlight=false;
    console.info("[MQB startup] Account verification",Math.round(performance.now()-started),"ms");
    if(rerun&&active&&!setup){rerun=false;void check();}
   }
  };
  void check();
  // Approval and revocation are enforced by RLS immediately. Check active sessions
  // periodically as well so a disabled teacher loses the UI without a reload.
  const timer=window.setInterval(()=>{void check();},60000);
  const onVisible=()=>{if(document.visibilityState==="visible")void check();};
  document.addEventListener("visibilitychange",onVisible);
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event)=>{
   if(event==="PASSWORD_RECOVERY"){setup=true;setMessage("");setStatus("setup");return;}
   if(event!=="INITIAL_SESSION"&&!setup)window.setTimeout(()=>{if(active)void check();},0);
  });
  return()=>{active=false;window.clearInterval(timer);document.removeEventListener("visibilitychange",onVisible);subscription.unsubscribe()};
 },[]);

 const submit=async(e:FormEvent)=>{
  e.preventDefault();setMessage("");
  if(register&&(password.length<12||password!==confirmPassword)){setMessage("Use at least 12 characters and confirm the matching password.");return;}
  setBusy(true);
  try {
   if(recover){
    const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin});
    if(error)throw new Error("Unable to send a reset link right now. Please try again later.");
    setMessage("If an account exists for this email address, you will receive a password reset link. Please check your inbox and junk folder.");
   } else if(register){
    const {error}=await supabase.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:window.location.origin}});
    if(error)throw error;
    setMessage("Please check your email for a verification link. If the owner has already approved this address, you can access the bank after verifying it. Otherwise, the owner will need to approve your account.");
    setRegister(false);setPassword("");setConfirmPassword("");
   } else {
    const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
    if(error)throw error;
   }
  } catch(e){setMessage(e instanceof Error?e.message:"Unable to complete the request.");}
  finally{setBusy(false);}
 };

 if(resetComplete)return <AuthShell><section className="auth-card auth-status-card"><h2>Password updated</h2><p>Your password has been saved. You can now sign in with your new password.</p><button className="auth-submit" onClick={()=>window.location.replace(window.location.origin)}>Return to sign in</button></section></AuthShell>;
 if(status==="loading")return <AuthShell><section className="auth-card auth-status-card" aria-live="polite"><h2>Checking access</h2><p>Verifying your account and permissions…</p></section></AuthShell>;
 if(status==="setup")return <AuthShell><section className="auth-card auth-status-card">
  <span className="auth-kicker">ACCOUNT SECURITY</span><h2>Set your password</h2>
  <p>Choose a password to finish setting up your account.</p>
  <form onSubmit={async e=>{e.preventDefault();setMessage("");if(newPassword.length<12||newPassword!==confirmPassword){setMessage("Use at least 12 characters and confirm the matching password.");return;}setBusy(true);try{const {error}=await supabase.auth.updateUser({password:newPassword});if(error)throw error;const {error:signOutError}=await supabase.auth.signOut({scope:"local"});if(signOutError)throw signOutError;setResetComplete(true);}catch(e){setMessage(e instanceof Error?e.message:"Unable to save password. Please request a new link.");}finally{setBusy(false);}}}>
   <PasswordField label="New password" minLength={12} autoComplete="new-password" value={newPassword} onChange={setNewPassword}/>
   <PasswordField label="Confirm new password" minLength={12} autoComplete="new-password" value={confirmPassword} onChange={setConfirmPassword}/>
   <button className="auth-submit" disabled={busy}>{busy?"Saving…":"Save password"}</button>
  </form>
  {message&&<p role="alert" className="auth-error">{message}</p>}
 </section></AuthShell>;
 if(status==="signed-out")return <AuthShell wide>
  <div className="auth-introduction">
   <span className="auth-kicker auth-kicker-intro">YOUR DEPARTMENT'S QUESTION BANK</span>
   <h2>Find the right questions.<br/>Build better assessments.</h2>
   <p className="auth-intro-copy">Search GCSE maths questions by topic, skill and grade, then turn them into ready-to-use worksheets and assessments.</p>
   <div className="auth-capabilities">
    <div><span className="auth-capability-line"/><p><strong>Find</strong> questions using enhanced skills mapping.</p></div>
    <div><span className="auth-capability-line"/><p><strong>Build</strong> assessments with questions and mark schemes.</p></div>
    <div><span className="auth-capability-line"/><p><strong>Save</strong> worksheets to your own private account.</p></div>
   </div>
   <p className="auth-intro-footnote">A resource for approved school staff — not a public question bank.</p>
  </div>
  <section className="auth-card auth-signin-card" aria-label={recover?"Password recovery":register?"Teacher registration":"Staff sign in"}>
   <span className="auth-kicker">{recover?"ACCOUNT SECURITY":register?"REQUEST ACCESS":"STAFF ACCESS"}</span>
   <h2>{recover?"Reset your password":register?"Create your account":"Welcome back"}</h2>
   <p className="auth-card-description">{recover?"Enter your registered email address to receive a password reset link.":register?"Register using your school email. Verify your email to continue. If your address hasn’t been preapproved, the owner will need to approve your account.":"Sign in to access your question bank and saved assessments."}</p>
   <form onSubmit={submit}>
    <label>Email address<input required type="email" autoComplete="username" placeholder="you@school.org.uk" value={email} onChange={e=>setEmail(e.target.value)}/></label>
    {!recover&&<PasswordField key={register?"register-password":"signin-password"} label="Password" minLength={register?12:undefined} autoComplete={register?"new-password":"current-password"} value={password} onChange={setPassword}/>}
    {!recover&&!register&&<button className="auth-switch" type="button" disabled={busy} onClick={()=>{setRecover(true);setPassword("");setMessage("");}}>Forgot password?</button>}
    {register&&<PasswordField label="Confirm password" minLength={12} autoComplete="new-password" value={confirmPassword} onChange={setConfirmPassword}/>}
    <button className="auth-submit" disabled={busy}>{busy?"Working…":recover?"Send reset link":register?"Create teacher account":"Sign in"}</button>
   </form>
   {message&&<p role="status" className="auth-feedback">{message}</p>}
   <div className="auth-switch-section">
    <p>{recover?"Remember your password?":register?"Already have an account?":"New to Maths Question Bank?"}</p>
    <button className="auth-switch" type="button" disabled={busy} onClick={()=>{if(recover){setRecover(false);setRegister(false);}else setRegister(!register);setMessage("");setPassword("");setConfirmPassword("");}}>{recover?"Back to sign in":register?"Already have an account? Sign in":"New teacher? Create an account"}</button>
   </div>
   <p className="auth-privacy-note">Restricted to approved school staff. Do not upload pupil personal data. Eligible Edexcel papers are available to approved accounts; older material remains restricted.</p>
  </section>
 </AuthShell>;
 if(status==="pending")return <AuthShell><section className="auth-card auth-status-card">
  <span className="auth-kicker">ACCESS REQUEST</span>
  <h2>Account awaiting approval</h2>
  <p>Your email is signed in, but teacher access has not yet been approved. Please ask the Maths Question Bank owner to approve your account for the departmental pilot.</p>
  <div className="auth-status-detail">Your account is secure. The question bank will be available once access has been approved.</div>
  <button className="auth-secondary" onClick={()=>void supabase.auth.signOut()}>Sign out</button>
 </section></AuthShell>;
 return <AccountContext.Provider value={status==="owner"?"owner":"teacher"}>{children}</AccountContext.Provider>;
}
