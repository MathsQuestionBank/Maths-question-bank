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

test("Year 8 fraction multiplication stays on the same line through every operator in screen and print",async({page})=>{
  const markup='<span>Calculate </span>'+
    ['3/4',' × ','2/3',' = ','6/12',' = ','1/2'].map(part=>part.includes('/')?(()=>{
      const [n,d]=part.split('/');
      return `<span class="ks3-math-fraction" role="math" aria-label="${n} over ${d}"><span class="ks3-math-fraction-numerator">${n}</span><span class="ks3-math-fraction-denominator">${d}</span></span>`;
    })():`<span>${part}</span>`).join('')+'<span>.</span>';
  await page.setViewportSize({width:1200,height:650});
  await page.setContent(`<!doctype html><html><head><style>${stylesheet}</style></head><body><section class="ks3-area"><p class="ks3-prompt">${markup}</p></section></body></html>`);
  const check=async()=>{
    const fractions=page.locator(".ks3-prompt .ks3-math-fraction");
    await expect(fractions).toHaveCount(4);
    const positions=await fractions.evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {top:r.top,height:r.height,x:r.x};}));
    const firstCenter=positions[0].top+positions[0].height/2;
    for(const pos of positions){
      expect(Math.abs(pos.top+pos.height/2-firstCenter)).toBeLessThan(2);
    }
    for(let i=1;i<positions.length;i++)expect(positions[i].x).toBeGreaterThan(positions[i-1].x);
  };
  await check();
  await page.emulateMedia({media:"print"});
  await check();
});
