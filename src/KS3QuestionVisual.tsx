import KS3Year9Geometry from "./KS3Year9Geometry";
import KS3Year8Geometry from "./KS3Year8Geometry";
import KS3Year7LateGeometry from "./KS3Year7LateGeometry";
import KS3GeometryQuestionDiagram from "./KS3GeometryQuestionDiagram";
import KS3Year7ExtraDiagram from "./KS3Year7ExtraDiagram";
import type {KS3QuestionVisual,CartesianVisual,GraphVisual,MachineVisual,PatternVisual,TableVisual,BarAxesVisual,AreaGridVisual,MisleadingBarVisual} from "./ks3QuestionVisualData";

function Cartesian({visual:v}:{visual:CartesianVisual}){
 const left=48,top=22,plotW=420,plotH=380;
 const xx=(x:number)=>left+(x-v.xMin)/(v.xMax-v.xMin)*plotW;
 const yy=(y:number)=>top+(v.yMax-y)/(v.yMax-v.yMin)*plotH;
 // Keep the default one-unit grid for existing resources. Real-life Year 9
 // graphs use explicit major tick intervals so large-value axes remain legible.
 const xStep=v.xStep??1,yStep=v.yStep??1;
 const xTicks=Array.from({length:Math.ceil((v.xMax-v.xMin)/xStep)+1},(_,i)=>v.xMin+i*xStep).filter(t=>t<=v.xMax);
 const yTicks=Array.from({length:Math.ceil((v.yMax-v.yMin)/yStep)+1},(_,i)=>v.yMin+i*yStep).filter(t=>t<=v.yMax);
 const zeroX=xx(0),zeroY=yy(0);
 return <svg className="ks3-visual-svg ks3-coordinate-grid" viewBox="0 0 515 443" role="img" aria-label={v.label}>
  {xTicks.map(t=><g key={`x${t}`}>
   <line x1={xx(t)} y1={top} x2={xx(t)} y2={top+plotH} stroke="currentColor" strokeWidth={t===0?1.9:0.65} opacity={t===0?1:0.22}/>
   <text x={xx(t)} y={zeroY+18} textAnchor="middle" fontSize={v.xStep?13:10} fill="currentColor">{t===0?"":t}</text>
  </g>)}
  {yTicks.map(t=><g key={`y${t}`}>
   <line x1={left} y1={yy(t)} x2={left+plotW} y2={yy(t)} stroke="currentColor" strokeWidth={t===0?1.9:0.65} opacity={t===0?1:0.22}/>
   <text x={zeroX-10} y={yy(t)+4} textAnchor="end" fontSize={v.yStep?13:10} fill="currentColor">{t===0?"":t}</text>
  </g>)}
  <text x={zeroX-10} y={zeroY+18} fontSize={v.xStep||v.yStep?13:10} textAnchor="end" fill="currentColor">0</text>
  {v.xLabel&&v.xLabel!=="x"
   ? <text x={left+plotW/2} y={top+plotH+37} textAnchor="middle" fontSize="14" fill="currentColor">{v.xLabel}</text>
   : <text x={left+plotW+13} y={zeroY+5} fontSize="14" fill="currentColor">x</text>}
  {v.yLabel?<text x="16" y={top+plotH/2} textAnchor="middle" transform={`rotate(-90 16 ${top+plotH/2})`} fontSize="14" fill="currentColor">{v.yLabel}</text>
   :<text x={zeroX-3} y={top-7} fontSize="14" fill="currentColor">y</text>}
  {v.lines?.map((line,i)=>line.orientation==="vertical"
   ? <line key={i} x1={xx(line.value)} x2={xx(line.value)} y1={top} y2={top+plotH} stroke="currentColor" strokeWidth="2.2" strokeDasharray="6 3"/>
   : line.orientation==="diagonal" ? (()=>{const start=Math.max(v.xMin,v.yMin-line.value),end=Math.min(v.xMax,v.yMax-line.value);return <line key={i} x1={xx(start)} y1={yy(start+line.value)} x2={xx(end)} y2={yy(end+line.value)} stroke="currentColor" strokeWidth="2.2" strokeDasharray="6 3"/>;})()
   : <line key={i} x1={left} x2={left+plotW} y1={yy(line.value)} y2={yy(line.value)} stroke="currentColor" strokeWidth="2.2" strokeDasharray="6 3"/>)}
  {v.points.map((p,i)=><g key={i}>
   <circle cx={xx(p.x)} cy={yy(p.y)} r="4.2" fill="currentColor"/>
   {p.name&&<text x={xx(p.x)+7} y={yy(p.y)-9} fill="currentColor" fontSize="13" fontWeight="bold">{p.name}</text>}
  </g>)}
 </svg>;
}

function Pattern({visual:v}:{visual:PatternVisual}){
  // Each diagram uses a fixed anchor and adds the same visible units at each stage.
  // Stages use a base row and growth rows, making the rule visible without answers.
  const max=v.counts[v.counts.length-1];
  const height=48+Math.ceil(max/3)*20;
  const cellW=120;
  return <svg className="ks3-visual-svg" viewBox={`0 0 ${v.counts.length*cellW} ${height}`} role="img" aria-label={v.label}>
    {v.counts.map((count,stage)=><g key={stage} transform={`translate(${stage*cellW},0)`}>
      <text x={cellW/2} y="18" fontSize="13" textAnchor="middle" fill="currentColor">Stage {stage+1}</text>
      {Array.from({length:count},(_,i)=>{
        const x=30+(i%3)*21,y=32+Math.floor(i/3)*20;
        return v.arrangement==="tiles"
          ?<rect key={i} x={x-7} y={y-7} width="15" height="15" stroke="currentColor" strokeWidth="1.4" fill="none"/>
          :<circle key={i} cx={x} cy={y} r="7" stroke="currentColor" strokeWidth="1.4" fill="none"/>;
      })}
    </g>)}
  </svg>;
}

function Machine({visual:v}:{visual:MachineVisual}){
  const maxSteps=Math.max(...v.machines.map(m=>m.operations.length));
  const width=100+(maxSteps+2)*100;
  const height=v.machines.length*76;
  return <svg className="ks3-visual-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={v.label}>
    {v.machines.map((m,i)=>{
      const y=i*76+10;
      const cells=[m.input,...m.operations,m.output];
      return <g key={i}>
        {m.name&&<text x="5" y={y+26} fontWeight="bold" fontSize="13" fill="currentColor">{m.name}</text>}
        {cells.map((cell,j)=><g key={j}>
          <rect x={32+j*100} y={y} width="76" height="40" rx="5" fill="none" stroke="currentColor" strokeWidth="1.5"/>
          <text x={70+j*100} y={y+25} fontSize="15" textAnchor="middle" fill="currentColor">{cell}</text>
          {j<cells.length-1&&<path d={`M ${108+j*100} ${y+20} h 24 l -6 -4 m 6 4 l -6 4`} fill="none" stroke="currentColor" strokeWidth="1.4"/>}
        </g>)}
      </g>;
    })}
  </svg>;
}
function Graph({visual:v}:{visual:GraphVisual}){
  const left=50,top=20,plotW=420,plotH=240;
  const x=(n:number)=>left+n/v.xMax*plotW;
  const y=(n:number)=>top+plotH-n/v.yMax*plotH;
  return <svg className="ks3-visual-svg ks3-coordinate-grid" viewBox="0 0 510 310" role="img" aria-label={v.label}>
    {Array.from({length:v.xMax+1},(_,i)=><g key={`x${i}`}>
      <line x1={x(i)} y1={top} x2={x(i)} y2={top+plotH} stroke="currentColor" opacity=".20" strokeWidth="1"/>
      <text x={x(i)} y="276" textAnchor="middle" fontSize="11" fill="currentColor">{i}</text>
    </g>)}
    {Array.from({length:Math.floor(v.yMax/v.yStep)+1},(_,i)=>{
      const value=i*v.yStep;
      return <g key={`y${i}`}>
        <line x1={left} y1={y(value)} x2={left+plotW} y2={y(value)} stroke="currentColor" opacity=".20" strokeWidth="1"/>
        <text x="42" y={y(value)+4} textAnchor="end" fontSize="11" fill="currentColor">{value}</text>
      </g>;
    })}
    <path d={`M ${left} ${top} V ${top+plotH} H ${left+plotW}`} fill="none" stroke="currentColor" strokeWidth="1.8"/>
    {v.points.map(([px,py],i)=><circle key={i} cx={x(px)} cy={y(py)} r="4.3" fill="currentColor"/>)}
    <text x="260" y="302" textAnchor="middle" fontSize="13" fill="currentColor">{v.xLabel}</text>
    <text x="14" y="147" textAnchor="middle" fontSize="13" fill="currentColor" transform="rotate(-90 14 147)">{v.yLabel}</text>
  </svg>;
}

function AreaGrid({visual:v}:{visual:AreaGridVisual}){
 const w=360,h=216,left=18,top=12;
 return <svg className="ks3-visual-svg" role="img" aria-label={v.label} viewBox="0 0 400 245">
  <rect x={left} y={top} width={w} height={h} stroke="currentColor" strokeWidth="1.6" fill="none"/>
  {Array.from({length:v.columns-1},(_,i)=><line key={`c${i}`} x1={left+(i+1)*w/v.columns} x2={left+(i+1)*w/v.columns} y1={top} y2={top+h} stroke="currentColor"/>)}
  {Array.from({length:v.rows-1},(_,i)=><line key={`r${i}`} x1={left} x2={left+w} y1={top+(i+1)*h/v.rows} y2={top+(i+1)*h/v.rows} stroke="currentColor"/>)}
 </svg>;
}
function DataTable({visual:v}:{visual:TableVisual}){
 return <table className="ks3-visual-table" aria-label={v.label}>
 <thead><tr>{v.header.map((h,i)=><th scope="col" key={i}>{h}</th>)}</tr></thead>
 <tbody>{v.rows.map((row,i)=><tr key={i}>{row.map((n,j)=><td key={j}>{n===null?"":n}</td>)}</tr>)}</tbody>
 </table>;
}
function BarAxes({visual:v}:{visual:BarAxesVisual}){
 const left=55,top=22,w=390,h=236,cell=w/v.categories.length;
 const y=(n:number)=>top+h-n/v.max*h;
 return <svg className="ks3-visual-svg ks3-bar-axes" viewBox="0 0 500 326" role="img" aria-label={v.label}>
  {Array.from({length:Math.floor(v.max/v.step)+1},(_,i)=>{
   const n=i*v.step;return <g key={n}><line x1={left} x2={left+w} y1={y(n)} y2={y(n)} stroke="currentColor" opacity={n===0?1:.22} strokeWidth={n===0?2:1}/>
   <text x={left-9} y={y(n)+4} fontSize="12" textAnchor="end" fill="currentColor">{n}</text></g>;
  })}
  {Array.from({length:v.categories.length+1},(_,i)=><line key={i} x1={left+i*cell} x2={left+i*cell} y1={top} y2={top+h} stroke="currentColor" opacity=".19"/>)}
  <path d={`M${left} ${top} V${top+h} H${left+w}`} stroke="currentColor" strokeWidth="1.8" fill="none"/>
  {v.categories.map((c,i)=><text key={c} x={left+(i+.5)*cell} y={top+h+22} textAnchor="middle" fontSize="12" fill="currentColor">{c}</text>)}
  <text x={left+w/2} y="319" textAnchor="middle" fontSize="13" fill="currentColor">{v.xLabel}</text>
  <text x="16" y={top+h/2} transform={`rotate(-90 16 ${top+h/2})`} textAnchor="middle" fontSize="13" fill="currentColor">{v.yLabel}</text>
 </svg>;
}
function MisleadingBars({visual:v}:{visual:MisleadingBarVisual}){
 const left=65,top=24,h=220,w=310;
 const y=(n:number)=>top+(v.max-n)/(v.max-v.min)*h;
 return <svg className="ks3-visual-svg ks3-misleading-chart" viewBox="0 0 460 305" role="img" aria-label={v.label}>
  {Array.from({length:5},(_,i)=>v.min+(v.max-v.min)*i/4).map(n=><g key={n}>
    <line x1={left} x2={left+w} y1={y(n)} y2={y(n)} stroke="currentColor" opacity=".2"/>
    <text x={left-12} y={y(n)+4} fontSize="13" textAnchor="end" fill="currentColor">{n}</text>
  </g>)}
  <path d={`M${left} ${top} V${top+h} H${left+w}`} fill="none" stroke="currentColor" strokeWidth="2"/>
  {v.values.map((n,i)=><g key={i}>
    <rect x={left+56+i*135} y={y(n)} width="70" height={y(v.min)-y(n)} fill="currentColor" fillOpacity=".38" stroke="currentColor" strokeWidth="1.4"/>
    <text x={left+91+i*135} y={y(v.min)+20} fontSize="14" textAnchor="middle" fill="currentColor">{v.categories[i]}</text>
  </g>)}
  <text x="214" y="299" fontSize="13" textAnchor="middle" fill="currentColor">Sales</text>
 </svg>;
}
function Composite({parts}:{parts:(TableVisual|GraphVisual|CartesianVisual|BarAxesVisual)[]}){
 return <div className="ks3-composite-visual">{parts.map((p,i)=><div key={i} className="ks3-composite-part">
  {p.type==="table"?<DataTable visual={p}/>:p.type==="graph"?<Graph visual={p}/>:p.type==="cartesian"?<Cartesian visual={p}/>:<BarAxes visual={p}/>}
 </div>)}</div>;
}

export default function KS3QuestionVisual({visual}:{visual?:KS3QuestionVisual}){
  if(!visual)return null;
  return <figure className="ks3-visual" aria-label={visual.label}>
    {visual.type==="rectangle-area"&&<div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
      {visual.rectangles.map((r,i)=><svg key={i} className="ks3-visual-svg" style={{maxWidth:300}} viewBox="0 0 300 170" role="img" aria-label={`Rectangle ${i+1}: ${r.area}, length ${r.length}, width ${r.width}`}>
        <rect x="24" y="36" width="220" height="104" fill="none" stroke="currentColor" strokeWidth="1.7"/>
        <text x="134" y="25" fontSize="14" textAnchor="middle" fill="currentColor">{r.length}</text>
        <text x="254" y="90" fontSize="15" textAnchor="start" fill="currentColor">{r.width}</text>
        <text x="134" y="92" fontSize="13" textAnchor="middle" fill="currentColor">{r.area}</text>
        <text x="134" y="160" fontSize="11" textAnchor="middle" fill="currentColor">Not drawn accurately</text>
      </svg>)}
    </div>}
    {visual.type==="area-grid"&&<AreaGrid visual={visual}/>}
    {visual.type==="bar-axes"&&<BarAxes visual={visual}/>}
    {visual.type==="misleading-bars"&&<MisleadingBars visual={visual}/>}
    {visual.type==="composite"&&<Composite parts={visual.parts}/>}
    {visual.type==="year8-geometry"&&<KS3Year8Geometry visual={visual}/>}
    {visual.type==="year9-geometry"&&<KS3Year9Geometry visual={visual}/>}
    {visual.type==="cartesian"&&<Cartesian visual={visual}/>}
    {visual.type==="geometry-question"&&<KS3GeometryQuestionDiagram visual={visual}/>}
    {visual.type==="geometry-practice"&&<KS3Year7LateGeometry visual={visual}/>}
    {["number-line","fraction-bars","venn","pie","geometry"].includes(visual.type)&&<KS3Year7ExtraDiagram visual={visual as import("./ks3Year7VisualRollout").DiagramVisual}/>}
    {visual.type==="pattern"&&<Pattern visual={visual}/>}
    {visual.type==="machine"&&<Machine visual={visual}/>}
    {visual.type==="graph"&&<Graph visual={visual}/>}
    {visual.type==="strip"&&<div className="ks3-visual-strip" role="group" aria-label={visual.label}>
      {visual.values.map((n,i)=><div className="ks3-visual-cell" key={i} aria-label={n===null?`Term ${i+1} blank`:`Term ${i+1}: ${n}`}>{n===null?"":n}</div>)}
    </div>}
    {visual.type==="table"&&<DataTable visual={visual}/>}
  </figure>;
}
