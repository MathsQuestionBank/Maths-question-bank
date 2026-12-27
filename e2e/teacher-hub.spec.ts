import {expect,test,type Page} from "@playwright/test";
const alice="11111111-1111-4111-8111-111111111111",ben="22222222-2222-4222-8222-222222222222";
const makeFixture=(includeDeptFolder=false)=>{
 const shared:Record<string,unknown>[]=[];
 const snapshots:Record<string,unknown>[]=[];
 const files=new Map<string,Buffer>();
 const ks4={id:"assessment-fixture",title:"Year 11 calculator revision",revision:1,configuration:{folder:"Unfiled"},created_at:"2026-12-07"};
 const ks3={id:"worksheet-fixture",title:"Year 8 scale practice",folder_id:null as string|null,year_group:8,question_ids:["ks3-phase-8-1-1-1"],include_scaffolds:false,updated_at:"2026-12-07T00:00:00Z"};
 const dirs=[{id:"ks3-year-8",name:"Year 8 revision"}];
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
   if(path==="/rest/v1/questions"&&url.searchParams.has("id"))return json([{id:"q1"}]);
   if(path==="/rest/v1/questions")return json(url.searchParams.get("paper_id")==="is.null"?[]:paperRows.map((p,i)=>({id:`question-${i}`,paper_id:p.id,marks:80,topic:"Algebra",skill:"Solving linear equations",question_number:"1",metadata:{calculator:i!==0}})));
   if(path==="/rest/v1/assessment_folders")return json([{name:"Year 11"}]);
   if(path==="/rest/v1/assessments")return json([ks4]);
   if(path==="/rest/v1/assessment_questions")return json([{assessment_id:ks4.id,question_id:"q1",position:0}]);
   if(path.endsWith("/save_owned_assessment")){
    const values=req.postDataJSON();
    if(values.p_id===null){expect(values.p_question_ids).toEqual(["q1"]);return json([{saved_id:"fixture-personal-assessment",saved_revision:1}]);}
    expect(values.p_id).toBe(ks4.id);
    expect(values.p_expected_revision).toBe(ks4.revision);
    expect(values.p_question_ids).toEqual(["q1"]);
    ks4.configuration=values.p_configuration;
    return json([{saved_id:ks4.id,saved_revision:++ks4.revision}]);
   }
   if(path==="/rest/v1/ks3_saved_worksheets"){
    if(req.method()==="POST"){return json({...req.postDataJSON(),id:"fixture-personal-copy",created_at:"2026-12-27",updated_at:"2026-12-27"})}
    if(req.method()==="PATCH"){Object.assign(ks3,req.postDataJSON());return json({id:ks3.id})}
    return json([ks3]);
   }
   if(path==="/rest/v1/ks3_worksheet_folders"){
    const id=url.searchParams.get("id")?.slice(3);
    if(req.method()==="POST"){const dir={id:"new-private-folder",name:req.postDataJSON().name};dirs.push(dir);return json(dir)}
    if(req.method()==="PATCH"){const dir=dirs.find(row=>row.id===id)!;dir.name=req.postDataJSON().name;return json(dir)}
    if(req.method()==="DELETE"){dirs.splice(dirs.findIndex(row=>row.id===id),1);if(ks3.folder_id===id)ks3.folder_id=null;return json({id})}
    return json(dirs);
   }
   if(path==="/rest/v1/department_saved_snapshots"){
    if(req.method()==="POST"){
     const p=req.postDataJSON();
     expect(p.confirmed).toBe(true);
     expect(p.source_id).toBe(p.kind==="ks4"?ks4.id:ks3.id);
     expect(p.source_version).toBe(p.kind==="ks4"?String(ks4.revision):ks3.updated_at);
     const row={id:"fixture-shared-"+snapshots.length,owner_id:uid,kind:p.kind,folder_id:p.folder_id,title:p.kind==="ks4"?ks4.title:ks3.title,question_ids:p.kind==="ks4"?["q1"]:ks3.question_ids,configuration:p.kind==="ks4"?{minutes:45}:{yearGroup:8,includeScaffolds:false},created_at:"2026-12-27"};
     snapshots.push(row);return json(row);
    }
    if(url.searchParams.has("id"))return json(snapshots.find(r=>r.id===url.searchParams.get("id")?.slice(3)));
    return json(snapshots);
   }
   if(path==="/rest/v1/department_resource_folders")return json(includeDeptFolder?[{id:"dept-y8",name:"Year 8",parent_id:null}]:[]);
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
 await page.getByLabel("Choose files to upload",{exact:true}).setInputFiles({name:"June 2027 Higher 1H.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4\nSynthetic test\n")});
 await page.getByRole("button",{name:"Upload 1 file",exact:true}).click();
 await expect(page.getByText("1 of 1 files shared with the department.")).toBeVisible();
 const colleague=await browser.newPage();
 try{
  await fixture(colleague,ben);
  await colleague.goto("/account/resources");
  await expect(colleague.getByRole("button",{name:"June 2027 Higher 1H (PDF)",exact:true})).toBeVisible();
  await colleague.getByRole("button",{name:"June 2027 Higher 1H (PDF)",exact:true}).hover();
  await colleague.getByRole("button",{name:"Options for June 2027 Higher 1H"}).click();
  await expect(colleague.getByRole("button",{name:"Delete…",exact:true})).toHaveCount(0);
  await expect(colleague.getByRole("button",{name:"Move to folder…",exact:true})).toHaveCount(0);
  const download=colleague.waitForEvent("download");
  await colleague.getByRole("button",{name:"Download",exact:true}).click();
  expect((await download).suggestedFilename()).toBe("June 2027 Higher 1H.pdf");
  const file=page.getByRole("button",{name:"June 2027 Higher 1H (PDF)",exact:true});
  await file.focus();await file.press("Shift+F10");
  await page.getByRole("button",{name:"Delete…",exact:true}).click();
  await page.getByRole("button",{name:"Keep file"}).click();
  await expect(file).toBeVisible();
  await file.press("Shift+F10");await page.getByRole("button",{name:"Delete…",exact:true}).click();
  await page.getByRole("button",{name:"Confirm deletion"}).click();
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
test("quick-start guide keeps the demo shortcuts and links usable",async({page})=>{
 await fixtureAs(page);
 await page.goto("/account/guide");
 await expect(page.getByRole("heading",{name:"Try these searches"})).toBeVisible();
 for(const example of ["higher grade 9 problem solving","most frequent non-calc questions","higher grade 7 reasoning"]){
  await expect(page.getByText(example,{exact:true})).toBeVisible();
 }
 await page.getByText("Use QLA and estimated grades to plan reteaching",{exact:true}).click();
 await expect(page.getByText(/Include class QLA template/)).toBeVisible();
 await expect(page.getByText(/thresholds are missing or tied/)).toBeVisible();
 await page.getByText("Make a KS3 worksheet",{exact:true}).click();
 await expect(page.getByText(/switch to Key Skills/)).toBeVisible();
 await page.getByText("Share or find a department file",{exact:true}).click();
 await expect(page.getByText(/Predicted 2027 rough guesses/)).toBeVisible();
 await page.getByText("Use the Further Maths and Statistics banks",{exact:true}).click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole("button",{name:"Open GCSE Statistics",exact:true}).click();
 await expect(page).toHaveURL(/\/statistics$/);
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
  await expect(page.getByRole("region",{name:"Personal folder contents"})).toBeVisible();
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

test("private KS4 tiles support drag or menu moves; sharing requires consent",async({page,isMobile})=>{
 await fixtureAs(page);
 let posts=0;
 page.on("request",r=>{if(r.method()==="POST"&&r.url().includes("/department_resources"))posts++});
 await page.goto("/ks4assessments");
 const title="Year 11 calculator revision";
 const entry=page.getByRole("button",{name:title,exact:true});
 const folder=page.getByRole("button",{name:"Year 11 (0 items)",exact:true});
 await expect(entry).toBeVisible();
 await expect(page.getByRole("button",{name:"Move to folder…",exact:true})).toHaveCount(0);
 if(isMobile){
  await page.getByRole("button",{name:"Options for "+title,exact:true}).tap();
  await page.getByRole("button",{name:"Move to folder…",exact:true}).click();
  const move=page.getByRole("dialog",{name:"Move to folder"});
  await expect(move.getByLabel("Destination").getByRole("option",{name:"Department Resources"})).toHaveCount(0);
  await move.getByLabel("Destination").selectOption("Year 11");
  await move.getByRole("button",{name:"Move file"}).click();
 }else await entry.dragTo(folder);
 const moved=page.getByRole("button",{name:"Year 11 (1 item)",exact:true});
 await expect(moved).toBeVisible();
 await expect(entry).toHaveCount(0);
 await page.reload();
 await moved.click();
 await expect(entry).toBeVisible();
 if(isMobile){
  await page.getByRole("button",{name:"Options for "+title,exact:true}).tap();
  await page.getByRole("button",{name:"Share a copy…",exact:true}).click();
 }else await entry.dragTo(page.getByRole("button",{name:"Department Resources Shared with the department",exact:true}));
 await expect(page.getByText(/Your original stays private/)).toContainText(title);
 await expect(page.getByRole("button",{name:"Share saved copy",exact:true})).toBeDisabled();
 await page.getByRole("dialog",{name:"Share saved resource"}).getByRole("button",{name:"Close",exact:true}).click();
 await expect(page.getByText(/Nothing shared yet/)).toBeVisible();
 expect(posts).toBe(0);
 await page.getByRole("button",{name:"← KS4 Assessments"}).click();
 await expect(entry).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test("KS3 folder creation, moving, renaming and unfiling survive refresh",async({page,isMobile})=>{
 await fixtureAs(page);
 await page.goto("/ks3worksheets");
 if(isMobile)await page.getByRole("button",{name:"Personal folder options"}).tap();
 else await page.getByRole("region",{name:"Personal folder contents"}).click({button:"right",position:{x:8,y:160}});
 await page.getByRole("button",{name:"New folder…",exact:true}).click();
 const create=page.getByRole("dialog",{name:"New folder"});
 await create.getByLabel("Folder name").fill("Scale and ratio");
 await create.getByRole("button",{name:"Create folder",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Scale and ratio",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"← Personal resources",exact:true}).click();
 const title="Year 8 scale practice",file=page.getByRole("button",{name:title,exact:true});
 const folder=page.getByRole("button",{name:"Scale and ratio (0 items)",exact:true});
 if(isMobile){
  await page.getByRole("button",{name:"Options for "+title,exact:true}).tap();
  await page.getByRole("button",{name:"Move to folder…",exact:true}).click();
  const move=page.getByRole("dialog",{name:"Move to folder"});
  await move.getByLabel("Destination").selectOption({label:"Scale and ratio"});
  await move.getByRole("button",{name:"Move file"}).click();
 }else await file.dragTo(folder);
 const populated=page.getByRole("button",{name:"Scale and ratio (1 item)",exact:true});
 await expect(populated).toBeVisible();
 await page.reload();
 await populated.click();
 await expect(file).toBeVisible();
 await page.getByRole("button",{name:"Personal folder options"}).click();
 page.once("dialog",dialog=>dialog.accept("Scale revision"));
 await page.getByRole("button",{name:"Rename folder…",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Scale revision",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Personal folder options"}).click();
 page.once("dialog",dialog=>dialog.accept());
 await page.getByRole("button",{name:"Delete folder…",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Personal resources",exact:true})).toBeVisible();
 await expect(file).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test("personal assessment tiles open with a double-click or tap, not an initial desktop selection",async({page,isMobile})=>{
 await fixtureAs(page);
 await page.goto("/ks4assessments");
 const entry=page.getByRole("button",{name:"Year 11 calculator revision",exact:true});
 if(isMobile)await entry.tap();
 else{
  await entry.click();await expect(page).toHaveURL(/ks4assessments$/);
  await entry.dblclick();
 }
 await expect(page).toHaveURL(/assessmentbuilder$/);
});

test("dropping a desktop file prefills the review; permission and Share are still required",async({page})=>{
 await fixtureAs(page);
 let posts=0;
 page.on("request",r=>{if(r.method()==="POST"&&r.url().includes("/department_resources"))posts++});
 await page.goto("/ks4assessments");
 const transfer=await page.evaluateHandle(()=>{
  const value=new DataTransfer();
  value.items.add(new File(["%PDF-1.4\nSynthetic test"],"Algebra starter.pdf",{type:"application/pdf"}));
  return value;
 });
 const folder=page.getByRole("button",{name:/^Department Resources/});
 await folder.dispatchEvent("dragover",{dataTransfer:transfer});
 await folder.dispatchEvent("drop",{dataTransfer:transfer});
 await expect(page.getByRole("dialog",{name:"Upload to Department Resources"})).toBeVisible();
 await expect(page.getByText("Algebra starter.pdf",{exact:true})).toBeVisible();
 expect(posts).toBe(0);
 await page.getByRole("button",{name:"Upload 1 file",exact:true}).click();
 await expect(page.getByRole("button",{name:"Algebra starter (PDF)",exact:true})).toBeVisible();
 expect(posts).toBe(1);
});


test("approved teachers share a KS3 saved copy without a manual upload, then a colleague copies it into their own account",async({page,browser})=>{
 const fixture=makeFixture(true);let uploads=0;
 page.on("request",r=>{if(r.method()==="POST"&&r.url().includes("/storage/v1/object/department-resources"))uploads++});
 await fixture(page,alice);await page.goto("/ks3worksheets");
 const title="Year 8 scale practice";
 await page.getByRole("button",{name:"Options for "+title,exact:true}).click();
 await page.getByRole("button",{name:"Share a copy…",exact:true}).click();
 const consent=page.getByRole("dialog",{name:"Share saved resource"}),share=consent.getByRole("button",{name:"Share saved copy"});
 await expect(share).toBeDisabled();
 await consent.getByLabel("Destination").selectOption("dept-y8");
 await consent.getByRole("checkbox").check();await share.click();
 await expect(page.getByText("Shared a copy with approved staff. Your original is unchanged.")).toBeVisible();
 await expect(page.getByRole("button",{name:title+" (shared copy)",exact:true})).toBeVisible();
 expect(uploads).toBe(0);
 const colleague=await browser.newPage();
 try{
  await fixture(colleague,ben);
  await colleague.goto("/account/resources");
  await colleague.getByRole("button",{name:"Year 8",exact:true}).click();
  await colleague.getByRole("button",{name:title+" (shared copy)",exact:true}).click();
  await expect(colleague.getByRole("button",{name:"Remove shared copy…"})).toHaveCount(0);
  await colleague.getByRole("button",{name:"Copy to my account and open"}).click();
  await expect(colleague.getByLabel("KS3 worksheet title")).toHaveValue(title);
 }finally{await colleague.close();}
});


test("a KS4 saved assessment can be shared and copied to a colleague without changing the original",async({page,browser})=>{
 const fixture=makeFixture(true),title="Year 11 calculator revision";
 await fixture(page,alice);await page.goto("/ks4assessments");
 await page.getByRole("button",{name:"Options for "+title,exact:true}).click();
 await page.getByRole("button",{name:"Share a copy…",exact:true}).click();
 const consent=page.getByRole("dialog",{name:"Share saved resource"});
 await consent.getByRole("checkbox").check();
 await consent.getByRole("button",{name:"Share saved copy"}).click();
 await expect(page.getByRole("button",{name:title+" (shared copy)",exact:true})).toBeVisible();
 const colleague=await browser.newPage();
 try{
  await fixture(colleague,ben);await colleague.goto("/account/resources");
  await colleague.getByRole("button",{name:title+" (shared copy)",exact:true}).click();
  await expect(colleague.getByRole("button",{name:"Remove shared copy…"})).toHaveCount(0);
  await colleague.getByRole("button",{name:"Copy to my account and open"}).click();
  await expect(colleague.getByLabel("Assessment title")).toHaveValue(title);
 }finally{await colleague.close()}
});
