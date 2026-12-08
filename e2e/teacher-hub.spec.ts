import {expect,test,type Page} from "@playwright/test";
const alice="11111111-1111-4111-8111-111111111111",ben="22222222-2222-4222-8222-222222222222";
const makeFixture=()=>{
 const shared:Record<string,unknown>[]=[];
 const files=new Map<string,Buffer>();
 const paperRows=Array.from({length:3},(_,i)=>({id:"paper-"+(i+1),qualification:"GCSE Mathematics",exam_board:"Edexcel",series:"June 2025",paper_code:(i+1)+"H",tier:"Higher",last_added:"2026-12-05T00:00:00Z"}));
 return async(page:Page,uid:string,approved=true)=>{
  const user={id:uid,aud:"authenticated",role:"authenticated",email:"staff@example.test",app_metadata:{provider:"email"},user_metadata:{},created_at:"2026-12-01T00:00:00Z"};
  const token=()=>`${Buffer.from(JSON.stringify({alg:"HS256",typ:"JWT"})).toString("base64url")}.${Buffer.from(JSON.stringify({exp:4102444800,sub:uid,role:"authenticated",aud:"authenticated"})).toString("base64url")}.fixture`;
  await page.addInitScript(({user,token})=>localStorage.setItem("sb-ljisttslifnyrbuybfud-auth-token",JSON.stringify({user,access_token:token,refresh_token:"fixture",expires_at:4102444800,expires_in:99999999,token_type:"bearer"})),{user,token:token()});
  await page.route("https://ljisttslifnyrbuybfud.supabase.co/**",async route=>{
   const req=route.request(),url=new URL(req.url()),path=url.pathname;
   const json=(value:unknown)=>route.fulfill({json:value});
   if(path==="/auth/v1/user")return json(user);
   if(path==="/rest/v1/profiles")return json([{role:"member",approved}]);
   if(path.endsWith("/teacher_paper_inventory"))return json(paperRows);
   if(path==="/rest/v1/exam_papers")return json(paperRows);
   if(path==="/rest/v1/questions")return json(url.searchParams.get("paper_id")==="is.null"?[]:paperRows.map((p,i)=>({id:`question-${i}`,paper_id:p.id,marks:80,topic:"Algebra",skill:"Solving linear equations",question_number:"1",metadata:{calculator:i!==0}})));
   if(path==="/rest/v1/department_resources"){
    if(req.method()==="POST"){
     const row={...req.postDataJSON(),owner_id:uid,created_at:"2026-12-08T00:00:00Z",object_path:`${uid}/${req.postDataJSON().id}.pdf`};
     shared.push(row);return json(row);
    }
    if(req.method()==="DELETE"){
     const id=url.searchParams.get("id")?.slice(3);
     const index=shared.findIndex(r=>r.id===id&&r.owner_id===uid);
     return json(index>=0?shared.splice(index,1).map(r=>({id:r.id})):[]);
    }
    return json(shared);
   }
   if(path.includes("/storage/v1/object/")&&path.includes("department-resources")){
    const key=path.split("department-resources/")[1];
    if(req.method()==="POST"){files.set(key,Buffer.from("%PDF-1.4\nSynthetic test\n"));return json({Key:key});}
    if(req.method()==="DELETE"){for(const key of req.postDataJSON().prefixes)files.delete(key);return json([]);}
    if(files.has(key)){
     expect(url.searchParams.get("cacheNonce")).toMatch(/^[0-9a-f-]{36}$/);
     return route.fulfill({body:files.get(key),contentType:"application/pdf"});
    }
   }
   return json([]);
  });
 };
};

test("teacher uploads a practice paper, colleague downloads, uploader can unshare",async({page,browser})=>{
 const fixture=makeFixture();
 await fixture(page,alice);
 await page.goto("/account");
 await page.getByRole("button",{name:/^Department Resources/}).click();
 await page.getByText("Share a resource",{exact:true}).click();
 const share=page.locator("form");
 await share.getByLabel("Title",{exact:true}).fill("June 2027 Higher 1H");
 await share.getByLabel("Resource type").selectOption("Predicted paper");
 await share.getByLabel("Course or stage").selectOption("GCSE Maths");
 await share.getByLabel("File (PDF, DOCX or PPTX, up to 20 MB)").setInputFiles({name:"practice.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4\nSynthetic test\n")});
 await share.getByRole("checkbox").check();
 await share.getByRole("button",{name:"Share with department"}).click();
 await expect(page.getByText("Resource shared with the department.")).toBeVisible();
 const colleague=await browser.newPage();
 try{
  await fixture(colleague,ben);
  await colleague.goto("/account/resources");
  await expect(colleague.getByRole("heading",{name:"June 2027 Higher 1H"})).toBeVisible();
  await expect(colleague.getByRole("button",{name:"Remove June 2027 Higher 1H"})).toHaveCount(0);
  const download=colleague.waitForEvent("download");
  await colleague.getByRole("button",{name:"Download June 2027 Higher 1H"}).click();
  expect((await download).suggestedFilename()).toBe("June 2027 Higher 1H.pdf");
  await page.getByRole("button",{name:"Remove June 2027 Higher 1H"}).click();
  await page.getByRole("button",{name:"Confirm removal"}).click();
  await expect(page.getByText("Resource removed from the department library.")).toBeVisible();
  await colleague.reload();
  await expect(colleague.getByText(/Nothing shared yet/)).toBeVisible();
 }finally{await colleague.close();}
});

test("teacher sees paper and frequency counts and can follow the quick-start guide",async({page})=>{
 await fixtureAs(page);
 await page.goto("/account");
 await page.getByRole("button",{name:/^Teacher Insights/}).click();
 await expect(page.getByText("3 papers across the three banks")).toBeVisible();
 await expect(page.getByRole("button",{name:/KS4 Question Bank 3 papers/})).toBeVisible();
 await page.getByRole("combobox",{name:"Tier",exact:true}).selectOption("Higher");
 await expect(page.getByRole("row",{name:/Algebra.*3\/3 papers/})).toBeVisible();
 await page.getByRole("combobox",{name:"Paper type",exact:true}).selectOption("non-calculator");
 await expect(page.getByRole("row",{name:/Algebra.*1\/1 papers/})).toBeVisible();
 await page.getByRole("combobox",{name:"Count by",exact:true}).selectOption("series");
 await expect(page.getByRole("row",{name:/Solving linear equations.*1\/1 series/})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole("button",{name:"← Account"}).click();
 await page.getByRole("button",{name:/^Quick-start Guide/}).click();
 await expect(page.getByRole("heading",{name:"Quick-start Guide"})).toBeVisible();
 await page.getByText("Build and print an assessment",{exact:true}).click();
 await expect(page.getByText(/teacher copy can retain sources/)).toBeVisible();
 await page.getByRole("button",{name:"Open Assessment Builder",exact:true}).click();
 await expect(page).toHaveURL(/\/assessmentbuilder$/);
});
async function fixtureAs(page:Page){await makeFixture()(page,alice);}

test("direct links to the teacher hub do not bypass account approval",async({page})=>{
 await makeFixture()(page,alice,false);
 for(const route of ["/account/resources","/account/insights","/account/guide","/ks3worksheets/department","/ks4assessments/department"]){
  await page.goto(route);
  await expect(page.getByRole("heading",{name:"Account awaiting approval"})).toBeVisible();
  await expect(page.getByRole("navigation",{name:"Main navigation"})).toHaveCount(0);
 }
});

test("teachers can open the shared folder from saved worksheets or assessments and return to the same list",async({page})=>{
 await fixtureAs(page);
 for(const [entry, parent, title] of [
  ["/ks3worksheets","/ks3worksheets","KS3 Worksheets"],
  ["/myworksheets","/ks4assessments","KS4 Assessments"],
 ] as const){
  await page.goto(entry);
  const folder=page.getByRole("button",{name:/^Department Resources Shared with the department$/});
  await expect(folder).toBeVisible();
  if(title==="KS4 Assessments"){
   const personalFolders=page.getByLabel("Filter account assessments by folder");
   await expect(personalFolders.getByRole("option",{name:"Department Resources",exact:true})).toHaveCount(0);
  }
  await folder.click();
  await expect(page).toHaveURL(new RegExp(parent+"/department$"));
  await page.reload();
  await expect(page.getByRole("heading",{name:"Department Resources",exact:true})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Shared resources",exact:true})).toBeVisible();
  await expect(page.getByRole("navigation",{name:"Main navigation"}).getByRole("button",{name:title,exact:true})).toHaveAttribute("aria-current","page");
  await page.getByRole("button",{name:"← "+title,exact:true}).click();
  await expect(page).toHaveURL(new RegExp(parent+"$"));
  await expect(folder).toBeVisible();
 }
});
