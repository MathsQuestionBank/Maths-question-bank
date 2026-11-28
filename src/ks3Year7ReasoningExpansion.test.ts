import {describe,expect,it} from "vitest";
import {year7OriginalQuestions,year7Units} from "./ks3OriginalYear7Questions";
import {year7ReasoningExpansion} from "./ks3Year7ReasoningExpansion";
const all=[...year7OriginalQuestions,...year7ReasoningExpansion];
describe("Year 7 extra reasoning questions",()=>{
  it("adds 45 new original questions to create 90 total",()=>{
    expect(year7ReasoningExpansion).toHaveLength(45);
    expect(all).toHaveLength(90);
    expect(new Set(all.map(q=>q.id)).size).toBe(90);
    expect(year7Units.map(u=>u.code)).toEqual(Array.from({length:15},(_,i)=>`7.${i+1}`));
  });
  it("has two of each challenge level in all 15 topics",()=>{
    for(const u of year7Units){
      const subset=all.filter(q=>q.unit===u.code);
      expect(subset).toHaveLength(6);
      for(const d of ["Accessible","Developing","Challenge"]){
        expect(subset.filter(q=>q.difficulty===d)).toHaveLength(2);
      }
      for(const q of subset){
        expect(q.rights).toBe("original");
        expect(q.prompt.trim().length).toBeGreaterThan(10);
        expect(q.solution.trim().length).toBeGreaterThan(3);
        expect(q.scaffold.trim().length).toBeGreaterThan(3);
        expect(q.marks).toBeGreaterThan(0);
      }
    }
  });
  it("checks selected reasoning results",()=>{
    expect(year7ReasoningExpansion.find(q=>q.unit==="7.1"&&q.difficulty==="Developing")?.solution).toContain("27");
    expect(year7ReasoningExpansion.find(q=>q.unit==="7.7"&&q.difficulty==="Developing")?.solution).toContain("£1.50/kg");
    expect(year7ReasoningExpansion.find(q=>q.unit==="7.10"&&q.difficulty==="Challenge")?.solution).toContain("7/12");
    expect(year7ReasoningExpansion.find(q=>q.unit==="7.14"&&q.difficulty==="Developing")?.solution).toContain("6");
  });
});
