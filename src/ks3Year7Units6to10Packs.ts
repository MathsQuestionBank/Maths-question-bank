import type { KS3Level, KS3Question } from "./ks3OriginalYear7Questions";
import { year7MiniStepQuestions } from "./ks3Year7DepartmentMiniSteps";

/** Original KS3 follow-on practice aligned to the department's 7.6–7.10
 * Year 7 mini-step order. The existing phase starter supplies the third level.
 * All tasks are independently written; no third-party questions copied.
 */
type Task=[KS3Level,string,string,string,string];
type Phase=[string,number,Task,Task];
// [level, skill, question, teacher answer, optional student scaffold]
const packs:Phase[]=[
["7.6",1,
 ["Developing","Compare subtraction orders","Work out 41 − 16 and 16 − 41. Are the answers equal? Explain what this tells you about changing the order of subtraction.","41 − 16 = 25 and 16 − 41 = −25. The answers are not equal. Subtraction is not commutative.","Calculate each subtraction in the order written."],
 ["Challenge","Reason about order of operations","Without working out every value of a and b, explain why a + b = b + a for any numbers a and b, but a − b = b − a is only true when a = b.","Addition is commutative. If a − b = b − a then 2a = 2b, so a = b. For equal numbers both subtractions give 0.","Try a numerical counterexample for subtraction, then consider what happens when a and b are equal."]],
["7.6",2,
 ["Accessible","Add by rounding","Calculate 199 + 36 mentally. Explain how adjusting 199 to 200 helps.","200 + 36 − 1 = 235.","Add 1 to 199 first, then compensate by subtracting 1."],
 ["Challenge","Compare compensation methods","Calculate 1002 − 487 mentally in two different ways. Explain why both methods agree.","Method 1: 1002 − 500 + 13 = 515. Method 2: 1000 − 487 + 2 = 513 + 2 = 515.","Try rounding 487 up to 500, or 1002 down to 1000. Correct the change."]],
["7.6",3,
 ["Developing","Subtract decimals in columns","Calculate 63.20 − 18.47 using a column method. Explain why you may need to exchange across the decimal point.","63.20 − 18.47 = 44.73. Align decimal points, exchange as needed, and subtract each column.","Write 63.20 to show both decimal places and align the decimal points."],
 ["Challenge","Find a missing column digit","A calculation is 5□.8 + 17.6 = 74.4. Find the missing digit and explain your method.","74.4 − 17.6 = 56.8. The missing digit is 6.","Subtract 17.6 from the total to find the starting number."]],
["7.6",4,
 ["Accessible","Find change from a purchase","A cinema ticket costs £8.75. You pay with a £20 note. How much change should you receive?","£20.00 − £8.75 = £11.25 change.","Subtract £8.75 from £20.00. Keep the decimal points aligned."],
 ["Challenge","Compare two shopping deals","A shop sells exercise books for £2.45 each. You have £15 and need four books. A second shop sells the same books for £2.30 each but charges £1.80 delivery for the order. Which shop is cheaper for four books, and by how much?","First shop: 4 × £2.45 = £9.80. Second shop: 4 × £2.30 + £1.80 = £11.00. First shop is cheaper by £1.20.","Calculate the total cost, including delivery, for each shop before comparing."]],
["7.6",5,
 ["Accessible","Read a collection table","A class collects £54 on Monday, £39 on Tuesday and £62 on Wednesday. How much was collected on Monday and Tuesday altogether?","£54 + £39 = £93.","Find the Monday and Tuesday entries, then add them."],
 ["Developing","Interpret changes over three days","A charity receives £146 on Monday, £173 on Tuesday and £128 on Wednesday. Work out the difference between the highest and lowest daily totals and the overall amount collected.","Highest £173, lowest £128, difference £45. Total £146 + £173 + £128 = £447.","Identify the largest and smallest values before subtracting. Then add all three amounts."]],
["7.6",6,
 ["Accessible","Write matching powers of ten","Write 4.6 × 10³ and 2.8 × 10² as ordinary whole numbers. Add them and give the ordinary-number total.","4.6 × 10³ = 4600; 2.8 × 10² = 280; sum = 4880.","10³ is 1000, and 10² is 100. Multiply each coefficient first."],
 ["Developing","Subtract in standard form","Calculate (6.4 × 10⁴) − (2.5 × 10³). Give the answer in standard form.","64,000 − 2,500 = 61,500 = 6.15 × 10⁴.","Convert both numbers to ordinary values, subtract, then write a number between 1 and 10 times a power of ten."]],
["7.7",1,
 ["Developing","Compare factors and multiples","List the common factors of 18 and 30, and find their highest common factor.","Factors of 18: 1, 2, 3, 6, 9, 18. Factors of 30: 1, 2, 3, 5, 6, 10, 15, 30. Common factors: 1, 2, 3, 6; HCF = 6.","List factor pairs for both numbers and identify the shared factors."],
 ["Challenge","Find numbers from factor clues","A whole number is between 20 and 40. It is a multiple of both 4 and 6 but is not a multiple of 9. Find the number and explain why it is the only possible answer.","The common multiples of 4 and 6 between 20 and 40 are 24 and 36. Since 36 is a multiple of 9, the only answer is 24.","List multiples of 12 in the interval and check the extra condition."]],
["7.7",2,
 ["Accessible","Partition a multiplication","Calculate 23 × 6 by splitting 23 into 20 and 3. Show both partial products.","20 × 6 = 120; 3 × 6 = 18; total = 138.","Multiply each part by 6, then add."],
 ["Challenge","Reverse a division to check","A pupil calculates 972 ÷ 18 and says the answer is 45. Explain how multiplication can check the answer, and find the correct quotient.","18 × 45 = 810, not 972. Since 18 × 54 = 972, the quotient is 54.","Multiply the claimed quotient by the divisor. Does it reproduce 972?"]],
["7.7",3,
 ["Accessible","Pack items into boxes","Each box holds 8 pencils. A school has 50 pencils. How many boxes are needed to pack every pencil?","50 ÷ 8 = 6 remainder 2. Six boxes are full, but two pencils still need a box, so 7 boxes are needed.","Ask whether any pencils remain after filling the first boxes."],
 ["Developing","Interpret a remainder in context","A minibus holds 16 passengers. There are 114 students travelling. How many minibuses must be booked, and how many empty seats will there be altogether?","114 ÷ 16 = 7 remainder 2, so 8 minibuses. Total seats 8 × 16 = 128, leaving 128 − 114 = 14 empty seats.","A remainder means another vehicle is needed. Then compare seats with students."]],
["7.8",1,
 ["Developing","Use a fifth of a group","A library has 45 books on a display. Two fifths are science books. How many science books are there?","45 ÷ 5 = 9, and 9 × 2 = 18 science books.","First find one fifth of 45, then two fifths."],
 ["Challenge","Find the original amount","Three eighths of a collection are 27 cards. How many cards are in the full collection? Explain.","One eighth is 27 ÷ 3 = 9. The whole is 9 × 8 = 72 cards.","Work backwards: three parts are 27, so find one equal part first."]],
["7.8",2,
 ["Accessible","Find 10% and 5%","Calculate 15% of £80 by finding 10% and 5%.","10% of £80 = £8. 5% = £4. Therefore 15% = £12.","Divide £80 by 10; halve the result to find 5%."],
 ["Challenge","Compare percentage discounts","A jacket costs £64. Shop A takes 25% off. Shop B takes £18 off the same original price. Which shop gives the greater saving, and by how much?","25% of £64 is £16. Shop B saves £18, so B gives £2 more saving.","Find one quarter of £64, then compare with £18."]],
["7.8",3,
 ["Accessible","Find more than 100 percent","A club raises 110% of its £50 target. How much money is raised?","100% = £50 and 10% = £5, so 110% = £55.","110% is the whole amount plus another 10%."],
 ["Developing","Recover a starting amount","A prize fund is increased to 125% of its original value and is now £150. Find the original fund.","125% = 5/4 of the original. Original = £150 ÷ 5 × 4 = £120.","Divide by 5 to find 25%, then multiply by 4 to find 100%."]],
["7.9",1,
 ["Developing","Compare negative temperatures","At 8 am the temperature is −4°C. At noon it is 3°C. How many degrees warmer is it at noon?","3 − (−4) = 7, so it is 7°C warmer.","Count from −4 up to 0 and then from 0 to 3."],
 ["Challenge","Reason about signed positions","A lift begins on floor −3, goes up 7 floors, then down 5 floors. Which floor does it reach? How far below floor 4 is it?","−3 + 7 − 5 = −1, so the lift reaches floor −1. Floor 4 is 5 floors above −1.","Keep track of the signed floor after each movement."]],
["7.9",2,
 ["Accessible","Subtract past zero","Work out 5 − 9. Explain how a number line helps.","5 − 9 = −4. Move 9 steps left from 5, crossing zero.","Start at 5 and count nine positions left."],
 ["Challenge","Evaluate two signed expressions","Calculate −3 × 4 + 17 and (−3) × (4 + 17). Are they equal? Explain.","−3 × 4 + 17 = −12 + 17 = 5. (−3) × 21 = −63. They are not equal because the brackets change the operation.","Evaluate brackets first and multiplication before addition."]],
["7.9",3,
 ["Accessible","Solve a signed one-step equation","Solve x + 6 = −2. Check the solution by substitution.","x = −8. Check −8 + 6 = −2.","Subtract 6 from both sides."],
 ["Developing","Solve an equation with negatives","Solve 3y − 5 = −17. Explain each inverse step and check your answer.","Add 5: 3y = −12. Divide by 3: y = −4. Check 3(−4) − 5 = −17.","Undo subtracting 5, then undo multiplying by 3."]],
["7.10",1,
 ["Developing","Convert an improper fraction","Write 23/6 as a mixed number and explain the remainder.","23 ÷ 6 = 3 remainder 5, so 23/6 = 3 5/6.","How many whole groups of 6 are in 23?"],
 ["Challenge","Compare mixed and improper fractions","Which is greater, 2 5/8 or 21/8? Explain without using a calculator.","2 5/8 = 16/8 + 5/8 = 21/8. They are equal.","Rewrite the two whole units as eighths."]],
["7.10",2,
 ["Accessible","Add fractions with one denominator","Calculate 1/3 + 1/6. Write the answer in its simplest form.","1/3 = 2/6. Then 2/6 + 1/6 = 3/6 = 1/2.","Write one third in sixths first."],
 ["Challenge","Spot an incorrect fraction sum","A pupil says 2/3 + 3/4 = 5/7. Explain their error and give the correct answer as a mixed number.","The denominators cannot simply be added. 2/3 = 8/12 and 3/4 = 9/12, so the sum is 17/12 = 1 5/12.","Use a common denominator of 12 before adding numerators."]],
["7.10",3,
 ["Accessible","Combine fraction terms in algebra","Simplify a/5 + 2a/5. Show which numerators can be combined.","a/5 + 2a/5 = 3a/5.","The denominators are both 5, so add the numerators."],
 ["Developing","Use a common denominator in algebra","Simplify 3x/4 − x/8 and give your answer as one fraction.","3x/4 = 6x/8, so 6x/8 − x/8 = 5x/8.","Convert quarters to eighths before subtracting."]]
];
const marks:Record<KS3Level,number>={Accessible:2,Developing:3,Challenge:4};
export const year7Units6to10Packs:KS3Question[]=packs.flatMap(([unit,phase,...tasks])=>
 tasks.map(([difficulty,step,prompt,solution,scaffold])=>({
  id:`ks3-step-pack-${unit.replace(".","-")}-${phase}-${difficulty.toLowerCase()}`,
  year:7 as const,unit,topic:"",step,difficulty,marks:marks[difficulty],
  prompt,solution,scaffold,rights:"original" as const
 }))
);
export const year7Units6to10Phases=packs.map(([unit,phase])=>`${unit}-p${phase}`);
export function units6to10PhaseId(id:string):string|null{
 const m=/^ks3-step-pack-7-(\d+)-(\d+)-(accessible|developing|challenge)$/.exec(id);
 return m&&Number(m[1])>=6&&Number(m[1])<=10?`7.${m[1]}-p${m[2]}`:null;
}
for(const phase of year7Units6to10Phases){
 const starter=year7MiniStepQuestions.find(q=>q.id===`ks3-phase-${phase.replace(".","-").replace("-p","-")}`);
 const extras=year7Units6to10Packs.filter(q=>units6to10PhaseId(q.id)===phase);
 if(!starter||extras.length!==2||new Set([starter.difficulty,...extras.map(q=>q.difficulty)]).size!==3)
  throw new Error(`Incomplete differentiated practice for ${phase}`);
}
