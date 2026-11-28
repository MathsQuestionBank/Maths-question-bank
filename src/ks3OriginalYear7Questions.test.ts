import { describe, expect, it } from "vitest";
import { year7OriginalQuestions, year7Units } from "./ks3OriginalYear7Questions";

describe("Original Year 7 KS3 library",()=>{
  it("covers all 15 department topics with three distinct difficulty levels",()=>{
    expect(year7Units.map(u=>u.code)).toEqual(Array.from({length:15},(_,i)=>`7.${i+1}`));
    expect(year7OriginalQuestions).toHaveLength(45);
    for(const {code} of year7Units){
      const questions=year7OriginalQuestions.filter(q=>q.unit===code);
      expect(questions.map(q=>q.difficulty)).toEqual(["Accessible","Developing","Challenge"]);
      expect(new Set(questions.map(q=>q.id)).size).toBe(3);
    }
  });
  it("includes useful solutions, scaffolds and original-source provenance",()=>{
    for(const q of year7OriginalQuestions){
      expect(q.year).toBe(7);
      expect(q.rights).toBe("original");
      expect(q.marks).toBeGreaterThan(0);
      expect(q.prompt.trim().length).toBeGreaterThan(45);
      expect(q.solution.trim().length).toBeGreaterThan(10);
      expect(q.scaffold.trim().length).toBeGreaterThan(15);
      expect(q.step.trim()).not.toBe("");
    }
    expect(new Set(year7OriginalQuestions.map(q=>q.id)).size).toBe(year7OriginalQuestions.length);
  });
  it("preserves sample mathematically checked solutions",()=>{
    expect(year7OriginalQuestions.find(q=>q.id==="ks3-original-7-1-2")?.solution).toContain("82");
    expect(year7OriginalQuestions.find(q=>q.id==="ks3-original-7-8-3")?.solution).toContain("£45");
    expect(year7OriginalQuestions.find(q=>q.id==="ks3-original-7-14-3")?.solution).toContain("4");
  });
});
