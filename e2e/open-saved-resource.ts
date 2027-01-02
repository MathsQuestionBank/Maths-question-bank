import {expect,type Page} from "@playwright/test";

// Use the discoverable menu on both platforms. Pointer actions wait for
// the workspace refresh to finish, including when a saved tile briefly remounts.
export async function openSavedResource(page:Page,title?:string,expectedRoute:RegExp=/\/assessmentbuilder$/){
 const tile=title?page.getByRole("button",{name:title,exact:true}):page.locator(".personal-file-open");
 const options=tile.locator("..").getByRole("button",{name:/^Options for /});
 await options.click();
 await page.getByRole("group",{name:"Personal file actions"}).getByRole("button",{name:"Open / Edit",exact:true}).click();
 await expect(page).toHaveURL(expectedRoute);
}
