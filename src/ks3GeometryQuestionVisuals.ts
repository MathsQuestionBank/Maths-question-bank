/** Independently drawn, reusable geometry diagrams for Year 7 topic-level tasks.
 * All label values come from the question; unknowns are never filled in.
 * Coordinates and angle rays are controlled rather than generated as images
 * so scaling and printable SVG remain crisp.
 */
export type KS3GeometryQuestionVisual={
  type:"geometry-question";
  label:string;
  kind:
    |"ruler"|"triangle-angles"|"scale-segment"|"comparison-bars"
    |"three-sides"|"straight-line"|"around-point"|"equal-angles"
    |"right-angle"|"isosceles";
  values?:number[];
  scale?:string;
  variant?:"apex-40"|"apex-100";
};
const diagram=(label:string,kind:KS3GeometryQuestionVisual["kind"],other:Partial<KS3GeometryQuestionVisual>={}):KS3GeometryQuestionVisual=>
  ({type:"geometry-question",label,kind,...other});
export const ks3GeometryQuestionVisuals:Record<string,KS3GeometryQuestionVisual>={
  "ks3-original-7-11-1":diagram("Ruler: a segment begins at 2 centimetres and ends at 9.5 centimetres","ruler"),
  "ks3-original-7-11-2":diagram("Triangle with given angles 48 and 67 degrees and unknown x","triangle-angles",{values:[48,67]}),
  "ks3-original-7-11-3":diagram("Map line from A to B, length 6.5 centimetres; scale 1 centimetre to 4 kilometres","scale-segment",{values:[6.5],scale:"1 cm = 4 km"}),
  "ks3-reasoning-7-11-1":diagram("Compare ribbon lengths 85 centimetres and 1.2 metres","comparison-bars"),
  "ks3-reasoning-7-11-2":diagram("Garden path, length 7 centimetres; scale 1 centimetre to 3 metres","scale-segment",{values:[7],scale:"1 cm = 3 m"}),
  "ks3-reasoning-7-11-3":diagram("Separate segments of lengths 3, 4 and 9 centimetres","three-sides"),
  "ks3-original-7-12-1":diagram("Two adjacent straight-line angles, 73 degrees and x","straight-line",{values:[73]}),
  "ks3-original-7-12-2":diagram("Angles around a point: 125 degrees, 98 degrees and x","around-point",{values:[125,98]}),
  "ks3-original-7-12-3":diagram("Straight line split into three angles a, 96 degrees and a","equal-angles",{values:[96]}),
  "ks3-reasoning-7-12-1":diagram("Right angle split into 34 degrees and x","right-angle",{values:[34]}),
  "ks3-reasoning-7-12-2":diagram("Isosceles triangle with 40 degree apex and two equal sides","isosceles",{values:[40],variant:"apex-40"}),
  "ks3-reasoning-7-12-3":diagram("Isosceles triangle with 100 degree apex and two equal sides","isosceles",{values:[100],variant:"apex-100"})
};
