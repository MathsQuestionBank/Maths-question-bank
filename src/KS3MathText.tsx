import type {ReactNode} from "react";

/**
 * Render ordinary KS3 prose with proper vertically stacked maths fractions.
 * This is presentation-only: source text remains unchanged for searching,
 * saved-worksheet IDs and marking. Avoids interpreting units, paths or dates.
 */
export type KS3MathToken={type:"text";value:string}|{type:"fraction";numerator:string;denominator:string};
const FRACTION=/([0-9]+[A-Za-z]?|[A-Za-z])\/([0-9]+|[A-Za-z])/g;
const UNIT_PAIRS=new Set(["m/s","km/h","cm/s","m/h","g/ml","mg/l","£/kg","p/kg","n/a"]);
function isMathFraction(source:string,start:number,end:number,numerator:string,denominator:string):boolean{
  const before=source[start-1]??"",after=source[end]??"";
  // Don't pick part of a word, decimal, URL, date, chained division or file path.
  if(/[\w./]/.test(before)||/[\w/]/.test(after))return false;
  const candidate=`${numerator}/${denominator}`.toLowerCase();
  if(UNIT_PAIRS.has(candidate))return false;
  // 2026/27 and similar academic years aren't fractional numbers.
  if(/^\d{4}\/\d{2,4}$/.test(candidate)&&Number(numerator)>=1900&&Number(numerator)<=2100)return false;
  return true;
}
export function parseKS3MathText(source:string):KS3MathToken[]{
  const tokens:KS3MathToken[]=[];
  let last=0;
  for(const match of source.matchAll(FRACTION)){
    const index=match.index??0, numerator=match[1], denominator=match[2];
    if(!isMathFraction(source,index,index+match[0].length,numerator,denominator))continue;
    if(index>last)tokens.push({type:"text",value:source.slice(last,index)});
    tokens.push({type:"fraction",numerator,denominator});
    last=index+match[0].length;
  }
  if(last<source.length)tokens.push({type:"text",value:source.slice(last)});
  return tokens.length?tokens:[{type:"text",value:source}];
}
function renderOrdinaryMath(value:string,keyPrefix:string):ReactNode{
 return parseKS3MathText(value).map((part,i)=>part.type==="text"
  ?<span key={keyPrefix+i}>{part.value}</span>
  :<span key={keyPrefix+i} className="ks3-math-fraction" role="math" aria-label={`${part.numerator} over ${part.denominator}`}>
    <span className="ks3-math-fraction-numerator" aria-hidden="true">{part.numerator}</span>
    <span className="ks3-math-fraction-denominator" aria-hidden="true">{part.denominator}</span>
   </span>);
}
/** Preserve regular inline stacked fractions, but render a parenthesised fractional
 * power such as 16^(3/4) as an actual raised stacked exponent. */
export default function KS3MathText({text}:{text:string}):ReactNode{
 const tokens:ReactNode[]=[];
 const powers=/(\\d+(?:\\.\\d+)?)\\^\\((\\d+)\\/(\\d+)\\)/g;
 let last=0,index=0;
 for(const match of text.matchAll(powers)){
  const start=match.index??0;
  if(start>last)tokens.push(<span key={`before-${index}`}>{renderOrdinaryMath(text.slice(last,start),`a-${index}-`)}</span>);
  tokens.push(<span key={`power-${index}`} className="ks3-math-power" role="math" aria-label={`${match[1]} to the power of ${match[2]} over ${match[3]}`}>
   <span className="ks3-math-power-base" aria-hidden="true">{match[1]}</span><sup className="ks3-math-fraction-exponent" aria-hidden="true">
    {renderOrdinaryMath(`${match[2]}/${match[3]}`,`e-${index}-`)}
   </sup>
  </span>);
  last=start+match[0].length;index++;
 }
 if(last<text.length)tokens.push(<span key="tail">{renderOrdinaryMath(text.slice(last),"tail-")}</span>);
 return tokens.length?tokens:renderOrdinaryMath(text,"simple-");
}
