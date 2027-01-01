import {test,expect} from "@playwright/test";

// Synthetic metadata only. Authentication and data are fulfilled locally; no real login or private exam image.
const uid="11111111-1111-4111-8111-111111111111";
const user={id:uid,aud:"authenticated",role:"authenticated",email:"owner@example.test",app_metadata:{provider:"email",providers:["email"]},user_metadata:{},created_at:"2026-01-01T00:00:00Z"};
const fixtures=[{path:"/furthermaths",qualification:"Level 2 Further Mathematics",exam_board:"AQA",paper_code:"1",tier:"Untiered",raw:77.8559249786871,expected:"G4: 77.86%"},{path:"/statistics",qualification:"GCSE Statistics",exam_board:"Edexcel",paper_code:"1H",tier:"Higher",raw:81.6710307069744,expected:"G4: 81.67%"}];
test("Further Maths and Statistics show concise historical grade percentages",async({page})=>{
 const enc=(v:object)=>Buffer.from(JSON.stringify(v)).toString("base64url"),token=`${enc({alg:"HS256",typ:"JWT"})}.${enc({exp:4102444800,sub:uid,role:"authenticated",aud:"authenticated"})}.signature`;
 await page.addInitScript(({user,token})=>localStorage.setItem("sb-ljisttslifnyrbuybfud-auth-token",JSON.stringify({user,access_token:token,refresh_token:"fixture",expires_at:4102444800,expires_in:999999999,token_type:"bearer"})),{user,token});
 const papers=fixtures.map((f,i)=>({id:`paper-${i}`,qualification:f.qualification,exam_board:f.exam_board,series:"June 2025",paper_code:f.paper_code,tier:f.tier}));
 const rows=fixtures.map((f,i)=>({id:`question-${i}`,paper_id:papers[i].id,question_number:"1",topic:"Number",skill:"Fixture",assessment_objective:"AO1",marks:2,exam_papers:papers[i],metadata:{id:`fixture-${i}`,g4:f.raw,g5:0,g6:null,g7:72.5,g8:99,g9:100,calculator:false,content_rights:"original",demo:true,prompt:"Synthetic question",answer:"Synthetic answer"}}));
 await page.route("https://ljisttslifnyrbuybfud.supabase.co/**",async route=>{
  const url=new URL(route.request().url()),path=url.pathname;
  const reply=(x:unknown)=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(x)});
  if(path==="/auth/v1/user")return reply(user);
  if(path.startsWith("/rest/v1/profiles"))return reply([{role:"owner",approved:true}]);
  if(path==="/rest/v1/exam_papers"){const q=url.searchParams.get("qualification")?.replace(/^eq\./,"");return reply(papers.filter(p=>p.qualification===q));}
  if(path==="/rest/v1/questions"){const ids=url.searchParams.get("paper_id");return reply(rows.filter(r=>ids?.includes(r.paper_id)));}
  return reply([]);
 });
 for(const fixture of fixtures){
  await page.goto(fixture.path);
  const card=page.locator(".v62-result-card");
  await expect(card).toHaveCount(1);
  const perf=card.locator(".v62-performance");
  await expect(perf).toContainText(fixture.expected);
  await expect(perf).toContainText("G5: 0%");
  await expect(perf).toContainText("G6: —");
  await expect(perf).toContainText("G7: 72.5%");
  await expect(perf).not.toContainText(String(fixture.raw));
 }
});


test("qualification paper selectors and AO3 shortcuts use exact qualification-aware metadata",async({page})=>{
 const enc=(v:object)=>Buffer.from(JSON.stringify(v)).toString("base64url"),token=`${enc({alg:"HS256",typ:"JWT"})}.${enc({exp:4102444800,sub:uid,role:"authenticated",aud:"authenticated"})}.signature`;
 await page.addInitScript(({user,token})=>localStorage.setItem("sb-ljisttslifnyrbuybfud-auth-token",JSON.stringify({user,access_token:token,refresh_token:"fixture",expires_at:4102444800,expires_in:999999999,token_type:"bearer"})),{user,token});
 const papers=fixtures.flatMap((f,i)=>[1,2].map(n=>({id:`paper-${i}-${n}`,qualification:f.qualification,exam_board:f.exam_board,series:"June 2025",paper_code:f.tier==="Untiered"?String(n):n+"H",tier:f.tier})));
 const rows=papers.map((p,i)=>({id:`question-${i}`,paper_id:p.id,question_number:String(i+1),topic:"Number",skill:"Calculate a percentage",assessment_objective:i%2===0?"AO1, AO2, AO3":"AO1",marks:2,exam_papers:p,metadata:{id:`fixture-${i}`,g6:70,calculator:false,content_rights:"original",demo:true,prompt:"Synthetic question",answer:"Synthetic answer"}}));
 await page.route("https://ljisttslifnyrbuybfud.supabase.co/**",async route=>{
  const url=new URL(route.request().url()),path=url.pathname;
  const reply=(x:unknown)=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(x)});
  if(path==="/auth/v1/user")return reply(user);
  if(path.startsWith("/rest/v1/profiles"))return reply([{role:"member",approved:true}]);
  if(path==="/rest/v1/exam_papers"){const q=url.searchParams.get("qualification")?.replace(/^eq\./,"");return reply(papers.filter(p=>p.qualification===q));}
  if(path==="/rest/v1/questions"){const ids=url.searchParams.get("paper_id");return reply(rows.filter(r=>ids?.includes(r.paper_id)));}
  return reply([]);
 });
 for(const fixture of fixtures){
  await page.goto(fixture.path);
  const cards=page.locator(".v62-result-card");await expect(cards).toHaveCount(2);
  await page.getByRole("button",{name:/More filters/}).click();
  const paper=page.locator("#cb-advanced").getByRole("combobox",{name:"Original exam paper"});
  await expect(paper.locator("option")).toHaveText(["All papers","Paper 1","Paper 2"]);
  await paper.selectOption("2");await expect(cards).toHaveCount(1);await expect(cards.first()).not.toContainText("AO1, AO2, AO3");
  await paper.selectOption("All");await expect(cards).toHaveCount(2);
  await page.getByRole("button",{name:"Problem solving",exact:true}).click();await expect(cards).toHaveCount(1);await expect(cards.first()).toContainText("AO1, AO2, AO3");
  await page.getByRole("button",{name:"Problem solving",exact:true}).click();await expect(cards).toHaveCount(2);
  await page.getByLabel("Search questions, topics or skills",{exact:true}).fill("AO3");await expect(cards).toHaveCount(1);await expect(cards.first()).toContainText("AO1, AO2, AO3");
  await page.getByLabel("Search questions, topics or skills",{exact:true}).fill("");
  await expect(cards).toHaveCount(2);await cards.first().getByRole("button",{name:"Find Similar",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"Find Similar Questions",exact:true});
  await dialog.getByRole("combobox",{name:"Similar questions target student grade",exact:true}).selectOption("6");
  await expect(dialog.locator(".targeted-suggestion")).toHaveCount(1);
  await dialog.getByRole("button",{name:"Close similar questions",exact:true}).click();
 }
});
