import type { KS3Level, KS3Question } from "./ks3OriginalYear7Questions";
import { year7MiniStepQuestions } from "./ks3Year7DepartmentMiniSteps";

/** Original, differentiated follow-on tasks for the 19 Year 7 department phases
 * in 7.11–7.15. Each phase's existing starter is complemented by its missing
 * two difficulty levels. Question text and solutions are newly written.
 */
type Task=[KS3Level,string,string,string,string];
type Phase=[string,number,Task,Task];
// task: difficulty, skill, student question, worked teacher answer, optional scaffold
const packs:Phase[]=[
["7.11",1,
 ["Developing","Measure and convert a segment","On a ruler, line PQ starts at 1.5 cm and ends at 8 cm. Calculate the length PQ in millimetres. Explain the conversion.","PQ = 8 − 1.5 = 6.5 cm = 65 mm, because 1 cm = 10 mm.","Subtract the starting ruler reading from the ending reading before converting."],
 ["Challenge","Find a midpoint from ruler readings","Line AB starts at the 2 cm mark and ends at the 11 cm mark on a ruler. Find the ruler reading of its midpoint M and explain your method.","AB = 11 − 2 = 9 cm. Half of 9 is 4.5 cm. Midpoint reading = 2 + 4.5 = 6.5 cm.","First find the line length, halve it, then add the starting reading."]],
["7.11",2,
 ["Accessible","Recognise angle types","An angle measures 112°. State whether it is acute, right, obtuse, straight or reflex and explain how you know.","112° is obtuse because it is greater than 90° and less than 180°.","Compare the angle with 90° and 180°."],
 ["Challenge","Reason about angle classifications","A pupil says every angle greater than 180° is reflex. Is the pupil correct? Explain and give an example of a reflex angle and one angle that is not reflex.","No. A reflex angle is greater than 180° but less than 360°. For example, 240° is reflex, but 360° is a full turn, not reflex.","Think about the upper bound of a reflex angle."]],
["7.11",3,
 ["Developing","Classify polygons using properties","A shape has six straight sides and six vertices. Name it, then explain why a circle cannot be called a polygon.","It is a hexagon. A polygon is a closed shape made entirely of straight line segments; a circle has a curved boundary.","Count the sides and remember that polygon sides must be straight."],
 ["Challenge","Compare concave and convex polygons","Two closed shapes each have five straight sides. One has an interior angle greater than 180° and the other does not. Are both pentagons? Identify which is concave and justify your answer.","Both are pentagons because they each have five straight sides. The one with an interior angle greater than 180° is concave; the other is convex.","The number of sides determines the polygon name, not whether it bends inward."]],
["7.11",4,
 ["Accessible","Construct from a given base","Draw a line segment AB measuring 7 cm. Using a compass, mark points 4 cm from A and 5 cm from B on the same side of AB. Join their intersection C to A and B. State the three side lengths.","AB = 7 cm, AC = 4 cm and BC = 5 cm. The intersection of the two compass arcs determines C.","Draw AB first. Use a 4 cm compass radius at A and a 5 cm radius at B."],
 ["Challenge","Test whether an SSS construction is possible","A pupil wants to construct a triangle with sides 4 cm, 6 cm and 11 cm. Explain whether an accurate triangle is possible, using a rule about side lengths.","Impossible. The sum of the two shorter sides is 4 + 6 = 10 cm, which is less than 11 cm. In a triangle any two side lengths must add to more than the third.","Can two shorter sides reach one another above a base longer than their combined lengths?"]],
["7.11",5,
 ["Accessible","Find pie-chart sector angles","A survey of 20 pupils records 5 travelling by bus, 10 walking and 5 cycling. Calculate the three sector angles for a pie chart.","One pupil represents 360° ÷ 20 = 18°. Bus: 90°, walking: 180°, cycling: 90°. Total = 360°.","Multiply each frequency by the angle representing one pupil."],
 ["Developing","Complete a frequency table for a pie chart","A survey of 60 pupils finds that 15 choose football, 20 choose basketball and the rest choose swimming. Find the number choosing swimming and the three pie-chart sector angles.","Swimming: 60 − 15 − 20 = 25. Each pupil = 360° ÷ 60 = 6°. Football 90°, basketball 120°, swimming 150°.","Complete the missing frequency, then multiply each frequency by 6°."]],
["7.12",1,
 ["Developing","Combine angles on a straight line","Three adjacent angles on a straight line measure 48°, 62° and x°. Find x and state the rule used.","x = 180° − 48° − 62° = 70°. Adjacent angles on a straight line total 180°.","Add the two known angles before subtracting from 180°."],
 ["Challenge","Use angles around a point","Three angles around a point are 115°, 95° and x°. Find x and explain why x must be less than 180°.","x = 360° − 115° − 95° = 150°. All angles around a point sum to 360°, and the remaining 150° is smaller than 180°.","Add the two given angles, then subtract the total from 360°."]],
["7.12",2,
 ["Accessible","Identify corresponding angles","Two parallel lines are crossed by a transversal. An acute angle at the upper intersection is 47°. What is the corresponding acute angle at the lower intersection?","47°, because corresponding angles are equal when lines are parallel.","Look for the same relative position at the two intersections."],
 ["Challenge","Combine parallel-line angle rules","Two parallel lines are crossed by a transversal. One acute angle is 64°. Find the obtuse angle adjacent to the corresponding acute angle at the second intersection. Explain both steps.","The corresponding acute angle is 64°. The adjacent obtuse angle is 180° − 64° = 116°, because adjacent angles on a straight line sum to 180°.","First copy the acute angle using corresponding angles, then subtract from 180°."],
["7.12",3,
 ["Accessible","Find an exterior angle","In triangle ABC, angle A is 55° and angle B is 45°. Side BC is extended through C to D. Calculate the exterior angle ACD.","Exterior angle ACD = 55° + 45° = 100°. It equals the sum of the two opposite interior angles.","Add the two angles inside the triangle that are not at C."],
 ["Developing","Explain an exterior-angle proof","A triangle has interior angles 38° and 72° at A and B. The side through C is extended in a straight line. Prove that the exterior angle at C equals 110° using two angle rules.","Interior angle C = 180° − 38° − 72° = 70° (triangle sum). Exterior at C = 180° − 70° = 110° (straight line).","Find interior angle C first using 180°, then its supplementary exterior angle."]],
["7.13",1,
 ["Developing","Compensate to multiply mentally","Calculate 49 × 6 mentally. Explain how using 50 × 6 makes the calculation easier.","49 × 6 = 50 × 6 − 6 = 300 − 6 = 294.","Multiply the nearest multiple of ten and correct by one group of 6."],
 ["Challenge","Compare two mental strategies","Find 25 × 36 mentally in two different ways, and show that both approaches give the same result.","Method 1: 36 × 100 ÷ 4 = 3600 ÷ 4 = 900. Method 2: 25 × (40 − 4) = 1000 − 100 = 900.","25 is a quarter of 100. Alternatively partition 36 into 40 − 4."]],
["7.13",2,
 ["Accessible","Scale a multiplication fact","You know that 7 × 8 = 56. Use this fact to find 70 × 8 and 7 × 0.8.","70 × 8 = 560; 7 × 0.8 = 5.6. Multiplying one factor by 10 or dividing it by 10 has the same effect on the product.","Compare the given factors with 7 and 8."],
 ["Challenge","Use a derived fact in division","Given that 24 × 35 = 840, find 2.4 × 3.5 and 84 ÷ 0.35. Explain the place-value changes.","2.4 × 3.5 = 8.4 (both factors are ten times smaller, so the product is 100 times smaller). 84 ÷ 0.35 = 240 because 0.35 × 240 = 84.","For the division, scale both dividend and divisor by 100."]],
["7.14",1,
 ["Developing","Use union and intersection notation","Let A = {1, 2, 3, 4, 5} and B = {2, 4, 6, 8}. List A ∩ B and A ∪ B.","A ∩ B = {2, 4}. A ∪ B = {1, 2, 3, 4, 5, 6, 8}. Union lists each element once.","Intersection means in both sets. Union means in at least one."],
 ["Challenge","Build sets from conditions","The universal set is the integers 1 to 12. A contains multiples of 3 and B contains factors of 12. Write A, B and A ∩ B. Explain why 12 belongs to both.","A = {3, 6, 9, 12}. B = {1, 2, 3, 4, 6, 12}. A ∩ B = {3, 6, 12}. Twelve is divisible by 3 and is a factor of 12.","List each set separately before finding their shared members."]],
["7.14",2,
 ["Accessible","Place items into two sets","Let A = {2, 4, 6, 8} and B = {3, 6, 9}. Which value belongs in the overlap of a Venn diagram? Which values belong only in A?","Overlap = {6}. A only = {2, 4, 8}; B only = {3, 9}.","Elements in both lists go in the overlapping region."],
 ["Challenge","Solve a two-set survey","In a club of 35 students, 20 play football, 17 play tennis and 8 play both. Find how many play only football, only tennis and neither.","Only football = 20 − 8 = 12. Only tennis = 17 − 8 = 9. In either = 12 + 8 + 9 = 29. Neither = 35 − 29 = 6.","Fill the overlap before the two outer regions, then subtract from the total."]],
["7.14",3,
 ["Accessible","Probability of a coloured counter","A bag contains 4 blue counters, 3 yellow counters and 1 red counter. What is the probability of choosing red in one random draw?","There are 8 counters and 1 red counter, so P(red) = 1/8.","Probability is the number of favourable outcomes divided by all possible outcomes."],
 ["Developing","Probability of not choosing a colour","A box contains 6 black, 5 white and 4 green identical counters. Find the probability that a randomly chosen counter is not white, simplifying if possible.","Total = 15. Not white = 6 + 4 = 10. P(not white) = 10/15 = 2/3.","Count black and green counters together, then divide by the total."]],
["7.15",1,
 ["Developing","Identify special number sequences","List the first five triangular numbers and decide whether 15 is triangular. Explain using a sum.","Triangular numbers: 1, 3, 6, 10, 15. Yes: 15 = 1 + 2 + 3 + 4 + 5.","Add consecutive positive integers starting with 1."],
 ["Challenge","Compare a square and a triangular number","The number 36 is both a square number and a triangular number. Show two different calculations that prove both properties.","36 = 6 × 6, so it is square. Also 1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 = 36, so it is the eighth triangular number.","Find a whole number squared that equals 36. Then use the triangular sums."]],
["7.15",2,
 ["Developing","Find a least common multiple","Write multiples of 8 and 12 to find their least common multiple. Explain how you know it is the smallest positive shared multiple.","Multiples of 8: 8, 16, 24, ...; multiples of 12: 12, 24, ... . The LCM is 24 because no earlier positive multiple occurs in both lists.","Keep both lists in ascending order until the first match."],
 ["Challenge","Use multiples to schedule repeats","One light flashes every 6 seconds and another every 8 seconds. They flash together at time 0. When is the third time they flash together, including time 0 as the first?","The LCM of 6 and 8 is 24. Flashes together occur at 0, 24 and 48 seconds, so the third is at 48 seconds.","List the common multiples, remembering that time zero counts as the first simultaneous flash."]],
["7.15",3,
 ["Accessible","Find common factors","List every common positive factor of 12 and 20. Identify the greatest.","Factors of 12: 1, 2, 3, 4, 6, 12. Factors of 20: 1, 2, 4, 5, 10, 20. Common: 1, 2, 4; HCF = 4.","Find factor pairs of both numbers."],
 ["Challenge","Apply HCF to equal packs","A teacher has 48 red counters and 60 blue counters. They make the greatest possible number of identical packs, with no counters left over. How many packs and how many of each colour are in each?","HCF(48,60) = 12, so 12 packs. Each has 48 ÷ 12 = 4 red and 60 ÷ 12 = 5 blue counters.","The number of packs must divide both 48 and 60 exactly."]],
["7.15",4,
 ["Accessible","Use a prime factor tree","Write 36 as a product of primes using index notation. Show how the factors combine.","36 = 2 × 2 × 3 × 3 = 2² × 3².","Keep splitting composite factors until only primes remain."],
 ["Challenge","Use prime factors to find HCF","Write 72 and 90 as products of primes, then use the common prime factors to find their highest common factor.","72 = 2³ × 3². 90 = 2 × 3² × 5. Common factors using the lowest powers: 2 × 3² = 18. HCF = 18.","For the HCF choose each shared prime with the smaller exponent."]],
["7.15",5,
 ["Accessible","Factorise with a common number","Factorise 8x + 12 by taking out the highest common factor of the coefficients.","HCF(8,12) = 4, so 8x + 12 = 4(2x + 3).","Divide both terms by 4 and place the results inside the bracket."],
 ["Developing","Factorise an expression with variables","Factorise 15a² + 10a completely. Explain which factors both terms share.","The HCF is 5a. So 15a² + 10a = 5a(3a + 2).","Both terms have a factor of 5 and a factor of a."]],
["7.15",6,
 ["Accessible","Find a counterexample","A pupil claims all even numbers are multiples of 4. Find a counterexample and explain why it disproves the claim.","For example 6 is even because 6 = 2 × 3, but it is not a multiple of 4. One counterexample disproves an 'all' statement.","Find an even number that does not appear in the 4 times table."],
 ["Developing","Test a square-number conjecture","A pupil claims the sum of two consecutive whole numbers is always odd. Test three examples and give a general explanation.","Examples: 2 + 3 = 5, 5 + 6 = 11, 10 + 11 = 21. In general n + (n + 1) = 2n + 1, an odd number.","Consecutive numbers are one even and one odd; their sum is odd."]]
];
const marks:Record<KS3Level,number>={Accessible:2,Developing:3,Challenge:4};
export const year7Units11to15Packs:KS3Question[]=packs.flatMap(([unit,phase,...tasks])=>tasks.map(([difficulty,step,prompt,solution,scaffold])=>({
 id:`ks3-step-pack-${unit.replace(".","-")}-${phase}-${difficulty.toLowerCase()}`,
 year:7 as const,unit,topic:"",step,difficulty,marks:marks[difficulty],
 prompt,solution,scaffold,rights:"original" as const
})));
export const year7Units11to15Phases=packs.map(([unit,phase])=>`${unit}-p${phase}`);
export function units11to15PhaseId(id:string):string|null{
 const m=/^ks3-step-pack-7-(\d+)-(\d+)-(accessible|developing|challenge)$/.exec(id);
 return m&&Number(m[1])>=11&&Number(m[1])<=15?`7.${m[1]}-p${m[2]}`:null;
}
for(const phase of year7Units11to15Phases){
 const starter=year7MiniStepQuestions.find(q=>q.id===`ks3-phase-${phase.replace(".","-").replace("-p","-")}`);
 const extras=year7Units11to15Packs.filter(q=>units11to15PhaseId(q.id)===phase);
 if(!starter||extras.length!==2||new Set([starter.difficulty,...extras.map(q=>q.difficulty)]).size!==3)
  throw new Error(`Incomplete KS3 Year 7 phase ${phase}`);
}
