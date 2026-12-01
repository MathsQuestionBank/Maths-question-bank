import {describe,it,expect} from "vitest";
import {triangleTopicMemberships,triangleSearchIntent,triangleTopics} from "./triangleTopics";
describe("triangle topics",()=>{
 it("separates explicit methods",()=>{
  expect(triangleTopicMemberships("Understand, recall and use Pythagoras’ theorem in 2-D, then in 3-D problems")).toEqual(["Pythagoras"]);
  expect(triangleTopicMemberships("Find an angle using right-triangle trigonometry")).toEqual(["Trigonometry"]);
  expect(triangleTopicMemberships("Sine and cosine rule")).toEqual(["Trigonometry"]);
  expect(triangleTopicMemberships("Sketch the sine graph")).toEqual(["Trigonometry"]);
  expect(triangleTopicMemberships("Exact values of sine, cosine and tangent")).toEqual(["Trigonometry"]);
 });
 it("does not interpret an ambiguous umbrella label as both methods",()=>{
  expect(triangleTopicMemberships("Pythagoras’s Theorem and Trigonometry")).toEqual([triangleTopics[2]]);
  expect(triangleTopicMemberships("Pythagoras and trigonometry")).toEqual([triangleTopics[2]]);
 });
 it("preserves two explicitly listed skills",()=>expect(triangleTopicMemberships("Find a length using Pythagoras; Find an angle using trigonometry")).toEqual(["Pythagoras","Trigonometry"]));
 it("does not infer triangle methods from unrelated labels",()=>expect(triangleTopicMemberships("Angles; Similar triangles; Circle theorems")).toEqual([]));
 it("recognises broad search aliases without claiming narrower queries",()=>{
  expect(triangleSearchIntent("trig")).toBe("Trigonometry");
  expect(triangleSearchIntent("Pythagoras' theorem")).toBe("Pythagoras");
  expect(triangleSearchIntent("exact trig values")).toBeNull();
 });
});
