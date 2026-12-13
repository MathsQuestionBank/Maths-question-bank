import sql from "../supabase/migrations/20261208064414_department_teacher_hub.sql?raw";
import folderSql from "../supabase/migrations/20261208174513_department_resource_folders.sql?raw";
import moveSql from "../supabase/migrations/20261209092436_move_department_resources.sql?raw";
import {PGlite} from "@electric-sql/pglite";
import {expect,it} from "vitest";
import {resourceDownloadName,validateResourceFile} from "./departmentResources";

const a="11111111-1111-4111-8111-111111111111",b="22222222-2222-4222-8222-222222222222",
 owner="33333333-3333-4333-8333-333333333333",pending="44444444-4444-4444-8444-444444444444",
 id="55555555-5555-4555-8555-555555555555",path=a+"/"+id+".pdf";
it("accepts supported teacher file formats and creates safe download names",()=>{
 expect(validateResourceFile({name:"Assessment.PDF",type:"application/pdf",size:10})).toEqual({extension:"pdf",contentType:"application/pdf"});
 expect(()=>validateResourceFile({name:"Macro.docm",type:"",size:10})).toThrow();
 expect(()=>validateResourceFile({name:"Wrong.pdf",type:"text/html",size:10})).toThrow();
 expect(()=>validateResourceFile({name:"Huge.pdf",type:"application/pdf",size:21*1024*1024})).toThrow();
 expect(resourceDownloadName({title:' Paper / "1" ',extension:"pdf"})).toBe("Paper - -1-.pdf");
});

it("keeps files department-only and lists only staff-visible published paper entries",async()=>{
 const db=new PGlite();
 try{
  await db.exec(`
   create role anon; create role authenticated;
   create schema auth; create schema storage;
   grant usage on schema auth,storage to authenticated,anon;
   create function auth.uid() returns uuid language sql stable as
    $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   create table public.approved_fixture (id uuid primary key);
   insert into public.approved_fixture values ('${a}'),('${b}'),('${owner}');
   create function public.can_use_question_bank() returns boolean language sql stable security definer set search_path='' as
    $$select exists(select 1 from public.approved_fixture where id=auth.uid())$$;
   create function public.is_approved_owner() returns boolean language sql stable as $$select auth.uid()='${owner}'$$;
   create function public.eligible_edexcel_series(text) returns boolean language sql stable as $$select $1='June 2025'$$;
   create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
   create table storage.objects(bucket_id text,name text,metadata jsonb,primary key(bucket_id,name));
   alter table storage.objects enable row level security;
   grant select,insert,delete on storage.objects to authenticated,anon;
   create table public.exam_papers(id int primary key,qualification text,exam_board text,series text,paper_code text,tier text);
   create table public.questions(paper_id int,shadow_paper_id int,shadow_of_question_id int,shadow_publication_state text,
    question_storage_path text,mark_scheme_storage_path text,metadata jsonb,created_at timestamptz default now(),visible boolean default true);
   alter table public.questions enable row level security;
   create policy fixture_visible on public.questions for select to authenticated using (visible);
   grant select on public.exam_papers,public.questions to authenticated;
   insert into public.exam_papers values
   (1,'GCSE Mathematics','Edexcel','June 2025','1H','Higher'),
   (2,'GCSE Mathematics','Edexcel','June 2017','1H','Higher'),
   (3,'GCSE Statistics','Edexcel','June 2024','1H','Higher'),
   (4,'Level 2 Further Mathematics','AQA','June 2024','1','Untiered'),
   (5,'GCSE Mathematics','Edexcel','June 2025','2H','Higher');
   insert into public.questions(paper_id,question_storage_path,mark_scheme_storage_path,metadata,visible) values
   (1,'q','m','{}',true),(1,'q2','m2','{}',true),(2,'q','m','{}',true),
   (3,'drafts/q','drafts/m','{}',true),
   (4,'published-qualifications/q','published-qualifications/m','{"mapping_review_status":"teacher_approved","image_status":"reviewed"}',true),
   (5,'q','m','{}',false);
   insert into public.questions(paper_id,question_storage_path,mark_scheme_storage_path,shadow_paper_id) values (5,'q','m',12);
  `);
  await db.exec(sql);
  const as=async(who:string,role="authenticated")=>db.exec(`reset role; select set_config('request.jwt.claim.sub','${who}',false); set role ${role};`);
  const list=async()=> (await db.query("select title from public.department_resources")).rows;
  const files=async()=> (await db.query("select name from storage.objects")).rows;
  const inventory=async()=> (await db.query("select qualification from public.teacher_paper_inventory() order by qualification")).rows;
  const publish=`insert into public.department_resources (id,title,category,stage,extension) values ('${id}','Early Higher 1H','Predicted paper','GCSE Maths','pdf')`;
  const upload=`insert into storage.objects values ('department-resources','${path}','{"mimetype":"application/pdf"}')`;
 const folders=async()=> (await db.query<{id:string;name:string;parent_id:string|null}>("select id,name,parent_id from public.department_resource_folders order by name")).rows;
 const folderName="Revision resources";
 const createFolder=`insert into public.department_resource_folders (name) values ('${folderName}')`;
 // Existing root resource predates the migration and must not move.
 await as(a);
 await db.exec(upload);await db.exec(publish);
 await db.exec("reset role");await db.exec(folderSql);await db.exec(moveSql);
 await as(a);
 expect((await db.query("select folder_id from public.department_resources")).rows).toEqual([{folder_id:null}]);
 await expect(db.exec(createFolder)).rejects.toThrow();
 await as(owner);
 await db.exec(createFolder);
 await expect(db.exec("insert into public.department_resource_folders (name) values ('REVISION RESOURCES')")).rejects.toThrow();
 const seeded=await folders();
 expect(seeded.filter(row=>row.parent_id===null).map(row=>row.name)).toEqual(["Predicted 2027 rough guesses",folderName,"Year 10","Year 11","Year 7","Year 8","Year 9"]);
 const year7=seeded.find(row=>row.name==="Year 7")!.id,year8=seeded.find(row=>row.name==="Year 8")!.id;
 const addChild=(name:string,parent:string)=>db.exec(`insert into public.department_resource_folders (name,parent_id) values ('${name}','${parent}')`);
 await addChild("Revision",year7);
 await addChild("Revision",year8);
 await expect(addChild("REVISION",year7)).rejects.toThrow();
 const folderId=(await folders()).find(row=>row.name==="Revision"&&row.parent_id===year7)!.id;
 await expect(addChild("Too deep",folderId)).rejects.toThrow(/foreign key/);
 await expect(addChild("Unknown parent",pending)).rejects.toThrow(/foreign key/);
 const approvedFolders=await folders();
 await expect(db.exec("delete from public.department_resource_folders")).rejects.toThrow();
 await expect(db.exec("update public.department_resource_folders set name='Other name'")).rejects.toThrow();
 await db.exec("delete from public.department_resources");
 await db.exec("delete from storage.objects");
 const publishInFolder=`insert into public.department_resources (id,title,category,stage,extension,folder_id) values ('${id}','Early Higher 1H','Predicted paper','GCSE Maths','pdf','${folderId}')`;

  await as(pending);
  await expect(db.exec(upload)).rejects.toThrow();
  expect(await list()).toEqual([]);
  expect(await inventory()).toEqual([]);
  await as(a);
  await expect(db.exec(publish)).rejects.toThrow(/matching department file/);
  await db.exec(upload);
  await as(b);
  expect(await files()).toEqual([]);
  await expect(db.exec(upload)).rejects.toThrow();
  await as(a);
  await db.exec(publish);
  await as(b);
  expect(await list()).toEqual([{title:"Early Higher 1H"}]);
  expect(await files()).toEqual([{name:path}]);
  const move=(dest:string|null)=>db.query("update public.department_resources set folder_id=$1 where id=$2 returning folder_id", [dest,id]);
  expect((await move(folderId)).rows).toEqual([]); // A colleague may preview, not move.
  await as(a);
  await expect(move(pending)).rejects.toThrow(/foreign key/);
  await expect(db.exec("update public.department_resources set title='Changed'")).rejects.toThrow(/permission denied/);
  await expect(db.exec(`update public.department_resources set owner_id='${b}'`)).rejects.toThrow(/permission denied/);
  expect((await move(folderId)).rows).toEqual([{folder_id:folderId}]);
  await as(pending);expect((await move(null)).rows).toEqual([]);
  await as("","anon");await expect(move(null)).rejects.toThrow(/permission denied/);
  await as(owner);expect((await move(null)).rows).toEqual([{folder_id:null}]);
  await as(b);
  expect(await files()).toEqual([{name:path}]); // The file and staff audience did not change.
  expect((await db.query("delete from public.department_resources returning id")).rows).toEqual([]);
  expect((await db.query("delete from storage.objects returning name")).rows).toEqual([]);
  expect(await inventory()).toEqual([{qualification:"GCSE Mathematics"},{qualification:"Level 2 Further Mathematics"}]);
  await as("", "anon");
  await expect(list()).rejects.toThrow();
  expect(await files()).toEqual([]);
  await expect(inventory()).rejects.toThrow();
  await db.exec(`reset role; delete from public.approved_fixture where id='${a}'`);
  await as(a);
  expect(await list()).toEqual([]);
  expect(await files()).toEqual([]);
  await as(owner);
  await db.exec("delete from public.department_resources");
  expect(await files()).toEqual([{name:path}]); // Owner can finish storage cleanup.
  await as(b);
  expect(await files()).toEqual([]);
  await as(owner);
  await db.exec("delete from storage.objects");
  expect(await files()).toEqual([]);
 }finally{await db.close();}
},20000);
