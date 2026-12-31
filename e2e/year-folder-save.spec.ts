import {expect,test,type Page} from "@playwright/test";
import {openSavedResource} from "./open-saved-resource";

const uid="22222222-2222-4222-8222-222222222222";
const qid="33333333-3333-4333-8333-333333333333";
const secondQid="44444444-4444-4444-8444-444444444444";
const user={id:uid,aud:"authenticated",role:"authenticated",email:"teacher@example.test",app_metadata:{provider:"email",providers:["email"]},user_metadata:{},created_at:"2026-11-01T00:00:00Z"};
const date="2026-12-20T12:00:00Z";
const token=()=>{const b64=(o:object)=>Buffer.from(JSON.stringify(o)).toString("base64url");return b64({alg:"HS256",typ:"JWT"})+"."+b64({exp:4102444800,sub:uid,role:"authenticated",aud:"authenticated"})+".fixture"};
const selector=(page:Page)=>page.getByRole("combobox",{name:"Save to year folder (optional)"});

async function fixture(page:Page,extraQuestion=false){
 const other="11111111-1111-4111-8111-111111111111";
 const assessments:any[]=[{id:other,created_by:uid,title:"Existing root assessment",configuration:{folder:"Unfiled",minutes:45},created_at:date,revision:1}];
 const links:any[]=[{assessment_id:other,question_id:qid,position:0}];
 const folders:{name:string}[]=[{name:"Revision"},{name:"year 9"}];
 const ks3folders:{id:string;name:string}[]=[{id:"99999999-9999-4999-8999-999999999999",name:"Homework"}];
 const worksheets:any[]=[{id:other,created_by:uid,title:"Existing root worksheet",year_group:7,question_ids:["ks3-original-7-1-1"],include_scaffolds:false,folder_id:null,created_at:date,updated_at:date}];
 const ks3Writes:any[]=[];
 await page.addInitScript(({token,user})=>localStorage.setItem("sb-ljisttslifnyrbuybfud-auth-token",JSON.stringify({access_token:token,refresh_token:"dummy",expires_at:4102444800,expires_in:999999999,token_type:"bearer",user})),{token:token(),user});
 await page.route("https://ljisttslifnyrbuybfud.supabase.co/**",async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname;
  const reply=(data:unknown,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify(data)});
  if(path==="/auth/v1/user")return reply(user);
  if(path==="/rest/v1/profiles")return reply([{role:"member",approved:true}]);
  if(path==="/rest/v1/questions"){
   const first={id:qid,question_number:"1",topic:"Algebra",skill:"Solving linear equations",assessment_objective:"AO1",marks:2,question_storage_path:null,mark_scheme_storage_path:null,metadata:{content_rights:"original",demo:true,id:"ORIGINAL-PRACTICE-01",tier:"Foundation",series:"Original practice",prompt:"Solve 3x + 7 = 25.",answer:"x = 6",calculator:false,tags:["Algebra"]}};
   return reply(extraQuestion?[first,{...first,id:secondQid,question_number:"2",metadata:{...first.metadata,id:"ORIGINAL-PRACTICE-02",prompt:"Solve 2x + 5 = 13.",answer:"x = 4"}}]:[first]);
  }
  if(path==="/rest/v1/assessment_folders"){
   if(req.method()==="POST"){const p=req.postDataJSON();expect(p.owner_id).toBe(uid);folders.push({name:p.name});return reply([],201);}
   return reply(folders);
  }
  if(path==="/rest/v1/assessments")return reply(assessments);
  if(path==="/rest/v1/assessment_questions")return reply(links);
  if(path==="/rest/v1/rpc/save_owned_assessment"){
   const p=req.postDataJSON();
   const existing=assessments.find(a=>a.id===p.p_id);
   if(existing)expect(p.p_expected_revision).toBe(existing.revision);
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
   return reply(worksheets);
  }
  return reply([]);
 });
 return {assessments,links,folders,worksheets,ks3folders,ks3Writes};
}

test("approved teacher can opt into a KS4 personal year folder without moving other assessments",async({page})=>{
 const data=await fixture(page);
 await page.goto("/");
 await expect(page.getByText("1 question records match your filters")).toBeVisible();
 await page.getByRole("button",{name:"+ Add",exact:true}).click();
 await page.getByRole("button",{name:"Open assessment builder →"}).click();
 await expect(selector(page)).toHaveValue("");
 await expect(selector(page).locator("option")).toHaveText(["Folder (optional)","Year 7","Year 8","Year 9","Year 10","Year 11","Revision"]);
 await page.getByLabel("Assessment title").fill("Default root save");
 await page.getByRole("button",{name:"Save to my account",exact:true}).click();
 await expect(page.locator(".builder-save-status")).toHaveText("Saved to your account");
 await expect.poll(()=>data.assessments.length).toBe(2);
 expect(data.assessments[1].configuration.folder).toBe("Unfiled");
 expect(data.folders).toEqual([{name:"Revision"},{name:"year 9"}]);
 await selector(page).selectOption("Year 10");
 expect(data.folders).toEqual([{name:"Revision"},{name:"year 9"}]); // selecting alone has no side effects
 await page.getByLabel("Assessment title").fill("Year 10 practice");
 await page.getByRole("button",{name:"Save as new assessment",exact:true}).click();
 await expect(page.locator(".builder-save-status")).toHaveText("Saved to your account · Year 10");
 await expect(selector(page)).toHaveValue("");
 expect(data.folders).toEqual([{name:"Revision"},{name:"year 9"},{name:"Year 10"}]);
 expect(data.assessments[2].configuration.folder).toBe("Year 10");
 expect(data.assessments.slice(0,2).map(a=>a.configuration.folder)).toEqual(["Unfiled","Unfiled"]);
 await page.getByRole("navigation",{name:"Main navigation"}).getByRole("button",{name:"KS4 Assessments",exact:true}).click();
 await expect(page.getByRole("button",{name:"Existing root assessment",exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Default root save",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Year 10 (1 item)",exact:true}).click();
 await expect(page.getByRole("button",{name:"Year 10 practice",exact:true})).toBeVisible();
 await openSavedResource(page,"Year 10 practice");
 await expect(selector(page)).toHaveValue("");
 await page.getByLabel("Assessment title").fill("Year 10 practice updated");
 await page.getByRole("button",{name:"Save changes to my account",exact:true}).click();
 await expect(page.locator(".builder-save-status")).toHaveText("Saved to your account");
 expect(data.assessments[2].configuration.folder).toBe("Year 10");
 expect(data.folders.length).toBe(3);
 await selector(page).selectOption("Year 9");
 await page.getByLabel("Assessment title").fill("Existing year folder");
 await page.getByRole("button",{name:"Save as new assessment",exact:true}).click();
 await expect(page.locator(".builder-save-status")).toHaveText("Saved to your account · year 9");
 expect(data.assessments[3].configuration.folder).toBe("year 9");
 expect(data.folders.length).toBe(3);
 await selector(page).selectOption("Revision");
 await page.getByLabel("Assessment title").fill("Revision folder assessment");
 await page.getByRole("button",{name:"Save as new assessment",exact:true}).click();
 await expect(page.locator(".builder-save-status")).toHaveText("Saved to your account · Revision");
 expect(data.assessments[4].configuration.folder).toBe("Revision");
 expect(data.folders.length).toBe(3);
});

test("KS3 optional year folders save the worksheet to the chosen private folder",async({page})=>{
 const data=await fixture(page);
 await page.goto("/ks3resources");
 await page.getByRole("checkbox",{name:"Include in worksheet"}).first().check();
 await page.getByRole("button",{name:"Preview worksheet",exact:true}).click();
 await page.getByLabel("KS3 worksheet title").fill("Year 7 folder worksheet");
 await expect(selector(page)).toHaveValue("");
 await selector(page).selectOption("Year 7");
 await expect(selector(page).locator("option",{hasText:"Homework"})).toHaveCount(1);
 expect(data.ks3folders.map(f=>f.name)).toEqual(["Homework"]);
 await page.getByRole("button",{name:"Save to KS3 Worksheets",exact:true}).click();
 await expect(page.getByRole("status").filter({hasText:"Saved to KS3 Worksheets · Year 7."})).toBeVisible();
 expect(data.ks3folders.map(f=>f.name)).toEqual(["Homework","Year 7"]);
 expect(data.worksheets[1].folder_id).toBe(data.ks3folders[1].id);
 expect(data.worksheets[0].folder_id).toBeNull();
 await expect(selector(page)).toHaveValue("");
 await page.getByRole("button",{name:"Update KS3 worksheet",exact:true}).click();
 await expect(page.getByRole("status").filter({hasText:"You can reopen it from the KS3 Worksheets tab."})).toBeVisible();
 expect(data.ks3Writes[1]).not.toHaveProperty("folder_id");
 expect(data.worksheets[1].folder_id).toBe(data.ks3folders[1].id);
 await page.goto("/ks3worksheets");
 await expect(page.getByRole("button",{name:"Existing root worksheet",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Year 7 (1 item)",exact:true}).click();
 await expect(page.getByRole("button",{name:"Year 7 folder worksheet",exact:true})).toBeVisible();
 await page.goto("/ks3resources");
 await page.getByRole("checkbox",{name:"Include in worksheet"}).first().check();
 await page.getByRole("button",{name:"Preview worksheet",exact:true}).click();
 await page.getByLabel("KS3 worksheet title").fill("Default worksheet");
 await expect(selector(page)).toHaveValue("");
 await page.getByRole("button",{name:"Save to KS3 Worksheets",exact:true}).click();
 await expect(page.getByRole("status").filter({hasText:"You can reopen it from the KS3 Worksheets tab."})).toBeVisible();
 expect(data.worksheets[2].folder_id).toBeNull();
 expect(data.ks3folders.length).toBe(2);
 await selector(page).selectOption("Homework");
 await page.getByRole("button",{name:"Update KS3 worksheet",exact:true}).click();
 await expect(page.getByRole("status").filter({hasText:"Saved to KS3 Worksheets · Homework."})).toBeVisible();
 expect(data.worksheets[2].folder_id).toBe(data.ks3folders[0].id);
 expect(data.ks3folders.length).toBe(2);
});

test("returning to a saved draft through navigation and history updates the same assessment",async({page})=>{
 const data=await fixture(page,true);
 const original=data.assessments[0];
 original.configuration.folder="Revision";
 await page.goto("/ks4assessments");
 const nav=page.getByRole("navigation",{name:"Main navigation"});
 await page.getByRole("button",{name:"Revision (1 item)",exact:true}).click();
 await openSavedResource(page,"Existing root assessment");
 await expect(page.getByRole("button",{name:"Save changes to my account",exact:true})).toBeEnabled();
 await page.getByLabel("Assessment title").fill("Updated assessment");
 await selector(page).selectOption("Year 9");
 await nav.getByRole("button",{name:"KS4 Question Bank",exact:true}).click();
 await expect(page.getByText("2 question records match your filters")).toBeVisible();
 await page.getByRole("button",{name:"+ Add",exact:true}).click();
 // Back and forward must retain the title, new question and intended destination.
 await page.goBack();
 await expect(page.getByLabel("Assessment title")).toHaveValue("Updated assessment");
 await expect(selector(page)).toHaveValue("Year 9");
 await expect(page.getByRole("button",{name:"Save changes to my account",exact:true})).toBeEnabled();
 await page.goForward();
 await expect(page.getByText("2 question records match your filters")).toBeVisible();
 await page.getByRole("button",{name:"Open assessment builder →"}).click();
 await expect(page.getByLabel("Assessment title")).toHaveValue("Updated assessment");
 await expect(selector(page)).toHaveValue("Year 9");
 await page.getByRole("button",{name:"Save changes to my account",exact:true}).click();
 await expect(page.locator(".builder-save-status")).toHaveText("Saved to your account · year 9");
 expect(data.assessments).toHaveLength(1);
 expect(original.revision).toBe(2);
 expect(original.title).toBe("Updated assessment");
 expect(original.configuration.folder).toBe("year 9");
 expect(data.links.map(link=>link.question_id)).toEqual([qid,secondQid]);
 // Starting a fresh assessment explicitly clears the previous identity.
 await page.getByRole("button",{name:"Start new assessment",exact:true}).click();
 await expect(page.getByRole("button",{name:"Save to my account",exact:true})).toBeDisabled();
 await nav.getByRole("button",{name:"KS4 Question Bank",exact:true}).click();
 await page.getByRole("button",{name:"+ Add",exact:true}).first().click();
 await page.getByRole("button",{name:"Open assessment builder →"}).click();
 await page.getByLabel("Assessment title").fill("Separate assessment");
 await page.getByRole("button",{name:"Save to my account",exact:true}).click();
 await expect(page.locator(".builder-save-status")).toHaveText("Saved to your account");
 expect(data.assessments).toHaveLength(2);
 expect(original.revision).toBe(2);
 // Opening another saved assessment also replaces the active identity.
 await nav.getByRole("button",{name:"KS4 Assessments",exact:true}).click();
 await page.getByRole("button",{name:"← Personal resources",exact:true}).click();
 await page.getByRole("button",{name:"year 9 (1 item)",exact:true}).click();
 await openSavedResource(page,"Updated assessment");
 await page.getByLabel("Assessment title").fill("Updated again");
 await nav.getByRole("button",{name:"KS4 Question Bank",exact:true}).click();
 await nav.getByRole("button",{name:"KS4 Assessment Builder",exact:true}).click();
 await expect(selector(page)).toHaveValue("");
 await page.getByRole("button",{name:"Save changes to my account",exact:true}).click();
 await expect(page.locator(".builder-save-status")).toHaveText("Saved to your account");
 expect(data.assessments).toHaveLength(2);
 expect(original.revision).toBe(3);
 expect(data.assessments[1].revision).toBe(1);
 expect(original.configuration.folder).toBe("year 9");
});

test("Year 7 applied problem-solving sets include built-in scaffolds, save and preserve old worksheets",async({page})=>{
 const data=await fixture(page);
 await page.goto("/ks3resources");
 await page.getByLabel("Department topic").selectOption("7.15");
 await page.getByLabel("Teaching mini-step").selectOption("7.15-p5");
 const cards=page.locator(".ks3-question");
 await expect(cards).toHaveCount(3);
 await expect(cards.nth(0)).toContainText("8x + 12 = 4(__x + __)");
 await expect(cards.nth(1)).toContainText("Find its width in terms of x.");
 await expect(cards.nth(1).getByRole("img",{name:/Rectangle 1: Area/})).toBeVisible();
 await expect(cards.nth(1).getByRole("img",{name:/Rectangle 1: Area/})).not.toContainText("2x + 3");
 await expect(cards.nth(2)).toContainText("highest common numerical factor");
 await page.getByLabel("Include previous practice questions").check();
 await expect(cards).toHaveCount(6);
 await page.getByLabel("Include previous practice questions").uncheck();
 await expect(cards).toHaveCount(3);
 await page.getByLabel("Difficulty").selectOption("Developing");
 await expect(cards).toHaveCount(1);
 await cards.getByRole("button",{name:"Show answer",exact:true}).click();
 await expect(cards.locator(".ks3-solution")).toContainText("2x + 3");
 await cards.getByRole("checkbox",{name:"Include in worksheet"}).check();
 await page.getByRole("button",{name:"Preview worksheet",exact:true}).click();
 await expect(page.locator(".ks3-worksheet-preview .ks3-prompt")).toContainText("Find its width");
 await expect(page.getByRole("img",{name:/Rectangle 1: Area/})).toBeVisible();
 await page.getByLabel("KS3 worksheet title").fill("Applied factorising");
 await page.getByRole("button",{name:"Save to KS3 Worksheets",exact:true}).click();
 await expect(page.getByRole("status").filter({hasText:"Saved to KS3 Worksheets"})).toBeVisible();
 expect(data.worksheets[1].question_ids).toEqual(["ks3-applied-7-15-5-developing"]);
 expect(data.worksheets[0].question_ids).toEqual(["ks3-original-7-1-1"]);
 await page.goto("/ks3worksheets");
 await openSavedResource(page,"Existing root worksheet",/\/ks3resources$/);
 await expect(page.locator(".ks3-worksheet-preview .ks3-prompt")).toContainText("A number sequence starts 6, 10, 14, 18.");
 await page.goto("/ks3worksheets");
 await openSavedResource(page,"Applied factorising",/\/ks3resources$/);
 await expect(page.locator(".ks3-worksheet-preview .ks3-prompt")).toContainText("Find its width");
 await expect(page.getByRole("img",{name:/Rectangle 1: Area/})).toBeVisible();
});
