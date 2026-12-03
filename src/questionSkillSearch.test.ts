import {describe,it,expect} from "vitest";
import type {BankQuestion} from "./questionData";
import {buildQuestionSkillIndex,matchesQuestionKeywords,questionKeywordScore,suggestQuestionSkills} from "./questionSkillSearch";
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

describe("prime factor search family",()=>{
 const all=[q("11",{skill:"Express a number as a product of prime factors"}),q("12",{skill:"Find an LCM from prime factorisations"}),q("13",{skill:"Complete a prime factor tree"}),q("14",{skill:"Find the HCF using prime factorization"}),q("15",{skill:"Factorise a quadratic expression"}),q("16",{skill:"Identify prime numbers"}),q("17",{skill:"Find the lowest common multiple by listing multiples"})];
 const index=buildQuestionSkillIndex(all);
 const matches=(term:string)=>all.filter(item=>matchesQuestionKeywords(item,term,index)).map(item=>item.id);
 it.each(["prime factorisation","prime factorization","product of prime factors","prime factor trees","factor tree","prime factors"])("expands %s without unrelated results",term=>expect(matches(term)).toEqual(["11","12","13","14"]));
 it("ranks direct questions above HCF and LCM applications",()=>expect(questionKeywordScore(all[0],"prime factorisation",index)).toBeGreaterThan(questionKeywordScore(all[1],"prime factorisation",index)));
 it("retains specific HCF and LCM qualifiers",()=>{expect(matches("LCM from prime factors")).toEqual(["12"]);expect(matches("HCF using prime factorisation")).toEqual(["14"]);});
});

describe("GCSE teacher vocabulary",()=>{
 const all=[
 q("101",{skill:"Round to two significant figures"}),
 q("102",{skill:"Calculate an original price from a percentage decrease"}),
 q("103",{skill:"Compare unit prices for best value"}),
 q("104",{skill:"Apply index laws to algebraic terms"}),
 q("105",{skill:"Rationalise a surd denominator"}),
 q("106",{skill:"Evaluate a number machine"}),
 q("107",{skill:"Draw a box plot from summary statistics"}),
 q("108",{skill:"Estimate an interquartile range"}),
 q("109",{skill:"Draw a histogram with unequal class intervals"}),
 q("110",{skill:"Calculate a lower bound for a quotient"}),
 q("111",{skill:"Draw a frequency polygon from grouped data"}),
 q("112",{skill:"Complete an error interval after rounding"}),
 q("113",{skill:"Find an angle using right-triangle trigonometry"}),
 q("114",{skill:"Describe correlation on a scatter graph"}),
 q("115",{skill:"Draw an ordered stem-and-leaf diagram"}),
 q("116",{skill:"Use the product rule for counting"}),
 q("117",{skill:"Complete an independent-events probability tree"}),
 q("118",{skill:"Complete a frequency tree"}),
 q("119",{skill:"Solve simultaneous linear and quadratic equations"}),
 q("120",{skill:"Solve simultaneous linear equations"}),
 q("121",{skill:"Sketch the sine graph"}),
 q("122",{skill:"Sketch a tangent graph and its asymptotes"})
 ];
 const index=buildQuestionSkillIndex(all);
 const matches=(term:string)=>all.filter(item=>matchesQuestionKeywords(item,term,index)).map(item=>item.id);
 it.each([
 ["sig figs","101"],["reverse percentages","102"],["best buys","103"],["laws of indices","104"],
 ["rationalising the denominator","105"],["function machine","106"],["box and whisker plot","107"],
 ["IQR","108"],["frequency density","109"],["limits of accuracy","110"],
 ["SOHCAHTOA","113"],["scatter plot","114"],["stem and leaf plot","115"],["counting principle","116"]
 ])("finds stored GCSE wording for %s",(term,id)=>expect(matches(term)).toContain(id));
 it("does not confuse histograms with frequency polygons",()=>expect(matches("frequency density")).not.toContain("111"));
 it("does not confuse probability trees with frequency trees",()=>{expect(matches("probability tree diagrams")).not.toContain("118");expect(matches("frequency tree diagrams")).not.toContain("117");});
 it("broad bounds searches include error intervals",()=>expect(matches("bounds")).toEqual(expect.arrayContaining(["110","112"])));
 it("preserves explicit sine and tangent graph queries",()=>{expect(matches("sine graph")).not.toContain("122");expect(matches("tangent graph")).not.toContain("121");});
});

describe("teacher autocomplete",()=>{
 const labels=["Express a number as a product of prime factors","Find an LCM from prime factorisations","Complete a prime factor tree","Factorise a quadratic expression","Calculate an original price from a percentage decrease","Draw a histogram with unequal class intervals","Draw a frequency polygon from grouped data","Sketch the sine graph","Sketch a tangent graph and its asymptotes"];
 const index=buildQuestionSkillIndex(labels.map((skill,i)=>q(String(201+i),{skill})));
 it("suggests existing prime factor skills in relevance order",()=>{
  const result=suggestQuestionSkills("prime factorisation",index);
  expect(result).toEqual(expect.arrayContaining(labels.slice(0,3)));
  expect(result.indexOf(labels[0])).toBeLessThan(result.indexOf(labels[1]));
  expect(result).not.toContain(labels[3]);
 });
 it("supports partial aliases and nonliteral vocabulary",()=>{
  expect(suggestQuestionSkills("reverse perc",index)).toContain(labels[4]);
  expect(suggestQuestionSkills("frequency density",index)).toContain(labels[5]);
  expect(suggestQuestionSkills("frequency density",index)).not.toContain(labels[6]);
 });
 it("retains specific skill intent and limits the menu",()=>{
  expect(suggestQuestionSkills("sine graph",index)).toContain(labels[7]);
  expect(suggestQuestionSkills("sine graph",index)).not.toContain(labels[8]);
  expect(suggestQuestionSkills("prime factorisation",index,1)).toHaveLength(1);
  expect(suggestQuestionSkills("",index)).toEqual([]);
 });
});

describe("live partial mathematical searches",()=>{
 const labels=["Use the trigonometric ratios to solve 2-D and 3-D problems","Find an angle using right-triangle trigonometry","Use the cosine rule","Sketch the sine graph","Draw a box plot from summary statistics","Calculate an original price from a percentage decrease","Express a number as a product of prime factors","Find an LCM from prime factorisations","Factorise a quadratic expression"];
 const all=labels.map((skill,i)=>q(String(301+i),{skill}));
 const index=buildQuestionSkillIndex(all);
 const matches=(term:string)=>all.filter(item=>matchesQuestionKeywords(item,term,index)).map(item=>item.skill);
 it.each(["SOH","CAH","TOA","soh cah","cah toa","soh cah toa","sohcahtoa","SOH-CAH-TOA","sohcah"])("recognises mnemonic %s in results and suggestions",term=>{
  expect(matches(term)).toEqual(labels.slice(0,2));
  expect(suggestQuestionSkills(term,index)).toEqual(expect.arrayContaining(labels.slice(0,2)));
  expect(suggestQuestionSkills(term,index)).not.toContain(labels[2]);
  expect(suggestQuestionSkills(term,index)).not.toContain(labels[3]);
 });
 it.each([["box and whisk",4],["reverse perc",5],["prime factoris",6]])("shows results and autocomplete before completing %s",(term,i)=>{
  expect(matches(term as string)).toContain(labels[i as number]);
  expect(suggestQuestionSkills(term as string,index)).toContain(i===4?"Drawing a box plot from summary statistics":labels[i as number]);
 });
 it("retains prime factor application ranking and exclusions during partial input",()=>{
  expect(matches("prime factoris")).toEqual(labels.slice(6,8));
  expect(questionKeywordScore(all[6],"prime factoris",index)).toBeGreaterThan(questionKeywordScore(all[7],"prime factoris",index));
  expect(matches("LCM from prime factoris")).toEqual([labels[7]]);
 });
 it("does not expand specific complete sine graph queries to cosine rule",()=>expect(matches("sine graph")).toEqual([labels[3]]));
});

 describe("triangle search preserves unresolved records",()=>{
 const all=[q("901",{skill:"Pythagoras"}),q("902",{skill:"Trigonometry"}),q("903",{skill:"Pythagoras and trigonometry"}),q("904",{skill:"Circle theorems"})];
 const index=buildQuestionSkillIndex(all);
 it("includes unresolved records but ranks verified labels first",()=>{
 expect(all.filter(x=>matchesQuestionKeywords(x,"Pythagoras",index)).map(x=>x.id)).toEqual(["901","903"]);
 expect(all.filter(x=>matchesQuestionKeywords(x,"trig",index)).map(x=>x.id)).toEqual(["902","903"]);
 expect(questionKeywordScore(all[0],"Pythagoras",index)).toBeGreaterThan(questionKeywordScore(all[2],"Pythagoras",index));
 });
 });
