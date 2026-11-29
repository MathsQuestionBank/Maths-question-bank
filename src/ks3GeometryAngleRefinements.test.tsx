import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import KS3GeometryQuestionDiagram from "./KS3GeometryQuestionDiagram";
import KS3Year7ExtraDiagram from "./KS3Year7ExtraDiagram";
import {ks3GeometryQuestionVisuals} from "./ks3GeometryQuestionVisuals";
import {year7ExtraVisuals} from "./ks3Year7VisualRollout";
import type {GeometryVisual} from "./ks3Year7VisualRollout";
const geometry=(id:string)=>renderToStaticMarkup(<KS3GeometryQuestionDiagram visual={ks3GeometryQuestionVisuals[id]}/>);
const phase=(id:string)=>renderToStaticMarkup(<KS3Year7ExtraDiagram visual={year7ExtraVisuals[id] as GeometryVisual}/>);
const arcCount=(svg:string)=>[...svg.matchAll(/<path\b[^>]*d="M [^"]*(?:L [^"]*){5,}"/g)].length;

describe("KS3 geometry arc and label refinements",()=>{
 it("keeps all given degree labels and unknowns in the original topic-level diagrams",()=>{
  const triangle=geometry("ks3-original-7-11-2");
  expect(triangle).toContain("48°");expect(triangle).toContain("67°");expect(triangle).toContain("x°");
  expect(triangle).toContain('x="185" y="189"');
  expect(triangle).not.toContain("65°");
 });
 it("places the isosceles apex arc at the triangle vertex and base arcs inside the triangle",()=>{
  const small=geometry("ks3-reasoning-7-12-2");
  const obtuse=geometry("ks3-reasoning-7-12-3");
  expect(small).toContain("40°");expect(small.match(/x°/g)).toHaveLength(2);
  expect(arcCount(small)).toBeGreaterThanOrEqual(3);
  expect(obtuse).toContain("100°");
  expect(obtuse).not.toContain("x°");
  expect(arcCount(obtuse)).toBeGreaterThanOrEqual(1);
  expect(obtuse).toContain('x="250" y="202"');
 });
 it("marks each requested angle in the classification figures, including the reflex angle",()=>{
  const diagram=phase("ks3-phase-7-11-2");
  for(const value of ["32°","90°","145°","180°","250°"])expect(diagram).toContain(value);
  expect(arcCount(diagram)).toBeGreaterThanOrEqual(5);
 });
 it("marks both adjoining straight-line angles",()=>{
  const svg=phase("ks3-phase-7-12-1");
  expect(svg).toContain("68°");expect(svg).toContain("x°");
  expect(arcCount(svg)).toBeGreaterThanOrEqual(2);
 });
 it("marks two corresponding angles and preserves parallel markers",()=>{
  const svg=phase("ks3-phase-7-12-2");
  expect(svg).toContain("58°");expect(svg).toContain("x°");
  expect(svg).toContain("Parallel lines");
  expect(arcCount(svg)).toBeGreaterThanOrEqual(2);
 });
 it("uses correct exterior-angle proof points A B C D and no solution label",()=>{
  const svg=phase("ks3-phase-7-12-3");
  for(const value of [">A<",">B<",">C<",">D<","50°","60°","x°"])expect(svg).toContain(value);
  // Triangle outline must return from C to B; CD is a separate extension.
  expect(svg).toContain('M 100 230 L 220 22 L 296 230 L 100 230 M 296 230 L 470 230');
  expect(svg).not.toContain('M 100 230 L 220 22 L 296 230 L 470 230');
  expect(svg).not.toContain("110°");
  expect(arcCount(svg)).toBeGreaterThanOrEqual(3);
 });
});
