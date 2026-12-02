import assert from "node:assert/strict";
import test from "node:test";
import { readVerifierBinding, testProject, testOrigin, testPooler, verifierLogin } from "./shadow-qa-test-binding.mjs";

const api = {
 MQB_QA_PROJECT_REF:testProject,MQB_QA_SUPABASE_URL:testOrigin,
 MQB_QA_PUBLISHABLE_KEY:"sb_publishable_mock",MQB_IMPORT_EMAIL:"fixture@example.invalid",MQB_IMPORT_PASSWORD:"mock"
};
const url = "postgresql://"+verifierLogin+"."+testProject+":mock@"+testPooler+":5432/postgres";

test("verifier requires an explicit Test API binding", () => {
 assert.throws(()=>readVerifierBinding({}),/Explicit MathsQuestionBank-Test/);
 assert.throws(()=>readVerifierBinding({...api,MQB_QA_PROJECT_REF:"ljisttslifnyrbuybfud"}));
 assert.throws(()=>readVerifierBinding({...api,MQB_QA_SUPABASE_URL:"https://ljisttslifnyrbuybfud.supabase.co"}));
 assert.throws(()=>readVerifierBinding({...api,MQB_QA_SUPABASE_URL:testOrigin+"/rest/v1"}));
 assert.throws(()=>readVerifierBinding({...api,MQB_QA_PUBLISHABLE_KEY:"sb_secret_mock"}));
 assert.equal(readVerifierBinding(api).email,"fixture@example.invalid");
});

test("attestation rejects suspect database bindings before loading the CA or connecting", () => {
 for (const candidate of [
  url.replace(testProject,"ljisttslifnyrbuybfud"),
  url.replace(testPooler,"wrong.example.invalid"),
  url.replace(verifierLogin,"postgres"),
  url.replace(":5432",":6543"),
  url+"?sslmode=disable",
 ]) {
  assert.throws(()=>readVerifierBinding({...api,MQB_QA_VERIFIER_DATABASE_URL:candidate,MQB_QA_CA_FILE:"not-a-real-file"},true),
   /Explicit Test verifier database and CA/);
 }
 assert.throws(()=>readVerifierBinding({...api,MQB_QA_VERIFIER_DATABASE_URL:url},true),/database and CA/);
 assert.throws(()=>readVerifierBinding({...api,MQB_QA_VERIFIER_DATABASE_URL:url,MQB_QA_CA_FILE:"not-a-real-file"},true),/ENOENT/);
});
