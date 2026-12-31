import {readFileSync} from "node:fs";
import {PGlite} from "@electric-sql/pglite";
import {expect,it} from "vitest";

const migration=(name:string)=>readFileSync(new URL("../supabase/migrations/"+name,import.meta.url),"utf8");
it("installs the separate owner-only Statistics batch function",async()=>{
 const db=new PGlite();
 try{
  await db.exec([
   "create role anon","create role authenticated",
   "create schema auth","create schema extensions","create schema storage",
   "create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$",
   "create function extensions.digest(bytea,text) returns bytea language sql immutable strict as $$ select sha256($1) $$",
   "create function public.is_approved_owner() returns boolean language sql stable as $$select auth.uid()='11111111-1111-4111-8111-111111111111'::uuid$$",
   "create function public.is_approved_teacher() returns boolean language sql stable as $$select auth.uid() is not null$$",
   "grant usage on schema auth, storage to authenticated",
   "create table storage.objects(bucket_id text, name text, metadata jsonb, primary key(bucket_id,name))",
   "create table public.exam_papers(id uuid primary key default gen_random_uuid(),exam_board text,qualification text,series text,paper_code text,tier text)",
   "create table public.questions(id uuid primary key default gen_random_uuid(),paper_id uuid references public.exam_papers(id),question_number text,topic text,skill text,assessment_objective text,marks integer,metadata jsonb,question_storage_path text,mark_scheme_storage_path text,shadow_paper_id uuid,shadow_of_question_id uuid)",
   "alter table public.exam_papers enable row level security","alter table public.questions enable row level security","alter table storage.objects enable row level security",
  ].join(";")+";");
  for(const name of ["20261204083000_secure_qualification_pilot_publication.sql","20261204083100_qualification_pilot_owner_reviews.sql","20261204083200_qualification_teacher_access.sql","20261206145000_statistics_june_2024_1h_publisher.sql","20261229100000_statistics_batch_owner_reviews.sql","20261229101000_statistics_batch_publisher.sql"])
   await db.exec(migration(name));
  const result=await db.query("select to_regprocedure('public.publish_statistics_reviewed_batch(jsonb,text,jsonb,text)') is not null as installed, has_function_privilege('anon','public.publish_statistics_reviewed_batch(jsonb,text,jsonb,text)','execute') as anon_execute, has_function_privilege('authenticated','public.publish_statistics_reviewed_batch(jsonb,text,jsonb,text)','execute') as owner_role_execute");
  expect(result.rows[0]).toEqual({installed:true,anon_execute:false,owner_role_execute:true});
 }finally{await db.close();}
},60_000);
