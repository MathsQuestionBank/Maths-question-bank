import type {ReactNode} from "react";

/** Additional original KS3 Year 7 diagrams for differentiated geometry tasks.
 * Each SVG uses a consistent dark line/arc style and does not reveal unknowns.
 */
export type KS3LateGeometryVisual={
 type:"geometry-practice";
 label:string;
 kind:"ruler"|"polygon-pair"|"straight-triple"|"around-point"|"parallel"|"exterior-triangle";
 values?:number[];
 mode?:"corresponding"|"adjacent";
};
export const ks3LateGeometryVisuals:Record<string,KS3LateGeometryVisual>={
 "ks3-step-pack-7-11-1-developing":{type:"geometry-practice",kind:"ruler",label:"Centimetre ruler showing a line from 1.5 to 8 cm",values:[1.5,8]},
 "ks3-step-pack-7-11-3-challenge":{type:"geometry-practice",kind:"polygon-pair",label:"Two different five-sided polygon outlines labelled A and B"},
 "ks3-step-pack-7-12-1-developing":{type:"geometry-practice",kind:"straight-triple",label:"Straight-line angles labelled 48 degrees, 62 degrees and x",values:[48,62]},
 "ks3-step-pack-7-12-1-challenge":{type:"geometry-practice",kind:"around-point",label:"Three angles around a point labelled 115 degrees, 95 degrees and x",values:[115,95]},
 "ks3-step-pack-7-12-2-accessible":{type:"geometry-practice",kind:"parallel",label:"Corresponding acute angles on two parallel lines, one 47 degrees and one x",values:[47],mode:"corresponding"},
 "ks3-step-pack-7-12-2-challenge":{type:"geometry-practice",kind:"parallel",label:"Parallel-line angles, acute angle 64 degrees and adjacent obtuse angle x at second intersection",values:[64],mode:"adjacent"},
 "ks3-step-pack-7-12-3-accessible":{type:"geometry-practice",kind:"exterior-triangle",label:"Triangle ABC with angles A 55 degrees and B 45 degrees; BC extended to D and exterior angle x at C",values:[55,45]},
 "ks3-step-pack-7-12-3-developing":{type:"geometry-practice",kind:"exterior-triangle",label:"Triangle ABC with angles A 38 degrees and B 72 degrees; BC extended to D and exterior angle x at C",values:[38,72]}
};
const DARK="#17243a",PURPLE="#6240d8",S=3.2;
const polar=(x:number,y:number,r:number,d:number):[number,number]=>[x+r*Math.cos(d*Math.PI/180),y-r*Math.sin(d*Math.PI/180)];
const arc=(x:number,y:number,r:number,from:number,to:number)=>{
 const steps=Math.max(12,Math.ceil(Math.abs(to-from)/5));
 return Array.from({length:steps+1},(_,i)=>{
  const [px,py]=polar(x,y,r,from+(to-from)*i/steps);
  return `${i===0?"M":"L"} ${px.toFixed(2)} ${py.toFixed(2)}`;
 }).join(" ");
};
function Base({label,children}:{label:string;children:ReactNode}){
 return <svg className="ks3-visual-svg ks3-geometry-diagram" viewBox="0 0 500 265" role="img" aria-label={label}>{children}</svg>;
}
function Text({x,y,children,unknown=false}:{x:number;y:number;children:ReactNode;unknown?:boolean}){
 return <text x={x} y={y} textAnchor="middle" fill={unknown?PURPLE:DARK} fontSize="20" fontWeight="650">{children}</text>;
}
function Ruler({v}:{v:KS3LateGeometryVisual}){
 const [start,end]=v.values??[1.5,8],x=(n:number)=>42+n*41;
 return <Base label={v.label}>
  <text x="42" y="23" fill={DARK} fontSize="14" fontWeight="600">Measure the line</text>
  <path d={`M ${x(start)} 76 H ${x(end)}`} fill="none" stroke={DARK} strokeWidth={S+1} strokeLinecap="round"/>
  <path d={`M ${x(start)} 68 v16 M ${x(end)} 68 v16`} stroke={DARK} strokeWidth="2" fill="none"/>
  <rect x="35" y="103" width="424" height="96" rx="4" fill="#f4f5f7" stroke={DARK} strokeWidth="1.7"/>
  {Array.from({length:101},(_,i)=><line key={i} x1={x(i/10)} x2={x(i/10)} y1="104" y2={104+(i%10===0?27:i%5===0?20:11)} stroke={DARK} strokeWidth={i%10===0?1.6:1}/>)}
  {Array.from({length:11},(_,i)=><text key={i} x={x(i)} y="157" textAnchor="middle" fontSize="15" fill={DARK}>{i}</text>)}
  <text x="249" y="184" textAnchor="middle" fontSize="13" fill={DARK}>centimetres (cm)</text>
 </Base>;
}
function Polygons({v}:{v:KS3LateGeometryVisual}){
 return <Base label={v.label}>
  <Text x={135} y={42}>A</Text><Text x={351} y={42}>B</Text>
  <path d="M 127 61 L 196 116 L 168 204 L 83 204 L 55 116 Z"
   fill="none" stroke={DARK} strokeWidth={S} strokeLinejoin="round"/>
  <path d="M 310 70 L 409 70 L 361 135 L 409 207 L 310 207 Z"
   fill="none" stroke={DARK} strokeWidth={S} strokeLinejoin="round"/>
  <text x="250" y="250" textAnchor="middle" fontSize="12" fill={DARK}>Both outlines contain five straight sides</text>
 </Base>;
}
function StraightTriple({v}:{v:KS3LateGeometryVisual}){
 const [first,second]=v.values??[48,62],cx=250,cy=218;
 const p=polar(cx,cy,157,first),q=polar(cx,cy,157,first+second);
 return <Base label={v.label}>
  <path d={`M 35 ${cy} H 465 M ${cx} ${cy} L ${p[0]} ${p[1]} M ${cx} ${cy} L ${q[0]} ${q[1]}`}
   stroke={DARK} strokeWidth={S} fill="none" strokeLinecap="round"/>
  {[0,first,first+second].map((start,i)=><path key={i} d={arc(cx,cy,51,start,[first,first+second,180][i])} stroke={DARK} strokeWidth="2" fill="none"/>)}
  <Text x={329} y={188}>{first}°</Text>
  <Text x={269} y={117}>{second}°</Text>
  <Text x={153} y={168} unknown>x°</Text>
 </Base>;
}
function AroundPoint({v}:{v:KS3LateGeometryVisual}){
 const [first,second]=v.values??[115,95],cx=250,cy=137;
 const dirs=[90,90-first,90-first-second];
 const rays=dirs.map(d=>polar(cx,cy,116,d));
 return <Base label={v.label}>
  {rays.map(([x,y],i)=><path key={i} d={`M ${cx} ${cy} L ${x} ${y}`} stroke={DARK} strokeWidth={S} fill="none" strokeLinecap="round"/>)}
  <circle cx={cx} cy={cy} r="3.5" fill={DARK}/>
  <path d={arc(cx,cy,57,dirs[0],dirs[1])} stroke={DARK} strokeWidth="2" fill="none"/>
  <path d={arc(cx,cy,57,dirs[1],dirs[2])} stroke={DARK} strokeWidth="2" fill="none"/>
  <path d={arc(cx,cy,57,dirs[2],dirs[0]-360)} stroke={DARK} strokeWidth="2" fill="none"/>
  <Text x={308} y={82}>{first}°</Text>
  <Text x={236} y={224}>{second}°</Text>
  <Text x={166} y={102} unknown>x°</Text>
 </Base>;
}
function Parallel({v}:{v:KS3LateGeometryVisual}){
 const angle=v.values?.[0]??47,angleRad=angle*Math.PI/180,dx=115/Math.tan(angleRad);
 const upper=335,lower=upper-dx,point=(y:number)=>upper+(80-y)/Math.tan(angleRad);
 const adjacent=v.mode==="adjacent";
 return <Base label={v.label}>
  <path d={`M 28 80 H 472 M 28 195 H 472 M ${point(25)} 25 L ${point(244)} 244`}
   stroke={DARK} strokeWidth={S} fill="none" strokeLinecap="round"/>
  <path d="M 63 72 l 8 8 -8 8 M 63 187 l 8 8 -8 8" stroke={DARK} strokeWidth="2" fill="none"/>
  <path d={arc(upper,80,30,0,angle)} stroke={DARK} strokeWidth="2.2" fill="none"/>
  <path d={arc(lower,195,30,adjacent?angle:0,adjacent?180:angle)} stroke={DARK} strokeWidth="2.2" fill="none"/>
  <Text x={upper+55} y={58}>{angle}°</Text>
  {adjacent?<Text x={lower-67} y={153} unknown>x°</Text>:<Text x={lower+51} y={173} unknown>x°</Text>}
  <text x="382" y="244" textAnchor="middle" fontSize="12" fill={DARK}>Parallel lines</text>
 </Base>;
}
function ExteriorTriangle({v}:{v:KS3LateGeometryVisual}){
 const [apex,baseAngle]=v.values??[55,45];
 const cAngle=180-apex-baseAngle,height=185,base=height*(1/Math.tan(baseAngle*Math.PI/180)+1/Math.tan(cAngle*Math.PI/180));
 const B=250-base/2,C=250+base/2,A=B+height/Math.tan(baseAngle*Math.PI/180),top=28,baseline=213;
 const exterior=180-cAngle;
 return <Base label={v.label}>
  <path d={`M ${B} ${baseline} L ${A} ${top} L ${C} ${baseline} L ${B} ${baseline} M ${C} ${baseline} H 470`}
   fill="none" stroke={DARK} strokeWidth={S} strokeLinejoin="round" strokeLinecap="round"/>
  <path d={arc(A,top,33,baseAngle-180,-cAngle)} fill="none" stroke={DARK} strokeWidth="2.2"/>
  <path d={arc(B,baseline,35,0,baseAngle)} fill="none" stroke={DARK} strokeWidth="2.2"/>
  <path d={arc(C,baseline,43,0,exterior)} fill="none" stroke={DARK} strokeWidth="2.2"/>
  <Text x={A} y={15}>A</Text><Text x={B-15} y={235}>B</Text><Text x={C} y={235}>C</Text><Text x={472} y={235}>D</Text>
  <Text x={A} y={109}>{apex}°</Text>
  <Text x={B+63} y={177}>{baseAngle}°</Text>
  <Text x={C+69} y={172} unknown>x°</Text>
  <text x="250" y="261" textAnchor="middle" fontSize="12" fill={DARK}>Diagram not to scale</text>
 </Base>;
}
export default function KS3Year7LateGeometry({visual:v}:{visual:KS3LateGeometryVisual}){
 if(v.kind==="ruler")return <Ruler v={v}/>;
 if(v.kind==="polygon-pair")return <Polygons v={v}/>;
 if(v.kind==="straight-triple")return <StraightTriple v={v}/>;
 if(v.kind==="around-point")return <AroundPoint v={v}/>;
 if(v.kind==="parallel")return <Parallel v={v}/>;
 return <ExteriorTriangle v={v}/>;
}
