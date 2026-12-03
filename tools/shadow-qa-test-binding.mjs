import { readFileSync } from "node:fs";
import { X509Certificate } from "node:crypto";
import pg from "pg";
import { createClient } from "@supabase/supabase-js";

export const testProject = "pyetsddztbxjmwdnqbnm";
export const testOrigin = "https://" + testProject + ".supabase.co";
export const testPooler = "aws-1-eu-west-1.pooler.supabase.com";
export const verifierLogin = "mqb_pr99_test_verifier";

export function readVerifierBinding(env, attest = false) {
 if (env.MQB_QA_PROJECT_REF !== testProject || env.MQB_QA_SUPABASE_URL !== testOrigin
  || !/^sb_publishable_[\w-]+$/.test(env.MQB_QA_PUBLISHABLE_KEY ?? "")
  || !env.MQB_IMPORT_EMAIL || !env.MQB_IMPORT_PASSWORD) {
  throw Error("Explicit MathsQuestionBank-Test API binding is required.");
 }
 const result = { key: env.MQB_QA_PUBLISHABLE_KEY, email: env.MQB_IMPORT_EMAIL, password: env.MQB_IMPORT_PASSWORD };
 if (attest) {
  const url = new URL(env.MQB_QA_VERIFIER_DATABASE_URL ?? "");
  if (!["postgres:", "postgresql:"].includes(url.protocol)
   || url.hostname !== testPooler || url.port !== "5432" || url.pathname !== "/postgres"
   || url.username !== verifierLogin + "." + testProject || !url.password || url.search || url.hash
   || !env.MQB_QA_CA_FILE) throw Error("Explicit Test verifier database and CA are required.");
  const ca = readFileSync(env.MQB_QA_CA_FILE, "utf8");
  const cert = new X509Certificate(ca);
  if (!cert.ca || !cert.checkIssued(cert) || !cert.verify(cert.publicKey)
   || !cert.subject.includes("CN=Supabase Root 2021 CA")
   || cert.fingerprint256 !== "80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA") throw Error("Unexpected Supabase root certificate.");
  result.database = {
   host:testPooler, port:5432, database:"postgres", user:url.username,
   password:decodeURIComponent(url.password), ssl:{ca:cert.toString(),servername:testPooler,rejectUnauthorized:true},
   connectionTimeoutMillis:15000
  };
 }
 return result;
}

export function createTestApi(key) {
 return createClient(testOrigin, key, {
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  global:{fetch:(input,init) => {
   if (new URL(typeof input === "string" ? input : input.url).origin !== testOrigin) {
    throw Error("Unexpected Test API destination.");
   }
   const deadline = AbortSignal.timeout(15000);
   const signal = init?.signal ? AbortSignal.any([init.signal, deadline]) : deadline;
   return fetch(input,{...init,signal,redirect:"error"});
  }}
 });
}

export async function connectTestVerifier(config) {
 const db = new pg.Client(config);
 try {
  await db.connect();
  const { rows:[identity] } = await db.query(
   "select current_database() as database, session_user, current_user");
  if (identity.database !== "postgres" || identity.session_user !== verifierLogin
   || identity.current_user !== verifierLogin) throw Error("Unexpected verifier session identity.");
  return db;
 } catch (error) {
  await db.end().catch(() => {});
  throw error;
 }
}
