import {describe,it,expect} from "vitest";
import {forecastSkills,seriesOrder,forecastModels} from "./examForecast";
import type {ExamPaper,ExamQuestion} from "./examFrequency";
const paper=(id:string,series:string,paper_code="2H",tier="Higher"):ExamPaper=>({id,series,paper_code,tier,exam_board:"Edexcel",qualification:"GCSE Mathematics"});
const question=(id:string,paper_id:string,skill:string,shadow=false):ExamQuestion=>({id,paper_id,skill,topic:"Number",question_number:"Q1",marks:2,shadow_paper_id:shadow?"shadow":null,shadow_of_question_id:null});
const target={series:"June 2025",tier:"Higher",paper:2} as const;
describe("exam forecast",()=>{
 it("orders series chronologically and rejects unknown labels",()=>{
 expect(seriesOrder("November 2024")!).toBeLessThan(seriesOrder("June 2025")!);
 expect(seriesOrder("unknown")).toBeNull();
 });
 it("never uses target or later papers, other tiers, non-calculator papers or shadows",()=>{
 const papers=[paper("old","June 2024"),paper("target","June 2025"),paper("future","November 2025"),paper("foundation","June 2024","2F","Foundation"),paper("nc","June 2024","1H")];
 const rows=papers.map(p=>question(p.id,p.id,p.id)).concat(question("shadow","old","shadow",true));
 for(const model of forecastModels){
 const result=forecastSkills(papers,rows,target,model);
 expect(result.trainingPapers).toBe(1);
 expect(result.rankings.map(r=>r.key)).toEqual(["old"]);
 }
 });
 it("counts skill once per paper and compares candidate weightings",()=>{
 const papers=[paper("old","June 2019","2H"),paper("recent","November 2024","3H")];
 const rows=[question("1","old","a"),question("2","old","a"),question("3","recent","b")];
 expect(forecastSkills(papers,rows,target,"baseline").rankings.map(r=>r.score)).toEqual([0.5,0.5]);
 expect(forecastSkills(papers,rows,target,"recent").rankings[0].key).toBe("b");
 expect(forecastSkills(papers,rows,target,"seasonal").rankings[0].key).toBe("a");
 expect(forecastSkills(papers,rows,target,"paper-specific").rankings[0].key).toBe("a");
 });
 it("handles empty history",()=>expect(forecastSkills([],[],target,"combined").rankings).toEqual([]));
});
