import type { KS3Level, KS3Question } from "./ks3OriginalYear7Questions";
import { year7MiniStepQuestions } from "./ks3Year7DepartmentMiniSteps";

/** Original differentiated follow-on tasks for the school's exact Year 7
 * phases 7.3–7.5. Each task includes a checked solution and optional hint.
 * Question text and solutions are original; WRM source artwork is not copied.
 */
type Task=[KS3Level,string,string,string,string];
type Phase=[string,number,Task,Task];
// [difficulty, concise step name, prompt, teacher solution, student scaffold]
const packs:Phase[]=[
["7.3",1,
 ["Developing","Find a missing value on each side","A pupil writes 5 + 2 × 6 = 9 + __. Find the missing number and explain why both sides have the same value.","5 + 2 × 6 = 17, so the missing number is 8 and both sides equal 17.","Work out multiplication before addition, then make the right side equal the left."],
 ["Challenge","Check an equality claim","Sam says that 4 + 6 × 2 = (4 + 6) × 2 because the same numbers and operations appear. Is Sam correct? Give both calculations and explain.","No. 4 + 6 × 2 = 4 + 12 = 16, whereas (4 + 6) × 2 = 10 × 2 = 20. Brackets change the order of operations.","Calculate the multiplication first in the expression without brackets."]],
["7.3",2,
 ["Developing","Division fact family","A fact family uses 7, 9 and 63. Write two multiplication equations and two division equations using these numbers.","7 × 9 = 63; 9 × 7 = 63; 63 ÷ 7 = 9; 63 ÷ 9 = 7.","Use 63 as the product in the multiplication facts and the dividend in the division facts."],
 ["Challenge","Spot a fact-family error","Using 6, 8 and 48, Alex writes 48 ÷ 8 = 6, 48 ÷ 6 = 8 and 8 ÷ 6 = 48. Identify the incorrect equation and replace it with a correct multiplication fact.","8 ÷ 6 = 48 is incorrect. One correct replacement is 6 × 8 = 48 (or 8 × 6 = 48).","The product is 48. Which operation combines 6 and 8 to make 48?"]],
["7.3",3,
 ["Accessible","Algebraic addition and subtraction family","Complete the fact family: p + 4 = q, so q − 4 = __ and q − p = __.","q − 4 = p; q − p = 4.","The two parts are p and 4; the whole is q."],
 ["Challenge","Make a general fact family","A rectangle has length a, width b and perimeter P = 2a + 2b. Rearrange this to express a in terms of P and b.","P − 2b = 2a, so a = (P − 2b) ÷ 2 = P/2 − b.","Subtract 2b first, then divide the equation by 2."]],
["7.3",4,
 ["Accessible","Undo two operations","Solve 2x + 5 = 17 using inverse operations. Check your answer.","2x = 12, so x = 6. Check: 2 × 6 + 5 = 17.","Subtract 5 from both sides, then divide by 2."],
 ["Challenge","Equations with a hidden bracket","A machine subtracts 3 from a number and then multiplies by 4. Its output is 44. Write an equation, find the input and check it.","4(x − 3) = 44, so x − 3 = 11 and x = 14. Check: (14 − 3) × 4 = 44.","Undo ×4 first. Then undo subtracting 3."]],
["7.3",5,
 ["Accessible","Collect like terms","Simplify 5a + 2a + 3. Explain whether it is equivalent to 7a + 3.","5a + 2a + 3 = 7a + 3. Yes, the expressions are equivalent for every a.","Add together the terms containing a. Keep the constant 3."],
 ["Developing","Prove two expressions equivalent","Are 3(x + 4) + 2x and 5x + 12 always equivalent? Show a method that works for any value of x.","Yes. 3(x + 4) + 2x = 3x + 12 + 2x = 5x + 12. The expressions are identical for every x.","Expand the bracket and collect the x terms."]],
["7.4",1,
 ["Developing","Interpret Roman numeral rules","In Roman numerals I = 1, V = 5, X = 10 and L = 50. Convert XLIV and XXVI into ordinary numbers. Explain how subtraction works.","XLIV = 40 + 4 = 44; XXVI = 10 + 10 + 5 + 1 = 26. A smaller numeral immediately before a larger one is subtracted.","In XL, X comes before L. In IV, I comes before V."],
 ["Challenge","Compare two number systems","A pupil writes 29 as XXVIIII in Roman numerals. Write the shorter standard form of 29 and explain the substitution.","XXIX = 10 + 10 + (10 − 1) = 29. Replace VIIII with IX for 9, producing XXIX.","IX means one less than 10."]],
["7.4",2,
 ["Accessible","Name decimal place values","In the number 27.405, write the value of the digits 4 and 5.","The 4 is worth 0.4 (four tenths); the 5 is worth 0.005 (five thousandths).","Read the columns after the decimal point: tenths, hundredths, thousandths."],
 ["Challenge","Build a number from place values","Use exactly one 3, 5, 0 and 8 to make the greatest possible number with two digits before and two after the decimal point. Explain your arrangement.","85.30. The tens column is most valuable, so put 8 there, then 5 in the ones, 3 in tenths and 0 in hundredths.","Put the biggest digit in the column with the greatest value."]],
["7.5",1,
 ["Developing","Interpret a fraction diagram","A strip has 12 equal boxes, 9 shaded. Write the shaded amount as a fraction in its simplest form, a decimal and a percentage.","9/12 = 3/4 = 0.75 = 75%.","Simplify 9/12, then change the fraction into hundredths."],
 ["Challenge","Reason with shaded rectangles","Two identical rectangles each have 20 equal squares. Rectangle A has 12 shaded squares and rectangle B has 15. By how many percentage points is the shaded proportion in B greater than in A?","A = 12/20 = 60%; B = 15/20 = 75%. Difference = 15 percentage points.","Each small square represents 5% of its rectangle."]],
["7.5",2,
 ["Accessible","Change tenths into percentages","Convert 3/10 into a decimal and a percentage. Show one step for each conversion.","3/10 = 0.3 = 30%. Three tenths is thirty hundredths.","Multiply the fraction by 10/10 to make hundredths."],
 ["Challenge","Compare unlike FDP forms","Three pupils score 7/8, 0.82 and 85% on the same test. Order the scores from smallest to largest and explain.","0.82 = 82%; 85% = 85%; 7/8 = 0.875 = 87.5%. Order: 0.82, 85%, 7/8.","Convert every score into percentages before comparing."]],
["7.5",3,
 ["Accessible","Read a quarter-circle sector","A class has 24 pupils. A pie chart shows a 90° sector for pupils who cycle to school. How many pupils cycle?","90° is one quarter of 360°, so 24 ÷ 4 = 6 pupils cycle.","Think about how many 90° sectors fit into a full circle."],
 ["Developing","Interpret sectors using angles","In a survey of 72 people, the pie-chart sector for reading measures 120°. How many people chose reading?","120/360 = 1/3 of the full circle, so 72 ÷ 3 = 24 people.","First simplify 120/360 to a fraction of the whole."]]
];
const marks:Record<KS3Level,number>={Accessible:2,Developing:3,Challenge:4};
export const year7EqualityFdpPacks:KS3Question[]=packs.flatMap(([unit,phase,...tasks])=>
 tasks.map(([difficulty,step,prompt,solution,scaffold])=>({
 id:`ks3-step-pack-${unit.replace(".","-")}-${phase}-${difficulty.toLowerCase()}`,
 year:7 as const,unit,topic:"",step,difficulty,marks:marks[difficulty],
 prompt,solution,scaffold,rights:"original" as const
 })));
export const year7EqualityFdpPackPhases=packs.map(([unit,phase])=>`${unit}-p${phase}`);
export function equalityFdpPackPhaseId(id:string):string|null{
 const match=/^ks3-step-pack-(7)-(\d+)-(\d+)-(accessible|developing|challenge)$/.exec(id);
 return match&&Number(match[2])>=3&&Number(match[2])<=5?`${match[1]}.${match[2]}-p${match[3]}`:null;
}
// Content integrity: three distinct levels per phase, including the existing starter.
for(const phase of year7EqualityFdpPackPhases){
 const starter=year7MiniStepQuestions.find(q=>q.id===`ks3-phase-${phase.replace(".","-").replace("-p","-")}`);
 const extras=year7EqualityFdpPacks.filter(q=>equalityFdpPackPhaseId(q.id)===phase);
 if(!starter||extras.length!==2||new Set([starter.difficulty,...extras.map(q=>q.difficulty)]).size!==3)
  throw new Error(`Incomplete Year 7 differentiated pack: ${phase}`);
}
