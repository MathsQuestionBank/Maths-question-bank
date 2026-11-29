/** Source-faithful, original Year 9 construction and geometry diagrams. 
 * Only question givens are displayed; never completed solutions.
 */
export type Year9GeometryVisual={type:"year9-geometry";kind:"right-triangle"|"cuboid"|"circle-locus"|"segment-locus"|"prism-net";label:string;values?:[string,string,string]};
const lines={fill:"none",stroke:"currentColor",strokeWidth:2} as const;
const label={fill:"currentColor",fontSize:15} as const;
export default function KS3Year9Geometry({visual:v}:{visual:Year9GeometryVisual}){
 if(v.kind==="right-triangle"){
  const [a,b,c]=v.values??["a","b","c"];
  return <svg role="img" aria-label={v.label} className="ks3-visual-svg" viewBox="0 0 450 300">
   <path d="M80 235 H350 L80 55 Z" {...lines}/>
   <path d="M80 211 H105 V235" {...lines} strokeWidth="1.4"/>
   <text x="215" y="260" textAnchor="middle" {...label}>{a}</text>
   <text x="64" y="148" textAnchor="end" {...label}>{b}</text>
   <text x="232" y="130" {...label}>{c}</text>
   <text x="210" y="290" textAnchor="middle" fontSize="12" fill="currentColor">Right angle marked at the lower-left vertex</text>
  </svg>;
 }
 if(v.kind==="cuboid"){
  const [a,b,c]=v.values??["length","width","height"];
  return <svg role="img" aria-label={v.label} className="ks3-visual-svg" viewBox="0 0 490 320">
   <path d="M85 105 L300 105 L300 240 L85 240 Z M85 105 L155 55 L370 55 L300 105 M300 240 L370 190 L370 55 M85 240 L155 190 L370 190 M155 190 L155 55" {...lines}/>
   <text x="192" y="264" textAnchor="middle" {...label}>{a}</text>
   <text x="340" y="235" {...label}>{b}</text>
   <text x="65" y="177" textAnchor="end" {...label}>{c}</text>
  </svg>;
 }
 if(v.kind==="circle-locus")return <svg role="img" aria-label={v.label} className="ks3-visual-svg" viewBox="0 0 450 310">
  <circle cx="225" cy="140" r="90" stroke="currentColor" strokeWidth="1.7" strokeDasharray="7 5" fill="none"/>
  <circle cx="225" cy="140" r="3" fill="currentColor"/>
  <path d="M225 140 H315" {...lines} strokeDasharray="5 4"/>
  <text x="219" y="129" {...label}>P</text><text x="270" y="130" {...label}>{v.values?.[0]??"r"}</text>
  <text x="225" y="282" textAnchor="middle" {...label} fontSize="12">Construction circle — boundary shown dashed for strict inequalities</text>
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
