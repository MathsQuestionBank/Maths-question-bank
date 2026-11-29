import {ks3GeometryQuestionVisuals} from "./ks3GeometryQuestionVisuals";
import type {KS3GeometryQuestionVisual} from "./ks3GeometryQuestionVisuals";
import type { DiagramVisual } from "./ks3Year7VisualRollout";
import { year7ExtraVisuals } from "./ks3Year7VisualRollout";
/**
 * Original data-driven visuals. Visuals are always present on the student
 * question; solutions are separate and never encoded in hidden SVG labels.
 * SVG/HTML remain sharp in print. No White Rose artwork is reproduced.
 */
export type PatternVisual={type:"pattern";label:string;counts:number[];growth:number;arrangement:"rows"|"tiles"};
export type TableVisual={type:"table";label:string;header:string[];rows:(string|number|null)[][]};
export type GraphVisual={type:"graph";label:string;xMax:number;yMax:number;yStep:number;points:[number,number][];xLabel:string;yLabel:string};
export type MachineVisual={type:"machine";label:string;machines:{name?:string;input:string;operations:string[];output:string}[]};
export type StripVisual={type:"strip";label:string;values:(number|null)[]};
export type KS3QuestionVisual=PatternVisual|TableVisual|GraphVisual|MachineVisual|StripVisual|DiagramVisual|KS3GeometryQuestionVisual;
const table=(label:string,header:string[],rows:(string|number|null)[][]):TableVisual=>({type:"table",label,header,rows});
const machine=(label:string,...machines:MachineVisual["machines"]):MachineVisual=>({type:"machine",label,machines});
const graph=(label:string,xMax:number,yMax:number,yStep:number,points:[number,number][]):GraphVisual=>({type:"graph",label,xMax,yMax,yStep,points,xLabel:"Term number",yLabel:"Term value"});
const V:Record<string,KS3QuestionVisual>={
 // 7.1 Phase 1: count shows provided stages only; never show the requested next stage.
 "ks3-phase-7-1-1":{type:"pattern",label:"Growing counter pattern, stages 1 to 3",counts:[3,5,7],growth:2,arrangement:"rows"},
 "ks3-step-pack-7-1-1-developing":{type:"pattern",label:"Growing tile pattern, stages 1 to 3",counts:[4,7,10],growth:3,arrangement:"tiles"},
 "ks3-step-pack-7-1-1-challenge":table("Compare the growing patterns",["Stage","Pattern A","Pattern B"],[[1,5,2],[2,8,6],[3,null,null],[4,null,null],[5,null,null]]),
 // 7.1 Phase 2: partially complete where the text asks for a table.
 "ks3-phase-7-1-2":table("Position-to-term table",["Term number","Term value"],[[1,4],[2,7],[3,10],[4,13],[5,null]]),
 "ks3-step-pack-7-1-2-accessible":table("Complete the position-to-term table",["Term number","Term value"],[[1,2],[2,5],[3,null],[4,11]]),
 "ks3-step-pack-7-1-2-challenge":graph("Sequence points plotted from terms 1–4",10,50,10,[[1,7],[2,11],[3,15],[4,19]]),
 "ks3-phase-7-1-3":{type:"strip",label:"Sequence with missing values",values:[7,null,null,22,27]},
 "ks3-step-pack-7-1-3-accessible":{type:"strip",label:"Sequence with one missing value",values:[12,16,null,24,28]},
 "ks3-step-pack-7-1-3-developing":table("Find the three missing term values",["Term number","Term value"],[[1,9],[2,null],[3,null],[4,null],[5,29]]),
 // Topic-level questions 7.1: helpful tables and strips.
 "ks3-original-7-1-1":{type:"strip",label:"Continue the sequence",values:[6,10,14,18,null,null]},
 "ks3-original-7-1-2":table("First terms of the sequence",["Term number","Term value"],[[1,5],[2,12],[3,19],[4,26],[12,null]]),
 "ks3-reasoning-7-1-1":{type:"strip",label:"Ria's proposed sequence",values:[11,15,19,23,26,29]},
 "ks3-reasoning-7-1-2":table("Compare two sequences",["Term number","Sequence A","Sequence B"],[[1,2,12],[2,7,15],[3,null,null],[4,null,null],[5,null,null],[6,null,null]]),
 // 7.3 Equality and algebra: structured given information, not completed answers.
 "ks3-step-pack-7-3-1-developing":table("Balance both sides of an equality",["Left side","Right side"],[["5 + 2 × 6","9 + □"]]),
 "ks3-step-pack-7-3-2-developing":table("Given multiplication fact family",["Factor","Factor","Product"],[[7,9,63]]),
 "ks3-step-pack-7-3-3-accessible":table("Algebraic part-whole fact family",["Part","Part","Whole"],[["p",4,"q"]]),
 // 7.4 Denary number-system chart.
 "ks3-step-pack-7-4-2-accessible":table("Place value of 27.405",["Tens","Ones","Tenths","Hundredths","Thousandths"],[[2,7,4,0,5]]),
 // 7.5 Fraction bars are already a shared, print-safe KS3 component.
 "ks3-step-pack-7-5-1-developing":{type:"fraction-bars",label:"Twelve equal boxes with nine shaded",rows:[{parts:12,shaded:9,title:"One whole divided into twelve equal parts"}]},
 "ks3-step-pack-7-5-1-challenge":{type:"fraction-bars",label:"Two whole rectangles of twenty equal parts",rows:[{parts:20,shaded:12,title:"Rectangle A"},{parts:20,shaded:15,title:"Rectangle B"}]},
 "ks3-step-pack-7-5-2-accessible":{type:"fraction-bars",label:"Three shaded parts out of ten",rows:[{parts:10,shaded:3,title:"Three tenths"}]},
 "ks3-step-pack-7-5-3-accessible":{type:"pie",label:"Given 90 degree cycling sector",angle:90,caption:"Total = 24 pupils · Cycling sector = 90°"},
 "ks3-step-pack-7-5-3-developing":{type:"pie",label:"Given 120 degree reading sector",angle:120,caption:"Total = 72 people · Reading sector = 120°"},
 // Differentiated Year 7 7.6–7.10: useful representations, no answer values.
 "ks3-step-pack-7-6-3-developing":table("Decimal subtraction layout",["Tens","Ones","Tenths","Hundredths"],[[6,3,2,0],[1,8,4,7],[null,null,null,null]]),
 "ks3-step-pack-7-6-4-challenge":table("Compare shopping costs",["Shop","Exercise books","Delivery","Total"],[["A","4 at £2.45","£0",null],["B","4 at £2.30","£1.80",null]]),
 "ks3-step-pack-7-6-5-accessible":table("Daily charity collections",["Day","Collected (£)"],[["Monday",54],["Tuesday",39],["Wednesday",62]]),
 "ks3-step-pack-7-6-5-developing":table("Daily charity collections",["Day","Collected (£)"],[["Monday",146],["Tuesday",173],["Wednesday",128]]),
 "ks3-step-pack-7-7-1-developing":table("Factors of two numbers",["Number","Factor pairs"],[[18,""],[30,""]]),
 "ks3-step-pack-7-7-2-accessible":table("Partition 23 × 6",["Part","Product"],[["20 × 6",null],["3 × 6",null]]),
 "ks3-step-pack-7-8-1-developing":{type:"fraction-bars",label:"Two fifths of a collection",rows:[{parts:5,shaded:2,title:"Science books (2 of 5 equal parts)"}],totalLabel:"45 books altogether"},
 "ks3-step-pack-7-8-1-challenge":{type:"fraction-bars",label:"Three eighths represents 27 cards",rows:[{parts:8,shaded:3,title:"Three of eight equal parts"}],totalLabel:"Shaded three parts = 27 cards"},
 "ks3-step-pack-7-8-3-accessible":{type:"fraction-bars",label:"Eleven tenths of the original target",rows:[{parts:10,shaded:10,title:"The original 100% target"},{parts:10,shaded:1,title:"An additional 10%"}],totalLabel:"Original target = £50"},
 "ks3-step-pack-7-9-1-developing":{type:"number-line",label:"Temperature number line from minus six to six",min:-6,max:6,step:1},
 // 7.2 Phase 1
 "ks3-phase-7-2-1":machine("Find the output from each single-step function machine",{name:"a",input:"3",operations:["×4"],output:"?"},{name:"b",input:"7",operations:["×4"],output:"?"},{name:"c",input:"10",operations:["×4"],output:"?"}),
 "ks3-step-pack-7-2-1-developing":machine("Find the machine input",{input:"?",operations:["÷5"],output:"12"}),
 "ks3-step-pack-7-2-1-challenge":machine("Compare the outputs for a common input",{name:"A",input:"x",operations:["+9"],output:"?"},{name:"B",input:"x",operations:["×3"],output:"?"}),
 // 7.2 Phase 2
 "ks3-phase-7-2-2":machine("Reverse the two-step machine",{input:"?",operations:["+3","×2"],output:"26"}),
 "ks3-step-pack-7-2-2-accessible":machine("Find each two-step output",{name:"a",input:"5",operations:["×2","+3"],output:"?"},{name:"b",input:"8",operations:["×2","+3"],output:"?"}),
 "ks3-step-pack-7-2-2-challenge":machine("Check the incorrect inverse reasoning",{input:"?",operations:["−4","×3"],output:"45"}),
 // 7.2 Phase 4
 "ks3-phase-7-2-4":machine("Single-step algebra machine",{input:"x",operations:["−9"],output:"?"}),
 "ks3-step-pack-7-2-4-accessible":machine("Single-step algebra machine",{input:"p",operations:["+6"],output:"?"}),
 "ks3-step-pack-7-2-4-challenge":machine("Two rules for the same input",{name:"A",input:"x",operations:["×4"],output:"?"},{name:"B",input:"x",operations:["+12"],output:"?"}),
 // 7.2 Phase 5
 "ks3-phase-7-2-5":machine("Compare the operation orders",{name:"A",input:"n",operations:["×2","+5"],output:"?"},{name:"B",input:"n",operations:["+5","×2"],output:"?"}),
 "ks3-step-pack-7-2-5-accessible":machine("Write the algebraic output",{input:"n",operations:["×2","+5"],output:"?"}),
 "ks3-step-pack-7-2-5-developing":machine("Compare the operation orders",{name:"A",input:"x",operations:["×3","−2"],output:"?"},{name:"B",input:"x",operations:["−2","×3"],output:"?"}),
 // 7.2 Phase 6 and 7
 "ks3-phase-7-2-6":table("Substitution values",["Variable","Value"],[["a",5],["b",2]]),
 "ks3-step-pack-7-2-6-accessible":table("Substitution value",["Variable","Value"],[["t",3]]),
 "ks3-phase-7-2-7":table("Use 5n + 1",["n","5n + 1"],[[1,null],[2,null],[3,null],[4,null],[5,null]]),
 "ks3-step-pack-7-2-7-accessible":table("Use 3n + 2",["n","3n + 2"],[[1,null],[2,null],[3,null]]),
 "ks3-step-pack-7-2-7-challenge":table("Compare the two nth-term rules",["n","4n + 1","2n + 11"],[[1,null,null],[2,null,null],[3,null,null],[4,null,null],[5,null,null]]),
 // 7.2 Phase 8: a blank grid is part of the question, not a supplied solution.
 "ks3-phase-7-2-8":{...graph("Coordinate grid for y = 2x + 1",5,12,2,[]),xLabel:"x",yLabel:"y"},
 "ks3-step-pack-7-2-8-accessible":table("Complete the function table y = x + 3",["x","y"],[[0,3],[1,null],[2,null],[3,null]]),
 "ks3-step-pack-7-2-8-developing":{...graph("Plotted linear function points",7,24,4,[[0,2],[1,5],[2,8],[3,11]]),xLabel:"x",yLabel:"y"},
 // Existing topic-level 7.2
 "ks3-original-7-2-3":machine("Reverse the machine",{input:"?",operations:["×2","+7"],output:"39"}),
 "ks3-reasoning-7-2-1":machine("Algebraic two-step machine",{input:"n",operations:["×3","−2"],output:"?"}),
 "ks3-reasoning-7-2-2":machine("Reverse the machine",{input:"?",operations:["+4","×5"],output:"55"}),
 "ks3-reasoning-7-2-3":machine("Compare equivalent machines",{name:"A",input:"n",operations:["×3","+6"],output:"?"},{name:"B",input:"n",operations:["+2","×3"],output:"?"})
};
export const ks3Visuals:Record<string,KS3QuestionVisual>={...V,...year7ExtraVisuals,...ks3GeometryQuestionVisuals};
export const visualForQuestion=(id:string):KS3QuestionVisual|undefined=>ks3Visuals[id];
