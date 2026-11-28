import { describe, expect, it } from "vitest";
import { findMarkTableGrid, markTableNumber } from "./markTableNumbering";
import type { NumberingWord } from "./automaticNumbering";
const width=500,height=120;
function table(){
 const pixels=new Uint8ClampedArray(width*height*4).fill(255);
 const ink=(x:number,y:number)=>{pixels.fill(0,(y*width+x)*4,(y*width+x)*4+3)};
 for(const x of [5,55,115,160,490])for(let y=5;y<=115;y++)ink(x,y);
 for(const y of [5,115])for(let x=5;x<=490;x++)ink(x,y);
 return pixels;
}
const word=(text:string,left:number,top:number,w=12,confidence=96):NumberingWord=>({text,confidence,box:{left,top,width:w,height:8}});
const grid={left:5,divider:55,top:5,bottom:115};
describe("headerless Edexcel mark scheme table numbering",()=>{
 it("finds actual rules and changes only the first-column numeral",()=>{
  expect(findMarkTableGrid(table(),width,height)).toEqual(grid);
  const number=word("12",12,10);
  expect(markTableNumber([number,word("12",80,10),word("M1",125,10),word("A1",125,50)],grid,12)).toEqual(number.box);
 });
 it("preserves part letters and rejects ambiguous or low confidence numerals",()=>{
  const number=word("12",12,10),mark=word("B1",125,10);
  expect(markTableNumber([number,word("(a)",30,10),mark],grid,12)).toEqual(number.box);
  expect(markTableNumber([number,word("12",12,40),mark],grid,12)).toBeNull();
  expect(markTableNumber([{...number,confidence:50},mark],grid,12)).toBeNull();
  expect(markTableNumber([number,word("14",12,40),mark],grid,12)).toBeNull();
  expect(markTableNumber([number,word("12",80,10)],grid,12)).toBeNull();
  expect(markTableNumber([word("12",12,55),mark],grid,12)).toBeNull();
 });
 it("rejects unruled content",()=>expect(findMarkTableGrid(new Uint8ClampedArray(width*height*4).fill(255),width,height)).toBeNull());
});
