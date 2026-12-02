import { test } from "node:test";
import assert from "node:assert/strict";
import { readProductionVerifierBinding } from "./shadow-qa-production-binding.mjs";

const env = {
 MQB_QA_ENVIRONMENT:"production",MQB_QA_PROJECT_REF:"ljisttslifnyrbuybfud",
 MQB_QA_SUPABASE_URL:"https://ljisttslifnyrbuybfud.supabase.co",
 MQB_QA_PUBLISHABLE_KEY:"sb_publishable_synthetic",MQB_IMPORT_EMAIL:"owner@example.invalid",MQB_IMPORT_PASSWORD:"synthetic",
 MQB_QA_VERIFIER_DATABASE_URL:"postgres://mqb_shadow_qa_production_verifier:synthetic@db.ljisttslifnyrbuybfud.supabase.co:5432/postgres",
};
test("Production API configuration requires explicit environment and exact Production origin",()=>{
 assert.equal(readProductionVerifierBinding(env).key,env.MQB_QA_PUBLISHABLE_KEY);
 for (const override of [
  {MQB_QA_ENVIRONMENT:undefined},{MQB_QA_PROJECT_REF:"pyetsddztbxjmwdnqbnm"},
  {MQB_QA_SUPABASE_URL:"https://pyetsddztbxjmwdnqbnm.supabase.co"},{MQB_QA_SUPABASE_URL:env.MQB_QA_SUPABASE_URL+"/"},
  {MQB_QA_PUBLISHABLE_KEY:"sb_secret_synthetic"},
 ]) assert.throws(()=>readProductionVerifierBinding({...env,...override}),/explicit production/i);
});
test("Production attestation requires the dedicated role, exact TLS destination and trusted CA",()=>{
 assert.throws(()=>readProductionVerifierBinding(env,true),/explicit production/i);
 for (const change of [
  url=>url.replace("mqb_shadow_qa_production_verifier","postgres"),
  url=>url.replace("ljisttslifnyrbuybfud","pyetsddztbxjmwdnqbnm"),
  url=>url+"?sslmode=disable",
  url=>url.replace(":5432",":6543"),
 ]) assert.throws(()=>readProductionVerifierBinding({...env,MQB_QA_CA_FILE:"unused",MQB_QA_VERIFIER_DATABASE_URL:change(env.MQB_QA_VERIFIER_DATABASE_URL)},true),/explicit production/i);
 assert.throws(()=>readProductionVerifierBinding({...env,MQB_QA_CA_FILE:new URL(import.meta.url)},true),/ENOENT|PEM|path|argument/i);
});
