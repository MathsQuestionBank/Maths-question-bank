import {expect,test,type Page} from "@playwright/test";
const owner="11111111-1111-4111-8111-111111111111";
const teacher="22222222-2222-4222-8222-222222222222";
const pending="33333333-3333-4333-8333-333333333333";
const folderId="44444444-4444-4444-8444-444444444444";
const folderName="Predicted 2027 rough guesses";
const year7="77777777-7777-4777-8777-777777777777";
const child="55555555-5555-4555-8555-555555555555";
const childName="Revision";
const rootFile={id:"root",title:"Existing department worksheet",description:"",category:"Worksheet",stage:"KS3",extension:"pdf",object_path:owner+"/root.pdf",created_at:"2026-12-08T00:00:00Z",folder_id:null,owner_id:owner};
const file={name:"mock.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4\nSynthetic test\n")};
const fixture=(oldSchema=false)=>{
 const folders:Array<{id:string;name:string;parent_id:string|null}>=[
  {id:folderId,name:folderName,parent_id:null},{id:year7,name:"Year 7",parent_id:null},
  ...[8,9,10,11].map(year=>({id:`year-${year}`,name:`Year ${year}`,parent_id:null})),
 ];
 const resources:Array<typeof rootFile|Record<string,unknown>>=[rootFile];
 const paths=new Set<string>([rootFile.object_path]);
 return async (page:Page,id:string)=>{
  const user={id,aud:"authenticated",role:"authenticated",email:"staff@example.test",app_metadata:{provider:"email"},user_metadata:{},created_at:"2026-12-01T00:00:00Z"};
  const enc=(value:object)=>Buffer.from(JSON.stringify(value)).toString("base64url");
  const token=`${enc({alg:"HS256",typ:"JWT"})}.${enc({exp:4102444800,sub:id,role:"authenticated",aud:"authenticated"})}.fixture`;
  await page.addInitScript(({user,token})=>localStorage.setItem("sb-ljisttslifnyrbuybfud-auth-token",JSON.stringify({user,access_token:token,refresh_token:"fixture",expires_at:4102444800,expires_in:99999999,token_type:"bearer"})),{user,token});
  await page.route("https://ljisttslifnyrbuybfud.supabase.co/**",async route=>{
   const req=route.request(),url=new URL(req.url()),path=url.pathname;
   const json=(value:unknown)=>route.fulfill({json:value});
   if(path==="/auth/v1/user")return json(user);
   if(path==="/rest/v1/profiles")return json(url.searchParams.has("user_id")?[{role:id===owner?"owner":"member",approved:id!==pending}]:[]);
   if(path==="/rest/v1/department_resource_folders"){
    if(oldSchema)return route.fulfill({status:404,json:{code:"PGRST205",message:"Folder table is unavailable"}});
    if(req.method()!=="POST")return json(id===pending?[]:folders);
    expect(id).toBe(owner);expect(req.postDataJSON()).toEqual({name:childName,parent_id:year7});
    const row={id:child,name:childName,parent_id:year7};folders.push(row);return json(row);
   }
   if(path==="/rest/v1/department_resources"){
    if(req.method()!=="POST"){
     if(oldSchema&&url.searchParams.get("select")?.includes("folder_id"))return route.fulfill({status:400,json:{code:"42703",message:"column department_resources.folder_id does not exist"}});
     return json(id===pending?[]:resources);
    }
    expect(id).not.toBe(pending);
    const payload=req.postDataJSON();
    expect(payload.folder_id).toBe(oldSchema?undefined:folderId);
    const row={...payload,owner_id:id,created_at:"2026-12-08T00:00:00Z",object_path:`${id}/${payload.id}.pdf`};
    expect(paths.has(row.object_path)).toBe(true);
    resources.push(row);return json(row);
   }
   if(path.includes("/storage/v1/object/")&&path.includes("department-resources")){
    const key=path.split("department-resources/")[1];
    expect(id).not.toBe(pending);
    if(req.method()==="POST"){paths.add(key);return json({Key:key});}
    expect(paths.has(key)).toBe(true);
    expect(url.searchParams.get("cacheNonce")).toMatch(/^[0-9a-f-]{36}$/);
    return route.fulfill({body:file.buffer,contentType:"application/pdf"});
   }
   return json([]);
  });
 };
};
test("only owner creates a department folder; approved staff see it from both worksheet tabs",async({page,browser})=>{
 const mock=fixture();
 await mock(page,owner);await page.goto("/account/resources");
 await expect(page.getByRole("heading",{name:rootFile.title})).toBeVisible();
 for(const year of [7,8,9,10,11])await expect(page.getByRole("button",{name:new RegExp(`^Year ${year} Shared`)})).toBeVisible();
 await page.getByRole("button",{name:/^Year 7 Shared/}).click();
 const creation=page.getByRole("form",{name:"Create a department folder"});
 await page.getByText("Create a folder",{exact:true}).click();
 await creation.getByLabel("Folder name").fill(childName);
 await creation.getByRole("button",{name:"Create folder",exact:true}).click();
 await expect(page.getByText("Department folder created.")).toBeVisible();
 await page.getByRole("button",{name:/^Revision Shared/}).click();
 await expect(page.getByRole("heading",{name:childName,exact:true})).toBeVisible();
 await expect(page.getByText("Create a folder",{exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"← Year 7",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Year 7",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"← Department Resources",exact:true}).click();
 const folder=page.getByRole("button",{name:new RegExp("^"+folderName)});
 await folder.click();
 await expect(page.getByRole("heading",{name:folderName,exact:true})).toBeVisible();
 await expect(page.getByText("Nothing shared in this folder yet.")).toBeVisible();
 await page.getByText("Share a resource",{exact:true}).click();
 const share=page.locator("form");
 await expect(share.getByLabel("Share in")).toHaveValue(folderId);
 await expect(share.getByRole("option",{name:"Year 7 / Revision"})).toHaveAttribute("value",child);
 await share.getByLabel("Title",{exact:true}).fill("Higher Paper 1");
 await share.getByLabel("Resource type").selectOption("Predicted paper");
 await share.getByLabel("Course or stage").selectOption("GCSE Maths");
 await share.getByLabel("File (PDF, DOCX or PPTX, up to 20 MB)").setInputFiles(file);
 await share.getByRole("checkbox").check();await share.getByRole("button",{name:"Share with department"}).click();
 await expect(page.getByRole("heading",{name:"Higher Paper 1"})).toBeVisible();
 await expect(page.getByRole("heading",{name:rootFile.title})).toHaveCount(0);
 await page.getByRole("button",{name:"← Department Resources",exact:true}).click();
 await expect(page.getByRole("heading",{name:rootFile.title})).toBeVisible();
 await expect(page.getByRole("heading",{name:"Higher Paper 1"})).toHaveCount(0);
 const colleague=await browser.newPage();
 const unapproved=await browser.newPage();
 try{
  await mock(colleague,teacher);
  for(const [path,landed] of [["/ks3worksheets","/ks3worksheets/department"],["/ks4assessments","/ks4assessments/department"]]){
   await colleague.goto(path);await colleague.getByRole("button",{name:/^Department Resources Shared with the department/}).click();
   await expect(colleague).toHaveURL(new RegExp(landed+"$"));
   await expect(colleague.getByText("Create a folder",{exact:true})).toHaveCount(0);
   await colleague.getByRole("button",{name:/^Year 7 Shared/}).click();
   await colleague.getByRole("button",{name:/^Revision Shared/}).click();
   await expect(colleague.getByRole("heading",{name:childName,exact:true})).toBeVisible();
   await colleague.getByRole("button",{name:"← Year 7",exact:true}).click();
   await colleague.getByRole("button",{name:"← Department Resources",exact:true}).click();
   await colleague.getByRole("button",{name:new RegExp("^"+folderName)}).click();
   await expect(colleague.getByRole("heading",{name:"Higher Paper 1"})).toBeVisible();
   const download=colleague.waitForEvent("download");
   await colleague.getByRole("button",{name:"Download Higher Paper 1"}).click();
   expect((await download).suggestedFilename()).toBe("Higher Paper 1.pdf");
  }
  await mock(unapproved,pending);await unapproved.goto("/account/resources");
  await expect(unapproved.getByRole("heading",{name:"Account awaiting approval"})).toBeVisible();
  await expect(unapproved.getByText(folderName,{exact:true})).toHaveCount(0);
 }finally{await colleague.close();await unapproved.close()}
});

test("the main library remains usable while the folders migration is unavailable",async({page})=>{
 await fixture(true)(page,owner);
 await page.goto("/account/resources");
 await expect(page.getByText(/Department folders are temporarily unavailable/)).toBeVisible();
 await expect(page.getByRole("heading",{name:rootFile.title})).toBeVisible();
 await expect(page.getByText("Create a folder",{exact:true})).toHaveCount(0);
 await page.getByText("Share a resource",{exact:true}).click();
 const share=page.locator("form");
 await expect(share.getByLabel("Share in")).toHaveCount(0);
 await share.getByLabel("Title",{exact:true}).fill("New main-folder upload");
 await share.getByLabel("Resource type").selectOption("Worksheet");
 await share.getByLabel("Course or stage").selectOption("KS3");
 await share.getByLabel("File (PDF, DOCX or PPTX, up to 20 MB)").setInputFiles(file);
 await share.getByRole("checkbox").check();
 await share.getByRole("button",{name:"Share with department"}).click();
 await expect(page.getByRole("heading",{name:"New main-folder upload"})).toBeVisible();
});
