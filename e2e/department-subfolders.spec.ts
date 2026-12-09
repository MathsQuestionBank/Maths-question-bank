import {expect,test,type Page} from "@playwright/test";
const rootName="Department Resources";
const owner="11111111-1111-4111-8111-111111111111";
const teacher="22222222-2222-4222-8222-222222222222";
const pending="33333333-3333-4333-8333-333333333333";
const folderId="44444444-4444-4444-8444-444444444444";
const folderName="Predicted 2027 rough guesses";
const year7="77777777-7777-4777-8777-777777777777";
const child="55555555-5555-4555-8555-555555555555";
const childName="Revision";
const rootFile={id:"root",title:"Existing department worksheet",description:"",category:"Worksheet",stage:"KS3",extension:"pdf",object_path:owner+"/root.pdf",created_at:"2026-12-08T00:00:00Z",folder_id:null,owner_id:owner};
function makePdf(){
 const stream="0.2 0.4 0.6 rg 20 20 110 40 re f";
 const objects=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",...Array(2).fill("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 130] /Resources << >> /Contents 5 0 R >>"),`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
 let pdf="%PDF-1.4\n";
 const offsets=objects.map((value,i)=>{const offset=pdf.length;pdf+=`${i+1} 0 obj\n${value}\nendobj\n`;return offset});
 const xref=pdf.length;
 return Buffer.from(pdf+`xref\n0 ${offsets.length+1}\n0000000000 65535 f \n`+offsets.map(offset=>String(offset).padStart(10,"0")+" 00000 n \n").join("")+`trailer\n<< /Size ${offsets.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
}
const file={name:"mock.pdf",mimeType:"application/pdf",buffer:makePdf()};
const tile=(page:Page,title:string)=>page.getByRole("button",{name:title+" (PDF)",exact:true});
async function openUploadPicker(page:Page){
 await page.getByRole("button",{name:"Folder options",exact:true}).click();
 const picker=page.waitForEvent("filechooser");
 await page.getByRole("button",{name:"Choose files to upload…",exact:true}).click();
 return picker;
}
async function chooseFiles(page:Page,files:Parameters<Awaited<ReturnType<typeof openUploadPicker>>["setFiles"]>[0]){
 const picker=await openUploadPicker(page);await picker.setFiles(files);
}
const foundation="66666666-6666-4666-8666-666666666666";
const practiceTitles=["Foundation Paper 2 – Practice","Foundation Paper 2 – Scheme","Foundation Paper 3 – Practice","Foundation Paper 3 – Scheme"];
const practiceRows=[
 ...practiceTitles.map((title,index)=>({...rootFile,id:"practice-"+index,title,folder_id:folderId,owner_id:index===3?owner:teacher})),
 ...["Practice","Scheme"].map((kind,index)=>({...rootFile,id:"existing-"+index,title:"Foundation Paper 1 – "+kind,folder_id:foundation,owner_id:teacher})),
];
const fixture=(oldSchema=false,withPractice=false,skipOnMove?:string)=>{
 const folders:Array<{id:string;name:string;parent_id:string|null}>=[
  {id:folderId,name:folderName,parent_id:null},{id:year7,name:"Year 7",parent_id:null},
  ...[8,9,10,11].map(year=>({id:`year-${year}`,name:`Year ${year}`,parent_id:null})),
 ];
 if(withPractice)folders.push({id:foundation,name:"Foundation",parent_id:folderId});
 const resources:Array<typeof rootFile|Record<string,unknown>>=[{...rootFile},...(withPractice?practiceRows.map(row=>({...row})):[])];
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
    if(req.method()==="PATCH"){
     const selector=url.searchParams.get("id")??"";
     const source=url.searchParams.get("folder_id");
     const patch=req.postDataJSON();
     expect(Object.keys(patch)).toEqual(["folder_id"]);
     expect(patch.folder_id===null||folders.some(f=>f.id===patch.folder_id)).toBe(true);
     if(selector.startsWith("in.(")){
      const ids=selector.slice(4,-1).split(",");
      expect(ids).not.toContain("root");
      expect(source).toBe("eq."+folderId);
      const matches=resources.filter(row=>row.id!==skipOnMove&&ids.includes(String(row.id))
       &&row.folder_id===folderId&&(id===owner||id===row.owner_id));
      matches.forEach(row=>{row.folder_id=patch.folder_id});
      return json(matches.map(row=>({id:row.id,folder_id:row.folder_id})));
     }
     expect(id).toBe(owner);
     expect(selector).toBe("eq.root");
     const resource=resources.find(row=>row.id==="root");
     const prior=resource?.folder_id;
     expect(source).toBe(prior?"eq."+prior:"is.null");
     resource!.folder_id=patch.folder_id;
     return json({id:"root",folder_id:patch.folder_id});
    }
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
    if(req.method()==="POST"){
     if(req.postData()?.includes("synthetic-failed-upload"))return route.fulfill({status:503,json:{message:"Fixture upload unavailable"}});
     paths.add(key);return json({Key:key});
    }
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
 await expect(tile(page,rootFile.title)).toBeVisible();
 for(const year of [7,8,9,10,11])await expect(page.getByRole("button",{name:`Year ${year}`,exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Year 7",exact:true}).click();
 const creation=page.getByRole("form",{name:"Create a department folder"});
 await page.getByRole("button",{name:"Folder options",exact:true}).click();
 await page.getByRole("button",{name:"New folder…",exact:true}).click();
 await creation.getByLabel("Folder name").fill(childName);
 await creation.getByRole("button",{name:"Create folder",exact:true}).click();
 await expect(page.getByText("Department folder created.")).toBeVisible();
 await page.getByRole("button",{name:"Revision",exact:true}).click();
 await expect(page.getByRole("heading",{name:childName,exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Folder options",exact:true}).click();
 await expect(page.getByRole("button",{name:"New folder…",exact:true})).toHaveCount(0);
 await page.keyboard.press("Escape");
 await page.getByRole("button",{name:"← Year 7",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Year 7",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"← Department Resources",exact:true}).click();
 const folder=page.getByRole("button",{name:new RegExp("^"+folderName)});
 await folder.click();
 await expect(page.getByRole("heading",{name:folderName,exact:true})).toBeVisible();
 await expect(page.getByText("Nothing shared in this folder yet.")).toBeVisible();
 await chooseFiles(page,{...file,name:"Higher Paper 1.pdf"});
 await expect(page.getByRole("dialog",{name:"Upload to "+folderName})).toBeVisible();
 await page.getByRole("button",{name:"Upload 1 file",exact:true}).click();
 await expect(tile(page,"Higher Paper 1")).toBeVisible();
 await expect(tile(page,rootFile.title)).toHaveCount(0);
 await page.getByRole("button",{name:"← Department Resources",exact:true}).click();
 await expect(tile(page,rootFile.title)).toBeVisible();
 await expect(tile(page,"Higher Paper 1")).toHaveCount(0);
 const colleague=await browser.newPage();
 const unapproved=await browser.newPage();
 try{
  await mock(colleague,teacher);
  for(const [path,landed] of [["/ks3worksheets","/ks3worksheets/department"],["/ks4assessments","/ks4assessments/department"]]){
   await colleague.goto(path);await colleague.getByRole("button",{name:/^Department Resources Shared with the department/}).click();
   await expect(colleague).toHaveURL(new RegExp(landed+"$"));
   await colleague.getByRole("button",{name:"Folder options",exact:true}).click();
   await expect(colleague.getByRole("button",{name:"New folder…",exact:true})).toHaveCount(0);
   await colleague.keyboard.press("Escape");
   await colleague.getByRole("button",{name:"Year 7",exact:true}).click();
   await colleague.getByRole("button",{name:"Revision",exact:true}).click();
   await expect(colleague.getByRole("heading",{name:childName,exact:true})).toBeVisible();
   await colleague.getByRole("button",{name:"← Year 7",exact:true}).click();
   await colleague.getByRole("button",{name:"← Department Resources",exact:true}).click();
   await colleague.getByRole("button",{name:new RegExp("^"+folderName)}).click();
   await expect(tile(colleague,"Higher Paper 1")).toBeVisible();
   const download=colleague.waitForEvent("download");
   await tile(colleague,"Higher Paper 1").hover();
   await colleague.getByRole("button",{name:"Options for Higher Paper 1"}).click();
   await colleague.getByRole("button",{name:"Download",exact:true}).click();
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
 await expect(tile(page,rootFile.title)).toBeVisible();
 await page.getByRole("button",{name:"Folder options",exact:true}).click();
 await expect(page.getByRole("button",{name:"New folder…",exact:true})).toHaveCount(0);
 await page.keyboard.press("Escape");
 await chooseFiles(page,{...file,name:"New main-folder upload.pdf"});
 await expect(page.getByRole("dialog",{name:"Upload to "+rootName})).toBeVisible();
 await page.getByRole("button",{name:"Upload 1 file",exact:true}).click();
 await expect(tile(page,"New main-folder upload")).toBeVisible();
});

test("dropping directly on a folder lets approved staff share several files with one confirmation",async({page})=>{
 await fixture()(page,teacher);
 await page.goto("/account/resources");
 const folder=page.getByRole("button",{name:new RegExp("^"+folderName)});
 await expect(folder).toBeVisible();
 const posted:string[]=[];
 page.on("request",r=>{if(new URL(r.url()).pathname==="/rest/v1/department_resources"&&r.method()==="POST")posted.push(r.url())});
 const transfer=await page.evaluateHandle(()=>{
  const dt=new DataTransfer();
  dt.items.add(new File(["%PDF synthetic"],"Foundation 1F.pdf",{type:"application/pdf"}));
  dt.items.add(new File(["%PDF synthetic"],"Foundation 1F worked mark scheme.pdf",{type:"application/pdf"}));
  dt.items.add(new File(["Synthetic"],"ineligible.txt",{type:"text/plain"}));
  return dt;
 });
 try{
  await folder.dispatchEvent("dragover",{dataTransfer:transfer});
  await folder.dispatchEvent("drop",{dataTransfer:transfer});
 }finally{await transfer.dispose()}
 const review=page.getByRole("region",{name:"Review files to share"});
 await expect(page.getByRole("dialog",{name:"Upload to "+folderName})).toBeVisible();
 await expect(review.getByText("Foundation 1F.pdf",{exact:true})).toBeVisible();
 await expect(review.getByText("Foundation 1F worked mark scheme.pdf",{exact:true})).toBeVisible();
 await expect(review.getByText(/ineligible.txt:/)).toBeVisible();
 await expect(tile(page,"Foundation 1F")).toHaveCount(0);
 expect(posted).toEqual([]);
 await review.getByRole("button",{name:"Upload 2 files"}).click();
 await expect(page.getByText("2 of 2 files shared with the department.")).toBeVisible();
 await expect(tile(page,"Foundation 1F")).toBeVisible();
 await expect(tile(page,"Foundation 1F worked mark scheme")).toBeVisible();
 await expect(tile(page,rootFile.title)).toHaveCount(0);
});

test("the multi-file picker allows cancel, then reports a partial failure without retrying successful uploads",async({page})=>{
 await fixture()(page,teacher);
 const posts:string[]=[];
 page.on("request",r=>{if(r.method()==="POST"&&new URL(r.url()).pathname==="/rest/v1/department_resources")posts.push(r.postDataJSON().title)});
 await page.goto("/account/resources");
 await page.getByRole("button",{name:new RegExp("^"+folderName)}).click();
 const chosen=[{...file,name:"Good worksheet.pdf"},{...file,name:"Failed worksheet.pdf",buffer:Buffer.from("%PDF synthetic-failed-upload")}];
 const review=page.getByRole("region",{name:"Review files to share"});
 await chooseFiles(page,chosen);
 await review.getByRole("button",{name:"Cancel batch"}).click();
 expect(posts).toEqual([]);
 await chooseFiles(page,chosen);
 await review.getByRole("button",{name:"Upload 2 files"}).click();
 await expect(page.getByText("1 of 2 files shared with the department.")).toBeVisible();
 await expect(page.getByRole("alert")).toContainText("Failed worksheet.pdf");
 await expect(tile(page,"Good worksheet")).toBeVisible();
 expect(posts).toEqual(["Good worksheet"]);
});

test("one picker and one confirmation upload a full six-paper pack and six schemes",async({page,isMobile})=>{
 await fixture()(page,teacher);
 const received:Record<string,unknown>[]=[];
 page.on("request",r=>{if(r.method()==="POST"&&new URL(r.url()).pathname==="/rest/v1/department_resources")received.push(r.postDataJSON())});
 await page.goto("/account/resources");
 await page.getByRole("button",{name:new RegExp("^"+folderName)}).click();
 const files=["1F","2F","3F","1H","2H","3H"].flatMap(code=>[
  {...file,name:`${code} early practice.pdf`},{...file,name:`${code} worked mark scheme.pdf`}
 ]);
 await chooseFiles(page,files);
 expect(received).toHaveLength(0);
 await page.getByRole("region",{name:"Review files to share"}).getByRole("button",{name:"Upload 12 files"}).click();
 await expect(page.getByText("12 of 12 files shared with the department.")).toBeVisible();
 expect(received).toHaveLength(12);
 expect(received.filter(row=>row.category==="Mark scheme")).toHaveLength(6);
 expect(received.every(row=>row.folder_id===folderId)).toBe(true);
 const tiles=page.getByRole("region",{name:"Folder contents"}).getByRole("button",{name:/\(PDF\)$/});
 await expect(tiles).toHaveCount(12);
 expect(await tiles.first().evaluate(el=>el.getBoundingClientRect().bottom<window.innerHeight)).toBe(true);
 if(!isMobile)expect(await tiles.last().evaluate(el=>el.getBoundingClientRect().bottom<window.innerHeight)).toBe(true);
 await expect(page.getByRole("form")).toHaveCount(0);
});

test("folder explorer opens PDF inline, downloads separately and moves files without uploading a copy",async({page,isMobile})=>{
 await fixture()(page,owner);
 await page.goto("/account/resources");
 const root=tile(page,rootFile.title);
 await expect(root).toBeVisible();
 expect(await root.evaluate(el=>el.getBoundingClientRect().bottom<window.innerHeight)).toBe(true);
 if(isMobile)await root.tap();
 else{
  await root.click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await root.dblclick();
 }
 const preview=page.getByRole("dialog",{name:rootFile.title});
 await expect(preview.locator("canvas[aria-label='PDF page 1']")).toBeVisible();
 await preview.getByRole("button",{name:"Next page"}).click();
 await expect(preview.locator("canvas[aria-label='PDF page 2']")).toBeVisible();
 const download=page.waitForEvent("download");
 await preview.getByRole("button",{name:"Download PDF"}).click();
 expect((await download).suggestedFilename()).toBe(rootFile.title+".pdf");
 await preview.getByRole("button",{name:"Close",exact:true}).click();
 if(isMobile)await page.getByRole("button",{name:"Options for "+rootFile.title}).tap();
 else await root.click({button:"right"});
 const menu=page.getByRole("group",{name:"File actions"});
 await menu.getByRole("button",{name:"Move to folder…"}).click();
 const move=page.getByRole("dialog",{name:"Move to folder"});
 await move.getByLabel("Destination").selectOption(folderId);
 await move.getByRole("button",{name:"Move file"}).click();
 await expect(page.getByText("File moved to "+folderName+".")).toBeVisible();
 await expect(root).toHaveCount(0);
 await page.getByRole("button",{name:folderName,exact:true}).click();
 await expect(root).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test("right-clicking empty space creates a folder and dropping on the open area starts one review",async({page,isMobile})=>{
 test.skip(isMobile,"Desktop context menu; phone folder menu and picker are checked separately.");
 await fixture()(page,owner);
 await page.goto("/account/resources");
 await page.getByRole("button",{name:"Year 7",exact:true}).click();
 const contents=page.getByRole("region",{name:"Folder contents"});
 await contents.click({button:"right",position:{x:12,y:118}});
 await page.getByRole("button",{name:"New folder…",exact:true}).click();
 const creation=page.getByRole("dialog",{name:"New folder"});
 await creation.getByLabel("Folder name").fill(childName);
 await creation.getByRole("button",{name:"Create folder",exact:true}).click();
 await expect(page.getByRole("button",{name:childName,exact:true})).toBeVisible();
 await page.getByRole("button",{name:"← Department Resources",exact:true}).click();
 await page.getByRole("button",{name:folderName,exact:true}).click();
 const transfer=await page.evaluateHandle(()=>{const dt=new DataTransfer();dt.items.add(new File(["%PDF sample"],"A worksheet.pdf",{type:"application/pdf"}));return dt});
 try{
  await contents.dispatchEvent("dragover",{dataTransfer:transfer});
  await contents.dispatchEvent("drop",{dataTransfer:transfer});
 }finally{await transfer.dispose()}
 await expect(page.getByRole("dialog",{name:"Upload to "+folderName})).toBeVisible();
 await page.getByRole("button",{name:"Upload 1 file",exact:true}).click();
 await expect(tile(page,"A worksheet")).toBeVisible();
});

test("select a run of Foundation PDFs with Shift or phone Select mode and move in one confirmed request",async({page,isMobile})=>{
 await fixture(false,true)(page,owner);
 const operations:Array<{ids:string|null;source:string|null;destination:string}>=[];
 page.on("request",req=>{
  const url=new URL(req.url());
  if(req.method()==="PATCH"&&url.pathname==="/rest/v1/department_resources")operations.push({ids:url.searchParams.get("id"),source:url.searchParams.get("folder_id"),destination:req.postDataJSON().folder_id});
 });
 await page.goto("/account/resources");
 await page.getByRole("button",{name:folderName,exact:true}).click();
 if(isMobile){
  await page.getByRole("button",{name:"Select",exact:true}).tap();
  for(const title of practiceTitles)await tile(page,title).tap();
 }else{
  await tile(page,practiceTitles[0]).click();
  await tile(page,practiceTitles[3]).click({modifiers:["Shift"]});
  await tile(page,practiceTitles[1]).click({modifiers:["Control"]});
  await expect(page.getByText("3 selected",{exact:true})).toBeVisible();
  await tile(page,practiceTitles[1]).click({modifiers:["Control"]});
 }
 await expect(page.getByText("4 selected",{exact:true})).toBeVisible();
 for(const title of practiceTitles)await expect(tile(page,title)).toHaveAttribute("aria-pressed","true");
 if(isMobile)await page.getByRole("button",{name:"Move selected…",exact:true}).tap();
 else{
  await tile(page,practiceTitles[0]).click({button:"right"});
  await page.getByRole("group",{name:"File actions"}).getByRole("button",{name:"Move selected…",exact:true}).click();
 }
 const dialog=page.getByRole("dialog",{name:"Move selected files"});
 await dialog.getByLabel("Destination").selectOption(foundation);
 expect(operations).toEqual([]);
 await dialog.getByRole("button",{name:"Move 4 files",exact:true}).click();
 await expect(page.getByText("4 files moved to "+folderName+" / Foundation.")).toBeVisible();
 expect(operations).toEqual([{ids:"in.(practice-0,practice-1,practice-2,practice-3)",source:"eq."+folderId,destination:foundation}]);
 for(const title of practiceTitles)await expect(tile(page,title)).toHaveCount(0);
 await page.getByRole("button",{name:"Foundation",exact:true}).click();
 for(const title of practiceTitles)await expect(tile(page,title)).toBeVisible();
 for(const kind of ["Practice","Scheme"])await expect(tile(page,"Foundation Paper 1 – "+kind)).toBeVisible();
 await expect(page.getByRole("region",{name:"Folder contents"}).getByRole("button",{name:/Foundation Paper.*\(PDF\)/})).toHaveCount(6);
});

test("bulk selection excludes a colleague’s file and shows a partial move without claiming all succeeded",async({page})=>{
 await fixture(false,true,"practice-1")(page,teacher);
 await page.goto("/account/resources");
 await page.getByRole("button",{name:folderName,exact:true}).click();
 await page.getByRole("button",{name:"Select",exact:true}).click();
 await tile(page,practiceTitles[0]).click();
 await tile(page,practiceTitles[1]).click();
 await tile(page,practiceTitles[3]).click();
 await expect(tile(page,practiceTitles[3])).not.toHaveAttribute("aria-pressed","true");
 await expect(page.getByText("2 selected",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Move selected…",exact:true}).click();
 const dialog=page.getByRole("dialog",{name:"Move selected files"});
 await dialog.getByLabel("Destination").selectOption(foundation);
 await dialog.getByRole("button",{name:"Move 2 files",exact:true}).click();
 await expect(page.getByRole("alert")).toContainText("1 of 2 files moved.");
 await expect(tile(page,practiceTitles[0])).toHaveCount(0);
 await expect(tile(page,practiceTitles[1])).toBeVisible();
 await expect(tile(page,practiceTitles[3])).toBeVisible();
});

test("desktop drag of selected files preselects the drop folder without moving before confirmation",async({page,isMobile})=>{
 test.skip(isMobile,"Phones use Select and Move selected.");
 await fixture(false,true)(page,owner);
 await page.goto("/account/resources");
 await page.getByRole("button",{name:folderName,exact:true}).click();
 const first=tile(page,practiceTitles[0]);
 await first.click();
 await tile(page,practiceTitles[1]).click({modifiers:["Shift"]});
 const destination=page.getByRole("button",{name:"Foundation",exact:true});
 const operations:string[]=[];
 page.on("request",req=>{if(req.method()==="PATCH")operations.push(req.url())});
 await first.dragTo(destination);
 const dialog=page.getByRole("dialog",{name:"Move selected files"});
 await expect(dialog.getByLabel("Destination")).toHaveValue(foundation);
 await dialog.getByRole("button",{name:"Close",exact:true}).click();
 expect(operations).toHaveLength(0);
 await expect(first).toBeVisible();
});
