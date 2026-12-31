import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import JSZip from "jszip";
import {expect,it} from "vitest";
import {digest,validateQualificationPilot,validateQualificationSeries,type PilotManifest} from "../src/qualificationPilotIntake";
import {pilotPublicationPlan} from "../src/qualificationPilotPublicationPlan";
import {buildPilotReview} from "../src/qualificationPilotReviewState";
import {prepareApprovedPilotPublication} from "../src/prepareApprovedPilotPublication";
import {assertQualificationPublicationEnabled,qualificationPublicationProfile,statisticsReviewFingerprint,validateQualificationForReview} from "../src/qualificationPublicationProfile";

const sha=(b:Buffer|string)=>createHash("sha256").update(b).digest("hex");
const md5=(b:Buffer|string)=>createHash("md5").update(b).digest("hex");
const owner="11111111-1111-4111-8111-111111111111";
const member="22222222-2222-4222-8222-222222222222";
const migration=new URL("../supabase/migrations/",import.meta.url);
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=","base64");
async function fixture(){
 const zip=new JSZip();
 const questions=Array.from({length:10},(_,i)=>{
  const n=i+1;
  const image=(kind:string)=>{
   const path=`statistics/1H/Q${String(n).padStart(2,"0")}/${kind}.png`;zip.file(path,png);
   return {path,width:1,height:1,sha256:sha(png)};
  };
  const count=n<=6?4:3;
  return {number:n,approved:false as const,review_status:"requires-final-visual-review",marks:8,question_asset:image("question"),mark_asset:image("mark"),
   parts:Array.from({length:count},(_,part)=>{const ref=n+String.fromCharCode(97+part),marks=part===0&&count===3?4:2;
    return {source_id:"fixture/"+ref,question_number:ref,marks,topic:"Synthetic topic",skill:"Synthetic skill",calculator:true,grade_performance:{9:75,8:0,7:null},assessment_objectives:["AO1"],assessment_objective_marks:{AO1:marks}};
   })};
 });
 const manifest:PilotManifest={schema_version:1,status:"private-intake-only-not-publishable",papers:[{exam_board:"Edexcel",qualification:"GCSE Statistics",specification_code:"1ST0",series:"June 2024",paper_code:"1H",tier:"Higher",questions}]};
 zip.file("intake-manifest.json",JSON.stringify(manifest));
 return new File([await zip.generateAsync({type:"arraybuffer"})],"synthetic.zip");
}

it("publishes only the audited June 2024 1H content after an explicit owner review",async()=>{
 const path=process.env.MQB_LOCAL_JUNE_2024_ARCHIVE;
 const file=path?new File([await readFile(path)],"june-2024.zip"):await fixture();
 const validated=await validateQualificationSeries(file);
 const {manifest,assets}=validated;
 expect(qualificationPublicationProfile(manifest)).toBe("statistics-2024-1h");
 const other=structuredClone(manifest);other.papers[0].paper_code="2H";
 expect(qualificationPublicationProfile(other)).toBe("batch-review");
 expect(()=>assertQualificationPublicationEnabled("batch-review")).toThrow("review-only");
 other.papers[0].series="June 2025";
 expect(qualificationPublicationProfile(other)).toBe("pilot-2025");
 await expect(validateQualificationPilot(file)).rejects.toThrow("Unsupported intake series");
 if(path){
  expect((await validateQualificationForReview(file)).profile).toBe("statistics-2024-1h");
  const zip=await JSZip.loadAsync(file);
  const fresh=new File([await zip.generateAsync({type:"arraybuffer",compression:"DEFLATE",comment:"Different ZIP bytes, same content"})],"regenerated.zip");
  expect(await digest(new Uint8Array(await fresh.arrayBuffer()))).not.toBe(await digest(new Uint8Array(await file.arrayBuffer())));
  expect((await validateQualificationForReview(fresh)).profile).toBe("statistics-2024-1h");
 }else{
  expect(await statisticsReviewFingerprint(manifest)).toMatch(/^[a-f0-9]{64}$/);
  await expect(validateQualificationForReview(file)).rejects.toThrow("images or mappings differ");
 }
 const db=new PGlite();
 try{
  await db.exec(`
   create role anon; create role authenticated;
   create schema auth; create schema extensions; create schema storage;
   create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   create function extensions.digest(bytea,text) returns bytea language sql immutable strict as $$ select sha256($1) $$;
   create function public.is_approved_owner() returns boolean language sql stable as $$select auth.uid()='${owner}'::uuid$$;
   create function public.is_approved_teacher() returns boolean language sql stable as $$select auth.uid() in ('${owner}'::uuid,'${member}'::uuid)$$;
   grant usage on schema auth, storage to authenticated;
   create table storage.objects(bucket_id text, name text, metadata jsonb, primary key(bucket_id,name));
   create table public.exam_papers(id uuid primary key default gen_random_uuid(),exam_board text,qualification text,series text,paper_code text,tier text);
   create table public.questions(id uuid primary key default gen_random_uuid(),paper_id uuid references public.exam_papers(id),question_number text,topic text,skill text,assessment_objective text,marks integer,metadata jsonb,question_storage_path text,mark_scheme_storage_path text,shadow_paper_id uuid,shadow_of_question_id uuid);
   grant select on public.exam_papers, public.questions, storage.objects to authenticated;
   alter table public.exam_papers enable row level security;
   alter table public.questions enable row level security;
   alter table storage.objects enable row level security;
   insert into public.exam_papers(exam_board,qualification,series,paper_code,tier) values ('Edexcel','GCSE Statistics','June 2025','1H','Higher');
  `);
  for(const name of ["20261204083000_secure_qualification_pilot_publication.sql","20261204083100_qualification_pilot_owner_reviews.sql","20261204083200_qualification_teacher_access.sql"])
   await db.exec(await readFile(new URL(name,migration),"utf8"));
  const previous=await db.query("select pg_get_functiondef('public.publish_qualification_pilot_bundle(jsonb,text)'::regprocedure)");
  const bundle=await digest(new Uint8Array(await file.arrayBuffer()));
  const plan=pilotPublicationPlan(manifest);
  const approvals=Object.fromEntries(plan.flatMap(p=>p.items.map(q=>[p.key+"/Q"+q.number,true])));
  const review=buildPilotReview(plan,approvals,bundle,owner);
  expect(()=>prepareApprovedPilotPublication(manifest,buildPilotReview(plan,{},bundle,owner),bundle,owner)).toThrow("Complete and save");
  const reviewed=prepareApprovedPilotPublication(manifest,review,bundle,owner);
  const raw=JSON.stringify(review);
  const dir=`qualification-pilot-intake/${owner}/${bundle}/`;
  const immutable=dir+`owner-review-${sha(raw)}.json`;
  const latest=dir+"review-progress.json";
  const p=reviewed[0];
  const payload=[{p_board:p.board,p_qualification:p.qualification,p_series:p.series,p_code:p.code,p_tier:p.tier,p_review_path:immutable,p_items:p.items.map(q=>({number:q.number,approved:q.approved,question_path:q.question_path,mark_path:q.mark_path,parts:q.parts}))}];
  const stored=p.items.flatMap(q=>[[q.question_path,assets.get(q.question_asset.path)!],[q.mark_path,assets.get(q.mark_asset.path)!]] as const);
  const evidence=stored.map(([assetPath,b])=>({name:assetPath.split("/").slice(-2).join("/"),md5:md5(Buffer.from(b)),size:b.length}));
  let sql=await readFile(new URL("20261206145000_statistics_june_2024_1h_publisher.sql",migration),"utf8");
  if(!path){
   // CI never contains exam material. In this disposable synthetic run only,
   // substitute its audit evidence; the real archive run uses the migration as-is.
   const hash=await db.query<{sha:string}>("select encode(sha256(convert_to(($1::jsonb)::text,'UTF8')),'hex') sha",[JSON.stringify(review.entries)]);
   sql=sql.replace(/is distinct from '[a-f0-9]{64}' then\r?\n\s+raise exception 'Review differs/, `is distinct from '${hash.rows[0].sha}' then\n    raise exception 'Review differs`)
    .replace(/asset_evidence jsonb := '\[[\s\S]*?\]'::jsonb;/,`asset_evidence jsonb := '${JSON.stringify(evidence)}'::jsonb;`);
  }
  await db.exec(sql);
  expect(await db.query("select pg_get_functiondef('public.publish_qualification_pilot_bundle(jsonb,text)'::regprocedure)")).toEqual(previous);
  const put=(name:string,bytes:Buffer|string)=>db.query("insert into storage.objects values ('exam-materials-private',$1,$2::jsonb) on conflict(bucket_id,name) do update set metadata=excluded.metadata",[name,JSON.stringify({eTag:'"'+md5(bytes)+'"',size:Buffer.byteLength(bytes)})]);
  for(const [name,b] of stored)await put(name,Buffer.from(b));
  await put(immutable,raw);await put(latest,raw);
  const stage=dir+"intake-manifest.json";await put(stage,JSON.stringify(manifest));
  const role=async(user:string|null)=>{await db.exec("reset role");await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user??""]);await db.exec(user?"set role authenticated":"set role anon");};
  const rpc=(args:unknown=payload,reviewRaw=raw)=>db.query("select public.publish_statistics_june_2024_1h($1::jsonb,$2) as ids",[JSON.stringify(args),reviewRaw]);
  await role(null);await expect(rpc()).rejects.toThrow(/permission denied/i);
  await role(member);await expect(rpc()).rejects.toThrow("approved owner");
  expect((await db.query("select name from storage.objects")).rows).toHaveLength(0);
  await role(owner);
  await expect(db.query("select qualification_private.publish_reviewed_qualification_paper('Edexcel','GCSE Statistics','June 2024','1H','Higher','x','[]'::jsonb)")).rejects.toThrow(/permission denied/i);
  await expect(db.query("select public.publish_qualification_pilot_bundle($1::jsonb,$2)",[JSON.stringify(payload),raw])).rejects.toThrow("four pilot papers");
  const wrong=structuredClone(payload);wrong[0].p_code="2H";
  await expect(rpc(wrong)).rejects.toThrow("Only June 2024");
  await expect(rpc(payload,raw+" ")).rejects.toThrow("immutable review path");
  const altered=structuredClone(payload);altered[0].p_items[0].parts[0].skill="Modified fixture";
  await expect(rpc(altered)).rejects.toThrow("differs from owner review");
  const unapproved=structuredClone(payload);unapproved[0].p_items[0].approved=false;
  await expect(rpc(unapproved)).rejects.toThrow("differs from owner review");
  const badPath=structuredClone(payload);badPath[0].p_items[0].question_path+=".png";
  await expect(rpc(badPath)).rejects.toThrow("image path differs");
  await db.exec("reset role");await put(latest,raw+" ");await role(owner);
  await expect(rpc()).rejects.toThrow("has changed");
  await db.exec("reset role");await put(latest,raw);
  const changedReview=structuredClone(review);changedReview.entries[0].parts[0].skill="Modified in both places";
  const forgedRaw=JSON.stringify(changedReview),forgedPath=dir+`owner-review-${sha(forgedRaw)}.json`;
  await put(forgedPath,forgedRaw);await put(latest,forgedRaw);
  const matchingAltered=structuredClone(payload);
  matchingAltered[0].p_review_path=forgedPath;
  matchingAltered[0].p_items[0].parts=changedReview.entries[0].parts;
  await role(owner);await expect(rpc(matchingAltered,forgedRaw)).rejects.toThrow("audited June 2024 content");
  await db.exec("reset role");await put(latest,raw);
  const [name,bytes]=stored.at(-1)!;await put(name,"different bytes");await role(owner);
  await expect(rpc()).rejects.toThrow("Missing or changed audited image");
  await db.exec("reset role");
  expect((await db.query("select count(*)::int as n from public.questions")).rows).toEqual([{n:0}]);
  await put(name,Buffer.from(bytes));await role(owner);
  const receipt=await rpc();
  expect((receipt.rows[0] as {ids:string[]}).ids).toHaveLength(1);
  await expect(rpc()).rejects.toThrow("already published");
  await role(member);
  expect((await db.query("select count(*)::int as parts, sum(marks)::int as marks from public.questions")).rows).toEqual([{parts:36,marks:80}]);
  expect((await db.query("select name from storage.objects")).rows).toHaveLength(20);
  expect((await db.query("select name from storage.objects where name=$1",[stage])).rows).toHaveLength(0);
  expect((await db.query("select series from public.exam_papers order by series")).rows).toEqual([{series:"June 2024"},{series:"June 2025"}]);
  if(path){
   expect((await db.query("select skill,metadata->>'original_skill' as source_skill from public.questions where question_number='5e'")).rows[0]).toMatchObject({skill:"Advantages of face-to-face interviews",source_skill:expect.stringContaining("simple random sample")});
  }
 }finally{await db.close();}
},25000);
