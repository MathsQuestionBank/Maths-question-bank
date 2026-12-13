import {PGlite} from "@electric-sql/pglite";
import {expect,it} from "vitest";
import migration from "../supabase/migrations/20261208123000_teacher_email_preapprovals.sql?raw";

const owner="11111111-1111-4111-8111-111111111111";
const a="22222222-2222-4222-8222-222222222222",b="33333333-3333-4333-8333-333333333333";
const c="44444444-4444-4444-8444-444444444444",d="55555555-5555-4555-8555-555555555555";
it("only an owner can grant access, and only a matching verified teacher can use it once",async()=>{
 const db=new PGlite();
 try{
  await db.exec(`
   create role anon; create role authenticated;
   create schema auth; grant usage on schema auth to authenticated,anon;
   create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,email_change text);
   create table public.profiles(user_id uuid primary key,email text,role text,approved boolean);
   create function auth.uid() returns uuid language sql stable as
    $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   create function public.is_approved_owner() returns boolean language sql stable as $$select auth.uid()='${owner}'$$;
   insert into auth.users(id,email,email_confirmed_at) values ('${owner}','owner@example.test',now()),('${d}','existing@example.test',now());
   insert into profiles values ('${d}','existing@example.test','member',false);
  `);
  await db.exec(migration);
  const as=(id:string,role="authenticated")=>db.exec(`reset role; select set_config('request.jwt.claim.sub','${id}',false); set role ${role}`);
  const claim=async()=> (await db.query<{claim:boolean}>("select public.claim_teacher_preapproval() as claim")).rows[0].claim;
  const grant=(input:string[])=>db.query<{n:number}>("select public.preapprove_teacher_emails($1::text[]) as n",[input]);
  const list=()=>db.query("select email from public.teacher_email_preapprovals order by email");
  await as("", "anon");
  await expect(list()).rejects.toThrow();
  await expect(claim()).rejects.toThrow();
  await as(d);
  await expect(grant(["new@example.test"])).rejects.toThrow(/Owner permission/);
  expect((await list()).rows).toEqual([]);
  expect(await claim()).toBe(false);
  await as(owner);
  await expect(grant(["bad","new@example.test"])).rejects.toThrow(/invalid/);
  await expect(grant(["existing@example.test"])).rejects.toThrow(/already registered/);
  expect((await list()).rows).toEqual([]);
  const addresses=[" School@Example.test ","cancel@example.test","expires@example.test","change@example.test"];
  expect((await grant(addresses)).rows[0].n).toBe(4);
  expect((await grant(["school@example.test"])).rows[0].n).toBe(0);
  await db.exec("delete from public.teacher_email_preapprovals where email='cancel@example.test'");
  await db.exec(`reset role;
   insert into auth.users(id,email,email_confirmed_at,email_change) values
    ('${a}','school@example.test',null,null),('${b}','cancel@example.test',now(),''),('${c}','change@example.test',now(),'other@example.test');
   insert into profiles values ('${a}','school@example.test','member',false),('${b}','cancel@example.test','member',false),('${c}','change@example.test','member',false);
   update public.teacher_email_preapprovals set expires_at=now()-interval '1 day' where email='expires@example.test';
  `);
  await db.exec(`update auth.users set email='expires@example.test' where id='${d}';
   update profiles set email='expires@example.test' where user_id='${d}';`);
  await as(d);expect(await claim()).toBe(false);
  await as(b);expect(await claim()).toBe(false);
  await as(c);expect(await claim()).toBe(false);
  await as(a);
  expect(await claim()).toBe(false);
  expect((await list()).rows).toEqual([]); // member cannot enumerate allowed addresses
  await db.exec(`reset role; update auth.users set email_confirmed_at=now() where id='${a}'`);
  await as(a);expect(await claim()).toBe(true);
  await db.exec(`reset role; update profiles set approved=false where user_id='${a}'`);
  await as(a);expect(await claim()).toBe(false); // consumed approval can't revive a leaver
  await as(owner);expect((await list()).rows).toEqual([{email:"change@example.test"},{email:"expires@example.test"}]);
 }finally{await db.close()}
},20000);
