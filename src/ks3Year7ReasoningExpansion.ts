import type { KS3Question, KS3Level } from "./ks3OriginalYear7Questions";

// Independently authored supplementary reasoning tasks, aligned to the department
// 2026–27 Year 7 unit headings. No text or artwork copied from WRM downloads.
type NewQuestion = [step:string,prompt:string,solution:string,scaffold:string];
type Topic = [code:string,title:string,items:[NewQuestion,NewQuestion,NewQuestion]];
const levels:KS3Level[]=["Accessible","Developing","Challenge"];
const topics:Topic[]=[
["7.1","Sequences",[
["Find the mistake","Ria continues 11, 15, 19, 23 with 26 and 29. Explain her mistake and write the next two terms.","The difference is +4, not +3. The next two terms are 27 and 31.","Subtract neighbouring terms to find the common difference."],
["Two sequences meet","Sequence A starts at 2 and goes up in 5s. Sequence B starts at 12 and goes up in 3s. Which term position is the first where both sequences have the same number?","At term 6: A is 2 + 5×5 = 27; B is 12 + 5×3 = 27. Difference starts at 10 and reduces by 2 for each position.","Make a table with the term position and both sequence values."],
["Always, sometimes or never?","A sequence starts with an odd number and adds 4 each time. Can it ever contain an even term? Explain using odd and even numbers.","Never. Adding an even number (4) to an odd number always gives an odd number, so every term is odd.","Try three consecutive terms and explain the parity rule."]]],
["7.2","Algebraic notation",[
["Function machine","A machine takes a number, multiplies it by 3, then subtracts 2. Write an expression for the output when the input is n.","3n − 2.","Show the stages: n → ×3 → −2."],
["Find the input","A machine adds 4 then multiplies by 5. Its output is 55. Find the input and explain.","55 ÷ 5 = 11; 11 − 4 = 7. The input is 7.","Undo the operations in reverse order."],
["Compare machines","Machine A triples a number then adds 6. Machine B adds 2 to the number then triples it. Are their outputs always the same? Explain algebraically.","Yes. Machine A gives 3n + 6; B gives 3(n + 2) = 3n + 6 for every n.","Write each machine as an expression and expand the bracket."]]],
["7.3","Equality and equivalence",[
["Balance an equation","Which number makes 6 + □ = 2 × 8 true? Explain why the equals sign is balanced.","10, because 6 + 10 = 16 and 2 × 8 = 16.","Work out the right-hand side first."],
["Spot the incorrect equality","A student writes 7 + 5 = 12 + 3 = 15. Explain why this use of equals signs is incorrect.","7 + 5 = 12, but 12 + 3 = 15; 12 is not equal to 15. Write 7 + 5 = 12, then 12 + 3 = 15 on separate lines.","Every expression linked by equals signs must have the same value."],
["Prove equivalence","Is 5(2x − 1) + 3x always equivalent to 13x − 5? Explain without testing just one value.","Yes. 5(2x − 1) + 3x = 10x − 5 + 3x = 13x − 5 for any x.","Expand the bracket and collect like terms."]]],
["7.4","Place value and ordering",[
["Missing digit","Complete 3.□7 so that it lies between 3.47 and 3.67. Give one possible digit.","5 gives 3.57. (The digit 6 also works: 3.67 is the upper bound, so 3.67 itself is not allowed; only 5 works.)","Compare the tenths digits first."],
["Rounding intervals","A mass is 8.6 kg rounded to the nearest 0.1 kg. Write the smallest possible mass to 2 decimal places and the largest possible mass to 2 decimal places.","Smallest 8.55 kg and largest 8.64 kg.","Rounded to one decimal place, values from 8.55 up to but not including 8.65 give 8.6."],
["Order with a restriction","Write three different numbers with exactly 2 decimal places, all strictly between 0.7 and 0.75, in descending order.","For example 0.74, 0.73, 0.72. All have two decimal places and are between 0.70 and 0.75.","Rewrite 0.7 as 0.70 before choosing hundredths."]]],
["7.5","FDP equivalence",[
["Complete an equivalence","Fill the gaps: 1/5 = ___ as a decimal = ___%.","1/5 = 0.2 = 20%.","Multiply the fraction by 20/20 to make hundredths."],
["Find the odd one out","One of these is not equivalent to the others: 0.35, 35%, 7/20, 3/5. Identify it and explain.","3/5 is the odd one out because it equals 0.6 = 60%, while the other three are 0.35 = 35%.","Change all four values into decimals."],
["Reason about density of numbers","A pupil says there is no percentage strictly between 40% and 41%. Give two counterexamples and explain.","For example 40.2% and 40.7%. Percentages can include decimal parts, so many percentages lie between 40% and 41%.","Try writing a percentage to one decimal place."]]],
["7.6","Addition and subtraction problems",[
["Check a receipt","A lunch costs £3.85 and a drink costs £1.45. A pupil pays £10. How much change should they receive?","Total £5.30, so change = £10 − £5.30 = £4.70.","Add the prices before subtracting from £10."],
["Find a missing distance","A three-stage journey is 218 km long. The first stage is 79 km and the last is 64 km. How far is the middle stage?","218 − 79 − 64 = 75 km.","Add the two known distances, then subtract."],
["Investigate possible totals","Two different whole numbers add to 38. Their difference is 8. What are the numbers? Explain your method.","23 and 15 because 23 + 15 = 38 and 23 − 15 = 8.","Remove the difference from 38, then split what remains equally."]]],
["7.7","Multiplication and division problems",[
["Groups and leftovers","A teacher has 47 pencils and wants to make packs of 6. How many full packs can be made, and how many pencils remain?","47 ÷ 6 = 7 remainder 5, so 7 full packs and 5 pencils remain.","Find the largest multiple of 6 below 47."],
["Compare unit prices","Rice costs £4.80 for 3 kg or £7.50 for 5 kg. Which bag gives the cheaper price per kg?","£4.80 ÷ 3 = £1.60/kg; £7.50 ÷ 5 = £1.50/kg. The 5 kg bag is cheaper by 10p per kg.","Divide each price by its mass."],
["Find the hidden number","A number multiplied by 12 gives the same result as the number multiplied by 9, then adding 51. Find the number.","12n = 9n + 51; 3n = 51; n = 17.","How many extra copies of the number does 12n have compared with 9n?"]]],
["7.8","Fractions and percentages of amounts",[
["Find a percentage of an amount","A club has 50 members. 20% are in Year 7. How many Year 7 members are there?","20% of 50 = 10 members.","10% of 50 is 5; double it."],
["Combine percentage changes","A £40 game is reduced by 25%, then a £3 delivery charge is added. What is the final amount paid?","25% of £40 = £10. Reduced price £30; add £3 for a total of £33.","Do the discount before adding delivery."],
["Reverse a fraction of an amount","Three fifths of a group are wearing trainers. There are 18 people wearing trainers. How many people are in the whole group?","One fifth = 18 ÷ 3 = 6; five fifths = 6 × 5 = 30 people.","Find one fifth from the three fifths you know."]]],
["7.9","Directed numbers",[
["Order temperatures","Order the temperatures −8°C, 3°C, −2°C and 0°C from coldest to warmest.","−8°C, −2°C, 0°C, 3°C.","Numbers further left on a number line are colder."],
["Track a changing level","A lift starts on floor −3, rises 8 floors, then goes down 6 floors. Which floor does it stop on?","−3 + 8 − 6 = −1. It stops on floor −1.","Mark each move on a vertical number line."],
["Explain a sign misconception","A student says −4 − 7 = 3 because 7 − 4 = 3. Explain the mistake and give the correct answer.","−4 − 7 = −11. Subtracting 7 from −4 moves 7 steps further left; it does not change to positive 3.","Move left from −4, not right."]]],
["7.10","Addition and subtraction of fractions",[
["Complete a fraction calculation","Find 3/7 + 2/7. Explain what happens to the denominator.","5/7. The denominator stays 7 because the pieces are sevenths.","Add the number of sevenths, not the size of the pieces."],
["Spot the mistake","A pupil says 1/2 + 1/3 = 2/5. Explain the error and find the correct answer.","The denominators cannot be added. Convert to sixths: 3/6 + 2/6 = 5/6.","Use a common denominator of 6."],
["Find a missing fraction","A recipe needs 1 1/4 cups of milk. You have already added 2/3 cup. How much more milk must be added?","1 1/4 − 2/3 = 15/12 − 8/12 = 7/12 cup.","Express both quantities in twelfths."]]],
["7.11","Constructing and measuring",[
["Convert and compare lengths","One ribbon is 85 cm long and another is 1.2 m long. How much longer is the second ribbon, in cm?","1.2 m = 120 cm; 120 − 85 = 35 cm.","Convert metres to centimetres before subtracting."],
["Read a scale","A scale drawing uses 1 cm for every 3 metres. A garden path measures 7 cm on the drawing. What is its real length?","7 × 3 = 21 m.","Draw a small conversion table for 1, 2 and 7 cm."],
["Reason about construction limits","A pupil wants to draw a triangle with sides 3 cm, 4 cm and 9 cm. Explain whether it is possible.","It is impossible. The two shorter sides total 3 + 4 = 7 cm, which is less than the 9 cm side, so the segments cannot meet.","The two shorter sides must together reach further than the longest side."]]],
["7.12","Geometric reasoning",[
["Find a missing angle","A right angle is split into angles of 34° and x°. Find x.","x = 90° − 34° = 56°.","A right angle is 90°."],
["Reason about an isosceles triangle","An isosceles triangle has one angle of 40° between its equal sides. Find the other two angles.","The remaining 140° is divided equally, so each base angle is 70°.","The two angles opposite equal sides are equal."],
["Investigate an angle claim","An isosceles triangle has an angle of 100°. Explain why 100° must be the angle between the two equal sides.","If 100° were a base angle, the other base angle would also be 100°, already exceeding 180°. It must be the vertex angle.","The two base angles in an isosceles triangle are equal."]]],
["7.13","Number sense",[
["Estimate a product","Estimate 61 × 29 by rounding each number to one significant figure.","60 × 30 = 1800.","Round each number before multiplying."],
["Explain a calculation strategy","Use a mental method to calculate 25 × 36. Explain why your method works.","25 × 36 = (100 ÷ 4) × 36 = 3600 ÷ 4 = 900.","Multiplying by 25 is the same as multiplying by 100 then dividing by 4."],
["Check a suspicious answer","A pupil claims 0.48 × 50 = 240. Explain why this is unreasonable and find the correct answer.","0.48 is just under one half, so multiplying by 50 gives just under 25. Exact answer: 24, not 240.","Compare 0.48 with 0.5, then calculate 0.5 × 50."]]],
["7.14","Sets and probability",[
["Describe likelihood","A fair six-sided die is rolled. What is the probability of rolling a number greater than 4?","Outcomes 5 and 6: 2/6 = 1/3.","List the six equally likely outcomes."],
["Use set overlap","In a group of 26, 14 like apples, 11 like pears and 5 like both. How many like neither?","Like at least one = 14 + 11 − 5 = 20. Neither = 26 − 20 = 6.","Subtract the overlap once so it is not counted twice."],
["Is an event impossible?","A bag has 4 green, 3 yellow and 1 blue counter. A pupil says the chance of green is exactly half. Are they right? Explain, then describe a change of just one counter that would make green less than half.","Yes: 4 out of 8 is 1/2. Add one non-green counter: 4/9 is less than 1/2.","Count the total before comparing the green count to half."]]],
["7.15","Prime numbers and proof",[
["List factors","Write all the positive factors of 18. Is 18 prime? Explain.","Factors: 1, 2, 3, 6, 9, 18. It is composite because it has more than two positive factors.","Use factor pairs: 1×18, 2×9, 3×6."],
["Prime factor puzzle","A number has prime factorisation 2 × 3 × 3 × 5. Find the number and say whether it is divisible by 9.","The number is 90; it is divisible by 9 because its prime factors contain 3 × 3.","Multiply the prime factors and group the two 3s."],
["Disprove a claim","Someone claims every odd number is prime. Give two odd composite numbers and explain why each is composite.","For example 9 = 3 × 3 and 15 = 3 × 5. Both are odd but have factors other than 1 and themselves.","Try odd multiples of 3."]]]
];
export const year7ReasoningExpansion:KS3Question[] = topics.flatMap(([unit,topic,items])=>
  items.map(([step,prompt,solution,scaffold],i)=>({
    id:`ks3-reasoning-${unit.replace(".","-")}-${i+1}`,
    year:7 as const,unit,topic,step,difficulty:levels[i],
    marks:(i===0?2:i===1?3:4),prompt,solution,scaffold,rights:"original" as const
  }))
);
