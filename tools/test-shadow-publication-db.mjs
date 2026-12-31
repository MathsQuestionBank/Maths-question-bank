import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const [owner,teacher,paper,intake,partA,partB,exception,other,manual,assessment]=Array.from({length:10},randomUUID);
const bundle="a".repeat(64), crop="b".repeat(64), rule="shadow-qa-3."+"c".repeat(64);
const folder="shadow-paper-intake/"+paper+"/set-1/"+owner+"/bundles/"+bundle+"/";
const manifestPath=folder+"intake.json";
const source = {
 original_paper_id:paper,metadata:{calculator:false},
 parts:[[partA,"Q01a"],[partB,"Q01b"],[exception,"Q02"],[other,"Q03"],[manual,"Q04"]].map(([id,question])=>({
  proposed_original_question_id:id,question,topic:"Number",skill:"Integers",marks:5,
 })),
 assets:[1,2,3,4].flatMap(number=>["mark","question"].map(kind=>({
  number,kind,sha256:crop,relative_storage_path:"drafts/Q0"+number+"/"+kind+"-"+crop+".png",
 }))),
};
const bytes=Buffer.from(JSON.stringify(source));
const digest=createHash("sha256").update(bytes).digest("hex");
const report=[
 {number:1,status:"qa-passed",links:[{part:"Q01a",kind:"exact-replacement"},{part:"Q01b",kind:"exact-replacement"}]},
 {number:2,status:"exception",mathematics:{state:"exception"},skill:{state:"pass"},links:[{part:"Q02",kind:"exact-replacement"}]},
 {number:3,status:"qa-passed",links:[{part:"Q03",kind:"exact-replacement"}]},
 {number:4,status:"exception",mathematics:{state:"pass"},skill:{state:"pass"},links:[{part:"Q04",kind:"exact-replacement"}]},
];
const migration=name=>readFile(new URL("../supabase/migrations/"+name,import.meta.url),"utf8");
const under=async(user, role="authenticated")=>{
 await db.exec("reset role; set role "+role);
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user]);
};
const transition=async(action, numbers, request=randomUUID(), expected=2)=>{
 const {rows:[row]}=await db.query("select public.set_shadow_publication($1,$2,$3,$4,$5,$6) as changes",
  [intake,expected,request,action,numbers,"Synthetic rationale"]);
 return row.changes;
};
const visible=async()=> (await db.query(
 "select id from public.questions where shadow_paper_id is not null order by question_number")).rows.map(row=>row.id);

try {
 await db.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create role publication_test_verifier login;
  create schema auth; create schema storage;
  grant usage on schema auth,storage to authenticated;
  create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
  create function storage.allow_any_operation(operations text[]) returns boolean language sql stable as
    $$select current_setting('rehearsal.storage_operation',true)=any(operations)$$;
  create table storage.buckets(id text primary key,public boolean);
  create table storage.objects(id uuid default gen_random_uuid() primary key,bucket_id text,name text,archived_at timestamptz,is_delete_marker boolean);
  alter table storage.objects enable row level security;
  grant select,update,delete on storage.objects to authenticated,anon;
  grant usage on schema storage to anon;
  create policy existing_storage on storage.objects for all to authenticated,anon using (true);
  alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
  alter default privileges in schema public grant all on sequences to anon,authenticated,service_role;
  alter default privileges in schema public grant execute on functions to anon,authenticated,service_role;
  create table public.exam_papers(id uuid primary key,exam_board text,qualification text,series text);
  create table public.questions(id uuid default gen_random_uuid() primary key,paper_id uuid references public.exam_papers,
    question_number text,topic text,skill text,assessment_objective text,marks int,metadata jsonb,question_storage_path text,mark_scheme_storage_path text);
  create table public.assessments(id uuid primary key,created_by uuid);
  create table public.assessment_questions(assessment_id uuid references public.assessments,question_id uuid references public.questions,position int);
  alter table public.questions enable row level security;
  alter table public.assessment_questions enable row level security;
  create function public.eligible_edexcel_series(x text) returns boolean language sql stable as $$select x='June 2024'$$;
 `);
 await db.exec("create function public.is_approved_owner() returns boolean language sql stable as $$select auth.uid()='"+owner+"'::uuid$$;"
  +"create function public.is_approved_teacher() returns boolean language sql stable as $$select auth.uid()='"+teacher+"'::uuid$$;"
  +"create policy own_question on public.questions for all to authenticated using (public.is_approved_owner());"
  +"create policy teacher_originals on public.questions for select to authenticated using (public.is_approved_teacher());"
  +"create policy test_assessment_link on public.assessment_questions for all to authenticated using (exists(select from public.questions q where q.id=question_id));");
 for(const legacy of ["20261101_shadow_papers.sql","20261101_shadow_word_sources.sql","20261128201600_shadow_intake_qa.sql"])await db.exec(await migration(legacy));
 await db.exec("drop policy teacher_originals on public.questions; create policy teacher_originals on public.questions for select to authenticated using (public.is_approved_teacher() and shadow_paper_id is null);");
 await db.query("insert into auth.users values($1),($2)",[owner,teacher]);
 await db.query("insert into exam_papers values($1,'Edexcel','GCSE Mathematics','June 2024')",[paper]);
 for(const part of source.parts)await db.query("insert into questions(id,paper_id,question_number,topic,skill,assessment_objective,marks) values($1,$2,$3,'Number','Current original skill','AO1',5)",[part.proposed_original_question_id,paper,part.question]);
 await db.query("insert into shadow_papers(id,original_paper_id,shadow_set,question_source_path,mark_scheme_source_path,intake_manifest_path,uploaded_by) values($1,$2,'Set 1','q','m',$3,$4)",[intake,paper,manifestPath,owner]);
 await db.query("insert into assessments values($1,$2)",[assessment,teacher]);
 await db.exec("insert into storage.buckets values('exam-materials-private',false); grant mqb_shadow_qa_verifier to publication_test_verifier");
 for(const entry of source.assets)await db.query("insert into storage.objects(bucket_id,name) values('exam-materials-private',$1)",[folder+entry.relative_storage_path]);
 await db.query("insert into storage.objects(bucket_id,name) values('exam-materials-private',$1)",[folder+"question-paper.pdf"]);
 const run={questions:report,bundleHash:bundle,manifestHash:digest,ruleVersion:rule,batchVerified:true};
 await db.query("insert into shadow_qa_events(intake_id,kind,payload,actor_id) values($1,'run',$2,$3)",[intake,JSON.stringify(run),owner]);
 await db.query("insert into shadow_qa_events(intake_id,run_id,kind,payload,actor_id) values($1,1,'batch','{\"numbers\":[1,3]}',$2)",[intake,owner]);
 await db.query("insert into shadow_qa_attestations(intake_id,bundle_hash,manifest_hash,rule_version,questions,verified_by) values($1,$2,$3,$4,$5,'publication_test_verifier')",[intake,bundle,digest,rule,JSON.stringify(report)]);
 await db.exec(await migration("20261128201700_shadow_publication.sql"));
 await db.exec(await migration("20261207171507_shadow_publication_ao_correction.sql"));
 await db.exec(await migration("20261228144012_shadow_publication_current_original_skill.sql"));
 await db.exec(await migration("20261229120000_shadow_marking_guidance.sql"));

 await under(owner);
 await assert.rejects(transition("publish",[1]),/Storage protections/);
 await db.exec("reset role");
 await db.exec(await readFile(new URL("../rehearsal-pr99/publication-storage-policies.sql",import.meta.url),"utf8"));
 await under(teacher);
 assert.deepEqual(await visible(),[]);
 await assert.rejects(transition("publish",[1]),error=>error.code==="42501");
 assert.equal((await db.query("select count(*)::int as n from storage.objects")).rows[0].n,0);
 await under(owner);
 await assert.rejects(transition("publish",[1]),/Storage protections|attested manifest/);
 await assert.rejects(db.query("select public.bind_shadow_publication_manifest($1,$2,$3,$4,$5)",[intake,bundle,rule,manifestPath,bytes]),error=>error.code==="42501");
 await db.exec("reset role; set session authorization publication_test_verifier");
 await assert.rejects(db.query("select public.bind_shadow_publication_manifest($1,$2,$3,$4,$5)",[intake,bundle,rule,manifestPath,Buffer.from("{}")]),/does not match/);
 await assert.rejects(db.query("select public.bind_shadow_publication_manifest($1,$2,$3,$4,$5)",[intake,bundle,rule,manifestPath+"x",bytes]),/does not match/);
 await db.query("select public.bind_shadow_publication_manifest($1,$2,$3,$4,$5)",[intake,bundle,rule,manifestPath,bytes]);
 await db.exec("set session authorization postgres");
 await under(owner);
 await assert.rejects(transition("publish",[1],randomUUID(),1),error=>error.code==="40001");
 await assert.rejects(transition("publish",[1,2]),/no current publication approval/);
 assert.deepEqual(await visible(),[]);
 const request=randomUUID();
 const multipart=await transition("publish",[1],request);
 assert.equal(multipart.length,2);
 assert.deepEqual((await db.query("select skill,assessment_objective from public.questions where shadow_paper_id=$1 order by question_number",[intake])).rows,
  [{skill:"Current original skill",assessment_objective:"AO1"},{skill:"Current original skill",assessment_objective:"AO1"}]);
 assert.deepEqual(await transition("publish",[1],request),multipart);
 await assert.rejects(transition("withdraw",[1],request),/request ID/);
 const one=multipart[0].question_id;
 await assert.rejects(db.query("update public.questions set shadow_publication_state='withdrawn' where id=$1",[one]),error=>error.code==="42501");
 await assert.rejects(db.query("delete from public.questions where id=$1",[one]),error=>error.code==="42501");
 await assert.rejects(db.query("truncate public.questions cascade"),error=>error.code==="42501");
 assert.deepEqual((await db.query("delete from storage.objects where name=$1 returning id",[multipart[0].question_path])).rows,[]);
 await under(teacher);
 assert.equal((await visible()).length,2);
 assert.equal((await db.query("select * from public.shadow_publication_asset_paths($1)",[[one,partA]])).rows.length,1);
 assert.equal((await db.query("select count(*)::int as n from storage.objects")).rows[0].n,0);
 assert.equal((await db.query("select count(*)::int as n from public.shadow_publication_events")).rows[0].n,0);
 await db.query("insert into public.assessment_questions values($1,$2,1)",[assessment,one]);
 await under(owner);
 const withdrawn=await transition("withdraw",[1]);
 assert.equal(withdrawn.length,2);
 await under(teacher);
 assert.deepEqual(await visible(),[]);
 assert.deepEqual((await db.query("select * from public.shadow_publication_asset_paths($1)",[[one]])).rows,[]);
 assert.deepEqual((await db.query("select question_id from public.assessment_questions")).rows,[{question_id:one}]);
 await assert.rejects(db.query("insert into public.assessment_questions values($1,$2,2)",[assessment,one]),error=>error.code==="42501");
 await under(owner);
 await db.query("update public.questions set skill='Refined current skill' where id=$1",[partA]);
 await db.query("update public.questions set skill='' where id=$1",[other]);
 await assert.rejects(transition("publish",[3]),/Original part or verified relationship changed/);
 await db.query("update public.questions set skill='Unmapped' where id=$1",[other]);
 await assert.rejects(transition("publish",[3]),/Original part or verified relationship changed/);
 await db.query("update public.questions set skill='Current original skill' where id=$1",[other]);
 const republished=await transition("publish",[1,3]);
 assert.equal(republished.length,3);
 assert.equal(republished[0].question_id,one);
 assert.deepEqual((await db.query("select skill from public.questions where id=$1",[one])).rows,[{skill:"Refined current skill"}]);
 await assert.rejects(transition("publish",[4]),/no current publication approval/);
 const decide = async (number,last,note) => (await db.query(
  "select public.record_shadow_qa_event($1,$2,'decision',$3) as id",
  [intake,last,JSON.stringify({number,outcome:"approved",note})])).rows[0].id;
 const incomplete=await decide(2,2,"Judgement cannot override missing calculation.");
 await assert.rejects(transition("publish",[2],randomUUID(),incomplete),/requires resolved/);
 const resolved=await decide(4,incomplete,"Teacher marking guidance v1: Q1 totals five marks (1 + 2 + 2). M1: 5(3y³ + 2xy²) or y²(15y + 10x). A1: 5y²(3y + 2x).");
 const manuallyPublished=await transition("publish",[4],randomUUID(),resolved);
 assert.equal(manuallyPublished.length,1);
 const marked=(await db.query("select metadata->'shadow_marking_guidance_v1' as guidance from public.questions where id=$1",
  [manuallyPublished[0].question_id])).rows[0].guidance;
 assert.equal(marked.version,1);
 assert.equal(marked.approval_event_id,resolved);
 assert.equal(marked.source_mark_sha256,crop);
 assert.ok(marked.text.includes("5(3y³ + 2xy²)"));
 await under(teacher);
 assert.ok((await visible()).includes(manuallyPublished[0].question_id));
 await under(owner);
 await db.query("select public.record_shadow_qa_event($1,$2,'decision',$3)",
  [intake,resolved,JSON.stringify({number:4,outcome:"held",note:"Withdraw approval pending new evidence."})]);
 await under(teacher);
 assert.ok(!(await visible()).includes(manuallyPublished[0].question_id));
 assert.deepEqual((await db.query("select * from public.shadow_publication_asset_paths($1)",[[manuallyPublished[0].question_id]])).rows,[]);
 await db.exec("reset role");
 await db.query("insert into public.shadow_qa_events(intake_id,kind,payload,actor_id) values($1,'run',$2,$3)",[intake,JSON.stringify({...run,batchVerified:false}),owner]);
 await under(teacher);
 assert.deepEqual(await visible(),[]);
 assert.deepEqual((await db.query("select * from public.shadow_publication_asset_paths($1)",[[one]])).rows,[]);
 await under("", "anon");
 assert.equal((await db.query("select count(*)::int as n from storage.objects")).rows[0].n,0);
 await assert.rejects(transition("publish",[1]),error=>error.code==="42501");
 console.log("PASS: publication migration, verifier binding, atomic multipart, withdrawal, exact asset broker, immutable history and teacher grants.");
} catch(error) { console.error(error.message, error.code ?? "", error.query ?? ""); process.exitCode=1; } finally {await db.close();}
