import type { KS3QuestionVisual } from "./ks3QuestionVisualData";
import { year7DepartmentMiniSteps } from "./ks3Year7DepartmentMiniSteps";

/** Original non-answer-bearing diagrams for the remainder of Year 7. Each graphic
 * has been assigned to an existing question, not a generic illustration.
 * No White Rose materials are reproduced. */
export type NumberLineVisual={type:"number-line";label:string;min:number;max:number;step:number;marks?:number[]};
export type FractionBarsVisual={type:"fraction-bars";label:string;rows:{parts:number;shaded:number;title:string}[];totalLabel?:string};
export type VennVisual={type:"venn";label:string;left:string;right:string;overlapLabel?:string;total?:number};
export type PieVisual={type:"pie";label:string;angle?:number;blank?:boolean;caption?:string};
export type GeometryVisual={type:"geometry";label:string;kind:"straight"|"parallel"|"exterior-triangle"|"construction"|"angle-types";given?:string};
export type DiagramVisual=NumberLineVisual|FractionBarsVisual|VennVisual|PieVisual|GeometryVisual;
export type AnyYear7Visual=KS3QuestionVisual|DiagramVisual;
const table=(label:string,header:string[],rows:(string|number|null)[][]):KS3QuestionVisual=>({type:"table",label,header,rows});
const machine=(label:string,input:string,operations:string[],output:string):KS3QuestionVisual=>({type:"machine",label,machines:[{input,operations,output}]});
const fraction=(label:string,...rows:FractionBarsVisual["rows"]):FractionBarsVisual=>({type:"fraction-bars",label,rows});
const line=(label:string,min:number,max:number,step=1,marks:number[]=[]):NumberLineVisual=>({type:"number-line",label,min,max,step,marks});
const geometry=(label:string,kind:GeometryVisual["kind"],given?:string):GeometryVisual=>({type:"geometry",label,kind,given});

export const year7ExtraVisuals:Record<string,AnyYear7Visual>={
 // 7.3 Equality, fact families, inverse equations.
 "ks3-phase-7-3-1":table("Make the two sides equal",["Left side","Right side"],[["18 − 7","□ + 4"]]),
 "ks3-phase-7-3-2":table("Use these numbers to write a fact family",["Part","Part","Whole"],[[8,13,21]]),
 "ks3-phase-7-3-3":table("Identify the parts and whole",["Part","Part","Whole"],[["a",6,"b"]]),
 "ks3-phase-7-3-4":machine("Reverse the operations to solve the equation","x",["×3","+7"],"34"),
 // 7.3 Phase 5 is intentionally algebraic text: tiles could give away equivalence.
 // 7.4 Number systems and base-ten place value.
 "ks3-phase-7-4-2":table("Place-value columns for 43.608",["Tens","Ones","Tenths","Hundredths","Thousandths"],[[4,3,6,0,8]]),
 // 7.5 Fractions, decimals, percentages and pie charts.
 "ks3-phase-7-5-1":fraction("Seven shaded parts out of ten",{parts:10,shaded:7,title:"Whole rectangle (10 equal boxes)"}),
 "ks3-phase-7-5-2":fraction("Seven parts out of twenty",{parts:20,shaded:7,title:"Whole (20 equal parts)"}),
 "ks3-phase-7-5-3":{type:"pie",label:"Cycling sector occupies 90 degrees",angle:90,caption:"Cycling is the shaded quarter. Total people = 80."},
 // 7.6 Calculations / data tables.
 "ks3-phase-7-6-3":table("Column addition workspace; answer row deliberately blank",["Tens","Ones","Tenths","Hundredths"],[[3,8,7,6],[0,9,8,5],[null,null,null,null]]),
 "ks3-phase-7-6-4":table("Money spent and remaining",["Item","Amount (£)"],[["Starting money",35],["Book",12.85],["Game",6.70],["Remaining",null]]),
 "ks3-phase-7-6-5":table("Charity collection record",["Day","Collected (£)"],[["Monday",125],["Tuesday",98],["Wednesday",147]]),
 // 7.7 Factors and multiplication
 "ks3-phase-7-7-1":table("Find factor pairs of 24",["Factor","Partner factor"],[[1,24],[2,null],[3,null],[4,null]]),
 "ks3-phase-7-7-2":table("Partition 36 × 14",["Part","Product"],["36 × 10","36 × 4"].map(x=>[x,null])),
 // 7.8 Fraction and percentage bar models. Shade shows only given proportions.
 "ks3-phase-7-8-1":{...fraction("Three quarters of a class",{parts:4,shaded:3,title:"Present students"}),totalLabel:"Whole class = 32"},
 "ks3-phase-7-8-2":{...fraction("Fifteen per cent of the whole",{parts:20,shaded:3,title:"15% of the total"}),totalLabel:"Whole = £120"},
 "ks3-phase-7-8-3":{...fraction("125% is five quarters",{parts:5,shaded:5,title:"125% (five quarters of 100%)"}),totalLabel:"100% = £240 (four of the five equal parts)"},
 // 7.9 Directed number. No answer point marked on the number line.
 "ks3-phase-7-9-1":line("Blank number line for ordering signed integers",-9,6,1),
 "ks3-phase-7-9-2":line("Number line for signed calculation",-10,10,2,[-6]),
 // 7.10 Fraction models
 "ks3-phase-7-10-1":fraction("Two wholes and three fifths",{parts:5,shaded:5,title:"Whole 1"},{parts:5,shaded:5,title:"Whole 2"},{parts:5,shaded:3,title:"Three fifths"}),
 "ks3-phase-7-10-2":fraction("Compare the given fractions",{parts:4,shaded:3,title:"Three quarters"},{parts:5,shaded:2,title:"Two fifths"}),
 // 7.11 Geometric language and constructions. If the task asks students to
 // draw a shape, we do not pre-draw the completed shape.
 "ks3-phase-7-11-2":geometry("Classify the five given angle sizes","angle-types"),
 "ks3-phase-7-11-4":geometry("Construction starting segment only, triangle left blank","construction"),
 "ks3-phase-7-11-5":{type:"pie",label:"Blank pie chart circle for the student to divide",blank:true,caption:"Walk 10 · Car 20 · Cycle 10 (40 pupils total)"},
 // 7.12 Diagram-critical angle work
 "ks3-phase-7-12-1":geometry("Straight-line angles labelled 68 degrees and x","straight"),
 "ks3-phase-7-12-2":geometry("Corresponding angles across parallel lines","parallel"),
 "ks3-phase-7-12-3":geometry("ABC triangle and extended side CD for exterior angle proof","exterior-triangle"),
 // 7.13 is mental arithmetic and derived facts: keep the calculation text only.
 // 7.14 Venn diagrams and probability
 "ks3-phase-7-14-2":{type:"venn",label:"Two-set Venn diagram with overlap given; other regions left empty",left:"Apples (16)",right:"Bananas (13)",overlapLabel:"5 both",total:28},
 "ks3-phase-7-14-3":table("Bag of coloured counters",["Colour","Number of counters"],[["Red",5],["Green",3],["Yellow",2]]),
 // 7.15 Product of primes. A blank tree shows the process without giving factors.
 "ks3-phase-7-15-4":table("Prime factorisation working table",["Starting number","First prime factor","Remaining factor"],[[180,null,null]])
};
const textOnlyReasons:Record<string,string>={
 "7.2-p3":"Basic algebraic notation is assessed from the written expression",
 "7.3-p5":"Equivalent algebraic expressions must be proved, not pre-modelled as an answer",
 "7.4-p1":"Roman numeral conversions are directly specified in the question",
 "7.6-p1":"The task compares operation properties; no diagram is needed",
 "7.6-p2":"The goal is to choose a mental compensation strategy independently",
 "7.6-p6":"Standard-form addition is best assessed with symbolic notation",
 "7.7-p3":"The coach context is already self-contained and tests interpreting the remainder",
 "7.9-p3":"The signed algebraic equation is understandable without a number-line model",
 "7.10-p3":"The task tests symbolic algebraic fraction manipulation",
 "7.11-p1":"Students must physically draw and measure a line with a ruler; a drawn answer would remove the task",
 "7.11-p3":"Students must draw a pentagon themselves; a completed example would reveal the drawing",
 "7.13-p1":"The question assesses independent mental strategy selection",
 "7.13-p2":"Derived multiplication facts should be calculated, not shown in a result table",
 "7.14-p1":"The task is writing set notation from given numerical conditions",
 "7.15-p1":"Drawing the completed square or cube would reveal the classification being assessed",
 "7.15-p2":"Listing the multiples is the question, so no prefilled diagram",
 "7.15-p3":"A completed factor tree would reveal the highest common factor",
 "7.15-p5":"The task tests independent factorisation and extraction of the common factor",
 "7.15-p6":"The proof task should stay text-only to leave the mathematical reasoning to students"
};
export type PhaseVisualAuditEntry={phaseId:string;decision:"diagram"|"text-only";reason:string;questionId:string};
export const year7VisualAudit:PhaseVisualAuditEntry[]=year7DepartmentMiniSteps.map(p=>{
 const questionId=`ks3-phase-${p.unit.replace(".","-")}-${p.phase}`;
 const visual=year7ExtraVisuals[questionId];
 // Existing 7.1/7.2 visuals are kept in the original map.
 const legacy=new Set(["7.1-p1","7.1-p2","7.1-p3","7.2-p1","7.2-p2","7.2-p4","7.2-p5","7.2-p6","7.2-p7","7.2-p8"]).has(p.id);
 const reason=visual?.label??(legacy?"Reviewed and rendered in the existing Sequences/Algebra visual pack":textOnlyReasons[p.id]);
 if(!reason)throw new Error("Missing visual audit judgement for "+p.id);
 return {phaseId:p.id,questionId,decision:visual||legacy?"diagram":"text-only",reason};
});
