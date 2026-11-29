/** Original, printer-safe Year 8 geometry drawings with geometry tied to given measures.
 * Student graphics contain given values only; answers remain in teacher solutions.
 */
export type Year8GeometryVisual={type:"year8-geometry";kind:"parallel"|"trapezium"|"corner-cut"|"annulus"|"perpendicular-bisector";label:string};
const line={stroke:"currentColor",strokeWidth:2.2,fill:"none"} as const;
const text={fill:"currentColor",fontSize:15} as const;
export default function KS3Year8Geometry({visual:v}:{visual:Year8GeometryVisual}){
 if(v.kind==="parallel")return <svg className="ks3-visual-svg" role="img" aria-label={v.label} viewBox="0 0 470 250">
  <g {...line}><path d="M45 70 H405 M45 180 H405"/><path d="M140 10 L260 250"/></g>
  <text x="59" y="56" {...text}>parallel line 1</text><text x="59" y="167" {...text}>parallel line 2</text>
  <path d="M194 70 A24 24 0 0 1 181 91" stroke="currentColor" strokeWidth="1.5" fill="none"/>
  <path d="M249 180 A24 24 0 0 1 237 201" stroke="currentColor" strokeWidth="1.5" fill="none"/>
  <text x="205" y="101" {...text}>63°</text><text x="259" y="211" {...text}>x°</text>
  <text x="374" y="60" {...text}>ℓ₁</text><text x="374" y="170" {...text}>ℓ₂</text>
 </svg>;
 if(v.kind==="trapezium")return <svg className="ks3-visual-svg" role="img" aria-label={v.label} viewBox="0 0 460 260">
  <path d="M60 183 L340 183 L290 83 L130 83 Z" {...line}/>
  <path d="M290 83 L290 183" stroke="currentColor" strokeDasharray="5 4" strokeWidth="1.3"/>
  <path d="M284 183 V177 H290" {...line} strokeWidth="1.2"/>
  <text x="210" y="70" textAnchor="middle" {...text}>8 cm</text>
  <text x="200" y="207" textAnchor="middle" {...text}>14 cm</text>
  <text x="301" y="143" {...text}>5 cm</text>
  <text x="110" y="235" {...text} fontSize="12">Parallel sides and perpendicular height shown</text>
 </svg>;
 if(v.kind==="corner-cut")return <svg className="ks3-visual-svg" role="img" aria-label={v.label} viewBox="0 0 470 300">
  <path d="M65 245 H365 V120 H265 V45 H65 Z" {...line}/>
  <text x="215" y="267" textAnchor="middle" {...text}>12 cm</text>
  <text x="52" y="147" textAnchor="middle" transform="rotate(-90 52 147)" {...text}>8 cm</text>
  <text x="316" y="108" textAnchor="middle" {...text}>4 cm</text>
  <text x="278" y="81" {...text}>3 cm</text>
  <text x="215" y="289" textAnchor="middle" {...text} fontSize="12">Rectangle with top-right corner removed</text>
 </svg>;
 if(v.kind==="annulus")return <svg className="ks3-visual-svg" role="img" aria-label={v.label} viewBox="0 0 440 280">
  <circle cx="216" cy="135" r="105" {...line}/>
  <circle cx="216" cy="135" r="60" {...line}/>
  <circle cx="216" cy="135" r="3" fill="currentColor"/>
  <path d="M216 135 H321 M216 135 V75" {...line} strokeDasharray="4 3"/>
  <text x="269" y="126" {...text}>7 m</text>
  <text x="225" y="95" {...text}>4 m</text>
  <text x="216" y="268" textAnchor="middle" {...text} fontSize="12">Concentric circles (same centre)</text>
 </svg>;
 return <svg className="ks3-visual-svg" role="img" aria-label={v.label} viewBox="0 0 470 220">
  <path d="M75 112 H355" {...line}/>
  <circle cx="75" cy="112" r="3" fill="currentColor"/><circle cx="355" cy="112" r="3" fill="currentColor"/>
  <text x="67" y="99" {...text}>A</text><text x="347" y="99" {...text}>B</text>
  <text x="215" y="145" textAnchor="middle" {...text}>7 cm</text>
  <text x="215" y="195" textAnchor="middle" {...text} fontSize="12">Construct the bisector; not drawn for you</text>
 </svg>;
}
