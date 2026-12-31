import {describe,it,expect} from "vitest";
import {croppedImageSize,imageBlankBands,paginateAssessmentImage,assessmentPrintWidthMm,assessmentImagePageMm,compactTrailingPrintHeight,paginateAssessmentPrintImage} from "./assessmentImagePagination";
const pixels=(width:number,height:number)=>new Uint8ClampedArray(width*height*4).fill(255);
function ink(data:Uint8ClampedArray,width:number,x:number,y:number){const i=(y*width+x)*4;data[i]=data[i+1]=data[i+2]=0;}
describe("readable A4 image pagination",()=>{
 it("keeps a short question at full width, without a new page or image resampling",()=>{
  expect(paginateAssessmentImage(1000,800,[])).toEqual({width:1000,height:800,slices:[{top:0,bottom:800}]});
  expect(paginateAssessmentImage(1000,1190,[]).slices).toHaveLength(1);
 });
 it("uses the retained crop dimensions rather than the uncropped source aspect ratio",()=>{
  expect(croppedImageSize(600,1800,{top:10,bottom:10,left:10,right:10})).toEqual({width:480,height:1440});
 });
 it("preserves every source row exactly once at the same width across a tall scan",()=>{
  const plan=paginateAssessmentImage(1000,3400,[{top:1000,bottom:1100},{top:2100,bottom:2300}]);
  expect(plan.slices).toHaveLength(3);expect(plan.warning).toBeUndefined();
  expect(plan.slices[0].top).toBe(0);expect(plan.slices[plan.slices.length-1]?.bottom).toBe(3400);
  plan.slices.forEach((s,i)=>{expect(s.bottom).toBeGreaterThan(s.top);expect((s.bottom-s.top)/plan.width*assessmentPrintWidthMm).toBeLessThanOrEqual(assessmentImagePageMm+.001);if(i)expect(s.top).toBe(plan.slices[i-1].bottom)});
 });
 it("breaks before a graph to retain its grid and table on a single continuation page",()=>{
  const plan=paginateAssessmentImage(1000,3000,[{top:400,bottom:600},{top:2000,bottom:2200},{top:2400,bottom:2600}]);
  // Graph occupies 600..2000: never put a seam inside it merely to fill a page.
  expect(plan.slices.slice(0,-1).every(s=>s.bottom<=600||s.bottom>=2000)).toBe(true);
  expect(plan.warning).toBeUndefined();
 });
 it("does not create a title-only sheet from a tiny top seam in a stitched source",()=>{
  const bands=[{top:0,bottom:11},{top:1590,bottom:1610}];
  const print=paginateAssessmentImage(1304,3140,bands,true,225);
  expect(print.slices).toHaveLength(2);
  expect(print.slices[0].bottom).toBeGreaterThan(1500);
  expect(print.warning).toBeUndefined();
  const constrained=paginateAssessmentImage(1304,3140,bands,true,195);
  expect(constrained.slices[0].bottom).toBeGreaterThan(100);
 });
 it("recognises actual blank bands, not low-ink gaps between graph grid lines",()=>{
  const w=100,h=400,data=pixels(w,h);
  for(let y=80;y<280;y++)for(let x=10;x<90;x+=10)ink(data,w,x,y);
  for(let y=80;y<280;y+=20)for(let x=10;x<90;x++)ink(data,w,x,y);
  const bands=imageBlankBands(data,w,h);expect(bands).toEqual([{top:0,bottom:80},{top:280,bottom:400}]);
 });
 it("retains table rules, faint graph lines, labels and mathematical content as occupied",()=>{
  const w=100,h=100,data=pixels(w,h);
  for(let y=20;y<80;y++)for(const x of [20,50,80]){const i=(y*w+x)*4;data[i]=data[i+1]=data[i+2]=250;}
  expect(imageBlankBands(data,w,h)).toEqual([{top:0,bottom:20},{top:80,bottom:100}]);
 });
 it("can ignore continuous scan-edge rules while retaining short edge labels",()=>{
  const w=200,h=200,data=pixels(w,h);
  for(let y=0;y<h;y++){ink(data,w,0,y);ink(data,w,w-1,y);}
  for(let y=40;y<60;y++)ink(data,w,1,y);
  expect(imageBlankBands(data,w,h)).toEqual([{top:0,bottom:40},{top:60,bottom:200}]);
 });
 it("finds a wide seam between stitched pages despite outer-margin watermarks",()=>{
  const w=600,h=1300,data=pixels(w,h);
  for(let y=0;y<h;y++){ink(data,w,5,y);ink(data,w,w-6,y);}
  for(let y=0;y<600;y++)ink(data,w,100,y);
  for(let y=700;y<h;y++)ink(data,w,100,y);
  const bands=imageBlankBands(data,w,h);
  expect(bands.some(b=>b.top<=600&&b.bottom>=700)).toBe(true);
  const plan=paginateAssessmentImage(w,h,bands);
  expect(plan.warning).toBeUndefined();
  expect(plan.slices).toHaveLength(2);
 });
 it("does not drop or trim long blank working spaces at page boundaries",()=>{
  const plan=paginateAssessmentImage(1000,6000,[{top:100,bottom:5900}]);
  expect(plan.slices[0].top).toBe(0);expect(plan.slices[plan.slices.length-1]?.bottom).toBe(6000);expect(plan.slices.reduce((n,s)=>n+s.bottom-s.top,0)).toBeCloseTo(6000,8);
 });
 it("compacts a verified interior blank work region and keeps the final answer and footer",()=>{
  const w=730,h=1020;
  const plan=paginateAssessmentPrintImage(w,h,[{top:260,bottom:900},{top:980,bottom:1020}],true,220);
  expect(plan.slices).toHaveLength(2);
  expect(plan.slices[0].top).toBe(0);
  expect(plan.slices[0].bottom).toBeGreaterThan(260);
  expect(plan.slices[1].top).toBeLessThan(900);
  expect(plan.slices[1].bottom).toBe(1020);
  expect(plan.slices[1].inlineWithPrevious).toBe(true);
  expect((plan.slices.reduce((sum,s)=>sum+s.bottom-s.top,0)/w)*180).toBeLessThan(220);
 });
 it("does not compact if analysis is unavailable or final source region is substantial",()=>{
  const w=730,h=1020,bands=[{top:260,bottom:900}];
  expect(paginateAssessmentPrintImage(w,h,bands,false,220).slices.some(s=>s.inlineWithPrevious)).toBe(false);
  expect(paginateAssessmentPrintImage(w,h,[{top:260,bottom:700}],true,220).slices.some(s=>s.inlineWithPrevious)).toBe(false);
 });
 it("does not compact an internal graph gap or sacrifice a question's working space",()=>{
  const w=730,h=1020;
  const plan=paginateAssessmentPrintImage(w,h,[{top:250,bottom:480},{top:700,bottom:830}],true,220);
  expect(plan.slices.some(s=>s.inlineWithPrevious)).toBe(false);
 });
 it("reduces only verified long trailing whitespace while retaining 32 mm for working",()=>{
  const width=1000,height=1800;
  const compact=compactTrailingPrintHeight(width,height,[{top:500,bottom:1800}]);
  expect(compact).toBeCloseTo(500+1000*32/180);
  const sliced=paginateAssessmentImage(width,compact,[{top:500,bottom:1800}]);
  expect(sliced.slices).toHaveLength(1);
  expect(sliced.slices[0].bottom).toBeCloseTo(compact);
 });
 it("drops only a verified blank mark-scheme tail instead of printing a blank continuation",()=>{
  const plan=paginateAssessmentPrintImage(1684,3026,[{top:1902,bottom:3026}],true,230,false,6);
  expect(plan.slices).toHaveLength(1);
  expect(plan.slices[0].bottom).toBeGreaterThan(1902);
  expect(plan.slices[0].bottom).toBeLessThan(2152);
 });
 it("does not compact short blank margins, unverified scans or interior graph whitespace",()=>{
  const w=1000,h=1600;
  expect(compactTrailingPrintHeight(w,h,[{top:1350,bottom:1600}])).toBe(h);
  expect(compactTrailingPrintHeight(w,h,[{top:200,bottom:1600}],false)).toBe(h);
  expect(compactTrailingPrintHeight(w,h,[{top:100,bottom:500},{top:1300,bottom:1420}])).toBe(h);
  expect(compactTrailingPrintHeight(w,h,[{top:0,bottom:1600}])).toBe(h);
 });
 it("never clips the last printed ink line or blank space needed beside tables",()=>{
  const w=200,h=400,data=pixels(w,h);
  for(let y=60;y<=180;y++)for(const x of [30,100,170])ink(data,w,x,y);
  const bands=imageBlankBands(data,w,h);
  const compact=compactTrailingPrintHeight(w,h,bands);
  expect(compact).toBeGreaterThan(180);
  expect(compact).toBeLessThan(h);
 });
 it("keeps oversized continuous regions at readable scale and reports the unavoidable split",()=>{
  const plan=paginateAssessmentImage(1000,4000,[]);
  expect(plan.slices.length).toBeGreaterThan(1);expect(plan.warning).toContain("continuous image region");expect(plan.width).toBe(1000);
 });
 it("explains unavailable pixel analysis rather than silently reverting to fit-to-page",()=>{
  const plan=paginateAssessmentImage(1000,3000,[],false);expect(plan.warning).toContain("Whitespace could not be checked");expect(plan.slices.length).toBeGreaterThan(1);
 });
 it("reserves real heading space even when the image alone would fit one A4 page",()=>{
  const plan=paginateAssessmentImage(1000,1400,[{top:1100,bottom:1200}],true,220);
  expect(plan.slices).toHaveLength(2);expect(plan.slices[0].bottom/1000*180).toBeLessThanOrEqual(220);
  expect(plan.warning).toBeUndefined();
  expect(paginateAssessmentImage(1000,1400,[],true,255).slices).toHaveLength(1);
 });
 it("keeps an unbroken graphic intact when it can fit a fresh page",()=>{
  const plan=paginateAssessmentImage(1000,1400,[],true,220);expect(plan.slices).toHaveLength(1);expect(plan.warning).toBeUndefined();
 });
 it("preserves every row of a long qualification question including blank working space",()=>{
  const width=1000,height=4800;
  const plan=paginateAssessmentPrintImage(width,height,[{top:1100,bottom:1300},{top:2350,bottom:2500},{top:3650,bottom:3800},{top:4100,bottom:4800}],true,220,true);
  expect(plan.slices.length).toBeGreaterThanOrEqual(4);
  expect(plan.slices[0].top).toBe(0);
  expect(plan.slices[plan.slices.length-1].bottom).toBe(height);
  expect(plan.slices.every(s=>!s.inlineWithPrevious)).toBe(true);
  plan.slices.forEach((s,i)=>{if(i)expect(s.top).toBe(plan.slices[i-1].bottom);expect((s.bottom-s.top)/width*180).toBeLessThanOrEqual(255.001)});
 });
 it("keeps original answer space even when legacy compaction could fit a qualification scan on one page",()=>{
  const plan=paginateAssessmentPrintImage(730,1020,[{top:260,bottom:900},{top:980,bottom:1020}],true,220,true);
  expect(plan.slices.every(s=>!s.inlineWithPrevious)).toBe(true);
  expect(plan.slices[plan.slices.length-1].bottom).toBe(1020);
 });
 it("rejects invalid first-page allowances rather than producing empty slices",()=>{
  for(const height of [0,-1,NaN,Infinity,256])expect(()=>paginateAssessmentImage(1000,3000,[],true,height)).toThrow();
 });
 it("rejects invalid dimensions and buffers",()=>{
  for(const [w,h] of [[0,3],[3,0],[-1,3],[NaN,3],[3,Infinity]])expect(()=>paginateAssessmentImage(w,h,[])).toThrow();
  expect(()=>imageBlankBands(new Uint8ClampedArray(4),10,10)).toThrow();
 });
});
