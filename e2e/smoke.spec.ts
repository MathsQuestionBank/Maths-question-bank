import { test, expect } from "@playwright/test";

test("built application renders an authentication screen without a blank page", async ({ page }) => {
 const runtimeErrors:string[]=[];
 page.on("pageerror",error=>runtimeErrors.push(error.message));
 await page.goto("/",{waitUntil:"domcontentloaded"});
 await expect(page.getByRole("heading",{name:"Maths Question Bank"})).toBeVisible({timeout:15000});
 await expect(page.getByLabel("Email address")).toBeVisible();
 await expect(page.getByLabel("Password")).toBeVisible();
 await expect(page.locator(".auth-masthead")).toHaveCSS("background-color","rgb(246, 229, 237)");
 await expect(page.locator(".auth-brand-wrap")).toHaveCSS("background-color","rgb(246, 229, 237)");
 await expect(page.locator(".auth-page")).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
 await expect(page.getByRole("heading",{name:"Welcome back"})).toBeVisible();
 await expect(page.getByRole("navigation",{name:"Main navigation"})).toHaveCount(0);
 expect(runtimeErrors).toEqual([]);
});

test("new authentication page is usable on small mobile screens",async({page})=>{
 await page.setViewportSize({width:360,height:720});
 await page.goto("/");
 await expect(page.getByRole("heading",{name:"Maths Question Bank"})).toBeVisible();
 await expect(page.getByRole("heading",{name:"Welcome back"})).toBeVisible();
 await expect(page.getByLabel("Email address")).toBeVisible();
 await expect(page.getByLabel("Password")).toBeVisible();
 await expect(page.getByRole("button",{name:"Sign in"})).toBeVisible();
 const widths=await page.evaluate(()=>({page:document.documentElement.scrollWidth,screen:window.innerWidth}));
 expect(widths.page).toBeLessThanOrEqual(widths.screen);
 await page.getByRole("button",{name:"New teacher? Create an account"}).click();
 await expect(page.getByRole("heading",{name:"Create your account"})).toBeVisible();
 await expect(page.getByLabel("Confirm password")).toBeVisible();
});


test("password visibility is optional, preserves input and resets between sign-in and registration",async({page})=>{
 await page.goto("/");
 const password=page.getByLabel("Password",{exact:true});
 await expect(password).toHaveAttribute("type","password");
 await expect(password).toHaveAttribute("autocomplete","current-password");
 const value="NotARealPassword123!";
 await password.fill(value);
 const field=page.locator(".auth-password-field").filter({has:password});
 await field.getByRole("button",{name:"Show characters"}).click();
 await expect(password).toHaveAttribute("type","text");
 await expect(password).toHaveValue(value);
 await expect(page.getByRole("heading",{name:"Welcome back"})).toBeVisible();
 await field.getByRole("button",{name:"Hide characters"}).click();
 await expect(password).toHaveAttribute("type","password");
 await expect(password).toHaveValue(value);
 await field.getByRole("button",{name:"Show characters"}).focus();
 await page.keyboard.press("Space");
 await expect(password).toHaveAttribute("type","text");
 await page.getByRole("button",{name:"New teacher? Create an account"}).click();
 await expect(password).toHaveAttribute("type","password");
 await expect(password).toHaveAttribute("autocomplete","new-password");
 await expect(password).toHaveValue("");
 const confirm=page.getByLabel("Confirm password",{exact:true});
 await confirm.fill(value);
 const confirmField=page.locator(".auth-password-field").filter({has:confirm});
 await confirmField.getByRole("button",{name:"Show characters"}).click();
 await expect(confirm).toHaveAttribute("type","text");
 await expect(password).toHaveAttribute("type","password");
 await page.getByRole("button",{name:"Already have an account? Sign in"}).click();
 await expect(password).toHaveAttribute("type","password");
 await expect(confirm).toHaveCount(0);
 await page.getByRole("button",{name:"Forgot password?"}).click();
 await expect(page.getByRole("heading",{name:"Reset your password"})).toBeVisible();
 await expect(page.getByRole("button",{name:"Show characters"})).toHaveCount(0);
 await page.getByRole("button",{name:"Back to sign in"}).click();
 await expect(password).toHaveAttribute("type","password");
});

test("new password and confirmation are independently masked on the recovery form",async({page})=>{
 await page.goto("/#type=recovery");
 await expect(page.getByRole("heading",{name:"Set your password"})).toBeVisible();
 const password=page.getByLabel("New password",{exact:true});
 const confirm=page.getByLabel("Confirm new password",{exact:true});
 await expect(password).toHaveAttribute("type","password");
 await expect(confirm).toHaveAttribute("type","password");
 await password.fill("ExampleOnly12345!");
 await page.locator(".auth-password-field").filter({has:password}).getByRole("button",{name:"Show characters"}).click();
 await expect(password).toHaveAttribute("type","text");
 await expect(confirm).toHaveAttribute("type","password");
 await expect(password).toHaveValue("ExampleOnly12345!");
 await expect(page.getByRole("button",{name:"Save password"})).toBeVisible();
});
