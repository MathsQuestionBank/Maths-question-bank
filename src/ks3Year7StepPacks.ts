import type {KS3Level,KS3Question} from "./ks3OriginalYear7Questions";
import {year7MiniStepQuestions} from "./ks3Year7DepartmentMiniSteps";

/** Original follow-on questions for the exact phase order of school Year 7 units
 * 7.1 Sequences and 7.2 Algebraic Notation.
 * Two new levels per phase complement the existing phase question.
 * All solutions and hints are written for the stated problem; no WRM slides copied.
 */
type Task = [KS3Level,string,string,string,string];
type PhasePack = [string,number,Task,Task];
// Task = [difficulty, skill, student prompt, teacher solution, optional student scaffold]
const packs:PhasePack[]=[
["7.1",1,
 ["Developing","Describe a growing pattern","Stage 1 has 4 tiles, stage 2 has 7 tiles and stage 3 has 10 tiles. Explain what changes at each stage and how many tiles stage 6 has.","Each new stage adds 3 tiles. Stages 4, 5 and 6 have 13, 16 and 19 tiles respectively, so stage 6 has 19.","Create a table with columns labelled Stage and Number of tiles."],
 ["Challenge","Compare two growing patterns","Pattern A has 5 tiles at stage 1 and adds 3 at every new stage. Pattern B has 2 tiles at stage 1 and adds 4 at every new stage. At which stage do the patterns first contain the same number of tiles? Explain.","A = 5 + 3(n − 1) = 3n + 2; B = 2 + 4(n − 1) = 4n − 2. Equal when n = 4. Both contain 14 tiles at stage 4.","Write the first four tile totals for each pattern and compare their stage numbers."]],
["7.1",2,
 ["Accessible","Complete a position table","A sequence begins 2, 5, ... and increases by 3 each time. Complete the position-to-term table for terms 1 to 4. What coordinate represents the third term?","Term values: 2, 5, 8, 11. The third term is coordinate (3, 8) when term number is on the horizontal axis.","The first number in a coordinate is the term position, not the term value."],
 ["Challenge","Interpret a sequence graph","A position-to-term graph passes through (1, 7), (2, 11), (3, 15) and (4, 19). Explain why its points lie on a straight line and predict the plotted coordinate for term 10.","The term increases by 4 whenever the position increases by 1, so the points have a constant gradient and lie on a straight line. Term 10 = 7 + 9 × 4 = 43; coordinate (10, 43).","Look at the change in y for a one-step change in x."]],
["7.1",3,
 ["Accessible","Fill a missing sequence term","A number pattern is 12, 16, __, 24, 28. Find the missing term and explain your method.","20. The sequence increases by 4 each time.","Work out 16 + 4 and check 24 − 4."],
 ["Developing","Find missing terms from endpoints","A sequence increases by the same amount each time. The first term is 9 and the fifth term is 29. Work out the second, third and fourth terms.","There are four equal jumps between the first and fifth terms. Difference = (29 − 9) ÷ 4 = 5. Missing terms: 14, 19 and 24.","Draw four equal spaces between 9 and 29."]],
["7.2",1,
 ["Developing","Reverse a single machine","A machine divides its input by 5. Its output is 12. Find the input and check it.","The input is 60 because 60 ÷ 5 = 12.","What operation reverses dividing by 5?"],
 ["Challenge","Compare two single machines","Machine A adds 9 to its input. Machine B multiplies its input by 3. Can the machines give the same output for a positive integer input? Explain. If they can agree for a number that is not an integer, find that number and the output.","For input x, x + 9 = 3x. Thus 9 = 2x and x = 4.5, which is not an integer. There is NO positive integer input that makes them equal. They agree at input 4.5 with output 13.5.","Try writing the two output rules and setting them equal. Check whether the result is a whole number."]],
["7.2",2,
 ["Accessible","Follow a two-step machine","A machine multiplies by 2, then adds 3. Find the output when the input is 5 and when the input is 8.","For 5: 5 × 2 + 3 = 13. For 8: 8 × 2 + 3 = 19.","Draw two boxes: × 2, followed by + 3."],
 ["Challenge","Find an error in reversing","A machine subtracts 4, then triples. Its output is 45. Jay divides 45 by 3, then subtracts 4 to find the input. Explain Jay's mistake and calculate the correct input.","Undo the final tripling first: 45 ÷ 3 = 15. Then undo subtracting 4 by ADDING 4: 15 + 4 = 19. Check: (19 − 4) × 3 = 45.","An inverse reverses the direction of the original calculation."]],
["7.2",3,
 ["Developing","Form an expression from a story","A rectangular garden has length x metres and width 4 metres. Write an expression for its perimeter and simplify it.","Perimeter = x + 4 + x + 4 = 2x + 8 metres.","Perimeter means the distance around all four sides."],
 ["Challenge","Translate a two-part expression","A person buys n tickets at £7 each and pays one booking fee of £3. Mia writes 7(n + 3) for the total cost. Explain her error and write the correct expression.","Correct expression: 7n + 3. Mia's expression multiplies the £3 fee by 7, but the booking fee is charged only once.","Separate the ticket total from the one-off fee."]],
["7.2",4,
 ["Accessible","One-step algebra machine","A machine adds 6 to input p. Write its output in terms of p. Find the output when p = 4.","Output p + 6; when p = 4 the output is 10.","Replace p with 4 and add 6."],
 ["Challenge","Identify a matching rule","Machine A turns x into 4x. Machine B turns x into x + 12. For what input do they give the same output? Show the shared output.","4x = x + 12. Then 3x = 12 so x = 4; both outputs are 16.","Use the same value of x in both machines."]],
["7.2",5,
 ["Accessible","Write a two-step algebra rule","A function machine takes input n, doubles it, then adds 5. Write an algebraic expression for the output.","2n + 5.","Write the result of each operation in order."],
 ["Developing","Compare order of operations","Machine A triples x then subtracts 2. Machine B subtracts 2 from x then triples. Write the two expressions. When x = 5, find the difference between their outputs.","A = 3x − 2, so A(5) = 13. B = 3(x − 2), so B(5) = 9. Difference = 4.","Keep brackets when the subtraction happens before multiplication."]],
["7.2",6,
 ["Accessible","Substitute into an expression","Work out 5t + 2 when t = 3. Write down the substituted calculation before evaluating.","5 × 3 + 2 = 17.","5t means 5 multiplied by t."],
 ["Challenge","Substitute a negative value","Evaluate 2a² − 3b for a = −4 and b = 5. Explain why the square is positive.","2 × (−4)² − 3 × 5 = 2 × 16 − 15 = 17. Squaring −4 gives +16 because (−4) × (−4) = 16.","Write (−4)² with brackets around the negative number."]],
["7.2",7,
 ["Accessible","Generate terms using n","A sequence has nth term 3n + 2. Find the first three terms by substituting n = 1, 2 and 3.","For n = 1, 2 and 3, the terms are 5, 8 and 11.","Start with 3 × 1 + 2."],
 ["Challenge","Compare two nth terms","Sequence A has nth term 4n + 1 and sequence B has nth term 2n + 11. Find the first term position at which the sequences have the same value and give that value.","4n + 1 = 2n + 11, so 2n = 10 and n = 5. Both fifth terms equal 21.","The two sequences must have the same n (term position)."]],
["7.2",8,
 ["Accessible","Complete a graph table","The rule is y = x + 3. Find y for x = 0, 1, 2 and 3. List the four coordinate pairs to plot.","y = 3, 4, 5, 6. Plot (0,3), (1,4), (2,5), (3,6).","Find each y-value by adding 3 to x."],
 ["Developing","Read a linear function from points","The points (0,2), (1,5), (2,8) and (3,11) lie on a straight-line function graph. Write a rule for y in terms of x and predict y when x = 7.","y = 3x + 2. Each increase of 1 in x increases y by 3, and y = 2 when x = 0. At x = 7, y = 23.","Look for the starting value at x = 0 and the increase between consecutive y-values."]]
];
const marks:Record<KS3Level,number>={Accessible:2,Developing:3,Challenge:4};
export const year7StepPacks:KS3Question[]=packs.flatMap(([unit,phase,...tasks])=>
 tasks.map(([difficulty,step,prompt,solution,scaffold])=>({
  id:`ks3-step-pack-${unit.replace(".","-")}-${phase}-${difficulty.toLowerCase()}`,
  year:7 as const,unit,topic:"",step,difficulty,marks:marks[difficulty],
  prompt,solution,scaffold,rights:"original" as const
 }))
);
export const year7StepPacksPhases=packs.map(([unit,phase])=>`${unit}-p${phase}`);
/** This explicit mapping keeps worksheet filters and persistence anchored to school phases. */
export function stepPackPhaseId(questionId:string):string|null{
 const match=/^ks3-step-pack-(7)-(\d+)-(\d+)-(accessible|developing|challenge)$/.exec(questionId);
 return match?`${match[1]}.${match[2]}-p${match[3]}`:null;
}
// Confirm at module load that no phase doubles up a difficulty with its existing starter.
for(const phase of year7StepPacksPhases){
 const starter=year7MiniStepQuestions.find(q=>q.id.startsWith(`ks3-phase-${phase.replace(".","-").replace("-p","-")}`));
 const tasks=year7StepPacks.filter(q=>stepPackPhaseId(q.id)===phase);
 if(!starter || tasks.length!==2 || new Set([starter.difficulty,...tasks.map(q=>q.difficulty)]).size!==3)
  throw new Error(`Missing or duplicate level for teaching phase ${phase}`);
}
