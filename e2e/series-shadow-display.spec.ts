import {expect,test} from "@playwright/test";

// Synthetic, deliberately unordered paper/part metadata; no live credentials or private images.
const uid="11111111-1111-4111-8111-111111111111";
const user={id:uid,aud:"authenticated",role:"authenticated",email:"teacher@example.test",app_metadata:{provider:"email",providers:["email"]},user_metadata:{}};
const enc=(value:object)=>Buffer.from(JSON.stringify(value)).toString("base64url");
const token=`${enc({alg:"HS256",typ:"JWT"})}.${enc({exp:4102444800,sub:uid,role:"authenticated",aud:"authenticated"})}.fixture`;
const series=["June 2022","June 2026","November 2025","June 2025","November 2020","Unspecified"];
const qualifications=["GCSE Mathematics","GCSE Statistics","Level 2 Further Mathematics"];
const papers=qualifications.flatMap((qualification,q)=>series.map((series,i)=>({
 id:`p-${q}-${i}`,qualification,series,exam_board:q===2?"AQA":"Edexcel",paper_code:q===2?"1":q===1?"1H":"1F",tier:q===2?"Untiered":q===1?"Higher":"Foundation"
})));
const originals=papers.map((paper,i)=>({
 id:`o-${i}`,paper_id:paper.id,question_number:"Q01",topic:"Number",skill:"Fractions",
 assessment_objective:"AO1",marks:1,metadata:{id:`fixture-${i}`,content_rights:"original",demo:true,prompt:"Synthetic question",answer:"Synthetic answer",...(i===0?{g1:0,g4:77.8559249786871}:{})}
}));
const shadow={...originals[0],id:"published-shadow",shadow_paper_id:"set-1",shadow_of_question_id:originals[0].id,
 shadow_publication_state:"published",shadow_papers:{shadow_set:"Set 1",status:"reviewed"},
 question_storage_path:"shadow-paper-intake/question.png",mark_scheme_storage_path:"shadow-paper-intake/mark.png",
 metadata:{id:"shadow-fixture",calculator:false}};
const rows=[shadow,...originals];

test("June series precede November series, each newest first, and actual shadow cards explain the absence of historical grades",async({page})=>{
 await page.addInitScript(({user,token})=>localStorage.setItem("sb-ljisttslifnyrbuybfud-auth-token",JSON.stringify({user,access_token:token,refresh_token:"fixture",expires_at:4102444800,expires_in:999999999,token_type:"bearer"})),{user,token});
 await page.route("https://ljisttslifnyrbuybfud.supabase.co/**",async route=>{
  const url=new URL(route.request().url()),path=url.pathname;
  const reply=(data:unknown)=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(data)});
  if(path==="/auth/v1/user")return reply(user);
  if(path==="/rest/v1/profiles")return reply([{role:"member",approved:true}]);
  if(path==="/rest/v1/exam_papers"){const qualification=url.searchParams.get("qualification")?.replace(/^eq\./,"");return reply(papers.filter(p=>p.qualification===qualification));}
  if(path==="/rest/v1/questions"){const ids=url.searchParams.get("paper_id");return reply(rows.filter(q=>ids?.includes(q.paper_id)));}
  if(path==="/functions/v1/shadow-publication-assets")return reply({assets:[]});
  return reply([]);
 });
 const options=["All","June 2026","June 2025","June 2022","November 2025","November 2020","Unspecified"];
 const card=page.locator(".v62-result-card");
 const openSeries=async(path:string)=>{
  await page.goto(path);
  await expect(card).toHaveCount(6);
  const filter=page.getByRole("button",{name:/More filters/});
  if(await filter.getAttribute("aria-expanded")!=="true")await filter.click();
  await expect(filter).toHaveAttribute("aria-expanded","true");
  const seriesSelect=page.locator("#cb-advanced").getByRole("combobox",{name:"Series"});
  await expect(seriesSelect.locator("option")).toHaveText(options);
  return seriesSelect;
 };
 const seriesSelect=await openSeries("/");
 const note="Shadow questions do not have historical grade performance data.";
 await expect(card.getByText(note)).toHaveCount(0);
 await seriesSelect.selectOption("June 2022");
 await expect(card).toHaveCount(1);
 await expect(card.locator(".v62-performance")).toContainText("G1: 0%");
 await expect(card.locator(".v62-performance")).toContainText("G4: 77.86%");
 await expect(card.locator(".v62-performance")).toContainText("G5: —");
 await page.locator("#cb-advanced").getByRole("combobox",{name:"Question versions"}).selectOption("All versions");
 await expect(card).toHaveCount(2);
 await expect(card.getByText(note)).toHaveCount(1);
 const shadowCard=card.filter({hasText:note});
 await expect(shadowCard.locator(".v62-performance")).toHaveCount(0);
 await page.locator("#cb-advanced").getByRole("combobox",{name:"Question versions"}).selectOption("Shadow questions");
 await expect(card).toHaveCount(1);
 await expect(card.getByText(note)).toBeVisible();
 await expect(card.getByRole("button",{name:"Find Similar"})).toBeVisible();
 await page.locator("#cb-advanced").getByRole("combobox",{name:"Question versions"}).selectOption("Original questions");
 await seriesSelect.selectOption("June 2026");
 await expect(card).toHaveCount(1);
 await expect(card.locator(".v62-performance")).toContainText("G4: —");
 await expect(card.getByText(note)).toHaveCount(0);
 await expect(page.locator("#cb-advanced").getByRole("combobox",{name:"Series"})).toHaveValue("June 2026");
 await openSeries("/statistics");
 await openSeries("/furthermaths");
});
