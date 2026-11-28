import type { NumberingWord, PixelBox } from "./automaticNumbering";

export type MarkTableGrid={left:number;divider:number;top:number;bottom:number};
/** Locate actual ruled table borders, not a guessed strip of the page. */
export function findMarkTableGrid(pixels:Uint8ClampedArray,width:number,height:number):MarkTableGrid|null{
 if(width<80||height<20||pixels.length!==width*height*4)return null;
 const dark=(x:number,y:number)=>{const i=(y*width+x)*4;return pixels[i]*.299+pixels[i+1]*.587+pixels[i+2]*.114<205};
 // A genuine vertical rule runs continuously through most of the table.
 const rules:{x:number;top:number;bottom:number}[]=[];
 for(let x=0;x<width;x++){
  let start=-1,last=-1,bestStart=0,bestEnd=-1;
  for(let y=0;y<height;y++){
   if(dark(x,y)){if(start<0||y-last>3)start=y;last=y;if(last-start>bestEnd-bestStart){bestStart=start;bestEnd=last;}}
  }
  if(bestEnd-bestStart>=Math.max(12,height*.6)){
   const prev=rules[rules.length-1];
   if(prev&&x-prev.x<=2){if(bestEnd-bestStart>prev.bottom-prev.top){prev.top=bestStart;prev.bottom=bestEnd;}prev.x=x;}
   else rules.push({x,top:bestStart,bottom:bestEnd});
  }
 }
 if(rules.length<4)return null;
 const [first,second]=rules;
 if(first.x>width*.18||second.x>width*.32||second.x-first.x<8||second.x-first.x>width*.23)return null;
 const end=rules[rules.length-1];
 if(end.x<width*.65)return null;
 const top=Math.max(first.top,second.top),bottom=Math.min(first.bottom,second.bottom);
 if(bottom-top<height*.55)return null;
 // Verify a horizontal top rule across the table, allowing antialiasing.
 let best=0,topRule=-1;
 for(let y=Math.max(0,top-3);y<=Math.min(height-1,top+3);y++){
  let count=0;for(let x=first.x;x<=end.x;x++)if(dark(x,y))count++;
  if(count>best){best=count;topRule=y;}
 }
 if(best/(end.x-first.x+1)<.75)return null;
 return {left:first.x,divider:second.x,top:topRule,bottom};
}

/** Accept an exact OCR numeral only inside the first ruled column, near the
 * top, with independent evidence of marking codes in other columns. */
export function markTableNumber(words:NumberingWord[],grid:MarkTableGrid,expected:number):PixelBox|null{
 const inside=words.filter(w=>w.box.left>grid.left+2&&w.box.left+w.box.width<grid.divider-2&&w.box.top>grid.top+2&&w.box.top+w.box.height<grid.bottom);
 const candidates=inside.filter(w=>w.text.trim()===String(expected)&&w.confidence>=70&&w.box.height>=3);
 if(candidates.length!==1)return null;
 const candidate=candidates[0],b=candidate.box;
 if(b.top-grid.top>Math.max(b.height*3,8))return null;
 // Other first-column text is allowed only when it is a separate part label.
 if(inside.some(w=>w!==candidate&&!/^\([a-z](?:[ivx]+)?\)$/i.test(w.text.trim())))return null;
 if(!words.some(w=>w.box.left>grid.divider&&w.box.top>=grid.top&&w.box.top<grid.bottom&&w.confidence>=60&&/^(?:M|A|B|P|C)[0-9]+$/i.test(w.text.trim())))return null;
 // Ensure no other recognised token touches the overlay or its padding.
 if(words.some(w=>w!==candidate&&w.box.left<b.left+b.width+2&&w.box.left+w.box.width>b.left-2&&w.box.top<b.top+b.height+2&&w.box.top+w.box.height>b.top-2))return null;
 return b;
}
