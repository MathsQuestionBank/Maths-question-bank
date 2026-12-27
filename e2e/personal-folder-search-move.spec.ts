import {expect,test,type Page} from "@playwright/test";


const uid="22222222-2222-4222-8222-222222222222";
const qid="33333333-3333-4333-8333-333333333333";
const user={id:uid,aud:"authenticated",role:"authenticated",email:"teacher@example.test",app_metadata:{provider:"email",providers:["email"]},user_metadata:{},created_at:"2026-11-01T00:00:00Z"};
const date="2026-12-20T12:00:00Z";
const token=()=>{const b64=(o:object)=>Buffer.from(JSON.stringify(o)).toString("base64url");return b64({alg:"HS256",typ:"JWT"})+"."+b64({exp:4102444800,sub:uid,role:"authenticated",aud:"authenticated"})+".fixture"};


async function fixture(page:Page,failAssessment=false){
 const other="11111111-1111-4111-8111-111111111111";
 const assessments:any[]=[{id:other,created_by:uid,title:"Existing root assessment",configuration:{folder:"Unfiled",minutes:45},created_at:date,revision:1}];
 const links:any[]=[{assessment_id:other,question_id:qid,position:0}];
 const folders:{name:string}[]=[{name:"Revision"},{name:"year 9"}];
 const ks3folders:{id:string;name:string}[]=[{id:"99999999-9999-4999-8999-999999999999",name:"Homework"}];
 const worksheets:any[]=[{id:other,created_by:uid,title:"Existing root worksheet",year_group:7,question_ids:["ks3-original-7-1-1"],include_scaffolds:false,folder_id:null,created_at:date,updated_at:date}];
 for(let index=1;index<=3;index++){
  const id="11111111-1111-4111-8111-11111111112"+index;
  assessments.push({id,created_by:uid,title:"Practice "+index,configuration:{folder:index===1?"Revision":"year 9",minutes:45},created_at:date,revision:1});
  links.push({assessment_id:id,question_id:qid,position:0});
  worksheets.push({...worksheets[0],id,title:"Practice "+index,folder_id:index===1?null:ks3folders[0].id});
 }
 const ks3Writes:any[]=[];const assessmentWrites:any[]=[];let assessmentReads=0,worksheetReads=0;
 await page.addInitScript(({token,user})=>localStorage.setItem("sb-ljisttslifnyrbuybfud-auth-token",JSON.stringify({access_token:token,refresh_token:"dummy",expires_at:4102444800,expires_in:999999999,token_type:"bearer",user})),{token:token(),user});
 await page.route("https://ljisttslifnyrbuybfud.supabase.co/**",async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname;
  const reply=(data:unknown,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify(data)});
  if(path==="/auth/v1/user")return reply(user);
  if(path==="/rest/v1/profiles")return reply([{role:"member",approved:true}]);
  if(path==="/rest/v1/questions")return reply([{id:qid,question_number:"1",topic:"Algebra",skill:"Solving linear equations",assessment_objective:"AO1",marks:2,question_storage_path:null,mark_scheme_storage_path:null,metadata:{content_rights:"original",demo:true,id:"ORIGINAL-PRACTICE-01",tier:"Foundation",series:"Original practice",prompt:"Solve 3x + 7 = 25.",answer:"x = 6",calculator:false,tags:["Algebra"]}}]);
  if(path==="/rest/v1/assessment_folders"){
   if(req.method()==="POST"){const p=req.postDataJSON();expect(p.owner_id).toBe(uid);folders.push({name:p.name});return reply([],201);}
   return reply(folders);
  }
  if(path==="/rest/v1/assessments"){assessmentReads++;return reply(assessments);}
  if(path==="/rest/v1/assessment_questions")return reply(links);
  if(path==="/rest/v1/rpc/save_owned_assessment"){
   const p=req.postDataJSON();assessmentWrites.push(p);
   const existing=assessments.find(a=>a.id===p.p_id);
   if(failAssessment&&existing?.title==="Practice 2")return reply({code:"40001",message:"Concurrent change"},409);
   const id=existing?.id??"aaaaaaaa-aaaa-4aaa-8aaa-"+String(assessments.length).padStart(12,"0");
   const record={id,created_by:uid,title:p.p_title,configuration:p.p_configuration,created_at:date,revision:(existing?.revision??0)+1};
   if(existing){Object.assign(existing,record);for(let i=links.length-1;i>=0;i--)if(links[i].assessment_id===id)links.splice(i,1);}
   else assessments.push(record);
   links.push(...p.p_question_ids.map((question_id:string,position:number)=>({assessment_id:id,question_id,position})));
   return reply([{saved_id:id,saved_revision:record.revision}]);
  }
  if(path==="/rest/v1/ks3_worksheet_folders"){
   if(req.method()==="POST"){const p=req.postDataJSON();expect(p.owner_id).toBe(uid);const folder={id:"bbbbbbbb-bbbb-4bbb-8bbb-"+String(ks3folders.length).padStart(12,"0"),name:p.name};ks3folders.push(folder);return reply(folder,201);}
   return reply(ks3folders);
  }
  if(path==="/rest/v1/ks3_saved_worksheets"){
   if(req.method()==="POST"){const p=req.postDataJSON();ks3Writes.push(p);const row={...p,id:"cccccccc-cccc-4ccc-8ccc-"+String(worksheets.length).padStart(12,"0"),folder_id:p.folder_id??null,created_at:date,updated_at:date};worksheets.push(row);return reply(row,201);}
   if(req.method()==="PATCH"){const p=req.postDataJSON();ks3Writes.push(p);const row=worksheets.find(r=>"eq."+r.id===url.searchParams.get("id"));if(!row)return reply({},404);Object.assign(row,p);return reply(row);}
   worksheetReads++;return reply(worksheets);
  }
  return reply([]);
 });
 return {assessments,folders,worksheets,ks3folders,ks3Writes,assessmentWrites,get assessmentReads(){return assessmentReads},get worksheetReads(){return worksheetReads}};
}


test("teacher searches across KS4 folders and moves multiple selected private assessments",async({page,isMobile})=>{
 const data=await fixture(page);
 await page.goto("/ks4assessments");
 await page.getByRole("button",{name:"Revision (1 item)",exact:true}).click();
 await page.getByRole("searchbox",{name:"Find saved assessments"}).fill("Practice");
 await expect(page.getByText("Searching all personal folders · 3 results")).toBeVisible();
 const items=page.locator(".personal-file-open");
 await expect(items).toHaveCount(3);
 await expect(items.nth(1)).toContainText("year 9");
 if(isMobile){
  await page.getByRole("button",{name:"Select files",exact:true}).click();
  await items.nth(0).click();await items.nth(1).click();await items.nth(2).click();
 }else{
  await items.nth(0).click();await items.nth(2).click({modifiers:["Shift"]});
  await expect(items.nth(1)).toHaveAttribute("aria-pressed","true");
  await items.nth(1).click({modifiers:["Control"]});
  await expect(items.nth(1)).toHaveAttribute("aria-pressed","false");
  await expect(page.getByText("2 selected",{exact:true})).toBeVisible();
  await items.nth(1).click({modifiers:["Control"]});
 }
 await expect(page.getByText("3 selected",{exact:true})).toBeVisible();
 for(const item of await items.all())await expect(item).toHaveAttribute("aria-pressed","true");
 await page.getByRole("button",{name:"Move selected…",exact:true}).click();
 await page.getByLabel("Destination").selectOption("Unfiled");
 const reads=data.assessmentReads;
 await page.getByRole("button",{name:"Move selected files",exact:true}).click();
 await expect(page.getByText("3 assessment(s) moved.",{exact:true})).toBeVisible();
 expect(data.assessments.every(item=>item.configuration.folder==="Unfiled")).toBeTruthy();
 expect(data.assessments.map(item=>item.revision)).toEqual([1,2,2,2]);
 expect(data.assessments.map(item=>item.title)).toEqual(["Existing root assessment","Practice 1","Practice 2","Practice 3"]);
 expect(data.assessmentWrites.map(write=>({id:write.p_id,revision:write.p_expected_revision,folder:write.p_configuration.folder,questions:write.p_question_ids}))).toEqual(data.assessments.slice(1).map(item=>({id:item.id,revision:1,folder:"Unfiled",questions:[qid]})));
 expect(data.assessmentReads).toBe(reads+1);
});
test("teacher selects KS3 worksheets from search across personal folders and moves private copies",async({page})=>{
 const data=await fixture(page);
 await page.goto("/ks3worksheets");
 await page.getByRole("button",{name:"Homework (2 items)",exact:true}).click();
 await page.getByRole("searchbox",{name:"Find saved worksheets"}).fill("Practice");
 await expect(page.getByText("Searching all personal folders · 3 results")).toBeVisible();
 await expect(page.getByRole("button",{name:"Practice 1",exact:true})).toContainText("Personal resources");
 await page.getByRole("button",{name:"Select files",exact:true}).click();
 await page.getByRole("button",{name:"Practice 2",exact:true}).click();
 await page.getByRole("button",{name:"Practice 3",exact:true}).click();
 await page.getByRole("button",{name:"Move selected…",exact:true}).click();
 const reads=data.worksheetReads;
 await page.getByLabel("Destination").selectOption("Unfiled");
 await page.getByRole("button",{name:"Move selected files",exact:true}).click();
 await expect(page.getByText("2 worksheet(s) moved.",{exact:true})).toBeVisible();
 expect(data.worksheets.every(item=>item.folder_id===null)).toBeTruthy();
 expect(data.ks3Writes).toHaveLength(2);
 expect(data.worksheetReads).toBe(reads+1);
});

test("a failed assessment move does not stop the rest or silently overwrite",async({page})=>{
 const data=await fixture(page,true);
 await page.goto("/ks4assessments");
 await page.getByRole("searchbox",{name:"Find saved assessments"}).fill("Practice");
 await page.getByRole("button",{name:"Select files",exact:true}).click();
 for(const n of [1,2,3])await page.getByRole("button",{name:"Practice "+n,exact:true}).click();
 await page.getByRole("button",{name:"Move selected…",exact:true}).click();
 await page.getByLabel("Destination").selectOption("Unfiled");
 const reads=data.assessmentReads;
 await page.getByRole("button",{name:"Move selected files",exact:true}).click();
 await expect(page.getByText(/2 assessment\(s\) moved\. Could not move 1: Practice 2/)).toBeVisible();
 expect(data.assessments.slice(1).map(item=>item.configuration.folder)).toEqual(["Unfiled","year 9","Unfiled"]);
 expect(data.assessments.map(item=>item.revision)).toEqual([1,2,1,2]);
 expect(data.assessments.map(item=>item.title)).toEqual(["Existing root assessment","Practice 1","Practice 2","Practice 3"]);
 expect(data.assessmentWrites.map(write=>({id:write.p_id,revision:write.p_expected_revision,folder:write.p_configuration.folder,questions:write.p_question_ids}))).toEqual(data.assessments.slice(1).map(item=>({id:item.id,revision:1,folder:"Unfiled",questions:[qid]})));
 expect(data.assessmentReads).toBe(reads+1);
});
