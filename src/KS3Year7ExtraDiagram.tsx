import type { DiagramVisual, GeometryVisual, NumberLineVisual, FractionBarsVisual, VennVisual, PieVisual } from "./ks3Year7VisualRollout";

/** Print-safe, accessible original drawings. These are question prompts,
 * NOT mark scheme overlays; no requested numerical answer is drawn. */
function NumberLine({v}:{v:NumberLineVisual}){
 const x=(n:number)=>48+(n-v.min)/(v.max-v.min)*530;
 return <svg className="ks3-visual-svg" viewBox="0 0 620 102" role="img" aria-label={v.label}>
   <line x1="35" y1="48" x2="593" y2="48" stroke="currentColor" strokeWidth="1.8"/>
   <path d="M 593 48 l -9 -5 v 10 z M 35 48 l 9 -5 v 10 z" fill="currentColor"/>
   {Array.from({length:Math.floor((v.max-v.min)/v.step)+1},(_,i)=>v.min+i*v.step).map(n=><g key={n}>
     <line x1={x(n)} x2={x(n)} y1="40" y2="56" stroke="currentColor" strokeWidth="1.1"/>
     <text x={x(n)} y="76" textAnchor="middle" fontSize="11" fill="currentColor">{n}</text>
   </g>)}
   {v.marks?.map(n=><circle key={n} cx={x(n)} cy="48" r="4.5" fill="currentColor"/>)}
 </svg>;
}
function FractionBars({v}:{v:FractionBarsVisual}){
 const maxParts=Math.max(...v.rows.map(r=>r.parts));const unit=500/maxParts;
 const height=33+v.rows.length*59;
 return <svg className="ks3-visual-svg" viewBox={`0 0 620 ${height}`} role="img" aria-label={v.label}>
  {v.totalLabel&&<text x="8" y="17" fontSize="13" fill="currentColor">{v.totalLabel}</text>}
  {v.rows.map((r,i)=>{
   const y=34+i*59;
   return <g key={i}>
     <text x="8" y={y+12} fontSize="12" fill="currentColor">{r.title}</text>
     {Array.from({length:r.parts},(_,j)=><rect key={j} x={8+j*unit} y={y+18} width={unit} height="24"
        fill={j<r.shaded?"#b8cbd5":"white"} stroke="currentColor" strokeWidth="1.1"/>)}
   </g>;
  })}
 </svg>;
}
function Venn({v}:{v:VennVisual}){
 return <svg className="ks3-visual-svg" viewBox="0 0 550 270" role="img" aria-label={v.label}>
  <rect x="15" y="18" width="520" height="232" rx="3" fill="none" stroke="currentColor" strokeWidth="1.4"/>
  <text x="25" y="39" fontSize="13" fill="currentColor">Total: {v.total??"?"}</text>
  <circle cx="225" cy="147" r="91" stroke="currentColor" strokeWidth="1.5" fill="none"/>
  <circle cx="329" cy="147" r="91" stroke="currentColor" strokeWidth="1.5" fill="none"/>
  <text x="183" y="48" textAnchor="middle" fontSize="13" fill="currentColor">{v.left}</text>
  <text x="370" y="48" textAnchor="middle" fontSize="13" fill="currentColor">{v.right}</text>
  {v.overlapLabel&&<text x="277" y="152" textAnchor="middle" fontSize="13" fill="currentColor">{v.overlapLabel}</text>}
  <text x="187" y="152" textAnchor="middle" fontSize="14" fill="currentColor">?</text>
  <text x="370" y="152" textAnchor="middle" fontSize="14" fill="currentColor">?</text>
  <text x="480" y="218" textAnchor="middle" fontSize="14" fill="currentColor">?</text>
 </svg>;
}
function captionLines(caption:string):string[]{
  return caption.split(" ").reduce<string[]>((lines,word)=>{
    const last=lines.length-1;
    if(last<0||lines[last].length+word.length+1>30)lines.push(word);
    else lines[last]+=" "+word;
    return lines;
  },[]);
}
function Pie({v}:{v:PieVisual}){
 const center=112,r=84;
 const rad=((v.angle??0)-90)*Math.PI/180;
 const endX=center+r*Math.cos(rad),endY=center+r*Math.sin(rad);
 const d=`M ${center} ${center} L ${center} ${center-r} A ${r} ${r} 0 ${(v.angle??0)>180?1:0} 1 ${endX} ${endY} Z`;
 return <svg className="ks3-visual-svg" viewBox="0 0 480 245" role="img" aria-label={v.label}>
  {!v.blank&&v.angle&&<path d={d} stroke="currentColor" strokeWidth="1.2" fill="#bdccd5"/>}
  <circle cx={center} cy={center} r={r} stroke="currentColor" strokeWidth="1.7" fill="none"/>
  {v.blank&&<circle cx={center} cy={center} r="2.5" fill="currentColor"/>}
  {!v.blank&&v.angle&&<>
    <text x="151" y="74" fontSize="14" fill="currentColor">{v.angle}°</text>
    <line x1={center} y1={center} x2={center} y2={center-r} stroke="currentColor" strokeWidth="1.1"/>
    <line x1={center} y1={center} x2={endX} y2={endY} stroke="currentColor" strokeWidth="1.1"/>
  </>}
  {v.caption&&captionLines(v.caption).map((line,i)=><text key={i} x="228" y={104+i*19} fontSize="12" fill="currentColor">{line}</text>)}
 </svg>;
}
function Geometry({v}:{v:GeometryVisual}){
 if(v.kind==="straight")return <svg className="ks3-visual-svg" viewBox="0 0 510 220" role="img" aria-label={v.label}>
  <path d="M 80 172 H 445 M 257 172 L 301 63" fill="none" stroke="currentColor" strokeWidth="2"/>
  <text x="311" y="144" fontSize="16" fill="currentColor">68°</text>
  <text x="187" y="139" fontSize="18" fill="currentColor">x°</text>
  <text x="90" y="196" fontSize="12" fill="currentColor">Straight line</text>
 </svg>;
 if(v.kind==="parallel")return <svg className="ks3-visual-svg" viewBox="0 0 520 245" role="img" aria-label={v.label}>
  <path d="M 25 72 H 485 M 25 180 H 485 M 155 224 L 335 25" fill="none" stroke="currentColor" strokeWidth="1.8"/>
  <path d="M 58 65 l 7 7 -7 7 M 58 173 l 7 7 -7 7" fill="none" stroke="currentColor" strokeWidth="1.2"/>
  <text x="317" y="56" fontSize="15" fill="currentColor">58°</text>
  <text x="224" y="165" fontSize="17" fill="currentColor">x°</text>
  <text x="365" y="224" fontSize="12" fill="currentColor">Parallel lines</text>
 </svg>;
 if(v.kind==="exterior-triangle")return <svg className="ks3-visual-svg" viewBox="0 0 510 265" role="img" aria-label={v.label}>
  <path d="M 90 210 L 195 28 L 290 210 L 452 210" fill="none" stroke="currentColor" strokeWidth="1.8"/>
  <g fontSize="16" fill="currentColor">
   <text x="184" y="18">A</text><text x="74" y="228">B</text><text x="279" y="228">C</text><text x="453" y="228">D</text>
   <text x="169" y="65">50°</text><text x="123" y="188">60°</text><text x="310" y="184">x°</text>
  </g>
  <text x="10" y="255" fontSize="11" fill="currentColor">Schematic only — angle sizes shown in labels</text>
 </svg>;
 if(v.kind==="construction")return <svg className="ks3-visual-svg" viewBox="0 0 500 175" role="img" aria-label={v.label}>
  <path d="M 80 112 H 390" fill="none" stroke="currentColor" strokeWidth="2"/>
  <circle cx="80" cy="112" r="3" fill="currentColor"/><circle cx="390" cy="112" r="3" fill="currentColor"/>
  <text x="71" y="140" fontSize="13" fill="currentColor">A</text>
  <text x="392" y="140" fontSize="13" fill="currentColor">B</text>
  <text x="230" y="100" fontSize="15" textAnchor="middle" fill="currentColor">7 cm</text>
  <text x="80" y="165" fontSize="11" fill="currentColor">Starting segment only — not to scale. Construct your own triangle.</text>
 </svg>;
 const angles=[32,90,145,180,250];
 return <svg className="ks3-visual-svg" viewBox="0 0 600 150" role="img" aria-label={v.label}>
  {angles.map((angle,i)=>{
   const cx=60+i*120,cy=73,theta=angle*Math.PI/180;
   return <g key={angle}>
    <path d={`M ${cx+35} ${cy} L ${cx} ${cy} L ${cx+35*Math.cos(theta)} ${cy-35*Math.sin(theta)}`}
      fill="none" stroke="currentColor" strokeWidth="1.5"/>
    <text x={cx} y="132" textAnchor="middle" fontSize="13" fill="currentColor">{angle}°</text>
   </g>;
  })}
  <text x="8" y="14" fontSize="11" fill="currentColor">Illustrations not to scale; use the labelled angle sizes</text>
 </svg>;
}
export default function KS3Year7ExtraDiagram({visual:v}:{visual:DiagramVisual}){
 if(v.type==="number-line")return <NumberLine v={v}/>;
 if(v.type==="fraction-bars")return <FractionBars v={v}/>;
 if(v.type==="venn")return <Venn v={v}/>;
 if(v.type==="pie")return <Pie v={v}/>;
 return <Geometry v={v}/>;
}
