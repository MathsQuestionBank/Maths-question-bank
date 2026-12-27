import {PGlite} from "@electric-sql/pglite";
import {expect,it} from "vitest";
import sql from "../supabase/migrations/20261227190000_department_saved_snapshots.sql?raw";

const alice="11111111-1111-4111-8111-111111111111",ben="22222222-2222-4222-8222-222222222222",owner="33333333-3333-4333-8333-333333333333",pending="44444444-4444-4444-8444-444444444444";
const source="55555555-5555-4555-8555-555555555555",q1="66666666-6666-4666-8666-666666666666",q2="77777777-7777-4777-8777-777777777777",folder="88888888-8888-4888-8888-888888888888",ks3="99999999-9999-4999-8999-999999999999";
it("publishes only explicitly confirmed own revision and whitelisted snapshot content; approved teachers can read but not edit it",async()=>{
 const db=new PGlite();
 try{
 await db.exec(`
 create role authenticated;create role anon;create schema auth;grant usage on schema auth to authenticated,anon;
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table public.approved(id uuid primary key);insert into public.approved values ('${alice}'),('${ben}'),('${owner}');
 create function public.can_use_question_bank() returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.approved where id=auth.uid())$$;
 create function public.is_approved_owner() returns boolean language sql stable as $$select auth.uid()='${owner}'$$;
 create table public.department_resource_folders(id uuid primary key);insert into public.department_resource_folders values ('${folder}');
 create table public.assessments(id uuid primary key,created_by uuid,title text,revision bigint,configuration jsonb);
 create table public.assessment_questions(assessment_id uuid,question_id uuid,position int);
 create table public.questions(id uuid primary key,visible boolean);
 create table public.ks3_saved_worksheets(id uuid primary key,created_by uuid,title text,updated_at timestamptz,question_ids text[],year_group smallint,include_scaffolds boolean);
 alter table public.assessments enable row level security;
 alter table public.questions enable row level security;
 alter table public.ks3_saved_worksheets enable row level security;
 create policy own_assessment on public.assessments for all to authenticated using(created_by=auth.uid());
 create policy owned_ks3 on public.ks3_saved_worksheets for all to authenticated using(created_by=auth.uid());
 create policy visible_questions on public.questions for select to authenticated using(visible);
 grant select,update on public.assessments,public.ks3_saved_worksheets to authenticated;
 grant select on public.questions,public.assessment_questions to authenticated;
 insert into public.assessments values ('${source}','${alice}','Revision',4,'{"minutes":45,"folder":"PRIVATE","originBrowserId":"SECRET","targetedShadow":{"originalTitle":"Pupil"},"numberingMasks":{"a":{"reviewedFor":"https://secret"}},"renumberStudentQuestions":true}');
 insert into public.assessment_questions values ('${source}','${q1}',2),('${source}','${q2}',1);
 insert into public.questions values ('${q1}',true),('${q2}',true);
 insert into public.ks3_saved_worksheets values ('${ks3}','${alice}','KS3','2026-12-27T12:00:00Z',array['ks3-phase-8-a'],8,true);
 `);await db.exec(sql);
 const as=(who:string,role="authenticated")=>db.exec(`reset role; select set_config('request.jwt.claim.sub','${who}',false);set role ${role};`);
 const share=(id=source,version="4",kind="ks4",confirmed=true)=>db.query("insert into public.department_saved_snapshots(kind,folder_id,source_id,source_version,confirmed) values($1,$2,$3,$4,$5) returning id",[kind,folder,id,version,confirmed]);
 await as(alice);
 await expect(share(source,"3")).rejects.toThrow(/changed/);
 await expect(share(source,"4","ks4",false)).rejects.toThrow(/Confirm/);
 const shared=(await share()).rows[0] as {id:string};
 await share(ks3,"2026-12-27T12:00:00Z","ks3");
 const result=await db.query("select title,question_ids,configuration,source_id,source_version,confirmed from public.department_saved_snapshots where id=$1",[shared.id]);
 expect(result.rows[0]).toMatchObject({title:"Revision",question_ids:[q2,q1],source_id:null,source_version:null,confirmed:null,configuration:{minutes:45,renumberStudentQuestions:true}});
 expect(JSON.stringify(result.rows)).not.toMatch(/PRIVATE|SECRET|Pupil|https:\/\/secret/);
 await db.exec("update public.assessments set title='Changed',revision=5");
 await as(ben);
 expect((await db.query("select title from public.department_saved_snapshots order by title")).rows).toEqual([{title:"KS3"},{title:"Revision"}]);
 await expect(share(source,"5")).rejects.toThrow();
 await expect(db.exec("update public.department_saved_snapshots set title='tamper'")).rejects.toThrow(/permission denied/);
 expect((await db.query("delete from public.department_saved_snapshots returning id")).rows).toEqual([]);
 expect((await db.query("update public.department_saved_snapshots set folder_id=null returning id")).rows).toEqual([]);
 await as(pending);expect((await db.query("select id from public.department_saved_snapshots")).rows).toEqual([]);await expect(share()).rejects.toThrow();
 await as("","anon");await expect(db.query("select id from public.department_saved_snapshots")).rejects.toThrow();
 await db.exec("reset role;update public.questions set visible=false");
 await as(alice);await expect(share(source,"5")).rejects.toThrow(/accessible/);
 await as(owner);expect((await db.query("update public.department_saved_snapshots set folder_id=null returning id")).rows).toHaveLength(2);
 expect((await db.query("delete from public.department_saved_snapshots returning id")).rows).toHaveLength(2);
 }finally{await db.close()}
},20000);
