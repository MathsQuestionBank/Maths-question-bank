// Original MathsQuestionBank questions. Topic headings follow the department Year 7
// sequence; questions are independently authored, not reproduced from White Rose.
export type KS3Level = "Accessible" | "Developing" | "Challenge";
export type KS3Question = {
  id: string; year: 7; unit: string; topic: string; step: string;
  difficulty: KS3Level; marks: number; prompt: string;
  solution: string; scaffold: string; rights: "original";
};
type Seed = [step: string, prompt: string, solution: string, scaffold: string];
const levels: KS3Level[] = ["Accessible", "Developing", "Challenge"];
function unit(code: string, topic: string, items: [Seed, Seed, Seed]): KS3Question[] {
  return items.map(([step,prompt,solution,scaffold], i) => ({
    id:`ks3-original-${code.replace(".","-")}-${i+1}`,
    year:7, unit:code, topic, step, difficulty:levels[i],
    marks:i===0?2:i===1?3:4, prompt, solution, scaffold, rights:"original"
  }));
}
export const year7OriginalQuestions: KS3Question[] = [
...unit("7.1","Sequences",[
 ["Continue sequences","A number sequence starts 6, 10, 14, 18. Find the next two numbers and explain the pattern.","Add 4 each time. The next terms are 22 and 26.","Circle the difference between each pair of neighbouring terms."],
 ["Predict a distant term","A sequence starts 5, 12, 19, 26, ... . What is its 12th term? Explain without writing out every term.","There are 11 jumps of 7 from the 1st to the 12th term. 5 + 11 × 7 = 82.","How many jumps are there from term 1 to term 12?"],
 ["Test whether a number is a term","A sequence starts 8 and increases by 6 each time. Is 101 in the sequence? Prove your answer.","101 − 8 = 93, which is not a multiple of 6. Therefore 101 is not in the sequence.","Every term is 8 plus a whole number of sixes."]]),
...unit("7.2","Algebraic notation",[
 ["Write a simple expression","A bag contains n marbles. You put 5 more marbles in the bag. Write an expression for the new total.","n + 5.","Start with the amount n and add the extra 5."],
 ["Form and use an expression","Three notebooks cost £p each. A pen costs £2. Write the total cost, then calculate it when p = 4.","Total = 3p + 2; when p = 4, total = £14.","Three copies of p means 3 × p."],
 ["Reverse a function machine","A function machine doubles its input then adds 7. The output is 39. What was the input? Explain how you checked.","39 − 7 = 32, then 32 ÷ 2 = 16. Check: 2 × 16 + 7 = 39.","Undo the last operation first."]]),
...unit("7.3","Equality and equivalence",[
 ["Use equality","Fill the gap: 8 + 7 = □ + 6. Explain why your number makes the equation true.","The left side is 15, so the missing number is 9 because 9 + 6 = 15.","Both sides of an equals sign must have the same value."],
 ["Check equivalent expressions","A pupil claims 4(x + 3) and 4x + 3 are equivalent. Test x = 2 and explain.","At x = 2, 4(x + 3) = 20 but 4x + 3 = 11, so they are not equivalent.","Substitute the same value of x into both expressions."],
 ["Spot an expansion error","A pupil writes 3(2a − 5) = 6a − 5. Find the error and give the correct expansion.","Both terms in the bracket must be multiplied by 3. Correct: 6a − 15.","Draw arrows from the 3 to each term in the bracket."]]),
...unit("7.4","Place value and ordering",[
 ["Order decimals","Put 4.09, 4.9, 4.19 and 4.109 in ascending order.","4.09, 4.109, 4.19, 4.9.","Write the numbers to three decimal places: 4.090, 4.900, 4.190, 4.109."],
 ["Reason about rounding","A measurement rounds to 6.3 cm to one decimal place. Give two different possible measurements to two decimal places.","For example 6.27 cm and 6.34 cm. Both round to 6.3 cm.","Which numbers lie between 6.25 cm and 6.35 cm?"],
 ["Find a number satisfying conditions","Find a number with two decimal places between 2.45 and 2.5 that rounds to 2.5 to one decimal place. Explain why it works.","For example 2.47: it lies between 2.45 and 2.50 and rounds to 2.5. 2.46, 2.48 or 2.49 also work.","Write 2.5 as 2.50 and compare the hundredths."]]),
...unit("7.5","FDP equivalence",[
 ["Convert a fraction","A jar is 3/4 full. Write this as a decimal and as a percentage.","3 ÷ 4 = 0.75 = 75%.","Think of 3/4 as 75/100."],
 ["Compare representations","Which is greatest: 0.62, 3/5 or 59%? Explain.","0.62 = 62%, 3/5 = 60%, 59% = 59%. Greatest is 0.62.","Convert each value into a percentage."],
 ["Analyse a mistaken comparison","A pupil says 2/5 is greater than 45% because 2 is greater than 1. Explain the mistake and decide which is greater.","2/5 = 40%, so 45% is greater. Comparing numerators or whole-number digits alone does not compare a fraction with a percentage.","Change 2/5 into a percentage first."]]),
...unit("7.6","Addition and subtraction problems",[
 ["Solve a money problem","A book costs £8.75 and a pencil case costs £4.60. What is the total cost?","£8.75 + £4.60 = £13.35.","Line up the decimal points."],
 ["Use subtraction in context","A coach travels 128.5 km in the morning and 96.75 km in the afternoon. How much further does it travel in the morning?","128.50 − 96.75 = 31.75 km.","Write both distances with two decimal places."],
 ["Find the original amount","After spending £18.65 and then receiving a £7.40 refund, Amir has £32.15. How much money did he have before shopping?","Starting amount − 18.65 + 7.40 = 32.15; starting amount = 32.15 + 18.65 − 7.40 = £43.40.","Undo the refund, then undo the spending."]]),
...unit("7.7","Multiplication and division problems",[
 ["Multiply in context","A pack contains 6 stickers. How many stickers are in 14 packs?","6 × 14 = 84 stickers.","Split 14 into 10 and 4."],
 ["Share with a remainder","A school has 158 students going on a trip. Each minibus holds 12 students. How many minibuses are needed?","158 ÷ 12 = 13 remainder 2, so 14 minibuses are needed.","Think about what happens to the 2 students left over."],
 ["Compare two offers","A café sells 4 muffins for £6.80 or 7 muffins for £11.55. Which offer costs less per muffin, and by how much?","£6.80 ÷ 4 = £1.70; £11.55 ÷ 7 = £1.65. The 7-muffin offer is cheaper by 5p per muffin.","Find the price of one muffin in each offer."]]),
...unit("7.8","Fractions and percentages of amounts",[
 ["Find a fraction of an amount","There are 28 students in a class. One quarter travel to school by bus. How many travel by bus?","28 ÷ 4 = 7 students.","One quarter means divide by 4."],
 ["Find a percentage","A coat costs £60. It is reduced by 15%. How much is the discount and what is the sale price?","10% is £6 and 5% is £3. Discount = £9; sale price = £51.","Find 10% and half of that for 5%."],
 ["Reverse a percentage change","A game costs £36 after a 20% discount. What was its price before the discount?","£36 is 80% of the original price. 10% = £4.50, so 100% = £45.","After 20% off, what percentage of the original remains?"]]),
...unit("7.9","Directed numbers",[
 ["Calculate with negative numbers","The temperature is −3°C in the morning. It rises by 8°C. What is the new temperature?","−3 + 8 = 5°C.","Count up 8 places on a number line."],
 ["Find a temperature difference","One city is at −7°C and another is at 4°C. How many degrees warmer is the second city?","4 − (−7) = 11°C.","Count from −7 up to 0, then up to 4."],
 ["Reason about a negative balance","A bank balance is −£18. Three equal deposits bring the balance to £9. How much is each deposit?","Total increase = £27. Each deposit is £27 ÷ 3 = £9.","Find the total change from −18 to 9 first."]]),
...unit("7.10","Addition and subtraction of fractions",[
 ["Add fractions with the same denominator","A ribbon is 3/8 m long. Another is 2/8 m long. What is their total length?","3/8 + 2/8 = 5/8 m.","Keep the denominator 8 and add the numerators."],
 ["Subtract unlike fractions","A jug contains 5/6 litre of juice. You pour out 1/4 litre. How much is left?","5/6 − 1/4 = 10/12 − 3/12 = 7/12 litre.","Find a common denominator of 12."],
 ["Find a missing fractional amount","A tank contains 1 1/2 litres of water. After some water is used, 5/8 litre remains. How much was used?","1 1/2 − 5/8 = 12/8 − 5/8 = 7/8 litre.","Write 1 1/2 in eighths before subtracting."]]),
...unit("7.11","Constructing and measuring",[
 ["Read a ruler","A line starts at the 2 cm mark on a ruler and ends at the 9.5 cm mark. How long is the line?","9.5 − 2 = 7.5 cm.","The line does not start at zero: subtract its starting position."],
 ["Use triangle angle facts","Two angles of a triangle are 48° and 67°. Calculate the third angle.","180° − 48° − 67° = 65°.","Angles in a triangle add to 180°."],
 ["Reason about a scale drawing","A map uses 1 cm to represent 4 km. Two places are 6.5 cm apart on the map. How far apart are they in real life? Explain.","6.5 × 4 = 26 km.","Multiply the map measurement by the kilometres represented by 1 cm."]]),
...unit("7.12","Geometric reasoning",[
 ["Angles on a straight line","Two adjacent angles on a straight line are 73° and x°. Find x.","x = 180° − 73° = 107°.","Angles on a straight line total 180°."],
 ["Angles around a point","Three angles around a point are 125°, 98° and x°. Find x.","x = 360° − 125° − 98° = 137°.","Angles around a point total 360°."],
 ["Compare two angle arguments","Two equal angles and an angle of 96° make a straight line. A pupil says each equal angle is 84°. Explain the mistake and find the correct angle.","180° − 96° = 84° for both angles together; each equal angle is 84° ÷ 2 = 42°.","Subtract 96° first, then share the remaining angle between two equal parts."]]),
...unit("7.13","Number sense",[
 ["Estimate with rounding","Estimate 49 × 21 by rounding each number to the nearest ten.","50 × 20 = 1000.","Round first; an estimate does not have to equal the exact answer."],
 ["Check reasonableness","A pupil calculates 3.8 × 19 = 722. Explain why the answer cannot be correct, and calculate the correct answer.","Approximately 4 × 20 = 80, not 722. Exact: 3.8 × 19 = 72.2.","Estimate before using a written calculation."],
 ["Choose a strategy","Without a calculator, work out 198 × 25 and explain an efficient method.","(200 − 2) × 25 = 5000 − 50 = 4950. Another method is 198 × 100 ÷ 4.","Look for a nearby easier number, such as 200."]]),
...unit("7.14","Sets and probability",[
 ["Use a simple probability","A bag holds 3 red counters and 5 blue counters. What is the probability of picking a red counter?","3/8.","Count all the counters, then the red counters."],
 ["Use a two-set Venn problem","In a class of 30, 18 play football, 14 play basketball and 6 play both. How many play neither sport?","At least one = 18 + 14 − 6 = 26; neither = 30 − 26 = 4.","Students who play both have been counted twice."],
 ["Reason about overlapping sets","In a group of 24, 15 enjoy puzzles and 13 enjoy chess. Everyone enjoys at least one. How many enjoy both? Explain.","Both = 15 + 13 − 24 = 4.","Add the two group sizes; any count above 24 represents people counted twice."]]),
...unit("7.15","Prime numbers and proof",[
 ["Classify a number","Is 29 prime or composite? Explain your answer.","29 is prime: its only positive factors are 1 and 29.","Check possible prime divisors 2, 3 and 5."],
 ["Use prime factors","Express 84 as a product of prime factors.","84 = 2 × 2 × 3 × 7 = 2² × 3 × 7.","Build a factor tree until every end number is prime."],
 ["Prove or disprove a claim","A pupil says, ‘The sum of two prime numbers is always even.’ Is this true? Give a counterexample or a proof.","False: 2 and 3 are both prime, but 2 + 3 = 5, which is odd. The special prime number 2 gives a counterexample.","Try the smallest prime numbers before deciding."]])
];
export const year7Units = Array.from(new Map(year7OriginalQuestions.map(q=>[q.unit,q.topic])).entries())
  .map(([code,topic])=>({code,topic}));
