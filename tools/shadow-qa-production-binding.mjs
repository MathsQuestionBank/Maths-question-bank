import { readFileSync } from "node:fs";
import { X509Certificate } from "node:crypto";
import pg from "pg";
import { createClient } from "@supabase/supabase-js";

const project = "ljisttslifnyrbuybfud";
const origin = "https://" + project + ".supabase.co";
const host = "db." + project + ".supabase.co";
const login = "mqb_shadow_qa_production_verifier";
const rootFingerprint = "80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA";

export function readProductionVerifierBinding(env, attest = false) {
 if (env.MQB_QA_ENVIRONMENT !== "production" || env.MQB_QA_PROJECT_REF !== project
  || env.MQB_QA_SUPABASE_URL !== origin || !/^sb_publishable_[\w-]+$/.test(env.MQB_QA_PUBLISHABLE_KEY ?? "")
  || !env.MQB_IMPORT_EMAIL || !env.MQB_IMPORT_PASSWORD) {
  throw Error("Explicit Production QA API binding is required.");
 }
 const binding = {key:env.MQB_QA_PUBLISHABLE_KEY,email:env.MQB_IMPORT_EMAIL,password:env.MQB_IMPORT_PASSWORD};
 if (!attest) return binding;
 const url = new URL(env.MQB_QA_VERIFIER_DATABASE_URL ?? "");
 if (!["postgres:","postgresql:"].includes(url.protocol) || url.hostname !== host
  || url.port !== "5432" || url.pathname !== "/postgres" || url.username !== login
  || !url.password || url.search || url.hash || !env.MQB_QA_CA_FILE) {
  throw Error("Explicit Production verifier database and CA are required.");
 }
 const cert = new X509Certificate(readFileSync(env.MQB_QA_CA_FILE));
 if (!cert.ca || !cert.checkIssued(cert) || !cert.verify(cert.publicKey) || cert.fingerprint256 !== rootFingerprint) {
  throw Error("Unexpected Production verifier trust root.");
 }
 binding.database = {host,port:5432,database:"postgres",user:login,password:decodeURIComponent(url.password),
  ssl:{ca:cert.toString(),servername:host,rejectUnauthorized:true},connectionTimeoutMillis:15000};
 return binding;
}

export function createProductionVerifierApi(key) {
 return createClient(origin,key,{
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  global:{fetch:(input,init)=>{
   if (new URL(typeof input === "string" ? input : input.url).origin !== origin) {
    throw Error("Unexpected Production API destination.");
   }
   const deadline = AbortSignal.timeout(15000);
   const signal = init?.signal ? AbortSignal.any([init.signal,deadline]) : deadline;
   return fetch(input,{...init,signal,redirect:"error"});
  }},
 });
}

export async function connectProductionVerifier(binding) {
 const db = new pg.Client(binding);
 try {
  await db.connect();
  const {rows:[identity]} = await db.query("select current_database() as database, session_user, current_user");
  if (identity.database !== "postgres" || identity.session_user !== login || identity.current_user !== login) {
   throw Error("Unexpected Production verifier identity.");
  }
  return db;
 } catch (error) {
  await db.end().catch(()=>{});
  throw error;
 }
}
