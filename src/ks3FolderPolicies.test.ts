import {PGlite} from "@electric-sql/pglite";
import {expect,it} from "vitest";
import worksheets from "../supabase/ks3_saved_worksheets.sql?raw";
import migration from "../supabase/migrations/20261208090000_private_ks3_worksheet_folders.sql?raw";

const a="11111111-1111-4111-8111-111111111111",b="22222222-2222-4222-8222-222222222222",
 owner="33333333-3333-4333-8333-333333333333",pending="44444444-4444-4444-8444-444444444444";

it("keeps folders and their worksheets private, including when a folder is removed",async()=>{
 const db=new PGlite();
 try{
  await db.exec(`
   create role anon; create role authenticated;
   create schema auth; grant usage on schema auth to anon,authenticated;
   create table auth.users(id uuid primary key);
   insert into auth.users values ('${a}'),('${b}'),('${owner}'),('${pending}');
   create function auth.uid() returns uuid language sql stable as
    $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   create function public.can_use_question_bank() returns boolean language sql stable as
    $$select auth.uid() in ('${a}','${b}','${owner}')$$;
  `);
  await db.exec(worksheets);
  await db.exec(`insert into public.ks3_saved_worksheets(created_by,title,question_ids) values ('${a}','Previously saved',array['Q1']);`);
  await db.exec(migration);
  const as=(who:string,role="authenticated")=>db.exec(`reset role;select set_config('request.jwt.claim.sub','${who}',false);set role ${role};`);
  const folders=()=>db.query<{id:string;name:string}>("select id,name from public.ks3_worksheet_folders");
  const rows=()=>db.query<{title:string;folder_id:string|null}>("select title,folder_id from public.ks3_saved_worksheets");
  const add=(name:string)=>db.exec(`insert into public.ks3_worksheet_folders (name) values ('${name}')`);
  await as(a);
  expect((await rows()).rows).toEqual([{title:"Previously saved",folder_id:null}]);
  await add("Year 8");
  await expect(add("year 8")).rejects.toThrow();
  await expect(add("Department Resources")).rejects.toThrow();
  const folder=(await folders()).rows[0].id;
  await db.exec(`update public.ks3_saved_worksheets set folder_id='${folder}'`);
  expect((await rows()).rows[0].folder_id).toBe(folder);
  await as(b);
  expect((await rows()).rows).toEqual([]);
  expect((await folders()).rows).toEqual([]);
  expect((await db.query(`update public.ks3_worksheet_folders set name='Not yours' where id='${folder}' returning id`)).rows).toEqual([]);
  await add("Year 8");
  await expect(db.exec(`insert into public.ks3_saved_worksheets(created_by,title,question_ids,folder_id) values ('${b}','Unrelated',array['Q1'],'${folder}')`)).rejects.toThrow(/foreign key/);
  await expect(db.exec(`insert into public.ks3_worksheet_folders (name,owner_id) values ('Not yours','${a}')`)).rejects.toThrow();
  await as(owner);
  expect((await folders()).rows).toEqual([]);
  await add("Owner's test".replace("'","''"));
  await as(pending);
  expect((await folders()).rows).toEqual([]);
  await expect(add("Pending")).rejects.toThrow();
  await as("","anon");
  await expect(folders()).rejects.toThrow();
  await as(a);
  await db.exec(`update public.ks3_worksheet_folders set name='Revision' where id='${folder}'`);
  expect((await rows()).rows[0].folder_id).toBe(folder);
  await db.exec(`delete from public.ks3_worksheet_folders where id='${folder}'`);
  expect((await rows()).rows).toEqual([{title:"Previously saved",folder_id:null}]);
  await as(b);
  expect((await folders()).rows).toHaveLength(1);
 }finally{await db.close()}
},20000);
