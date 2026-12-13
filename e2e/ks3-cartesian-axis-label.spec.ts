import {expect,test} from "@playwright/test";

test("a Year 8 coordinate worksheet keeps x beside the horizontal axis on screen and in print",async({page,browserName},testInfo)=>{
 const id="11111111-1111-4111-8111-111111111111";
 const user={id,aud:"authenticated",role:"authenticated",email:"teacher@example.test",app_metadata:{provider:"email"},user_metadata:{}};
 const part=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString("base64url");
 const token=part({alg:"HS256",typ:"JWT"})+"."+part({sub:id,aud:"authenticated",role:"authenticated",exp:4102444800})+".fixture";
 await page.addInitScript(({user,token})=>localStorage.setItem("sb-ljisttslifnyrbuybfud-auth-token",JSON.stringify({user,access_token:token,refresh_token:"fixture",expires_at:4102444800,expires_in:99999999,token_type:"bearer"})),{user,token});
 await page.route("https://ljisttslifnyrbuybfud.supabase.co/**",route=>{
  const path=new URL(route.request().url()).pathname;
  return route.fulfill({json:path==="/auth/v1/user"?user:path==="/rest/v1/profiles"?[{role:"member",approved:true}]:[]});
 });
 await page.goto("/ks3resources");
 await page.getByLabel("Year group").selectOption("8");
 await page.getByLabel("Department topic").selectOption("8.4");
 await page.getByLabel("Search KS3 questions").fill("State the quadrant in which it lies");
 await page.getByRole("button",{name:"Add all shown",exact:true}).click();
 await page.getByRole("button",{name:"Preview worksheet",exact:true}).click();
 const svg=page.locator(".ks3-worksheet-preview").getByRole("img",{name:"Blank grid to plot P in the third quadrant"});
 const check=async()=>{
  await expect(svg).toBeVisible();
  const axis=svg.locator('line[x1="48"][x2="468"][y1="212"][y2="212"]');
  const label=svg.getByText("x",{exact:true});
  const a=await axis.boundingBox(),b=await label.boundingBox();
  expect(a).not.toBeNull();expect(b).not.toBeNull();
  if(!a||!b)return;
  expect(b.x).toBeGreaterThan(a.x+a.width);
  expect(Math.abs(b.y+b.height/2-a.y)).toBeLessThan(8);
 };
 await check();
 await page.emulateMedia({media:"print"});
 await check();
 if(browserName==="chromium"&&testInfo.project.name==="chromium"){
  await page.pdf({path:testInfo.outputPath("coordinate-worksheet.pdf"),format:"A4",printBackground:true});
 }
});
