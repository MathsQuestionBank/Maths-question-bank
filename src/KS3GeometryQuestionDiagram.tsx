import type {ReactNode} from "react";
import type {KS3GeometryQuestionVisual} from "./ks3GeometryQuestionVisuals";

const DARK="#17243a";
const PURPLE="#6240d8";
const S=3.4;
const rad=(d:number)=>d*Math.PI/180;
const polar=(cx:number,cy:number,r:number,deg:number):[number,number]=>
  [cx+r*Math.cos(rad(deg)),cy-r*Math.sin(rad(deg))];
const arc=(cx:number,cy:number,r:number,start:number,end:number)=>{
  // Centre-based sampling avoids SVG arc sweep ambiguities for clockwise,
  // anticlockwise, and reflex-angle sectors; all arcs follow the stated rays.
  const pieces=Math.max(12,Math.ceil(Math.abs(end-start)/5));
  return Array.from({length:pieces+1},(_,i)=>{
    const [x,y]=polar(cx,cy,r,start+(end-start)*i/pieces);
    return `${i===0?"M":"L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join(" ");
};
function Base({label,children}:{label:string;children:ReactNode}){
 return <svg className="ks3-visual-svg ks3-geometry-diagram" viewBox="0 0 500 265" role="img" aria-label={label}>
  {children}
 </svg>;
}
function Text({x,y,children,unknown=false,anchor="middle"}:{x:number;y:number;children:ReactNode;unknown?:boolean;anchor?:"middle"|"start"|"end"}){
 return <text x={x} y={y} textAnchor={anchor} fill={unknown?PURPLE:DARK} className={unknown?"ks3-angle-unknown":undefined}
  fontSize="22" fontWeight="650">{children}</text>;
}
function Ruler({label}:{label:string}){
 const x=(n:number)=>42+n*41;
 return <Base label={label}>
  <text x="42" y="23" fill={DARK} fontSize="14" fontWeight="600">Measure the line</text>
  <path d={`M ${x(2)} 76 H ${x(9.5)}`} fill="none" stroke={DARK} strokeWidth={S+1} strokeLinecap="round"/>
  <path d={`M ${x(2)} 68 v16 M ${x(9.5)} 68 v16`} stroke={DARK} strokeWidth="2" fill="none"/>
  <rect x="35" y="103" width="424" height="96" rx="4" fill="#f4f5f7" stroke={DARK} strokeWidth="1.7"/>
  {Array.from({length:101},(_,i)=>{
   const tick=x(i/10),height=i%10===0?27:i%5===0?20:11;
   return <line key={i} x1={tick} x2={tick} y1="104" y2={104+height} stroke={DARK} strokeWidth={i%10===0?1.6:1}/>;
  })}
  {Array.from({length:11},(_,i)=><text key={i} x={x(i)} y="157" textAnchor="middle" fontSize="15" fill={DARK}>{i}</text>)}
  <text x="249" y="184" textAnchor="middle" fontSize="13" fill={DARK}>centimetres (cm)</text>
 </Base>;
}
function TriangleAngles({label}:{label:string}){
 // Vertices are inset to allow degree labels to sit fully inside the triangle.
 const B:[number,number]=[112,227],A:[number,number]=[292,27],C:[number,number]=[377,227];
 return <Base label={label}>
  <path d="M 112 227 L 292 27 L 377 227 Z" fill="none" stroke={DARK} strokeWidth={S} strokeLinejoin="round"/>
  <path d={arc(B[0],B[1],32,0,48)} stroke={DARK} strokeWidth="2.2" fill="none"/>
  <path d={arc(C[0],C[1],32,113,180)} stroke={DARK} strokeWidth="2.2" fill="none"/>
  <path d={arc(A[0],A[1],31,-132,-67)} stroke={DARK} strokeWidth="2.2" fill="none"/>
  <Text x={185} y={189}>48°</Text>
  <Text x={328} y={194}>67°</Text>
  <Text x={291} y={99} unknown>x°</Text>
 </Base>;
}
function ScaleSegment({v}:{v:KS3GeometryQuestionVisual}){
 const length=v.values?.[0]??0;
 return <Base label={v.label}>
  <text x="250" y="32" fill={DARK} textAnchor="middle" fontSize="17" fontWeight="600">Scale: {v.scale}</text>
  <path d="M 85 133 H 415" stroke={DARK} strokeWidth={S} fill="none" strokeLinecap="round"/>
  <path d="M 85 120 v26 M 415 120 v26" stroke={DARK} strokeWidth="2.2" fill="none"/>
  <Text x={85} y={176}>A</Text><Text x={415} y={176}>B</Text>
  <Text x={250} y={118}>{length} cm</Text>
  <text x="250" y="212" textAnchor="middle" fill={DARK} fontSize="13">Diagram not to scale</text>
 </Base>;
}
function Bars({label}:{label:string}){
 return <Base label={label}>
  <text x="25" y="39" fill={DARK} fontSize="16">Ribbon A</text>
  <rect x="134" y="17" width="220" height="42" fill="none" stroke={DARK} strokeWidth="2"/>
  <Text x={395} y={47}>85 cm</Text>
  <text x="25" y="127" fill={DARK} fontSize="16">Ribbon B</text>
  <rect x="134" y="105" width="303" height="42" fill="none" stroke={DARK} strokeWidth="2"/>
  <Text x={393} y={186}>1.2 m</Text>
  <text x="250" y="242" textAnchor="middle" fill={DARK} fontSize="13">Comparison bars not drawn to scale</text>
 </Base>;
}
function ThreeSides({label}:{label:string}){
 return <Base label={label}>
  {[0,1,2].map((i)=>{
   const y=65+i*72, end=[153,207,390][i];
   return <g key={i}>
    <path d={`M 75 ${y} H ${end}`} stroke={DARK} strokeWidth={S} strokeLinecap="round" fill="none"/>
    <circle cx="75" cy={y} r="3" fill={DARK}/><circle cx={end} cy={y} r="3" fill={DARK}/>
    <Text x={(75+end)/2} y={y-13}>{[3,4,9][i]} cm</Text>
   </g>;
  })}
  <text x="285" y="258" fontSize="13" fill={DARK} textAnchor="middle">Separate segments — not to scale</text>
 </Base>;
}
function StraightLine({v}:{v:KS3GeometryQuestionVisual}){
 const c:[number,number]=[250,196],ray=polar(250,196,162,73);
 return <Base label={v.label}>
  <path d={`M 35 196 H 464 M ${c[0]} ${c[1]} L ${ray[0]} ${ray[1]}`}
   stroke={DARK} strokeWidth={S} fill="none" strokeLinecap="round"/>
  <path d={arc(250,196,67,0,73)} stroke={DARK} strokeWidth="2.2" fill="none"/>
  <path d={arc(250,196,67,73,180)} stroke={DARK} strokeWidth="2.2" fill="none"/>
  <Text x={335} y={158}>{v.values?.[0]}°</Text>
  <Text x={178} y={151} unknown>x°</Text>
 </Base>;
}
function AroundPoint({v}:{v:KS3GeometryQuestionVisual}){
 const cx=250,cy=137,r=116;
 // Rays deliberately form approximately 125°, 98°, then the remaining reflex-free 137° sector.
 const angles=[90,-35,-133];
 const [ax,ay]=polar(cx,cy,r,angles[0]),[bx,by]=polar(cx,cy,r,angles[1]),[dx,dy]=polar(cx,cy,r,angles[2]);
 return <Base label={v.label}>
  <path d={`M ${ax} ${ay} L ${cx} ${cy} L ${bx} ${by} M ${cx} ${cy} L ${dx} ${dy}`} fill="none" stroke={DARK} strokeWidth={S} strokeLinecap="round"/>
  <circle cx={cx} cy={cy} r="3.5" fill={DARK}/>
  <path d={arc(cx,cy,58,90,-35)} stroke={DARK} strokeWidth="2" fill="none"/>
  <path d={arc(cx,cy,58,-35,-133)} stroke={DARK} strokeWidth="2" fill="none"/>
  <path d={arc(cx,cy,58,-133,-270)} stroke={DARK} strokeWidth="2" fill="none"/>
  <Text x={306} y={89}>125°</Text>
  <Text x={230} y={220}>98°</Text>
  <Text x={166} y={99} unknown>x°</Text>
 </Base>;
}
function EqualAngles({v}:{v:KS3GeometryQuestionVisual}){
 const cx=250,cy=207;
 const p=polar(cx,cy,157,138),q=polar(cx,cy,157,42);
 return <Base label={v.label}>
  <path d={`M 35 207 H 465 M ${cx} ${cy} L ${p[0]} ${p[1]} M ${cx} ${cy} L ${q[0]} ${q[1]}`} stroke={DARK} strokeWidth={S} strokeLinecap="round" fill="none"/>
  {[0,42,138,180].slice(0,3).map((deg,i)=><path key={i} d={arc(cx,cy,59,deg,[42,138,180][i])} fill="none" stroke={DARK} strokeWidth="2"/>)}
  <Text x={343} y={174} unknown>a°</Text>
  <Text x={250} y={95}>{v.values?.[0]}°</Text>
  <Text x={153} y={174} unknown>a°</Text>
 </Base>;
}
function RightAngle({v}:{v:KS3GeometryQuestionVisual}){
 const cx=159,cy=209;
 const end=polar(cx,cy,166,56);
 return <Base label={v.label}>
  <path d={`M 159 35 V 209 H 405 M ${cx} ${cy} L ${end[0]} ${end[1]}`} fill="none" stroke={DARK} strokeWidth={S} strokeLinecap="round"/>
  <path d="M 159 189 H 179 V 209" stroke={DARK} strokeWidth="2" fill="none"/>
  <path d={arc(cx,cy,66,0,56)} stroke={DARK} strokeWidth="2" fill="none"/>
  <path d={arc(cx,cy,82,56,90)} stroke={DARK} strokeWidth="2" fill="none"/>
  <Text x={272} y={158}>{v.values?.[0]}°</Text>
  <Text x={180} y={96} unknown>x°</Text>
 </Base>;
}
function Isosceles({v}:{v:KS3GeometryQuestionVisual}){
 const high=v.variant==="apex-40",top=high?20:124,baseline=236;
 const left=high?171:117,right=high?329:383,mid=250;
 // All arcs use the actual vertex and adjacent rays, never arbitrary Beziers.
 const direction=(fromX:number,fromY:number,toX:number,toY:number)=>
   Math.atan2(fromY-toY,toX-fromX)*180/Math.PI;
 const apexLeft=direction(mid,top,left,baseline);
 const apexRight=direction(mid,top,right,baseline);
 const leftBase=direction(left,baseline,mid,top);
 const rightBase=direction(right,baseline,mid,top);
 const t=0.53;
 const tick=(bx:number)=>{
  const cx=mid+(bx-mid)*t,cy=top+(baseline-top)*t;
  const dx=bx-mid,dy=baseline-top,len=Math.hypot(dx,dy);
  const nx=-dy/len*9,ny=dx/len*9;
  return <path d={`M ${cx-nx} ${cy-ny} L ${cx+nx} ${cy+ny}`} fill="none" stroke={DARK} strokeWidth="2.4"/>;
 };
 return <Base label={v.label}>
  <path d={`M ${left} ${baseline} L ${mid} ${top} L ${right} ${baseline} Z`} fill="none" stroke={DARK} strokeWidth={S} strokeLinejoin="round"/>
  {tick(left)}{tick(right)}
  <path d={arc(mid,top,high?37:37,apexLeft,apexRight)} fill="none" stroke={DARK} strokeWidth="2.2"/>
  <Text x={mid} y={high?100:202}>{v.values?.[0]}°</Text>
  {high&&<>
   <path d={arc(left,baseline,32,0,leftBase)} fill="none" stroke={DARK} strokeWidth="2.2"/>
   <path d={arc(right,baseline,32,rightBase,180)} fill="none" stroke={DARK} strokeWidth="2.2"/>
   <Text x={214} y={207} unknown>x°</Text>
   <Text x={286} y={207} unknown>x°</Text>
  </>}
 </Base>;
}
export default function KS3GeometryQuestionDiagram({visual:v}:{visual:KS3GeometryQuestionVisual}){
 if(v.kind==="ruler")return <Ruler label={v.label}/>;
 if(v.kind==="triangle-angles")return <TriangleAngles label={v.label}/>;
 if(v.kind==="scale-segment")return <ScaleSegment v={v}/>;
 if(v.kind==="comparison-bars")return <Bars label={v.label}/>;
 if(v.kind==="three-sides")return <ThreeSides label={v.label}/>;
 if(v.kind==="straight-line")return <StraightLine v={v}/>;
 if(v.kind==="around-point")return <AroundPoint v={v}/>;
 if(v.kind==="equal-angles")return <EqualAngles v={v}/>;
 if(v.kind==="right-angle")return <RightAngle v={v}/>;
 return <Isosceles v={v}/>;
}
