import {describe,it,expect} from "vitest";
import {parseNaturalSearch,removeSearchFilter,replaceSearchKeyword} from "./naturalSearch";
describe("natural language question filters",()=>{
 it.each([
 ["Foundation non-calculator fractions","fractions",{tier:"Foundation",calc:"Non-calculator"}],
 ["Most frequent non-calculator","",{frequency:"most-frequent",calc:"Non-calculator"}],
 ["most frequently non calc questions","",{frequency:"most-frequent",calc:"Non-calculator"}],
 ["Most frequently tested calculator","",{frequency:"most-frequent",calc:"Calculator"}],
 ["Higher grade 9 problem solving","",{tier:"Higher",grade:"9",ao:"AO3"}],
 ["Most frequent calculator skills","",{frequency:"most-frequent",calc:"Calculator"}],
 ["Higher most frequent algebra","algebra",{frequency:"most-frequent",tier:"Higher"}],
 ["Most common Foundation","",{frequency:"most-frequent",tier:"Foundation"}],
 ["Reasoning percentages","percentages",{ao:"AO2"}],
 ["Grade 5 ratio","ratio",{grade:"5"}],
 ["Higher trigonometry","trigonometry",{tier:"Higher"}],
 ["Problem solving percentages","percentages",{ao:"AO3"}],
 ["4 mark probability","probability",{marks:"4"}],
 ["June 2024 algebra","algebra",{series:"June 2024"}],
 ["Foundation calculator angles","angles",{tier:"Foundation",calc:"Calculator"}],
 ["paper 1 non calc grade 4 HCF","HCF",{paper:"1",calc:"Non-calculator",grade:"4"}],
 ["November 2023 AO2 3-mark bounds","bounds",{series:"November 2023",ao:"AO2",marks:"3"}],
 ["higher powers","higher powers",{}],
 ["calculator skills","calculator skills",{}],
 ["Evaluate a calculator expression","Evaluate a calculator expression",{}],
 ["box and whisk","box and whisk",{}],
 ["SOH CAH TOA","SOH CAH TOA",{}],
 ["prime factorisation","prime factorisation",{}],
 ["grade 10 ratio","grade 10 ratio",{}]
 ])("parses %s without losing keywords",(query,keyword,values)=>{
 const parsed=parseNaturalSearch(query as string);expect(parsed.keyword).toBe(keyword);expect(parsed.values).toEqual(values);
 });
 it("replaces existing frequency modifiers without conflicts",()=>expect(replaceSearchKeyword("Foundation most frequent calculator","Most frequent non-calculator")).toBe("Foundation Most frequent non-calculator"));
 it("removes generic question words in frequency searches",()=>expect(parseNaturalSearch("Most frequent questions").keyword).toBe(""));
 it("removes one modifier without dropping the rest",()=>expect(removeSearchFilter("Foundation non-calculator fractions","calc")).toBe("Foundation fractions"));
 it("preserves modifiers when selecting autocomplete",()=>expect(replaceSearchKeyword("Foundation non-calculator frac","Add fractions")).toBe("Foundation non-calculator Add fractions"));
 it("reports contradictory filters instead of silently overriding",()=>expect(parseNaturalSearch("Foundation Higher fractions").conflicts).toEqual(["tier"]));
 it("removes repeated identical modifiers",()=>expect(removeSearchFilter("grade 5 ratio grade 5","grade")).toBe("ratio"));
});

 describe("crossover commands",()=>{
 it("combines crossover, frequency, tier and calculator modifiers",()=>{
 const result=parseNaturalSearch("Foundation most frequent crossover non-calculator skills");
 expect(result.keyword).toBe("");
 expect(result.values).toMatchObject({tier:"Foundation",frequency:"most-frequent",crossover:"shared",calc:"Non-calculator"});
 });
 it("preserves a specific skill keyword",()=>{
 expect(parseNaturalSearch("Higher crossover fractions").keyword).toBe("fractions");
 });
 });
