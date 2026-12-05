import {describe,it,expect} from "vitest";
import {calculateExamCrossover} from "./examCrossover";
import type {ExamPaper,ExamQuestion} from "./examFrequency";
const papers:ExamPaper[]=["1F","2F","1H","2H"].map(code=>({id:code,exam_board:"Edexcel",qualification:"GCSE Mathematics",tier:code.endsWith("F")?"Foundation":"Higher",series:"June 2025",paper_code:code}));
const q=(id:string,paper_id:string,key:string,shadow=false):ExamQuestion=>({id,paper_id,question_number:"Q1",topic:"Number",skill:key,skillMemberships:[{key,label:key}],marks:2,shadow_paper_id:shadow?"shadow":null,shadow_of_question_id:null});
const scope={examBoard:"Edexcel",qualification:"GCSE Mathematics"};
describe("exam crossover",()=>{
 it("intersects skills and ranks by weaker tier frequency",()=>{
 const rows=[q("1","1F","ratio"),q("2","2F","ratio"),q("3","1H","ratio"),q("4","2H","ratio"),q("5","1F","fractions"),q("6","1H","fractions"),q("7","2H","higher only"),q("8","2F","foundation only")];
 const result=calculateExamCrossover(papers,rows,scope);
 expect(result.rankings.map(r=>[r.key,r.sharedFrequency])).toEqual([["ratio",1],["fractions",0.5]]);
 expect(result.foundationPaperCount).toBe(2);expect(result.higherPaperCount).toBe(2);
 });
 it("excludes shadows and review-partitioned identities",()=>{
 const rows=[q("1","1F","review:F"),q("2","1H","review:H"),q("3","1F","shadow only"),q("4","1H","shadow only",true)];
 expect(calculateExamCrossover(papers,rows,scope).rankings).toEqual([]);
 });
 it("respects calculator scope and handles missing tiers",()=>{
 const rows=[q("1","1F","ratio"),q("2","1H","ratio"),q("3","2F","ratio"),q("4","2H","other")];
 expect(calculateExamCrossover(papers,rows,{...scope,calculator:"non-calculator"}).rankings[0].sharedFrequency).toBe(1);
 expect(calculateExamCrossover(papers,rows,{...scope,calculator:"calculator"}).rankings).toEqual([]);
 expect(calculateExamCrossover(papers,rows.filter(r=>r.paper_id.endsWith("F")),scope).rankings).toEqual([]);
 });
});
