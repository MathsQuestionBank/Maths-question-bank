import {expect,test} from "@playwright/test";

const uid="11111111-1111-4111-8111-111111111111";
const user={id:uid,aud:"authenticated",role:"authenticated",email:"teacher@example.test",app_metadata:{provider:"email"},user_metadata:{}};
const enc=(data:object)=>Buffer.from(JSON.stringify(data)).toString("base64url");
const token=`${enc({alg:"HS256"})}.${enc({exp:4102444800,sub:uid,role:"authenticated"})}.fixture`;
const exams=[
 ["June 2024","Higher","Geometry","Algebra","Algebra"],
 ["June 2025","Higher","Algebra","Algebra","Algebra"],
 ["June 2024","Foundation","Geometry and Measures","Number","Number"],
 ["June 2023","Higher","Geometry","Geometry","Geometry"],
] as const;
const papers=exams.flatMap(([series,tier,...topics],index)=>topics.map((topic,i)=>({
 id:`paper-${index}-${i}`,exam_board:"Edexcel",qualification:"GCSE Mathematics",series,tier,
 paper_code:`${i+1}${tier==="Higher"?"H":"F"}`,
})));
const actual=exams.flatMap((entry,index)=>entry.slice(2).map((topic,i)=>({
 id:`q-${index}-${i}`,paper_id:`paper-${index}-${i}`,question_number:"1",topic,skill:index===0&&i===1||index===2&&i===0?"Solving simultaneous equations":
  index===0&&i===2?"Solving simultaneous equations; Expanding brackets":index===1&&i===1?"Expanding brackets":"Unmapped",
 marks:index===3&&i===2?79:80,assessment_objective:"AO1",metadata:{id:`fixture-${index}-${i}`},
})));
const fillers=Array.from({length:97},(_,i)=>({...actual[0],id:"placeholder-"+i,paper_id:"paper-3-2",marks:1,
 shadow_paper_id:"unreviewed-shadow"}));
const rows=[...actual.slice(0,3),...fillers,...actual.slice(3)];

test("a member can inspect tier-specific historical skill data without blocking early previews",async({page},info)=>{
 let release=()=>{};
 const gate=new Promise<void>(resolve=>{release=resolve;});
 await page.addInitScript(({user,token})=>localStorage.setItem("sb-ljisttslifnyrbuybfud-auth-token",JSON.stringify({
  user,access_token:token,refresh_token:"fixture",expires_at:4102444800,expires_in:999999999,token_type:"bearer",
 })),{user,token});
 await page.route("https://ljisttslifnyrbuybfud.supabase.co/**",async route=>{
  const url=new URL(route.request().url());
  const reply=(data:unknown)=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(data)});
  if(url.pathname==="/auth/v1/user")return reply(user);
  if(url.pathname==="/rest/v1/profiles")return reply([{role:"member",approved:true}]);
  if(url.pathname==="/rest/v1/exam_papers")return reply(papers);
  if(url.pathname==="/rest/v1/questions"){
   if(url.searchParams.get("paper_id")==="is.null")return reply([]);
   const offset=Number(url.searchParams.get("offset")??0),limit=Number(url.searchParams.get("limit")??1000);
   if(offset>0)await gate;
   return reply(rows.slice(offset,offset+limit));
  }
  return reply([]);
 });
 try{
  await page.goto("/");
  const early=page.getByRole("region",{name:"Early question previews"});
  await expect(early).toBeVisible();
  await expect(early.locator("article")).toHaveCount(3);
  await expect(page.locator(".historical-skill-frequency")).toHaveCount(0);
 }finally{release();}
 const higher=page.getByRole("button",{name:"Higher",exact:true});
 await higher.click();
 const card=(source:string)=>page.getByRole("article").filter({hasText:source});
 const single=card("June 2024 2H - fixture-0-1");
 const badge=single.getByLabel(/Historical skill frequency: 50% for .*simultaneous/i);
 await expect(badge).toBeVisible();
 await expect(single.getByRole("heading")).toContainText(/solving simultaneous equations/i);
 await expect(single.locator(".v62-canonical-skills")).toHaveCount(0);
 const pills=single.locator(".v62-pills");
 await expect(pills.getByText("Higher",{exact:true})).toBeVisible();
 const board=pills.getByText("Edexcel",{exact:true});
 await expect(board).toBeVisible();
 const [boardBounds,badgeBounds]=await Promise.all([board.boundingBox(),badge.boundingBox()]);
 expect(badgeBounds!.x).toBeGreaterThan(boardBounds!.x);
 expect(Math.abs(badgeBounds!.y-boardBounds!.y)).toBeLessThan(3);
 await expect(badge).toHaveAttribute("title",/1 of 2 complete series.*Edexcel GCSE Maths · Higher/);
 if(info.project.name==="chromium"){
  await badge.focus();await page.keyboard.press("Enter");
 }else await badge.tap();
 const details=badge.locator("..");
 await expect(details).toContainText("June 2024 to June 2025");
 await expect(details).toContainText("Paper 1: 0/2 · Paper 2: 1/2 · Paper 3: 1/2");
 await expect(details).toContainText("This is not a prediction");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await badge.click();
 await expect(details.locator(".historical-skill-frequency-details")).toBeHidden();
 const fallback=card("June 2024 1H - fixture-0-0").getByLabel("Historical topic frequency: 50% for Geometry");
 await expect(fallback).toBeVisible();
 await fallback.click();
 await expect(fallback.locator("..")).toContainText("whole topic, not the individual skill");
 await expect(single.getByLabel(/Historical topic frequency/)).toHaveCount(0);
 const multiple=card("June 2024 3H - fixture-0-2").getByLabel("Historical frequencies for 2 skills");
 await multiple.click();
 await expect(multiple.locator("..").getByText(/simultaneous.*50%/i)).toBeVisible();
 await expect(multiple.locator("..").getByText(/expanding brackets.*100%/i)).toBeVisible();
 await page.getByRole("button",{name:"Foundation",exact:true}).click();
 await expect(page.getByLabel(/Historical skill frequency: 100% for .*simultaneous/i)).toBeVisible();
 await expect(badge).toHaveCount(0);
});
