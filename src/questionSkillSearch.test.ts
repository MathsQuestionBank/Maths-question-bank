import {describe,it,expect} from "vitest";
import type {BankQuestion} from "./questionData";
import {buildQuestionSkillIndex,matchesQuestionKeywords,questionKeywordScore} from "./questionSkillSearch";
const q=(id:string,extra:Partial<BankQuestion>={}):BankQuestion=>({id,sourceId:`EDX-F-JUNE2022-1F-Q${id}`,questionNumber:id,examBoard:"Edexcel",paperCode:"1F",topic:"Algebra",skill:"Expanding brackets",tier:"Foundation",sourceTier:"Foundation",calculator:false,sourceCalculator:false,grade:4,marks:2,series:"June 2022",ao:"AO1",challenge:"Standard",prompt:"",answer:"",tags:[],gradePerformance:{4:90},questionPath:`${id}/q.png`,markSchemePath:`${id}/m.png`,imageCrops:{question:{top:0,bottom:0,left:0,right:0},mark:{top:0,bottom:0,left:0,right:0}},cropReview:{question:"approved",mark:"approved"},...extra});
describe("mathematical keyword search",()=>{
 const all=[q("1",{skill:"Complete a formal geometric proof of similarity of two given triangles"}),q("2",{skill:"Relationships between lengths, areas and volumes in similar figures"}),q("3",{skill:"Congruent triangles"}),q("4",{skill:"Calculate the highest common factor"}),q("5",{skill:"Trigonometry in right angled triangles"})];
 const index=buildQuestionSkillIndex(all);
 const matches=(term:string)=>all.filter(item=>matchesQuestionKeywords(item,term,index)).map(item=>item.id);
 it("retrieves both similarity word forms without congruence",()=>{expect(matches("similarity")).toEqual(["1","2"]);expect(matches("similar")).toEqual(["1","2"]);});
 it("ranks direct wording before expanded wording",()=>{expect(questionKeywordScore(all[0],"similarity",index)).toBeGreaterThan(questionKeywordScore(all[1],"similarity",index));});
 it("recognises common abbreviations",()=>{expect(matches("HCF")).toEqual(["4"]);expect(matches("trig")).toEqual(["5"]);});
 it("recognises a single transposed letter",()=>{expect(matches("similairty")).toContain("1");});
});
