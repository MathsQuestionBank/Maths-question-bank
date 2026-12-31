import type {KS3QuestionVisual,TableVisual,GraphVisual} from "./ks3QuestionVisualData";
import {appliedQuestionId as id} from "./ks3Year7AppliedProblemSolving";

const table=(label:string,header:string[],rows:(string|number|null)[][]):TableVisual=>({type:"table",label,header,rows});
const graph=(label:string,xMax:number,yMax:number,yStep:number,xLabel:string,yLabel:string):GraphVisual=>({type:"graph",label,xMax,yMax,yStep,xLabel,yLabel,points:[]});
export const year7AppliedVisuals:Record<string,KS3QuestionVisual>={
 [id("7.1-p1","Accessible")]:table("Compare number of tiles at matching stages",["Stage","Pattern A","Pattern B"],[[1,4,6],[2,null,null],[3,null,null]]),
 [id("7.1-p2","Accessible")]:{type:"composite",label:"Incomplete pattern table and blank graph",parts:[
  table("Complete the position table",["Stage","Tiles"],[[1,3],[2,null],[3,null],[4,null]]),
  graph("Blank graph for stage and number of tiles",4,10,1,"Stage","Tiles")
 ]},
 [id("7.1-p2","Developing")]:graph("Blank graph for plant height",6,20,2,"Week","Height (cm)"),
 [id("7.1-p2","Challenge")]:graph("Blank graph for both tile patterns",4,16,2,"Stage","Tiles"),
 [id("7.1-p3","Accessible")]:{type:"strip",label:"Four bus stops in order, middle two blank",values:[8,null,null,20]},
 [id("7.2-p1","Accessible")]:{type:"machine",label:"Double a missing input to get 18",machines:[{input:"?",operations:["×2"],output:"18"}]},
 [id("7.2-p2","Accessible")]:{type:"machine",label:"Two step machine with unknown input",machines:[{input:"?",operations:["×2","+3"],output:"17"}]},
 [id("7.2-p4","Accessible")]:{type:"machine",label:"Algebra machine adds five to the input",machines:[{input:"n",operations:["+5"],output:"?"}]},
 [id("7.2-p5","Accessible")]:{type:"machine",label:"Two step machine doubles then adds five",machines:[{input:"n",operations:["×2","+5"],output:"?"}]},
 [id("7.2-p7","Accessible")]:table("Generate terms from the rule",["n","3n + 2"],[[1,5],[2,null],[3,null]]),
 [id("7.2-p8","Accessible")]:{type:"composite",label:"Taxi cost table and empty graph",parts:[
  table("Complete taxi charges",["Distance (km)","Cost (£)"],[[0,null],[1,null],[2,null],[3,null]]),
  graph("Blank graph for taxi cost",3,10,1,"Distance (km)","Cost (£)")
 ]},
 [id("7.2-p8","Developing")]:graph("Blank graph of water in tank",5,16,2,"Time (min)","Water (litres)"),
 [id("7.2-p8","Challenge")]:graph("Blank graph for two visit charging plans",6,20,2,"Visits","Total cost (£)"),
 [id("7.3-p1","Accessible")]:table("Two equal calculations",["Left side","Right side"],[["18 + 7","20 + □"]]),
 [id("7.3-p2","Accessible")]:table("Known parts and total of counters",["Red","Blue","Total"],[[8,13,21]]),
 [id("7.3-p3","Accessible")]:table("Algebra parts and whole",["Part","Part","Whole"],[["a",6,"b"]]),
 [id("7.5-p1","Accessible")]:{type:"fraction-bars",label:"Bar in four equal parts with three shaded",rows:[{parts:4,shaded:3,title:"Three shaded quarters"}]},
 [id("7.5-p3","Accessible")]:{type:"pie",label:"Pie chart with one quarter shaded for football",angle:90,caption:"Total: 24 pupils; shaded quarter chose football"},
 [id("7.6-p5","Developing")]:table("Two way table for lunch choices",["","School dinners","Packed lunches","Total"],[["Year 7",12,8,null],["Other year groups",null,null,null],["Total",25,null,40]]),
 [id("7.9-p1","Accessible")]:{type:"number-line",label:"Blank number line between minus five and five",min:-5,max:5,step:1},
 [id("7.9-p2","Accessible")]:{type:"number-line",label:"Number line with starting temperature minus three marked",min:-5,max:8,step:1,marks:[-3]},
 [id("7.10-p1","Accessible")]:{type:"fraction-bars",label:"One whole pizza and three quarters remaining",rows:[{parts:4,shaded:4,title:"First pizza"},{parts:4,shaded:3,title:"Second pizza"}]},
 [id("7.10-p2","Accessible")]:{type:"strip",label:"Eight equal parts of the bar",values:[null,null,null,null,null,null,null,null]},
 [id("7.11-p5","Accessible")]:{type:"pie",label:"Blank circle for football survey",blank:true,caption:"Football: 15 of 30 pupils"},
 [id("7.11-p5","Developing")]:{type:"pie",label:"Blank circle for three sector pie chart",blank:true,caption:"Football 12 · Dancing 8 · Chess 4"},
 [id("7.12-p1","Accessible")]:{type:"geometry",kind:"straight",label:"Adjacent angles on a straight line, 68 degrees and x"},
 [id("7.12-p2","Accessible")]:{type:"geometry",kind:"parallel",label:"Parallel lines with corresponding angles 58 degrees and x"},
 [id("7.12-p3","Developing")]:{type:"geometry",kind:"exterior-triangle",label:"Triangle with interior angles 50 and 60 degrees, exterior angle x"},
 [id("7.14-p2","Accessible")]:{type:"venn",label:"Football and cricket Venn diagram with five in the overlap",left:"Football",right:"Cricket",overlapLabel:"5",total:20},
 [id("7.14-p2","Developing")]:{type:"venn",label:"Games and drawing Venn diagram with overlap eight",left:"Games",right:"Drawing",overlapLabel:"8",total:30},
 [id("7.14-p2","Challenge")]:{type:"venn",label:"Reading and music Venn diagram with unknown overlap",left:"Reading",right:"Music",overlapLabel:"?",total:32},
 [id("7.7-p1","Accessible")]:table("Two examples of factor pairs for 24 and spaces for more",["Rows","Counters per row"],[[1,24],[2,12],[null,null],[null,null]]),
 [id("7.7-p3","Accessible")]:{type:"area-grid",label:"Four by three rectangle made of square metre tiles",columns:4,rows:3},
 [id("7.8-p1","Accessible")]:{type:"fraction-bars",label:"Five equal parts; two shaded parts together contain 14 counters",rows:[{parts:5,shaded:2,title:"Two shaded parts together = 14 counters"}]},
 [id("7.8-p2","Accessible")]:table("Parts of the original price",["Percent","Amount"],[["100%","£80"],["10%","£8"],["5%",null],["15%",null]]),
 [id("7.8-p3","Accessible")]:table("One jug and half a jug",["Percent","Capacity (ml)"],[["100%",800],["50%",null],["150%",null]]),
 [id("7.15-p1","Accessible")]:table("Four number cards",["Card 1","Card 2","Card 3","Card 4"],[[16,27,17,15]]),
 [id("7.15-p2","Accessible")]:table("List positive flash times",["Red light","Blue light"],[[4,6],[8,null],[null,null],[null,null]]),
 [id("7.15-p5","Developing")]:{type:"rectangle-area",label:"Rectangle of area 8x + 12 square centimetres, length 4 centimetres and unknown width",rectangles:[{length:"4 cm",width:"?",area:"Area = (8x + 12) cm²"}]},
 [id("7.15-p5","Challenge")]:{type:"rectangle-area",label:"Two rectangles with equal areas and lengths 2 and 4 centimetres, widths unknown",rectangles:[{length:"2 cm",width:"?",area:"Area = (8x + 12) cm²"},{length:"4 cm",width:"?",area:"Area = (8x + 12) cm²"}]},
};
