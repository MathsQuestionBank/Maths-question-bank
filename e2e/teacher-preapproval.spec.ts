import {expect,test,type Page} from "@playwright/test";
const uid="11111111-1111-4111-8111-111111111111";
type Options={owner?:boolean;verified?:boolean;claim?:boolean};
async function fixture(page:Page,{owner=false,verified=false,claim=false}:Options={}){
 const user={id:uid,aud:"authenticated",role:"authenticated",email:"teacher@example.test",app_metadata:{provider:"email"},user_metadata:{},
  ...(verified?{email_confirmed_at:"2026-12-08T10:00:00Z"}:{})};
 const token=[{alg:"HS256"},{exp:4102444800,sub:uid,role:"authenticated",aud:"authenticated"}].map(v=>Buffer.from(JSON.stringify(v)).toString("base64url")).join(".")+".test";
 const rows:{email:string;expires_at:string}[]=[];
 let calls=0,approved=owner;
 await page.addInitScript(({user,token})=>localStorage.setItem("sb-ljisttslifnyrbuybfud-auth-token",JSON.stringify({user,access_token:token,refresh_token:"fixture",expires_at:4102444800,expires_in:999999999,token_type:"bearer"})),{user,token});
 await page.route("https://ljisttslifnyrbuybfud.supabase.co/**",route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname;
  const json=(value:unknown)=>route.fulfill({json:value});
  if(path==="/auth/v1/user")return json(user);
  if(path==="/rest/v1/profiles")return json(url.searchParams.get("role")==="eq.member"?[]:[{role:owner?"owner":"member",approved}]);
  if(path.endsWith("/claim_teacher_preapproval")){calls++;approved=claim;return json(claim)}
  if(path.endsWith("/preapprove_teacher_emails")){
   const sent=req.postDataJSON().p_emails;
   expect(sent).toEqual(["staff@example.test","second@example.test"]);
   rows.push(...sent.map((email:string)=>({email,expires_at:"2027-01-07T10:00:00Z"})));
   return json(rows.length);
  }
  if(path.endsWith("/teacher_email_preapprovals")){
   if(req.method()==="DELETE"){const index=rows.findIndex(r=>r.email===url.searchParams.get("email")?.slice(3));return json(rows.splice(index,1))}
   return json(rows);
  }
  return json([]);
 });
 return ()=>calls;
}

test("owner can add a batch before signup and cancel an unused approval",async({page})=>{
 const calls=await fixture(page,{owner:true,verified:true});
 await page.goto("/account");
 await page.getByText("Preapprove teachers before they sign up",{exact:true}).click();
 await page.getByLabel("Teacher email addresses (one per line)").fill("Staff@example.test\nsecond@example.test\nstaff@example.test");
 await page.getByRole("button",{name:"Preapprove email addresses"}).click();
 await expect(page.getByText("2 email addresses preapproved. No invitations were sent.")).toBeVisible();
 await page.getByRole("button",{name:"Remove preapproval for staff@example.test"}).click();
 await expect(page.getByText("Unused preapproval removed.")).toBeVisible();
 await expect(page.getByRole("button",{name:"Remove preapproval for staff@example.test"})).toHaveCount(0);
 await expect(page.getByRole("button",{name:"Remove preapproval for second@example.test"})).toBeVisible();
 expect(calls()).toBe(0);
});

test("verified teacher's preapproval opens the site; the owner controls stay hidden",async({page})=>{
 const calls=await fixture(page,{verified:true,claim:true});await page.goto("/account");
 await expect(page.getByRole("button",{name:/Department Resources/})).toBeVisible();
 await expect(page.getByText("Preapprove teachers before they sign up",{exact:true})).toHaveCount(0);
 expect(calls()).toBe(1);
});

test("unverified accounts stay pending and never start a claim",async({page})=>{
 const calls=await fixture(page,{verified:false,claim:true});await page.goto("/");
 await expect(page.getByRole("heading",{name:"Account awaiting approval"})).toBeVisible();
 expect(calls()).toBe(0);
});

test("a verified address that was not preapproved still needs manual approval",async({page})=>{
 const calls=await fixture(page,{verified:true,claim:false});await page.goto("/");
 await expect(page.getByRole("heading",{name:"Account awaiting approval"})).toBeVisible();
 expect(calls()).toBe(1);
});
