import {expect,test} from "@playwright/test";
import {readFileSync} from "node:fs";

const stylesheet=readFileSync(new URL("../src/styles.css",import.meta.url),"utf8");

test("stacked KS3 fractions remain centred on the expression line in browser and print",async({page})=>{
  // The real site requires teacher sign-in. Test the production CSS using the
  // exact markup emitted by KS3MathText without bypassing authentication.
  // Join the text and maths spans without extra HTML whitespace, matching
  // React's adjacent children. The .ks3-prompt style intentionally preserves
  // newlines in actual question content.
  const children=[
    '<span>A pupil says </span>',
    '<span class="ks3-math-fraction" role="math" aria-label="2 over 3"><span class="ks3-math-fraction-numerator" aria-hidden="true">2</span><span class="ks3-math-fraction-denominator" aria-hidden="true">3</span></span>',
    '<span> + </span>',
    '<span class="ks3-math-fraction" role="math" aria-label="3 over 4"><span class="ks3-math-fraction-numerator" aria-hidden="true">3</span><span class="ks3-math-fraction-denominator" aria-hidden="true">4</span></span>',
    '<span> = </span>',
    '<span class="ks3-math-fraction" role="math" aria-label="5 over 7"><span class="ks3-math-fraction-numerator" aria-hidden="true">5</span><span class="ks3-math-fraction-denominator" aria-hidden="true">7</span></span>',
    '<span>. Explain the error.</span>'
  ].join("");
  await page.setContent(`<!doctype html><html><head><style>${stylesheet}</style></head><body><section class="ks3-area"><p class="ks3-prompt">${children}</p></section></body></html>`);
  const prompt=page.locator(".ks3-prompt");
  await expect(prompt.locator(".ks3-math-fraction")).toHaveCount(3);
  const prefix=prompt.locator(":scope > span").first();
  const firstFraction=prompt.locator(".ks3-math-fraction").first();
  const checkAlignment=async()=>{
    const prefixBox=await prefix.boundingBox(),fractionBox=await firstFraction.boundingBox();
    expect(prefixBox).not.toBeNull();expect(fractionBox).not.toBeNull();
    if(!prefixBox||!fractionBox)return;
    expect(fractionBox.x).toBeGreaterThanOrEqual(prefixBox.x+prefixBox.width-2);
    expect(Math.abs(prefixBox.y+prefixBox.height/2-(fractionBox.y+fractionBox.height/2))).toBeLessThan(10);
    expect(await firstFraction.evaluate(node=>getComputedStyle(node).verticalAlign)).toBe("middle");
  };
  await checkAlignment();
  await page.emulateMedia({media:"print"});
  await checkAlignment();
});
