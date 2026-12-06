import {test,expect} from "@playwright/test";
import {existsSync,readFileSync} from "node:fs";
import {resolve} from "node:path";

// The private batch is gitignored. CI without the owner's local source files skips this fixture.
const root=resolve("staging/edexcel-2025-2026");
test.skip(["november-2025","june-2026"].some(slug=>
 !existsSync(resolve(root,slug,"batch-manifest.json"))||!existsSync(resolve(root,slug,"crop-proposals.json"))),
 "Owner's private staging is unavailable");
const uid="11111111-1111-4111-8111-111111111111";
const user={id:uid,aud:"authenticated",role:"authenticated",email:"owner@example.test",app_metadata:{provider:"email",providers:["email"]},user_metadata:{},created_at:"2026-01-01T00:00:00Z"};
const token=()=>{const b=(o:object)=>Buffer.from(JSON.stringify(o)).toString("base64url");return `${b({alg:"HS256",typ:"JWT"})}.${b({exp:4102444800,sub:uid,role:"authenticated",aud:"authenticated"})}.signature`};
const rows:any[]=[],images=new Map<string,Buffer>();
if(existsSync(root))for(const slug of ["november-2025","june-2026"]){
 const batch=JSON.parse(readFileSync(resolve(root,slug,"batch-manifest.json"),"utf8"));
 const crops=JSON.parse(readFileSync(resolve(root,slug,"crop-proposals.json"),"utf8"));
 for(const paper of ["1F","2F","3F","1H","2H","3H"]){
  const asset=crops.papers[paper].assets[0],tier=batch.papers[paper].tier;
  const id=`EDX-${paper.endsWith("F")?"F":"H"}-${slug.replace("-","").toUpperCase()}-${paper}-Q${String(asset.number).padStart(2,"0")}`;
  const base=`fixture-only/${slug}/${paper}/Q${String(asset.number).padStart(2,"0")}`;
  const questionPath=base+"-question.png",markPath=base+"-mark.png";
  images.set(questionPath,readFileSync(resolve(root,slug,paper,"crop-proposals",asset.question.path)));
  images.set(markPath,readFileSync(resolve(root,slug,paper,"crop-proposals",asset.mark_scheme.path)));
  rows.push({id,paper_id:`fixture-${slug}-${paper}`,question_number:String(asset.number),topic:"Number",skill:"Number operations",marks:asset.grid_marks,assessment_objective:"AO1",question_storage_path:questionPath,mark_scheme_storage_path:markPath,
   exam_papers:{qualification:"GCSE Mathematics",exam_board:"Edexcel",series:batch.series,paper_code:paper,tier},
   metadata:{id,tier,series:batch.series,calculator:batch.papers[paper].calculator,grade:tier==="Higher"?7:3,crop_review:{question:"approved",mark:"approved"}}});
 }
}

test("all 12 staged paper identities render their real local question and marking crops in the bank",async({page})=>{
 await page.addInitScript(({user,token})=>localStorage.setItem("sb-ljisttslifnyrbuybfud-auth-token",JSON.stringify({user,access_token:token,refresh_token:"fixture",expires_at:4102444800,expires_in:999999999,token_type:"bearer"})),{user,token:token()});
 await page.route("https://ljisttslifnyrbuybfud.supabase.co/**",route=>{
  const path=new URL(route.request().url()).pathname;
  const reply=(data:unknown)=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(data)});
  if(path==="/auth/v1/user")return reply(user);
  if(path.startsWith("/rest/v1/profiles"))return reply([{role:"owner",approved:true}]);
  if(path.startsWith("/rest/v1/questions"))return reply(rows);
  if(path.includes("/storage/v1/object/sign/")){const {paths}=route.request().postDataJSON();return reply(paths.map((path:string)=>({path,signedURL:`/edexcel-staged-image?path=${encodeURIComponent(path)}`})));}
  return reply([]);
 });
 await page.route("**/edexcel-staged-image?**",route=>{
  const path=decodeURIComponent(new URL(route.request().url()).searchParams.get("path")||"");
  const bytes=images.get(path);return bytes?route.fulfill({status:200,contentType:"image/png",body:bytes}):route.fulfill({status:404});
 });
 await page.goto("/");
 const cards=page.locator(".v62-result-card");await expect(cards).toHaveCount(12);
 await page.getByRole("button",{name:/More filters/}).click();
 for(const series of ["November 2025","June 2026"]){
  await page.getByRole("combobox",{name:"Series",exact:true}).selectOption(series);
  for(const tier of ["Foundation","Higher"]){
   await page.getByRole("group",{name:"Tier",exact:true}).getByRole("button",{name:tier,exact:true}).click();
   await expect(cards).toHaveCount(3);
   for(let i=0;i<3;i++){
    await cards.nth(i).getByRole("button",{name:"Preview",exact:true}).click();
    const dialog=page.getByRole("dialog",{name:"Question preview"});
    await expect(dialog.locator("img")).toBeVisible();
    expect(await dialog.locator("img").evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
    await dialog.getByRole("button",{name:"Mark scheme",exact:true}).click();
    await expect(dialog.locator("img")).toBeVisible();
    expect(await dialog.locator("img").evaluate((img:HTMLImageElement)=>img.naturalHeight)).toBeGreaterThan(0);
    await dialog.getByRole("button",{name:/Close/}).click();
   }
  }
 }
});
