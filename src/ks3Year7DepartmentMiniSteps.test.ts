import {describe,it,expect} from "vitest";
import {year7DepartmentMiniSteps,year7MiniStepQuestions,miniStepForQuestionId} from "./ks3Year7DepartmentMiniSteps";
import {year7OriginalQuestions} from "./ks3OriginalYear7Questions";
import {year7ReasoningExpansion} from "./ks3Year7ReasoningExpansion";
const phaseCounts:Record<string,number>={
  "7.1":3,"7.2":8,"7.3":5,"7.4":2,"7.5":3,
  "7.6":6,"7.7":3,"7.8":3,"7.9":3,"7.10":3,
  "7.11":5,"7.12":3,"7.13":2,"7.14":3,"7.15":6
};
describe("Department Year 7 teaching-phase resource coverage",()=>{
  it("matches all 58 teaching phases and their stated order",()=>{
    expect(year7DepartmentMiniSteps).toHaveLength(58);
    expect(year7MiniStepQuestions).toHaveLength(58);
    for(const [code,count] of Object.entries(phaseCounts)){
      expect(year7DepartmentMiniSteps.filter(p=>p.unit===code).map(p=>p.phase))
        .toEqual(Array.from({length:count},(_,i)=>i+1));
    }
    expect(year7DepartmentMiniSteps.find(p=>p.id==="7.1-p2")?.intention)
      .toBe("To represent sequences in tabular and graphical form");
    expect(year7DepartmentMiniSteps.find(p=>p.id==="7.14-p2")?.intention)
      .toBe("To understand and use Venn diagrams with notation");
  });
  it("supplies a unique, nonempty original question with solution per phase",()=>{
    const ids=year7MiniStepQuestions.map(q=>q.id);
    expect(new Set(ids).size).toBe(58);
    for(const question of year7MiniStepQuestions){
      expect(phaseCounts[question.unit]).toBeGreaterThan(0);
      expect(question.rights).toBe("original");
      expect(question.prompt.trim().length).toBeGreaterThan(12);
      expect(question.solution.trim().length).toBeGreaterThan(5);
      expect(question.scaffold.trim().length).toBeGreaterThan(5);
      const step=miniStepForQuestionId(question.id);
      expect(year7DepartmentMiniSteps.some(p=>p.id===step)).toBe(true);
    }
  });
  it("preserves all 90 previously created questions",()=>{
    expect(year7OriginalQuestions.length+year7ReasoningExpansion.length+year7MiniStepQuestions.length)
      .toBe(148);
  });
});
