import KS3Year7LateGeometry from "./KS3Year7LateGeometry";
import KS3GeometryQuestionDiagram from "./KS3GeometryQuestionDiagram";
import KS3Year7ExtraDiagram from "./KS3Year7ExtraDiagram";
import type {KS3QuestionVisual,GraphVisual,MachineVisual,PatternVisual} from "./ks3QuestionVisualData";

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
export default function KS3QuestionVisual({visual}:{visual?:KS3QuestionVisual}){
  if(!visual)return null;
  return <figure className="ks3-visual" aria-label={visual.label}>
    {visual.type==="geometry-question"&&<KS3GeometryQuestionDiagram visual={visual}/>}
    {visual.type==="geometry-practice"&&<KS3Year7LateGeometry visual={visual}/>}
    {["number-line","fraction-bars","venn","pie","geometry"].includes(visual.type)&&<KS3Year7ExtraDiagram visual={visual as import("./ks3Year7VisualRollout").DiagramVisual}/>}
    {visual.type==="pattern"&&<Pattern visual={visual}/>}
    {visual.type==="machine"&&<Machine visual={visual}/>}
    {visual.type==="graph"&&<Graph visual={visual}/>}
    {visual.type==="strip"&&<div className="ks3-visual-strip" role="group" aria-label={visual.label}>
      {visual.values.map((n,i)=><div className="ks3-visual-cell" key={i} aria-label={n===null?`Term ${i+1} blank`:`Term ${i+1}: ${n}`}>{n===null?"":n}</div>)}
    </div>}
    {visual.type==="table"&&<table className="ks3-visual-table" aria-label={visual.label}>
      <thead><tr>{visual.header.map((h,i)=><th scope="col" key={i}>{h}</th>)}</tr></thead>
      <tbody>{visual.rows.map((row,i)=><tr key={i}>{row.map((n,j)=><td key={j}>{n===null?"":n}</td>)}</tr>)}</tbody>
    </table>}
  </figure>;
}
