import {expect,test} from "@playwright/test";

test("KS3 fractions sit inline with their operators rather than below the sentence",async({page})=>{
  await page.goto("/ks3resources");
  await expect(page.locator(".ks3-question-browser")).toBeVisible();
  await page.locator(".ks3-filters select").nth(1).selectOption("7.10");
  const prompt=page.locator(".ks3-prompt").filter({hasText:"A pupil says"}).first();
  await expect(prompt).toBeVisible();
  await expect(prompt.locator(".ks3-math-fraction")).toHaveCount(3);
  const prefix=prompt.locator(":scope > span").first();
  const firstFraction=prompt.locator(".ks3-math-fraction").first();
  const prefixBox=await prefix.boundingBox(),fractionBox=await firstFraction.boundingBox();
  expect(prefixBox).not.toBeNull();expect(fractionBox).not.toBeNull();
  if(!prefixBox||!fractionBox)return;
  // The whole fraction must occupy the same row as its preceding words.
  expect(fractionBox.x).toBeGreaterThanOrEqual(prefixBox.x+prefixBox.width-2);
  const prefixCenter=prefixBox.y+prefixBox.height/2;
  const fractionCenter=fractionBox.y+fractionBox.height/2;
  expect(Math.abs(prefixCenter-fractionCenter)).toBeLessThan(10);
  const display=await firstFraction.evaluate(node=>({
    display:getComputedStyle(node).display,
    align:getComputedStyle(node).verticalAlign
  }));
  expect(display).toEqual({display:"inline-flex",align:"middle"});
});
