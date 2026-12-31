import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {expect,it} from "vitest";
import {validateQualificationSeries} from "../src/qualificationPilotIntake";
import {buildStatisticsBatchReview,planStatisticsBatch,statisticsBatchIdentity,STATISTICS_BATCH_SOURCES} from "../src/statisticsBatchReview";
import {statisticsBatchAssets} from "../src/statisticsBatchClient";

const paths=process.env.MAPPED_STATISTICS_ARCHIVES?.split(";").filter(Boolean);
const real=paths?.length===6?it:it.skip;
const owner="11111111-1111-4111-8111-111111111111",member="22222222-2222-4222-8222-222222222222";
const hash=(name:"md5"|"sha256",value:Buffer|string)=>createHash(name).update(value).digest("hex");
const migration=(name:string)=>readFileSync(new URL("../supabase/migrations/"+name,import.meta.url),"utf8");

real("publishes the exact owner batch atomically and rejects tampering and duplicates",async()=>{
 const sources=[],imageBytes=new Map<string,Buffer>();
 for(let index=0;index<paths!.length;index++){
  const checked=await validateQualificationSeries(new File([readFileSync(paths![index])],"staged.zip"));
  const bundle=STATISTICS_BATCH_SOURCES[index].bundle;
  sources.push({bundle,raw:JSON.stringify(checked.manifest),manifest:checked.manifest});
  for(const [path,value] of checked.assets)imageBytes.set("qualification-pilot-intake/"+owner+"/"+bundle+"/"+path,Buffer.from(value));
 }
 const batch=await planStatisticsBatch(sources),identity=await statisticsBatchIdentity(batch);
 const approvals=Object.fromEntries(batch.approval.cleanKeys.map(key=>[key,true]));
 const raw=JSON.stringify(buildStatisticsBatchReview(batch,owner,approvals));
 const directory="qualification-batch-reviews/"+owner+"/"+identity+"/";
 const reviewPath=directory+"owner-review-"+hash("sha256",raw)+".json";
 const assets=statisticsBatchAssets(batch,owner);
 const sourcesBySeries=new Map<string,string>(STATISTICS_BATCH_SOURCES.map(source=>[source.series,source.bundle]));
 const papers=batch.plans.map(paper=>{
  const prefix="published-qualifications/gcse-statistics/edexcel/"+paper.series.toLowerCase().replace(/\s+/g,"-")+"/"+paper.code.toLowerCase()+"/"+owner+"/";
  return {p_board:paper.board,p_qualification:paper.qualification,p_series:paper.series,p_code:paper.code,p_tier:paper.tier,
   p_bundle:sourcesBySeries.get(paper.series),p_review_path:reviewPath,
   p_items:paper.items.map(question=>{
    const folder=prefix+"Q"+String(question.number).padStart(2,"0")+"/";
    return {number:question.number,approved:true,question_path:folder+"question-"+question.question_asset.sha256+".png",
     mark_path:folder+"mark-"+question.mark_asset.sha256+".png",parts:question.parts};
   })};
 });
 const manifests=sources.map(source=>({bundle_sha256:source.bundle,raw:source.raw}));
 const db=new PGlite();
 try{
  await db.exec([
   "create role anon","create role authenticated","create schema auth","create schema extensions","create schema storage",
   "create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$",
   "create function extensions.digest(bytea,text) returns bytea language sql immutable strict as $$ select sha256($1) $$",
   "create function public.is_approved_owner() returns boolean language sql stable as $$select auth.uid()='"+owner+"'::uuid$$",
   "create function public.is_approved_teacher() returns boolean language sql stable as $$select auth.uid() in ('"+owner+"'::uuid,'"+member+"'::uuid)$$",
   "grant usage on schema auth, storage to authenticated",
   "create table storage.objects(bucket_id text, name text, metadata jsonb, primary key(bucket_id,name))",
   "create table public.exam_papers(id uuid primary key default gen_random_uuid(),exam_board text,qualification text,series text,paper_code text,tier text)",
   "create table public.questions(id uuid primary key default gen_random_uuid(),paper_id uuid references public.exam_papers(id),question_number text,topic text,skill text,assessment_objective text,marks integer,metadata jsonb,question_storage_path text,mark_scheme_storage_path text,shadow_paper_id uuid,shadow_of_question_id uuid)",
   "grant select on public.exam_papers, public.questions, storage.objects to authenticated",
   "alter table public.exam_papers enable row level security","alter table public.questions enable row level security","alter table storage.objects enable row level security",
  ].join(";")+";");
  for(const name of ["20261204083000_secure_qualification_pilot_publication.sql","20261204083100_qualification_pilot_owner_reviews.sql","20261204083200_qualification_teacher_access.sql","20261206145000_statistics_june_2024_1h_publisher.sql","20261229100000_statistics_batch_owner_reviews.sql","20261229101000_statistics_batch_publisher.sql"])
   await db.exec(migration(name));
  const put=(path:string,value:Buffer|string)=>db.query("insert into storage.objects values ('exam-materials-private',$1,$2::jsonb) on conflict(bucket_id,name) do update set metadata=excluded.metadata",[path,JSON.stringify({eTag:'"'+hash("md5",value)+'"',size:Buffer.byteLength(value)})]);
  for(const source of sources)await put("qualification-pilot-intake/"+owner+"/"+source.bundle+"/intake-manifest.json",source.raw);
  for(const asset of assets){const value=imageBytes.get(asset.source);if(!value)throw Error("Missing staged fixture image");await put(asset.source,value);await put(asset.destination,value);}
  await put(reviewPath,raw);await put(directory+"review-progress.json",raw);
  const role=async(user:string|null)=>{await db.exec("reset role");await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user??""]);await db.exec(user?"set role authenticated":"set role anon");};
  const rpc=(payload:unknown=papers,reviewRaw=raw,manifestData:unknown=manifests)=>db.query("select public.publish_statistics_reviewed_batch($1::jsonb,$2,$3::jsonb,$4) ids",[JSON.stringify(payload),reviewRaw,JSON.stringify(manifestData),reviewPath]);
  await role(null);await expect(rpc()).rejects.toThrow(/permission denied/i);
  await role(member);await expect(rpc()).rejects.toThrow("approved owner");
  await role(owner);
  await expect(rpc(papers,raw+" ")).rejects.toThrow("immutable path");
  const changed=structuredClone(papers);changed[0].p_items[0].parts[0].skill="Tampered";
  await expect(rpc(changed)).rejects.toThrow("owner review");
  const unapproved=structuredClone(papers);unapproved[0].p_items[0].approved=false;
  await expect(rpc(unapproved)).rejects.toThrow("owner review");
  const wrongManifest=structuredClone(manifests);wrongManifest[0].raw+=" ";
  await expect(rpc(papers,raw,wrongManifest)).rejects.toThrow("audited Statistics source");
  await db.exec("reset role");await put(directory+"review-progress.json",raw+" ");
  await role(owner);await expect(rpc()).rejects.toThrow("review is missing or has changed");
  await db.exec("reset role");await put(directory+"review-progress.json",raw);
  const missing=assets.at(-1)!;
  await db.query("delete from storage.objects where bucket_id='exam-materials-private' and name=$1",[missing.destination]);
  await role(owner);await expect(rpc()).rejects.toThrow("Archived private image missing or changed");
  expect((await db.query("select count(*)::int n from public.questions")).rows[0]).toEqual({n:0});
  await db.exec("reset role");await put(missing.destination,imageBytes.get(missing.source)!);
  await db.exec("reset role");
  await db.query("insert into public.exam_papers(exam_board,qualification,series,paper_code,tier) values('Edexcel','GCSE Statistics','June 2026','2H','Higher')");
  await role(owner);await expect(rpc()).rejects.toThrow("already published");
  expect((await db.query("select count(*)::int n from public.questions")).rows[0]).toEqual({n:0});
  await db.exec("reset role");await db.query("delete from public.exam_papers where series='June 2026' and paper_code='2H'");
  await role(owner);
  const published=await rpc();
  expect((published.rows[0] as {ids:string[]}).ids).toHaveLength(11);
  expect((await db.query("select count(*)::int n from public.exam_papers")).rows[0]).toEqual({n:11});
  expect((await db.query("select count(*)::int parts,sum(marks)::int marks,count(distinct metadata->>'whole_key')::int groups,count(distinct question_storage_path)::int questions,count(distinct mark_scheme_storage_path)::int schemes from public.questions")).rows[0]).toEqual({parts:429,marks:880,groups:130,questions:130,schemes:130});
  await expect(rpc()).rejects.toThrow("already published");
  expect((await db.query("select count(*)::int n from public.questions")).rows[0]).toEqual({n:429});
 }finally{await db.close();}
},120_000);
