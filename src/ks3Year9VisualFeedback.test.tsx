import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import KS3QuestionVisual from "./KS3QuestionVisual";
import {visualForQuestion} from "./ks3QuestionVisualData";
import {year9Pack9} from "./ks3Year9Pack9";

describe("Year 9 teacher feedback: plots, solids, column vectors",()=>{
 it("uses clear sparse major ticks and real-life unit labels on all six phase-five graphs",()=>{
  const expectations:[string,number,number,string,string][]=[
   ["1",2,2,"Distance (miles)","Cost (£)"],
   ["2",1,5,"Extra data (GB)","Monthly cost (£)"],
   ["3",1,2,"Time parked (hours)","Cost (£)"],
   ["4",2,10,"Time (minutes)","Volume (litres)"],
   ["5",2,5,"Distance (miles)","Fare (£)"],
   ["6",2,10,"Time (minutes)","Temperature (°C)"]
  ];
  for(const [number,xStep,yStep,xLabel,yLabel] of expectations){
   const v=visualForQuestion(`ks3-phase-9-1-5-${number}`);
   const axes=v?.type==="composite"?v.parts.find(p=>p.type==="cartesian"):v;
   expect(axes?.type,number).toBe("cartesian");
   if(axes?.type!=="cartesian")continue;
   expect(axes).toMatchObject({xStep,yStep,xLabel,yLabel,points:[]});
   const markup=renderToStaticMarkup(<KS3QuestionVisual visual={axes}/>);
   expect(markup).toContain(xLabel);
   expect(markup).toContain(yLabel);
  }
  const water=visualForQuestion("ks3-phase-9-1-5-4");
  expect(water?.type).toBe("cartesian");
  if(water?.type==="cartesian"){
   const markup=renderToStaticMarkup(<KS3QuestionVisual visual={water}/>);
   expect(markup).toContain(">80</text>");
   expect(markup).toContain(">100</text>");
   expect(markup).not.toContain(">99</text>");
  }
 });
 it("shows all requested solids without giving their names or counts in visible captions",()=>{
  const kinds=["cylinder","cube","cuboid","triangular-prism","square-pyramid","cone"];
  for(let i=0;i<kinds.length;i++){
   const v=visualForQuestion(`ks3-phase-9-4-1-${i+1}`);
   expect(v).toMatchObject({type:"year9-geometry",kind:kinds[i]});
   const markup=renderToStaticMarkup(<KS3QuestionVisual visual={v}/>);
   expect(markup).toContain("<svg");
   expect(markup).toContain("<path");
   expect(markup).not.toContain("<text");
  }
 });
 it("uses column vector not physics displacement throughout 9.9 phase 2",()=>{
  const qs=year9Pack9.filter(q=>q.id.startsWith("ks3-phase-9-9-2-"));
  expect(qs).toHaveLength(6);
  expect(qs.map(q=>q.prompt+" "+q.solution).join(" ").toLowerCase()).not.toContain("displacement");
  expect(qs[3].prompt).toContain("column vector");
  expect(qs[3].prompt).toContain("A(4,−3)");
  expect(qs[3].solution).toContain("−5,8");
 });
});