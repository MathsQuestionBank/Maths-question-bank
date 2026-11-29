/** Source-faithful, original Year 9 construction and geometry diagrams. 
 * Only question givens are displayed; never completed solutions.
 */
export type Year9GeometryVisual={type:"year9-geometry";kind:"right-triangle"|"cuboid"|"circle-locus"|"segment-locus"|"prism-net"|"cylinder"|"cube"|"triangular-prism"|"square-pyramid"|"cone";label:string;values?:[string,string,string]};
const lines={fill:"none",stroke:"currentColor",strokeWidth:2} as const;
const label={fill:"currentColor",fontSize:15} as const;
export default function KS3Year9Geometry({visual:v}:{visual:Year9GeometryVisual}){

 // Unlabelled shape-recognition drawings: the name, counts and properties
 // remain for pupils to identify; no captions give the answer away.
 if(v.kind==="cylinder")return <svg role="img" aria-label={v.label} className="ks3-visual-svg" viewBox="0 0 410 285">
  <ellipse cx="205" cy="72" rx="100" ry="30" {...lines}/>
  <path d="M105 72 V215 A100 30 0 0 0 305 215 V72" {...lines}/>
  <path d="M105 215 A100 30 0 0 1 305 215" {...lines} strokeDasharray="5 5" opacity=".48"/>
 </svg>;
 if(v.kind==="cube")return <svg role="img" aria-label={v.label} className="ks3-visual-svg" viewBox="0 0 410 315">
  <path d="M95 110 H260 V275 H95 Z M95 110 L165 43 H330 L260 110 M330 43 V208 L260 275" {...lines}/>
  <path d="M95 275 L165 208 H330 M165 208 V43" {...lines} strokeDasharray="5 5" opacity=".42"/>
 </svg>;
 if(v.kind==="triangular-prism")return <svg role="img" aria-label={v.label} className="ks3-visual-svg" viewBox="0 0 470 310">
  <path d="M95 240 L145 80 L235 240 Z M145 80 L300 45 L390 205 L235 240 M390 205 L300 45" {...lines}/>
  <path d="M95 240 L250 205 H390 M250 205 L300 45" {...lines} strokeDasharray="5 5" opacity=".42"/>
 </svg>;
 if(v.kind==="square-pyramid")return <svg role="img" aria-label={v.label} className="ks3-visual-svg" viewBox="0 0 460 320">
  <path d="M225 30 L80 215 L240 285 L385 215 Z M225 30 L240 285" {...lines}/>
  <path d="M80 215 L225 150 L385 215 M225 30 L225 150" {...lines} strokeDasharray="5 5" opacity=".42"/>
 </svg>;
 if(v.kind==="cone")return <svg role="img" aria-label={v.label} className="ks3-visual-svg" viewBox="0 0 410 315">
  <path d="M205 35 L90 240 A115 35 0 0 0 320 240 Z" {...lines}/>
  <path d="M90 240 A115 35 0 0 1 320 240" {...lines} strokeDasharray="5 5" opacity=".42"/>
 </svg>;
 if(v.kind==="right-triangle"){
  const [a,b,c]=v.values??["a","b","c"];
  const nA=Number.parseFloat(a),nB=Number.parseFloat(b);
  const valid=Number.isFinite(nA)&&Number.isFinite(nB)&&nA>0&&nB>0;
  const scale=valid?Math.min(270/nA,180/nB):45;
  const width=valid?nA*scale:240,height=valid?nB*scale:180;
  const x=80,y=250;
  return <svg role="img" aria-label={v.label} className="ks3-visual-svg" viewBox="0 0 450 310">
   <path d={`M${x} ${y} H${x+width} L${x} ${y-height} Z`} {...lines}/>
   <path d={`M${x} ${y-20} H${x+20} V${y}`} {...lines} strokeWidth="1.4"/>
   <text x={x+width/2} y={y+26} textAnchor="middle" {...label}>{a}</text>
   <text x={x-15} y={y-height/2} textAnchor="end" {...label}>{b}</text>
   <text x={x+width/2+14} y={y-height/2-14} {...label}>{c}</text>
   <text x="210" y="300" textAnchor="middle" fontSize="12" fill="currentColor">Right angle marked at the lower-left vertex</text>
  </svg>;
 }
 if(v.kind==="cuboid"){
  const [a,b,c]=v.values??["length","width","height"];
  return <svg role="img" aria-label={v.label} className="ks3-visual-svg" viewBox="0 0 490 320">
   <path d="M85 105 L300 105 L300 240 L85 240 Z M85 105 L155 55 L370 55 L300 105 M300 240 L370 190 L370 55 M85 240 L155 190 L370 190 M155 190 L155 55" {...lines}/>
   {v.values&&<>
   <text x="192" y="264" textAnchor="middle" {...label}>{a}</text>
   <text x="340" y="235" {...label}>{b}</text>
   <text x="65" y="177" textAnchor="end" {...label}>{c}</text>
   </>}
  </svg>;
 }
 if(v.kind==="circle-locus")return <svg role="img" aria-label={v.label} className="ks3-visual-svg" viewBox="0 0 450 310">
  {/* Do not pre-draw the locus: this is the student construction task. */}
  <circle cx="225" cy="140" r="3" fill="currentColor"/>

  <text x="238" y="143" {...label}>P</text>
  <text x="225" y="282" textAnchor="middle" {...label} fontSize="12">Starting point P — draw the locus using compasses</text>
 </svg>;
 if(v.kind==="segment-locus")return <svg role="img" aria-label={v.label} className="ks3-visual-svg" viewBox="0 0 450 250">
  <path d="M75 145 H375" {...lines}/>
  <circle cx="75" cy="145" r="3" fill="currentColor"/><circle cx="375" cy="145" r="3" fill="currentColor"/>
  <text x="68" y="132" {...label}>A</text><text x="369" y="132" {...label}>B</text>
  <text x="225" y="176" textAnchor="middle" {...label}>{v.values?.[0]??"6 cm"}</text>
  <text x="225" y="218" fontSize="12" textAnchor="middle" fill="currentColor">Leave construction arcs visible</text>
 </svg>;
 return <svg role="img" aria-label={v.label} className="ks3-visual-svg" viewBox="0 0 510 330">
  {/* A six-square cross net. Folds are dashed; dimensions can be annotated by pupils. */}
  {[[2,0],[2,1],[2,2],[2,3],[1,1],[3,1]].map(([x,y],i)=><rect key={i} x={70+x*72} y={12+y*72} width="72" height="72" {...lines}/>)}
  <text x="255" y="325" textAnchor="middle" fontSize="12" fill="currentColor">A valid cube net with six equal squares</text>
 </svg>;
}
