import {describe,it,expect} from "vitest";
import {planMultipartSelection,type Family,type Part} from "./multipartSelectionPlan";
const part=(id:string,marks:number,requires:string[]=[],resources:string[]=[]):Part=>({id,marks,requires,resources,dependencyApproved:true,questionCropApproved:true,markCropApproved:true});
const family:Family={revision:"r1",parts:[part("a",3,[],["table"]),part("b",2,["a"]),part("c",3,[],["table"]),part("d",2,["b","c"])],resources:[{id:"table",approved:true}]};
describe("multipart selection planning",()=>{
 it("keeps existing whole-question semantics",()=>expect(planMultipartSelection(family,["b"]).marks).toBe(10));
 it("allows independent a and c separately",()=>{expect(planMultipartSelection(family,["a"],"parts").assessedIds).toEqual(["a"]);expect(planMultipartSelection(family,["c"],"parts").assessedIds).toEqual(["c"])});
 it("includes a when b is selected, but not c or d",()=>expect(planMultipartSelection(family,["b"],"parts")).toMatchObject({assessedIds:["a","b"],prerequisiteIds:["a"],marks:5}));
 it("resolves transitive closure in original order, deduplicating marks and resources",()=>expect(planMultipartSelection(family,["d","b","d"],"parts")).toMatchObject({assessedIds:["a","b","c","d"],requestedIds:["b","d"],prerequisiteIds:["a","c"],resourceIds:["table"],marks:10}));
 it("handles c when it needs the earlier median",()=>{const f={...family,parts:family.parts.map(p=>p.id==="c"?{...p,requires:["b"]}:p)};expect(planMultipartSelection(f,["c"],"parts")).toMatchObject({assessedIds:["a","b","c"],marks:8})});
 it("requires student-produced resources without substituting completed answers",()=>{const f={...family,resources:[...family.resources,{id:"graph",approved:true,producerId:"a"}],parts:family.parts.map(p=>p.id==="c"?{...p,resources:["graph"]}:p)};expect(planMultipartSelection(f,["c"],"parts").assessedIds).toEqual(["a","c"])});
 it("keeps the whole question if either crop or dependency review is missing",()=>{for(const key of ["dependencyApproved","questionCropApproved","markCropApproved"] as const){const f={...family,parts:family.parts.map(p=>p.id==="a"?{...p,[key]:false}:p)};expect(planMultipartSelection(f,["b"],"parts").mode).toBe("whole")}});
 it("does not expand an already saved partial selection silently",()=>{expect(()=>planMultipartSelection(family,["a"],"parts","r0")).toThrow("stale");const f={...family,parts:family.parts.map(p=>p.id==="a"?{...p,markCropApproved:false}:p)};expect(()=>planMultipartSelection(f,["a"],"parts","r1")).toThrow("approval")});
 it("rejects forward and unknown dependencies, including cycles",()=>{for(const requires of [["d"],["unknown"],["a"]]){const f={...family,parts:family.parts.map(p=>p.id==="a"?{...p,requires}:p)};expect(planMultipartSelection(f,["a"],"parts").mode).toBe("whole")}});
 it("does not treat unknown dependencies or unapproved shared context as independent",()=>{expect(planMultipartSelection({...family,parts:family.parts.map(p=>p.id==="a"?{...p,requires:null}:p)},["a"],"parts").mode).toBe("whole");expect(planMultipartSelection({...family,resources:[{id:"table",approved:false}]},["c"],"parts").mode).toBe("whole")});
});
