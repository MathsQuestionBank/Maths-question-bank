import {year7AppliedVisuals} from "./ks3Year7AppliedVisuals";
import type {Year9GeometryVisual} from "./KS3Year9Geometry";
import type {Year8GeometryVisual} from "./KS3Year8Geometry";
import {ks3LateGeometryVisuals} from "./KS3Year7LateGeometry";
import type {KS3LateGeometryVisual} from "./KS3Year7LateGeometry";
import {ks3GeometryQuestionVisuals} from "./ks3GeometryQuestionVisuals";
import type {KS3GeometryQuestionVisual} from "./ks3GeometryQuestionVisuals";
import type { DiagramVisual } from "./ks3Year7VisualRollout";
import { year7ExtraVisuals } from "./ks3Year7VisualRollout";
/**
 * Original data-driven visuals. Visuals are always present on the student
 * question; solutions are separate and never encoded in hidden SVG labels.
 * SVG/HTML remain sharp in print. No White Rose artwork is reproduced.
 */
export type RectangleAreaVisual={type:"rectangle-area";label:string;rectangles:{length:string;width:string;area:string}[]};
export type AreaGridVisual={type:"area-grid";label:string;columns:number;rows:number};
export type BarAxesVisual={type:"bar-axes";label:string;categories:string[];max:number;step:number;xLabel:string;yLabel:string;adjacent?:boolean};
export type MisleadingBarVisual={type:"misleading-bars";label:string;min:number;max:number;values:number[];categories:string[]};
export type CompositeVisual={type:"composite";label:string;parts:(TableVisual|GraphVisual|CartesianVisual|BarAxesVisual)[]};
export type PatternVisual={type:"pattern";label:string;counts:number[];growth:number;arrangement:"rows"|"tiles"};
export type TableVisual={type:"table";label:string;header:string[];rows:(string|number|null)[][]};
export type CartesianVisual={type:"cartesian";label:string;xMin:number;xMax:number;yMin:number;yMax:number;points:{x:number;y:number;name?:string}[];xStep?:number;yStep?:number;xLabel?:string;yLabel?:string;lines?:{orientation:"vertical"|"horizontal"|"diagonal";value:number;label:string}[]};
export type GraphVisual={type:"graph";label:string;xMax:number;yMax:number;yStep:number;points:[number,number][];xLabel:string;yLabel:string};
export type MachineVisual={type:"machine";label:string;machines:{name?:string;input:string;operations:string[];output:string}[]};
export type StripVisual={type:"strip";label:string;values:(number|null)[]};
export type KS3QuestionVisual=RectangleAreaVisual|Year9GeometryVisual|AreaGridVisual|BarAxesVisual|MisleadingBarVisual|CompositeVisual|Year8GeometryVisual|CartesianVisual|PatternVisual|TableVisual|GraphVisual|MachineVisual|StripVisual|DiagramVisual|KS3GeometryQuestionVisual|KS3LateGeometryVisual;
const table=(label:string,header:string[],rows:(string|number|null)[][]):TableVisual=>({type:"table",label,header,rows});
const machine=(label:string,...machines:MachineVisual["machines"]):MachineVisual=>({type:"machine",label,machines});
const graph=(label:string,xMax:number,yMax:number,yStep:number,points:[number,number][]):GraphVisual=>({type:"graph",label,xMax,yMax,yStep,points,xLabel:"Term number",yLabel:"Term value"});
const V:Record<string,KS3QuestionVisual>={
 // Restored Year 8 depth-pack student diagrams from PR #152.
 "ks3-phase-8-5-2-4":{"type":"composite","label":"Practice and correct answers data ready for plotting","parts":[{"type":"table","label":"Survey of hours practised and correct answers","header":["Hours","Correct"],"rows":[[1,3],[2,5],[3,6],[4,9],[5,10]]},{"type":"graph","label":"Blank positive-correlation scatter graph","xMax":6,"yMax":12,"yStep":2,"points":[],"xLabel":"Hours","yLabel":"Correct answers"}]},
 "ks3-phase-8-5-2-5":{"type":"composite","label":"Paired data with blank graph for line of best fit","parts":[{"type":"table","label":"Paired survey readings","header":["x","y"],"rows":[[1,20],[2,24],[3,29],[4,33],[5,38]]},{"type":"graph","label":"Blank graph for line of best fit","xMax":7,"yMax":50,"yStep":10,"points":[],"xLabel":"x","yLabel":"y"}]},
 "ks3-phase-8-5-2-6":{"type":"composite","label":"Nonlinear square pattern data and blank graph","parts":[{"type":"table","label":"Number of tiles in squares","header":["Side length","Tiles"],"rows":[[1,1],[2,4],[3,9],[4,16],[5,25]]},{"type":"graph","label":"Blank graph for curved correlation","xMax":6,"yMax":30,"yStep":5,"points":[],"xLabel":"Side length","yLabel":"Tiles"}]},
 "ks3-phase-8-5-3-4":{"type":"table","label":"Fill in the frequencies for siblings","header":["Siblings","Frequency"],"rows":[[0,null],[1,null],[2,null],[3,null]]},
 "ks3-phase-8-5-3-5":{"type":"table","label":"Calculate estimated mean from class midpoints","header":["Interval","Frequency","Midpoint"],"rows":[["0 ≤ x < 10",3,null],["10 ≤ x < 20",5,null],["20 ≤ x < 30",2,null]]},
 "ks3-phase-8-5-3-6":{"type":"table","label":"Find the median grouped-time class","header":["Time (min)","Frequency"],"rows":[["0 ≤ t < 10",4],["10 ≤ t < 20",8],["20 ≤ t < 30",6],["30 ≤ t < 40",2]]},
 "ks3-phase-8-5-4-4":{"type":"table","label":"Complete travel two-way table","header":["","Walk","Cycle","Total"],"rows":[["Girls",9,7,null],["Boys",6,8,null],["Total",null,null,null]]},
 "ks3-phase-8-5-4-5":{"type":"table","label":"Complete Year 8 and Year 9 choices","header":["","Football","Other","Total"],"rows":[["Year 8",7,null,20],["Year 9",null,null,28],["Total",17,null,48]]},
 "ks3-phase-8-5-4-6":{"type":"table","label":"Complete chess players in the club","header":["","Chess","Other","Total"],"rows":[["Girls",10,null,16],["Boys",15,null,24],["Total",null,null,40]]},
 "ks3-phase-8-6-1-5":{"type":"table","label":"Spinner coordinates: first spinner and second spinner","header":["First / second","1","2"],"rows":[[1,null,null],[2,null,null],[3,null,null]]},
 "ks3-phase-8-6-1-6":{"type":"table","label":"Four-sided dice sample space for sums at least six","header":["Die A / B","1","2","3","4"],"rows":[[1,null,null,null,null],[2,null,null,null,null],[3,null,null,null,null],[4,null,null,null,null]]},
 "ks3-phase-8-6-2-5":{"type":"venn","label":"Venn diagram for football and tennis with overlap missing","left":"Football","right":"Tennis","total":30},
 "ks3-phase-8-6-2-6":{"type":"venn","label":"Two overlapping pupil-interest sets, all regions blank","left":"Reading","right":"Gaming","total":50},
 "ks3-phase-8-12-2-4":{"type":"year8-geometry","kind":"parallel","label":"Parallel arrow marked lines with 63 degrees for corresponding-angle task"},
 "ks3-phase-8-12-3-5":{"type":"year8-geometry","kind":"rhombus-diagonals","label":"Rhombus with perpendicular diagonals measuring 12 and 16 centimetres"},
 "ks3-phase-8-13-1-5":{"type":"year8-geometry","kind":"trapezium-unknown-height","label":"Trapezium area 72 square centimetres and parallel sides 10 and 14 centimetres"},
 "ks3-phase-8-13-2-4":{"type":"year8-geometry","kind":"corner-cut-10-7","label":"10 by 7 rectangle with 4 by 2 top-right corner removed"},
 "ks3-phase-8-13-2-5":{"type":"year8-geometry","kind":"corner-cut-12-9","label":"12 by 9 rectangle with 5 by 3 top-right corner removed"},
 "ks3-phase-8-13-2-6":{"type":"year8-geometry","kind":"rect-hole","label":"15 by 10 rectangle with 6 by 4 internal rectangular hole"},
 "ks3-phase-8-14-2-4":{"type":"cartesian","label":"Point P minus three four for x axis reflection","xMin":-6,"xMax":6,"yMin":-6,"yMax":6,"points":[{"x":-3,"y":4,"name":"P"}]},
 "ks3-phase-8-14-2-5":{"type":"cartesian","label":"Triangle ABC and dashed mirror line y equals x","xMin":-6,"xMax":6,"yMin":-6,"yMax":6,"points":[{"x":1,"y":2,"name":"A"},{"x":3,"y":2,"name":"B"},{"x":1,"y":4,"name":"C"}],"lines":[{"orientation":"diagonal","value":0,"label":"y = x"}]},
 "ks3-phase-8-14-2-6":{"type":"cartesian","label":"Triangle ABC before reflection in vertical line x equals three","xMin":-5,"xMax":9,"yMin":-5,"yMax":7,"points":[{"x":-1,"y":1,"name":"A"},{"x":2,"y":1,"name":"B"},{"x":0,"y":4,"name":"C"}],"lines":[{"orientation":"vertical","value":3,"label":"x = 3"}]},
 "ks3-phase-8-15-1-5":{"type":"table","label":"Visitors to a school club for a pictogram","header":["Day","Visitors"],"rows":[["Monday",6],["Tuesday",10],["Wednesday",14]]},
 "ks3-phase-8-15-2-5":{"type":"pie","blank":true,"label":"Blank pie diagram for 60 pupils","caption":"Apples 20 · Bananas 25 · Pears 15"},
 "ks3-phase-8-15-2-6":{"type":"composite","label":"Two-house points by week and blank double-bar plotting axes","parts":[{"type":"table","label":"House points","header":["House","Week 1","Week 2"],"rows":[["A",15,21],["B",18,17]]},{"type":"bar-axes","label":"Blank paired bar-chart grid for house points","categories":["A W1","A W2","B W1","B W2"],"max":24,"step":4,"xLabel":"House and week","yLabel":"Points"}]},
 "ks3-phase-8-15-3-6":{"type":"table","label":"Grouped journeys to estimate mean travel time","header":["Journey time","Frequency","Midpoint"],"rows":[["0 ≤ t < 10",6,null],["10 ≤ t < 20",10,null],["20 ≤ t < 30",4,null]]},
 "ks3-phase-8-4-1-4":{"type":"cartesian","label":"Blank grid to plot P in the third quadrant","xMin":-5,"xMax":5,"yMin":-5,"yMax":5,"points":[]},
 "ks3-phase-8-4-1-5":{"type":"cartesian","label":"Three square vertices are given; complete the missing fourth vertex","xMin":-5,"xMax":5,"yMin":-5,"yMax":5,"points":[{"x":-1,"y":-1,"name":"A"},{"x":3,"y":-1,"name":"B"},{"x":3,"y":3,"name":"C"}]},
 "ks3-phase-8-4-1-6":{"type":"cartesian","label":"Parallelogram ABCD with final vertex missing","xMin":-5,"xMax":7,"yMin":-5,"yMax":7,"points":[{"x":-2,"y":1,"name":"A"},{"x":3,"y":1,"name":"B"},{"x":5,"y":4,"name":"C"}]},
 "ks3-phase-8-4-2-4":{"type":"cartesian","label":"Point at minus two four for horizontal line y equals four","xMin":-5,"xMax":5,"yMin":-5,"yMax":6,"points":[{"x":-2,"y":4,"name":"P"}]},
 "ks3-phase-8-4-2-5":{"type":"cartesian","label":"Draw x equals three and y equals minus two","xMin":-5,"xMax":6,"yMin":-5,"yMax":6,"points":[]},
 "ks3-phase-8-4-2-6":{"type":"cartesian","label":"Draw four axis parallel boundary lines to find enclosed rectangle","xMin":-6,"xMax":6,"yMin":-5,"yMax":6,"points":[]},
 "ks3-phase-8-4-3-4":{"type":"composite","label":"Complete the y equals x minus one table and plot","parts":[{"type":"table","label":"Fill the missing y values","header":["x","−2","0","2"],"rows":[["y",null,null,null]]},{"type":"cartesian","label":"Blank graph for y equals x minus one","xMin":-5,"xMax":5,"yMin":-5,"yMax":5,"points":[]}]},
 "ks3-phase-8-4-3-5":{"type":"composite","label":"Negative three x table with blank graph","parts":[{"type":"table","label":"Complete the y = −3x table","header":["x","−2","−1","0","1","2"],"rows":[["y",null,null,null,null,null]]},{"type":"cartesian","label":"Graph for y equals negative three x","xMin":-5,"xMax":5,"yMin":-8,"yMax":8,"points":[]}]},
 "ks3-phase-8-4-3-6":{"type":"cartesian","label":"Two known points to calculate the negative gradient","xMin":-5,"xMax":5,"yMin":-5,"yMax":7,"points":[{"x":-3,"y":5,"name":"A"},{"x":1,"y":-3,"name":"B"}]},
 "ks3-phase-8-4-4-4":{"type":"composite","label":"Complete y equals two x minus three values then plot","parts":[{"type":"table","label":"Fill y = 2x − 3","header":["x","−1","0","1","2"],"rows":[["y",null,null,null,null]]},{"type":"cartesian","label":"Blank graph for y equals two x minus three","xMin":-5,"xMax":5,"yMin":-7,"yMax":7,"points":[]}]},
 "ks3-phase-8-4-4-5":{"type":"cartesian","label":"Plot the y-axis and x-axis intercepts for y equals minus x plus four","xMin":-5,"xMax":6,"yMin":-5,"yMax":7,"points":[]},
 "ks3-phase-8-4-4-6":{"type":"cartesian","label":"Line with given points for gradient and equation","xMin":-5,"xMax":5,"yMin":-5,"yMax":9,"points":[{"x":0,"y":-2,"name":"A"},{"x":3,"y":7,"name":"B"}]},
 "ks3-phase-8-4-5-4":{"type":"composite","label":"Quadratic y equals x squared minus one table and axes","parts":[{"type":"table","label":"Complete the quadratic table","header":["x","−2","−1","0","1","2"],"rows":[["y",null,null,null,null,null]]},{"type":"cartesian","label":"Plot y equals x squared minus one","xMin":-4,"xMax":4,"yMin":-4,"yMax":5,"points":[]}]},
 "ks3-phase-8-4-5-5":{"type":"composite","label":"Quadratic y equals x squared minus two with table and axes","parts":[{"type":"table","label":"Complete the quadratic table","header":["x","−2","−1","0","1","2"],"rows":[["y",null,null,null,null,null]]},{"type":"cartesian","label":"Plot y equals x squared minus two","xMin":-4,"xMax":4,"yMin":-4,"yMax":5,"points":[]}]},
 "ks3-phase-8-4-5-6":{"type":"composite","label":"Cubic y equals x cubed with table and four-quadrant axes","parts":[{"type":"table","label":"Complete the cubic table","header":["x","−2","−1","0","1","2"],"rows":[["y",null,null,null,null,null]]},{"type":"cartesian","label":"Plot y equals x cubed","xMin":-4,"xMax":4,"yMin":-10,"yMax":10,"points":[]}]},
 "ks3-phase-8-4-6-4":{"type":"cartesian","label":"Vertical segment endpoints A and B for midpoint","xMin":-5,"xMax":5,"yMin":-6,"yMax":5,"points":[{"x":-2,"y":-4,"name":"A"},{"x":-2,"y":2,"name":"B"}]},
 "ks3-phase-8-4-6-5":{"type":"cartesian","label":"Points in opposite quadrants for midpoint","xMin":-7,"xMax":5,"yMin":-5,"yMax":7,"points":[{"x":-5,"y":-3,"name":"A"},{"x":3,"y":5,"name":"B"}]},
 "ks3-phase-8-4-6-6":{"type":"cartesian","label":"Known midpoint and endpoint but unknown B","xMin":-6,"xMax":5,"yMin":-5,"yMax":9,"points":[{"x":-4,"y":-3,"name":"A"},{"x":-1,"y":2,"name":"M"}]},
 "ks3-phase-8-1-1-4":table("Compare the lengths of the red and blue line segments",["Red segment","Blue segment"],[["4 cm","12 cm"]]),
 "ks3-phase-8-1-2-6":table("Three ratio parts for sharing 72 stickers",["A","B","C"],[[2,3,4]]),
 "ks3-phase-8-1-3-7":{type:"cartesian",label:"Given starting point for negative gradient and missing end point",xMin:-5,xMax:5,yMin:-5,yMax:5,points:[{x:-2,y:3,name:"A"}]},
 "ks3-phase-8-2-1-5":table("Scale ingredient amounts from four to ten people",["Servings","Milk (ml)","Flour (g)"],[[4,250,160],[10,null,null]]),
 "ks3-phase-8-2-2-4":table("Convert pounds into euros at a fixed rate",["Pounds (£)","Euros (€)"],[[2,null],[4,null],[8,null]]),
 "ks3-phase-8-2-2-6":{...graph("A blank direct-proportion graph containing its given point",8,22,2,[[4,10]]),xLabel:"x",yLabel:"y"},
 "ks3-phase-8-2-3-6":table("Similar triangle dimensions for fractional scaling",["Original sides (cm)","6","8","10"],[["After scale factor 3/4",null,null,null]]),
 "ks3-phase-8-15-4-4":{type:"misleading-bars",label:"Sales 100 and 108 with vertical axis beginning at 95",min:95,max:110,values:[100,108],categories:["A","B"]},

 // Year 9 9.4 Phase 1: unlabelled shape pictures, no names or counts on student page.
 "ks3-phase-9-4-1-1":{"type":"year9-geometry","kind":"cylinder","label":"Outline of a solid with two circular ends and one curved surface"},
 "ks3-phase-9-4-1-2":{"type":"year9-geometry","kind":"cube","label":"Outline of a six-faced equal-edged solid"},
 "ks3-phase-9-4-1-3":{"type":"year9-geometry","kind":"cuboid","label":"Outline of a rectangular box"},
 "ks3-phase-9-4-1-4":{"type":"year9-geometry","kind":"triangular-prism","label":"Outline of a solid with two triangular ends"},
 "ks3-phase-9-4-1-5":{"type":"year9-geometry","kind":"square-pyramid","label":"Outline of a square-base solid with four triangular side faces"},
 "ks3-phase-9-4-1-6":{"type":"year9-geometry","kind":"cone","label":"Outline of a curved solid tapering to an apex"},
 // Year 9 question-specific plots and geometry: student diagrams use givens only.
 "ks3-phase-9-2-2-5":{"type":"table","label":"Triangle angles, unknown x","header":["Angle 1","Angle 2","Angle 3"],"rows":[["x°","(2x+10)°","(3x−10)°"]]},
 "ks3-phase-9-4-2-2":{"type":"year9-geometry","kind":"cuboid","label":"Cuboid representing a 2 by 3 by 4 centimetre solid","values":["2 cm","3 cm","4 cm"]},
 "ks3-phase-9-4-2-4":{"type":"year9-geometry","kind":"cuboid","label":"Cuboid with five centimetre width and three centimetre depth","values":["5 cm","3 cm","height"]},
 "ks3-phase-9-4-4-2":{"type":"year9-geometry","kind":"cuboid","label":"Cuboid side lengths for surface-area task","values":["2 cm","3 cm","4 cm"]},
 "ks3-phase-9-4-4-3":{"type":"year9-geometry","kind":"cuboid","label":"Gift-box dimensions for surface area","values":["5 cm","4 cm","3 cm"]},
 "ks3-phase-9-4-5-1":{"type":"year9-geometry","kind":"cuboid","label":"Cuboid with given lengths for volume","values":["5 cm","4 cm","3 cm"]},
 "ks3-phase-9-4-5-2":{"type":"year9-geometry","kind":"cuboid","label":"Cuboid with unknown dimension and given volume","values":["5 cm","4 cm","h"]},
 "ks3-phase-9-5-1-3":{"type":"year9-geometry","kind":"segment-locus","label":"Starter line segment for 6-centimetre construction","values":["6 cm","",""]},
 "ks3-phase-9-5-2-1":{"type":"year9-geometry","kind":"circle-locus","label":"Circle construction radius three centimetres from P","values":["3 cm","",""]},
 "ks3-phase-9-5-2-3":{"type":"year9-geometry","kind":"segment-locus","label":"Two endpoints for constructing perpendicular bisector","values":["7 cm","",""]},
 "ks3-phase-9-9-2-2":{"type":"cartesian","label":"Start and end coordinates of vector AB","xMin":-5,"xMax":9,"yMin":-5,"yMax":9,"points":[{"x":1,"y":2,"name":"A"},{"x":5,"y":7,"name":"B"}]},
 "ks3-phase-9-9-2-4":{"type":"cartesian","label":"Vector from 4 minus 3 to minus 1 five","xMin":-6,"xMax":6,"yMin":-5,"yMax":7,"points":[{"x":4,"y":-3,"name":"A"},{"x":-1,"y":5,"name":"B"}]},
 "ks3-phase-9-10-1-4":{"type":"cartesian","label":"Reflect A across the x-axis","xMin":-6,"xMax":6,"yMin":-6,"yMax":6,"points":[{"x":3,"y":-2,"name":"A"}]},
 "ks3-phase-9-10-1-5":{"type":"cartesian","label":"Reflect B in y equals x","xMin":-6,"xMax":6,"yMin":-6,"yMax":6,"points":[{"x":-4,"y":3,"name":"B"}]},
 "ks3-phase-9-10-2-1":{"type":"cartesian","label":"Rotate original point about origin","xMin":-6,"xMax":6,"yMin":-6,"yMax":6,"points":[{"x":2,"y":1,"name":"A"}]},
 "ks3-phase-9-10-2-5":{"type":"cartesian","label":"Rotate A about the given centre C","xMin":-6,"xMax":6,"yMin":-6,"yMax":6,"points":[{"x":2,"y":3,"name":"A"},{"x":1,"y":1,"name":"C"}]},
 "ks3-phase-9-10-2-6":{"type":"cartesian","label":"Rotate original triangle by half a turn","xMin":-6,"xMax":6,"yMin":-6,"yMax":6,"points":[{"x":1,"y":1,"name":"A"},{"x":3,"y":1,"name":"B"},{"x":1,"y":4,"name":"C"}]},
 "ks3-phase-9-10-3-3":{"type":"cartesian","label":"Original triangle for translation","xMin":-6,"xMax":6,"yMin":-6,"yMax":8,"points":[{"x":0,"y":1,"name":"A"},{"x":2,"y":1,"name":"B"},{"x":1,"y":3,"name":"C"}]},
 "ks3-phase-9-10-4-4":{"type":"cartesian","label":"Starting point for successive transformations","xMin":-7,"xMax":7,"yMin":-7,"yMax":7,"points":[{"x":-2,"y":1,"name":"P"}]},
 "ks3-phase-9-11-1-3":{"type":"year9-geometry","kind":"right-triangle","label":"Right triangle with given legs three and four centimetres; hypotenuse unknown","values":["4 cm","3 cm","c"]},
 "ks3-phase-9-11-1-4":{"type":"year9-geometry","kind":"right-triangle","label":"Given 5 12 13 triangle for checking right angle","values":["5 cm","12 cm","13 cm"]},
 "ks3-phase-9-11-2-1":{"type":"year9-geometry","kind":"right-triangle","label":"Find hypotenuse from legs six and eight centimetres","values":["8 cm","6 cm","c"]},
 "ks3-phase-9-11-2-2":{"type":"year9-geometry","kind":"right-triangle","label":"Right triangle with hypotenuse 13 and side 5","values":["a","5 cm","13 cm"]},
 "ks3-phase-9-11-2-3":{"type":"year9-geometry","kind":"right-triangle","label":"Ladder against wall with diagonal length ten and height eight","values":["x","8 m","10 m"]},
 "ks3-phase-9-11-2-4":{"type":"year9-geometry","kind":"right-triangle","label":"Diagonal of rectangle with lengths nine and twelve","values":["12 cm","9 cm","d"]},
 "ks3-phase-9-11-2-5":{"type":"year9-geometry","kind":"right-triangle","label":"Half of isosceles triangle with base half five","values":["5 cm","h","13 cm"]},
 "ks3-phase-9-11-3-1":{"type":"year9-geometry","kind":"right-triangle","label":"Three four five triangle with square-area comparison","values":["4","3","5"]},
 "ks3-phase-9-12-2-2":{"type":"cartesian","label":"Point A enlarged from origin","xMin":-6,"xMax":8,"yMin":-6,"yMax":8,"points":[{"x":2,"y":1,"name":"A"}]},
 "ks3-phase-9-12-2-4":{"type":"cartesian","label":"Point C and centre O for enlargement","xMin":-5,"xMax":10,"yMin":-5,"yMax":10,"points":[{"x":4,"y":2,"name":"C"},{"x":1,"y":1,"name":"O"}]},
 "ks3-phase-9-12-2-6":{"type":"cartesian","label":"Triangle and centre at A","xMin":-5,"xMax":10,"yMin":-5,"yMax":10,"points":[{"x":1,"y":1,"name":"A"},{"x":2,"y":1,"name":"B"},{"x":1,"y":3,"name":"C"}]},
 "ks3-phase-9-13-1-3":{"type":"table","label":"Fill direct proportion table","header":["x","0","1","2","4"],"rows":[["y",null,null,null,null]]},
 "ks3-phase-9-13-1-4":{"type":"cartesian","label":"Given positive direct proportion point (4,10)","xMin":0,"xMax":8,"yMin":0,"yMax":20,"points":[{"x":4,"y":10,"name":"A"}]},
 "ks3-phase-9-13-2-3":{"type":"table","label":"Complete inverse proportion values","header":["x","2","3","4","6"],"rows":[["y",null,null,null,null]]},
 "ks3-phase-9-13-2-4":{"type":"cartesian","label":"Blank positive quadrant for inverse relationship","xMin":0,"xMax":8,"yMin":0,"yMax":12,"points":[]},
 "ks3-phase-9-14-1-1":{"type":"table","label":"Journey distance and duration","header":["Distance (km)","Time (h)"],"rows":[[60,2]]},
 "ks3-phase-9-14-3-4":{"type":"cartesian","label":"Plot volume versus time using given coordinates","xMin":0,"xMax":8,"yMin":0,"yMax":50,"points":[{"x":0,"y":10,"name":"A"},{"x":5,"y":35,"name":"B"}]},
 "ks3-phase-9-15-2-3":{"type":"table","label":"Without replacement draw","header":["Counter","Red","Blue"],"rows":[["Initial bag",3,2],["After one red",2,2]]},
 "ks3-phase-9-16-1-1":{"type":"composite","label":"Complete quadratic values before plotting","parts":[{"type":"table","label":"Table for y=x²","header":["x","−2","−1","0","1","2"],"rows":[["y",null,null,null,null,null]]},{"type":"cartesian","label":"Blank quadratic graph","xMin":-5,"xMax":5,"yMin":-5,"yMax":10,"points":[]}]},
 "ks3-phase-9-16-1-3":{"type":"cartesian","label":"Graph quadratic and horizontal line to find intersections","xMin":-5,"xMax":5,"yMin":-5,"yMax":12,"points":[]},
 "ks3-phase-9-16-1-4":{"type":"cartesian","label":"Plot quadratic and find x intercepts","xMin":-5,"xMax":5,"yMin":-7,"yMax":9,"points":[]},
 "ks3-phase-9-16-1-5":{"type":"composite","label":"Quadratic input table for graphical solution","parts":[{"type":"table","label":"Complete y=x²+2x+1","header":["x","−4","−3","−2","−1","0","1","2"],"rows":[["y",null,null,null,null,null,null,null]]},{"type":"cartesian","label":"Plot quadratic and compare with y=4","xMin":-5,"xMax":4,"yMin":-2,"yMax":12,"points":[]}]},
 "ks3-phase-9-16-1-6":{"type":"composite","label":"Reciprocal function input table","parts":[{"type":"table","label":"Fill values for y=1/x","header":["x","−2","−1","1","2"],"rows":[["y",null,null,null,null]]},{"type":"cartesian","label":"Plot branches of reciprocal curve","xMin":-5,"xMax":5,"yMin":-5,"yMax":5,"points":[]}]},
 "ks3-phase-9-16-2-1":{"type":"cartesian","label":"Blank grid for simultaneous linear intersection","xMin":-5,"xMax":5,"yMin":-5,"yMax":10,"points":[]},
 "ks3-phase-9-16-2-3":{"type":"cartesian","label":"Blank grid for two straight lines","xMin":-5,"xMax":5,"yMin":-5,"yMax":12,"points":[]},
 "ks3-phase-9-16-2-4":{"type":"cartesian","label":"Blank grid for quadratic and horizontal line","xMin":-5,"xMax":5,"yMin":-5,"yMax":10,"points":[]},
 "ks3-phase-9-16-2-5":{"type":"cartesian","label":"Blank grid for quadratic and linear line","xMin":-5,"xMax":5,"yMin":-5,"yMax":10,"points":[]},
 "ks3-phase-9-16-3-3":{"type":"cartesian","label":"Test point on graph for y greater than 2x","xMin":-5,"xMax":5,"yMin":-5,"yMax":10,"points":[{"x":2,"y":3,"name":"P"}]},
 "ks3-phase-9-16-3-4":{"type":"cartesian","label":"Blank axes to draw inequality boundary y=x+1","xMin":-5,"xMax":5,"yMin":-5,"yMax":8,"points":[]},
 "ks3-phase-9-16-3-5":{"type":"cartesian","label":"Blank axes to shade region bounded by axes and x+y=3","xMin":-2,"xMax":6,"yMin":-2,"yMax":6,"points":[]},
 "ks3-phase-9-17-2-1":{"type":"table","label":"Ungrouped mean frequency table","header":["Value","Frequency"],"rows":[[1,2],[2,1],[3,1]]},
 "ks3-phase-9-17-2-4":{"type":"table","label":"Estimated mean from grouped table","header":["Interval","Frequency","Midpoint"],"rows":[["0 ≤ x < 10",2,null],["10 ≤ x < 20",3,null]]},
 "ks3-phase-9-17-2-5":{"type":"table","label":"Midpoint mean from grouped values","header":["Interval","Frequency","Midpoint"],"rows":[["0 ≤ x < 20",3,null],["20 ≤ x < 40",5,null],["40 ≤ x < 60",2,null]]},

 // Year 9 straight line graphs: student plotting axes and blanks, no calculated answers.
 "ks3-phase-9-1-1-1":{"type":"cartesian","label":"Blank four-quadrant axes to plot y equals three","xMin":-5,"xMax":5,"yMin":-5,"yMax":6,"points":[]},
 "ks3-phase-9-1-1-2":{"type":"cartesian","label":"Draw constant-coordinate lines x equals minus two and y equals four","xMin":-6,"xMax":6,"yMin":-6,"yMax":6,"points":[]},
 "ks3-phase-9-1-1-3":{"type":"composite","label":"y equals x table with blank coordinate axes","parts":[{"type":"table","label":"Complete y=x","header":["x","-3","-1","0","2","3"],"rows":[["y",null,null,null,null,null]]},{"type":"cartesian","label":"Plot y equals x","xMin":-5,"xMax":5,"yMin":-5,"yMax":5,"points":[]}]},
 "ks3-phase-9-1-1-4":{"type":"composite","label":"y equals negative x table with blank coordinate axes","parts":[{"type":"table","label":"Complete y=-x","header":["x","-3","-1","0","1","3"],"rows":[["y",null,null,null,null,null]]},{"type":"cartesian","label":"Plot y equals negative x","xMin":-5,"xMax":5,"yMin":-5,"yMax":5,"points":[]}]},
 "ks3-phase-9-1-1-5":{"type":"cartesian","label":"Three blank axis plots for y equals minus x and constant-coordinate lines","xMin":-6,"xMax":6,"yMin":-6,"yMax":6,"points":[]},
 "ks3-phase-9-1-1-6":{"type":"cartesian","label":"Blank grid for two diagonal line points","xMin":-6,"xMax":6,"yMin":-6,"yMax":6,"points":[]},
 "ks3-phase-9-1-2-1":{"type":"table","label":"Substitute into y=2x+3","header":["x","-1","0","2"],"rows":[["y",null,null,null]]},
 "ks3-phase-9-1-2-2":{"type":"composite","label":"Complete y=3x+2 then plot the straight line","parts":[{"type":"table","label":"Complete values for y=3x+2","header":["x","-2","-1","0","1","2"],"rows":[["y",null,null,null,null,null]]},{"type":"cartesian","label":"Draw the line y=3x+2","xMin":-5,"xMax":5,"yMin":-6,"yMax":9,"points":[]}]},
 "ks3-phase-9-1-2-3":{"type":"composite","label":"Complete y=2x-1 then plot the straight line","parts":[{"type":"table","label":"Complete y=2x−1","header":["x","-2","-1","0","1","2"],"rows":[["y",null,null,null,null,null]]},{"type":"cartesian","label":"Draw the line y=2x−1","xMin":-5,"xMax":5,"yMin":-7,"yMax":7,"points":[]}]},
 "ks3-phase-9-1-2-4":{"type":"composite","label":"Complete y=-2x+1 then plot the straight line","parts":[{"type":"table","label":"Complete y=−2x+1","header":["x","-2","-1","0","1","2"],"rows":[["y",null,null,null,null,null]]},{"type":"cartesian","label":"Draw the line y=−2x+1","xMin":-5,"xMax":5,"yMin":-7,"yMax":7,"points":[]}]},
 "ks3-phase-9-1-2-5":{"type":"composite","label":"Complete y=one-half x minus two then plot","parts":[{"type":"table","label":"Complete y=1/2 x−2","header":["x","-4","-2","0","2","4"],"rows":[["y",null,null,null,null,null]]},{"type":"cartesian","label":"Draw y=1/2 x−2","xMin":-6,"xMax":6,"yMin":-6,"yMax":6,"points":[]}]},
 "ks3-phase-9-1-2-6":{"type":"composite","label":"Complete y=negative three-halves x plus one then plot","parts":[{"type":"table","label":"Complete y=−3/2 x+1","header":["x","-4","-2","0","2","4"],"rows":[["y",null,null,null,null,null]]},{"type":"cartesian","label":"Draw y=−3/2 x+1","xMin":-6,"xMax":6,"yMin":-8,"yMax":9,"points":[]}]},
 "ks3-phase-9-1-3-1":{"type":"cartesian","label":"Blank graph to identify y-intercept minus five","xMin":-5,"xMax":5,"yMin":-8,"yMax":7,"points":[]},
 "ks3-phase-9-1-3-2":{"type":"table","label":"Find gradient from equally spaced x-values","header":["x","0","1","2","3"],"rows":[["y",null,null,null,null]]},
 "ks3-phase-9-1-3-3":{"type":"cartesian","label":"Line through given points at zero two and three eight","xMin":-4,"xMax":5,"yMin":-4,"yMax":10,"points":[{"x":0,"y":2,"name":"A"},{"x":3,"y":8,"name":"B"}]},
 "ks3-phase-9-1-3-4":{"type":"cartesian","label":"Blank axes for comparing two lines with equal gradients","xMin":-5,"xMax":5,"yMin":-8,"yMax":8,"points":[]},
 "ks3-phase-9-1-3-5":{"type":"cartesian","label":"Graph given y-intercept for perpendicular line","xMin":-5,"xMax":5,"yMin":-5,"yMax":8,"points":[{"x":0,"y":-2,"name":"P"}]},
 "ks3-phase-9-1-3-6":{"type":"cartesian","label":"Given points for finding gradient and line equation","xMin":-5,"xMax":5,"yMin":-5,"yMax":8,"points":[{"x":-2,"y":5,"name":"A"},{"x":2,"y":-3,"name":"B"}]},
 "ks3-phase-9-1-4-1":{"type":"cartesian","label":"Blank axes for y equals three x plus four","xMin":-5,"xMax":5,"yMin":-7,"yMax":9,"points":[]},
 "ks3-phase-9-1-4-2":{"type":"cartesian","label":"Blank axes for y equals minus x plus seven","xMin":-5,"xMax":8,"yMin":-5,"yMax":9,"points":[]},
 "ks3-phase-9-1-4-3":{"type":"cartesian","label":"Blank axes for y equals three halves x minus five","xMin":-5,"xMax":6,"yMin":-8,"yMax":8,"points":[]},
 "ks3-phase-9-1-4-4":{"type":"cartesian","label":"Blank axes for y equals minus two thirds x plus three","xMin":-5,"xMax":5,"yMin":-5,"yMax":8,"points":[]},
 "ks3-phase-9-1-4-5":{"type":"cartesian","label":"Blank axes to compare two parallel lines","xMin":-5,"xMax":5,"yMin":-8,"yMax":8,"points":[]},
 "ks3-phase-9-1-4-6":{"type":"cartesian","label":"Blank axes for perpendicular gradient reasoning","xMin":-5,"xMax":5,"yMin":-5,"yMax":8,"points":[]},
 "ks3-phase-9-1-5-1":{"type":"composite","label":"Given mileage and blank cost table and axes","parts":[{"type":"table","label":"Taxi miles and cost in pounds","header":["x","0","1","2","3","4"],"rows":[["y",null,null,null,null,null]]},{"type":"cartesian","label":"Draw taxi charge against miles","xMin":0,"xMax":6,"yMin":0,"yMax":16,"points":[],"xStep":2,"yStep":2,"xLabel":"Distance (miles)","yLabel":"Cost (£)"}]},
 "ks3-phase-9-1-5-2":{"type":"cartesian","label":"Monthly phone contract cost against extra data usage","xMin":0,"xMax":8,"yMin":0,"yMax":40,"points":[],"xStep":1,"yStep":5,"xLabel":"Extra data (GB)","yLabel":"Monthly cost (£)"},
 "ks3-phase-9-1-5-3":{"type":"composite","label":"Parking cost table and blank positive coordinate axes","parts":[{"type":"table","label":"Whole hours parked and cost","header":["x","0","1","2","3","4"],"rows":[["y",null,null,null,null,null]]},{"type":"cartesian","label":"Draw parking cost against whole hours","xMin":0,"xMax":6,"yMin":0,"yMax":12,"points":[],"xStep":1,"yStep":2,"xLabel":"Time parked (hours)","yLabel":"Cost (£)"}]},
 "ks3-phase-9-1-5-4":{"type":"cartesian","label":"Water tank volume against elapsed minutes","xMin":0,"xMax":20,"yMin":0,"yMax":100,"points":[],"xStep":2,"yStep":10,"xLabel":"Time (minutes)","yLabel":"Volume (litres)"},
 "ks3-phase-9-1-5-5":{"type":"composite","label":"Blank axes and mileage table for comparing taxi costs","parts":[{"type":"table","label":"Mileage for comparing two fares","header":["x","0","4","8","12"],"rows":[["y",null,null,null,null]]},{"type":"cartesian","label":"Graph two taxi fares against miles","xMin":0,"xMax":14,"yMin":0,"yMax":40,"points":[],"xStep":2,"yStep":5,"xLabel":"Distance (miles)","yLabel":"Fare (£)"}]},
 "ks3-phase-9-1-5-6":{"type":"cartesian","label":"Cooling temperature against time","xMin":0,"xMax":20,"yMin":0,"yMax":100,"points":[],"xStep":2,"yStep":10,"xLabel":"Time (minutes)","yLabel":"Temperature (°C)"},

 "ks3-phase-8-12-1-1":{type:"year8-geometry",kind:"straight-angle",label:"Adjacent angles 68 degrees and x on a straight line"},
 "ks3-phase-8-15-2-1":{type:"bar-axes",label:"Blank bar chart axis paper for houses A B C D",categories:["A","B","C","D"],max:12,step:2,xLabel:"House",yLabel:"House points"},
 "ks3-phase-8-15-2-3":{type:"composite",label:"Grouped time frequency table and blank adjacent bar diagram",parts:[table("Journey times grouped into equal ten-minute intervals",["Time (minutes)","Frequency"],[["0 ≤ t < 10",5],["10 ≤ t < 20",9],["20 ≤ t < 30",6]]),{type:"bar-axes",label:"Frequency diagram with touching ten-minute class bars",categories:["0–10","10–20","20–30"],max:10,step:2,xLabel:"Time (minutes)",yLabel:"Frequency",adjacent:true}]},
 "ks3-phase-8-15-4-1":{type:"misleading-bars",label:"Misleading bar chart showing 90 and 110 sales with a vertical axis starting at 80",min:80,max:120,values:[90,110],categories:["A","B"]},
 "ks3-phase-8-12-2-1":{type:"year8-geometry",kind:"parallel",label:"Two parallel lines and transversal with a given acute angle of 63 degrees"},
 "ks3-phase-8-13-1-2":{type:"year8-geometry",kind:"trapezium",label:"Trapezium with parallel sides 8 cm and 14 cm and perpendicular height 5 cm"},
 "ks3-phase-8-13-2-2":{type:"year8-geometry",kind:"corner-cut",label:"L shaped compound polygon from 12 by 8 outer rectangle and 4 by 3 removed corner"},
 "ks3-phase-8-13-3-3":{type:"year8-geometry",kind:"annulus",label:"Two concentric circles with inner radius 4 m and outer radius 7 m"},
 "ks3-phase-8-12-6-2":{type:"year8-geometry",kind:"perpendicular-bisector",label:"Unbisected 7 cm line segment AB for construction"},


 // Year 8 8.5: charts use accurate scales; task-completion points remain blank.
 "ks3-phase-8-5-2-1":{type:"composite",label:"Given revision hours and test scores plus blank scatter graph",parts:[table("Given paired observations",["Revision hours","Score"],[[1,30],[2,40],[3,49],[4,60],[5,70]]),{...graph("Plot revision hours against scores",6,80,10,[]),xLabel:"Hours of revision",yLabel:"Score"}]},
 "ks3-phase-8-5-2-2":{...graph("Plot observations before estimating the trend",7,50,10,[]),xLabel:"x",yLabel:"y"},
 "ks3-phase-8-5-2-3":{...graph("Plot six pairs and identify an outlier",7,35,5,[]),xLabel:"x",yLabel:"y"},
 "ks3-phase-8-5-3-1":table("Complete the ungrouped frequency table",["Score","Frequency"],[[1,null],[2,null],[3,null],[4,null]]),
 "ks3-phase-8-5-3-2":table("Grouped scores and midpoints",["Interval","Frequency","Midpoint"],[["0 ≤ x < 10",4,null],["10 ≤ x < 20",6,null],["20 ≤ x < 30",5,null]]),
 "ks3-phase-8-5-4-1":table("Complete the travel two-way table",["","Walk","Cycle","Total"],[["Girls",7,null,12],["Boys",4,null,10],["Total",null,null,null]]),
 "ks3-phase-8-5-4-2":table("Complete the pupil preferences",["","Tea","Other","Total"],[["Year 8",11,null,18],["Year 9",null,null,null],["Total",24,null,40]]),
 "ks3-phase-8-6-1-3":table("Two fair four-sided dice: fill each sum",["Die A / Die B","1","2","3","4"],[[1,null,null,null,null],[2,null,null,null,null],[3,null,null,null,null],[4,null,null,null,null]]),
 "ks3-phase-8-6-2-3":table("Pupils wearing glasses",["","Glasses","No glasses","Total"],[["Girls",8,null,20],["Boys",3,null,12],["Total",null,null,32]]),
 "ks3-phase-8-7-1-3":table("Rectangle perimeter dimensions",["Length","Width","Perimeter"],[["3x + 2","x − 1",30]]),
 // Unit 8.12 mathematical givens, no answer values.
 "ks3-phase-8-12-1-2":table("Triangle angles given",["Angle A","Angle B","Angle C"],[["2x°","3x°","4x°"]]),
 "ks3-phase-8-12-2-2":table("Co-interior angles on parallel lines",["Angle 1","Angle 2"],[["(4x+10)°","(2x+20)°"]]),
 "ks3-phase-8-12-3-2":table("Parallelogram angle given",["Known interior angle","Opposite angle","Adjacent angle"],[["72°",null,null]]),
 "ks3-phase-8-12-4-2":table("Regular polygon exterior-angle data",["Exterior angle","Number of sides","Interior angle"],[["24°",null,null]]),
 // Unit 8.13: labelled dimensions are data only; students still calculate.
 // Reflection axes have equal unit lengths in x and y; unknown images are not plotted.
 "ks3-phase-8-14-2-1":{type:"cartesian",label:"Point P for reflection in the y-axis",xMin:-6,xMax:6,yMin:-6,yMax:6,points:[{x:3,y:2,name:"P"}]},
 "ks3-phase-8-14-2-2":{type:"cartesian",label:"Original triangle for y-axis reflection",xMin:-6,xMax:6,yMin:-6,yMax:6,points:[{x:1,y:1,name:"A"},{x:4,y:1,name:"B"},{x:2,y:3,name:"C"}]},
 "ks3-phase-8-14-2-3":{type:"cartesian",label:"Original triangle and mirror line x equals one",xMin:-6,xMax:6,yMin:-6,yMax:6,points:[{x:-2,y:1,name:"A"},{x:-1,y:4,name:"B"},{x:2,y:1,name:"C"}],lines:[{orientation:"vertical",value:1,label:"x = 1"}]},
 "ks3-phase-8-15-2-2":{type:"pie",blank:true,label:"Blank full circle for travel pie chart sectors",caption:"40 pupils: walk 12, bus 18, car 10"},

 // Year 8 8.4: axes cover all four quadrants with units matched to the task.
 "ks3-phase-8-4-1-1":{type:"cartesian",label:"Coordinate grid for four quadrant identification",xMin:-6,xMax:6,yMin:-6,yMax:6,points:[{x:3,y:2,name:"A"},{x:-4,y:1,name:"B"},{x:-2,y:-3,name:"C"},{x:5,y:-2,name:"D"}]},
 "ks3-phase-8-4-1-2":{type:"cartesian",label:"Blank four quadrant grid for plotting rectangle vertices",xMin:-6,xMax:6,yMin:-6,yMax:6,points:[]},
 "ks3-phase-8-4-1-3":{type:"cartesian",label:"Plot the missing fourth parallelogram vertex",xMin:-6,xMax:6,yMin:-5,yMax:5,points:[{x:-4,y:-2,name:"A"},{x:1,y:-2,name:"B"},{x:3,y:2,name:"C"}]},
 "ks3-phase-8-4-2-1":{type:"cartesian",label:"Reference point for horizontal and vertical lines",xMin:-6,xMax:6,yMin:-6,yMax:6,points:[{x:2,y:-3,name:"P"}]},
 "ks3-phase-8-4-2-2":{type:"cartesian",label:"Blank coordinate grid for two axis parallel lines",xMin:-6,xMax:6,yMin:-6,yMax:6,points:[]},
 "ks3-phase-8-4-2-3":{type:"cartesian",label:"Blank grid for rectangular area between four lines",xMin:-6,xMax:6,yMin:-6,yMax:6,points:[]},
 "ks3-phase-8-4-3-1":{type:"cartesian",label:"Blank grid to draw y equals x from a table",xMin:-5,xMax:5,yMin:-5,yMax:5,points:[]},
 "ks3-phase-8-4-3-2":{type:"cartesian",label:"Blank four quadrant grid for y equals two x",xMin:-5,xMax:5,yMin:-6,yMax:6,points:[]},
 "ks3-phase-8-4-3-3":{type:"cartesian",label:"Blank coordinate grid for negative gradient straight line",xMin:-5,xMax:5,yMin:-2,yMax:7,points:[]},
 "ks3-phase-8-4-4-1":{type:"composite",label:"Complete y equals three x plus one values then plot on coordinate axes",parts:[table("Fill in the y values for y = 3x + 1",["x","−1","0","1","2"],[["y",null,null,null,null]]),{type:"cartesian",label:"Blank coordinate grid for y equals three x plus one",xMin:-4,xMax:4,yMin:-4,yMax:8,points:[]}]},
 "ks3-phase-8-4-4-2":{type:"cartesian",label:"Blank four quadrant grid for decreasing straight line",xMin:-5,xMax:5,yMin:-4,yMax:7,points:[]},
 "ks3-phase-8-4-4-3":{type:"cartesian",label:"Given pair of points on a straight line",xMin:-4,xMax:5,yMin:-4,yMax:9,points:[{x:-1,y:-1,name:"A"},{x:3,y:7,name:"B"}]},
 "ks3-phase-8-4-5-1":{type:"cartesian",label:"Blank graph for quadratic y equals x squared",xMin:-4,xMax:4,yMin:-2,yMax:7,points:[]},
 "ks3-phase-8-4-5-2":{type:"cartesian",label:"Blank graph for shifted quadratic curve",xMin:-4,xMax:4,yMin:-1,yMax:7,points:[]},
 "ks3-phase-8-4-5-3":{type:"cartesian",label:"Blank coordinate grid for cubic with negative values",xMin:-4,xMax:4,yMin:-8,yMax:8,points:[]},
 "ks3-phase-8-4-6-1":{type:"cartesian",label:"Horizontal line with endpoints for midpoint",xMin:-1,xMax:8,yMin:-2,yMax:5,points:[{x:2,y:2,name:"A"},{x:6,y:2,name:"B"}]},
 "ks3-phase-8-4-6-2":{type:"cartesian",label:"Endpoints across quadrants for midpoint problem",xMin:-6,xMax:7,yMin:-4,yMax:6,points:[{x:-4,y:3,name:"A"},{x:6,y:-1,name:"B"}]},
 "ks3-phase-8-4-6-3":{type:"cartesian",label:"Known endpoint and midpoint; find the missing endpoint",xMin:-6,xMax:9,yMin:-8,yMax:6,points:[{x:-3,y:4,name:"A"},{x:2,y:-1,name:"M"}]},


 // 8.3 fraction multiplication: a blank 4 × 3 partition grid lets students
 // shade three columns and two rows themselves. No overlap/answer is prefilled.
 "ks3-phase-8-3-1-3":{type:"area-grid",label:"Four columns and three rows, blank for overlapping fraction shading",columns:4,rows:3},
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
 // 7.11 Geometry: starter lengths and construction, polygon classification,
 // and sector working tables. No missing results are supplied in diagrams.
 "ks3-step-pack-7-11-2-accessible":table("Classify the angle",[ "Angle", "Size", "Type" ],[["Given angle","112°",null]]),
 "ks3-step-pack-7-11-3-developing":table("Polygon properties",["Shape","Straight sides","Vertices"],[["Unnamed polygon",6,6]]),
 "ks3-step-pack-7-11-4-accessible":{type:"geometry",kind:"construction",label:"Seven centimetre starting segment AB; construct the missing two sides with a compass"},
 "ks3-step-pack-7-11-4-challenge":table("Investigate side lengths",["Length 1","Length 2","Length 3"],[["4 cm","6 cm","11 cm"]]),
 "ks3-step-pack-7-11-5-accessible":{type:"pie",blank:true,label:"Blank full circle ready for bus, walking and cycling sectors",caption:"20 pupils · Bus 5 · Walking 10 · Cycling 5"},
 "ks3-step-pack-7-11-5-developing":table("Survey frequencies and missing sector angles",["Activity","Frequency","Pie sector"],[["Football",15,null],["Basketball",20,null],["Swimming",null,null],["Total",60,"360°"]]),
 // 7.13 Place-value patterns and mental-strategy tables.
 "ks3-step-pack-7-13-2-accessible":table("Scale a known fact",["Fact","Product"],[["7 × 8",56],["70 × 8",null],["7 × 0.8",null]]),
 "ks3-step-pack-7-13-2-challenge":table("Use the given product",["Calculation","Result"],[["24 × 35",840],["2.4 × 3.5",null],["84 ÷ 0.35",null]]),
 // 7.14 Sets and probability: Venn outlines preserve the empty overlap and answer.
 "ks3-step-pack-7-14-1-developing":{type:"venn",label:"Blank overlapping sets A and B",left:"A",right:"B"},
 "ks3-step-pack-7-14-1-challenge":{type:"venn",label:"Blank sets for multiples of three and factors of twelve",left:"Multiples of 3",right:"Factors of 12"},
 "ks3-step-pack-7-14-2-accessible":{type:"venn",label:"Place 2, 3, 4, 6, 8 and 9 into sets A and B",left:"A",right:"B"},
 "ks3-step-pack-7-14-2-challenge":{type:"venn",label:"Blank Venn diagram for football and tennis, 35 students in total",left:"Football",right:"Tennis",total:35},
 "ks3-step-pack-7-14-3-accessible":table("Counter totals",["Blue","Yellow","Red","Total"],[[4,3,1,null]]),
 "ks3-step-pack-7-14-3-developing":table("Counters of three colours",["Black","White","Green","Total"],[[6,5,4,null]]),
 // 7.15 Number structure: visible factors are given, working remains blank.
 "ks3-step-pack-7-15-2-developing":table("Compare multiples of 8 and 12",["Multiples of 8","Multiples of 12"],[[8,12],[16,24],[24,36],[32,48]]),
 "ks3-step-pack-7-15-3-accessible":table("Compare factors",[ "Number", "List of positive factors" ],[[12,null],[20,null]]),
 "ks3-step-pack-7-15-3-challenge":table("Counters to pack",["Red counters","Blue counters","Number of identical packs"],[[48,60,null]]),
 "ks3-step-pack-7-15-4-challenge":table("Prime factors",[ "Number", "Prime factorisation", "HCF" ],[[72,null,null],[90,null,null]]),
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
export const ks3Visuals:Record<string,KS3QuestionVisual>={...V,...year7ExtraVisuals,...ks3GeometryQuestionVisuals,...ks3LateGeometryVisuals,...year7AppliedVisuals};
export const visualForQuestion=(id:string):KS3QuestionVisual|undefined=>ks3Visuals[id];
