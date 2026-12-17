import {expect,test} from "@playwright/test";
import {readFileSync} from "node:fs";
const audit=JSON.parse(readFileSync(new URL("../src/bracketSkillReview.json",import.meta.url),"utf8")) as {reviews:Array<{identity:{id:string;paperId:string;sourceId:string;series:string;examBoard:string;paperCode:string;sourceTier:string;skill:string;questionNumber:string;marks:number}}>};

test("a reviewed KS4 question has a task description beside the existing skill; other cards stay unchanged",async({page})=>{
 const id="11111111-1111-4111-8111-111111111111";
 const user={id,aud:"authenticated",role:"authenticated",email:"teacher@example.test",app_metadata:{provider:"email"},user_metadata:{}};
 const part=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString("base64url");
 const token=part({alg:"HS256",typ:"JWT"})+"."+part({sub:id,aud:"authenticated",role:"authenticated",exp:4102444800})+".fixture";
 const identity=audit.reviews.find(r=>r.identity.sourceId==="EDX-H-JUNE2025-2H-Q09")!.identity;
 const paper={id:identity.paperId,exam_board:identity.examBoard,series:identity.series,paper_code:identity.paperCode,tier:identity.sourceTier,qualification:"GCSE Mathematics"};
 const reviewed={id:identity.id,paper_id:identity.paperId,exam_papers:paper,skill:identity.skill,question_number:identity.questionNumber,topic:"Algebra",assessment_objective:"AO1",marks:identity.marks,metadata:{id:identity.sourceId}};
 const other={...reviewed,id:"other-question",question_number:"Q10",skill:"Factorising",metadata:{id:"EDX-H-JUNE2025-2H-Q10"}};
 await page.addInitScript(({user,token})=>localStorage.setItem("sb-ljisttslifnyrbuybfud-auth-token",JSON.stringify({user,access_token:token,refresh_token:"fixture",expires_at:4102444800,expires_in:99999999,token_type:"bearer"})),{user,token});
 await page.route("https://ljisttslifnyrbuybfud.supabase.co/**",route=>{
  const url=new URL(route.request().url());
  const path=url.pathname;
  const rows=path==="/auth/v1/user"?user:path==="/rest/v1/profiles"?[{role:"member",approved:true}]:path==="/rest/v1/exam_papers"?[paper]:path==="/rest/v1/questions"&&url.searchParams.get("paper_id")!=="is.null"?[reviewed,other]:[];
  return route.fulfill({json:rows});
 });
 await page.goto("/");
 const card=page.locator(".v62-result-card").filter({has:page.getByRole("heading",{name:/June 2025 2H - Q09/})});
 await expect(card.locator(".v62-question-task")).toHaveText("Expand a bracket with a negative-index multiplier, then identify the coefficients and power.");
 await expect(card.getByRole("heading")).toContainText(/Expand An Expression Using Negative Index Laws/i);
 await expect(page.getByRole("heading",{name:/June 2025 2H - Q10/})).toBeVisible();
 await expect(page.locator(".v62-question-task")).toHaveCount(1);
});

test("the triangle task line explains the task without replacing the original skill",async({page})=>{
 const reviewedTasks=JSON.parse(readFileSync(new URL("../src/triangleTaskReview.json",import.meta.url),"utf8"));
 const {identity}=reviewedTasks.find((record:{identity:{sourceId:string}})=>record.identity.sourceId==="EDX-F-JUNE2025-2F-Q26");
 const id="11111111-1111-4111-8111-111111111111";
 const user={id,aud:"authenticated",role:"authenticated",email:"teacher@example.test",app_metadata:{provider:"email"},user_metadata:{}};
 const part=(value:unknown)=>Buffer.from(JSON.stringify(value)).toString("base64url");
 const token=part({alg:"HS256",typ:"JWT"})+"."+part({sub:id,aud:"authenticated",exp:4102444800})+".fixture";
 const paper={id:identity.paperId,exam_board:identity.examBoard,series:identity.series,paper_code:identity.paperCode,tier:identity.sourceTier,qualification:"GCSE Mathematics"};
 const question={id:identity.id,paper_id:identity.paperId,exam_papers:paper,skill:identity.skill,question_number:identity.questionNumber,topic:"Geometry",assessment_objective:"AO1",marks:identity.marks,metadata:{id:identity.sourceId}};
 const unreviewed={...question,id:"other-triangle-question",question_number:"Q27",metadata:{id:"EDX-F-JUNE2025-2F-Q27"}};
 await page.addInitScript(({user,token})=>localStorage.setItem("sb-ljisttslifnyrbuybfud-auth-token",JSON.stringify({user,access_token:token,refresh_token:"fixture",expires_at:4102444800,expires_in:99999999,token_type:"bearer"})),{user,token});
 await page.route("https://ljisttslifnyrbuybfud.supabase.co/**",route=>{
  const url=new URL(route.request().url());
  const path=url.pathname;
  const rows=path==="/auth/v1/user"?user:path==="/rest/v1/profiles"?[{role:"member",approved:true}]:path==="/rest/v1/exam_papers"?[paper]:path==="/rest/v1/questions"&&url.searchParams.get("paper_id")!=="is.null"?[question,unreviewed]:[];
  return route.fulfill({json:rows});
 });
 await page.goto("/");
 const card=page.locator(".v62-result-card").filter({has:page.getByRole("heading",{name:/June 2025 2F - Q26/})});
 await expect(card.getByRole("heading")).toContainText(/trigonometry/i);
 await expect(card.locator(".v62-question-task")).toHaveText("Find an angle in a right-angled triangle given the two shorter sides.");
 await expect(page.getByRole("heading",{name:/June 2025 2F - Q27/})).toBeVisible();
 await expect(page.locator(".v62-question-task")).toHaveCount(1);
});
