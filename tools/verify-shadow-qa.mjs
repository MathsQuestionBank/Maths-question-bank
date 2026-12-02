import { readFile, writeFile } from "node:fs/promises";
import { createShadowQaPort } from "../src/shadowQaClient.ts";
import { readVerifierBinding, createTestApi, connectTestVerifier } from "./shadow-qa-test-binding.mjs";
import { readProductionVerifierBinding, createProductionVerifierApi, connectProductionVerifier } from "./shadow-qa-production-binding.mjs";
import { readQaEvidence } from "../src/shadowQa.ts";
import { checkApprovedEvidence, registerVerifiedQa, verifyIntake } from "./shadow-qa-verifier.mjs";

const [id, path, mode, reportPath, extra] = process.argv.slice(2);
if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id ?? "")
 || !path || extra || (mode === "--report-file" ? !reportPath : !!reportPath || (!!mode && (mode !== "--attest" && mode !== "--bind-publication")))) {
 console.error("Usage: vite-node --script tools/verify-shadow-qa.mjs INTAKE_ID PRIVATE_PACK.json [--attest | --bind-publication | --report-file PRIVATE_REPORT.json]");
 process.exit(2);
}

try {
 const attest = mode === "--attest" || mode === "--bind-publication";
 const environment = process.env.MQB_QA_ENVIRONMENT;
 if (environment && environment !== "test" && environment !== "production") throw Error("Unknown QA environment.");
 const production = environment === "production";
 const binding = (production ? readProductionVerifierBinding : readVerifierBinding)(process.env, attest);
 const supabase = (production ? createProductionVerifierApi : createTestApi)(binding.key);
 const { runShadowQa, readQaManifest } = createShadowQaPort(supabase);
 const bytes = await readFile(path);
 const approvedHash = process.env.MQB_QA_APPROVED_PACK_SHA256;
 checkApprovedEvidence(bytes, approvedHash);
 // This connection never uses the verifier's database credentials.
 supabase.auth.stopAutoRefresh();
 const { error: authError } = await supabase.auth.signInWithPassword({
  email: binding.email,
  password: binding.password,
 });
 if (authError) throw new Error("Approved source reader could not authenticate.");
 const { data: intake, error } = await supabase.from("shadow_papers")
  .select("id,original_paper_id,intake_manifest_path,shadow_set,status").eq("id", id).single();
 if (error || !intake || !["awaiting-review", "in-review"].includes(intake.status)) {
  throw new Error("Could not read an intake awaiting review.");
 }
 const report = await verifyIntake({
  intake, evidenceBytes: bytes, approvedHash, parseEvidence: readQaEvidence, evaluate: runShadowQa,
 });
 if (attest) {
  const client = await (production ? connectProductionVerifier : connectTestVerifier)(binding.database);
  try {
   await client.query("begin");
   await registerVerifiedQa(client.query.bind(client), id, report);
   if (mode === "--bind-publication") {
    const manifest = await readQaManifest(intake);
    if (manifest.hash !== report.manifestHash) throw Error("Manifest changed during verification.");
    await client.query("select public.bind_shadow_publication_manifest($1,$2,$3,$4,$5)",
     [id, report.bundleHash, report.ruleVersion, intake.intake_manifest_path, Buffer.from(manifest.raw)]);
   }
   await client.query("commit");
  } finally { await client.end(); }
 }
 if (mode === "--report-file") await writeFile(reportPath, JSON.stringify(report), { mode: 0o600, flag: "wx" });
 const exceptions = report.questions.filter(item => item.status === "exception").map(item => item.number);
 console.log(JSON.stringify({ mode: mode === "--bind-publication" ? "publication-manifest-bound" : attest ? "attested" : "read-only", ruleVersion: report.ruleVersion,
  qaPassed: report.questions.length - exceptions.length, exceptions }));
} catch {
 // The CLI can receive credentials, database errors and copyrighted data. Keep
 // their values out of logs, including driver messages and stack traces.
 console.error("Verification stopped. Check the approved digest, source-reader access, bundle integrity and verifier role.");
 process.exitCode = 1;
}
