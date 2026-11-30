import type {KS3Question,KS3Level} from "./ks3OriginalYear7Questions";
/** Original additional non-calculator fluency questions for the Y7 Christmas pilot. */
type Seed=[phaseId:string,difficulty:KS3Level,topic:string,step:string,prompt:string,solution:string,scaffold:string];
const seeds:Seed[]=[
 [
  "7.1-p1",
  "Accessible",
  "Sequences",
  "Continue a number sequence",
  "Write the next two terms in 12, 16, 20, 24, … .",
  "28, 32.",
  "Find the difference between neighbouring terms."
 ],
 [
  "7.2-p1",
  "Accessible",
  "Algebraic notation",
  "Single-step number machines",
  "A function machine divides its input by 5. Find its outputs for 15, 30 and 45.",
  "3, 6 and 9.",
  "Divide each input by five."
 ],
 [
  "7.2-p3",
  "Accessible",
  "Algebraic notation",
  "Expressions",
  "Write an expression for a number n decreased by 8, and for five times n.",
  "n − 8 and 5n.",
  "Order matters for subtraction; write multiplication using a coefficient."
 ],
 [
  "7.3-p1",
  "Accessible",
  "Equality and equivalence",
  "Balance equations",
  "Fill the missing number: 9 + 6 = □ + 7.",
  "8.",
  "Both sides of the equals sign have the same value."
 ],
 [
  "7.5-p1",
  "Accessible",
  "Fraction, decimal, percentage equivalence",
  "Convert tenths",
  "Write 3/10 as a decimal and a percentage.",
  "0.3 and 30%.",
  "One tenth is 0.1 or 10%."
 ],
 [
  "7.6-p3",
  "Accessible",
  "Addition and subtraction",
  "Column method",
  "Calculate 47.8 + 6.35 using a written method.",
  "54.15.",
  "Line up the decimal points and write 47.80."
 ],
 [
  "7.1-p2",
  "Developing",
  "Sequences",
  "Position-to-term tables",
  "The sequence begins 6, 10, 14, 18, … . Give the term at position 6.",
  "26.",
  "The term increases by four each time."
 ],
 [
  "7.2-p2",
  "Developing",
  "Algebraic notation",
  "Reverse a two-step machine",
  "A machine multiplies an input by 3 and then adds 4. The output is 31. Find the input.",
  "9.",
  "Undo the +4 first and then divide by three."
 ],
 [
  "7.2-p6",
  "Developing",
  "Algebraic notation",
  "Substitution",
  "Evaluate 5a + 2b when a = 3 and b = 4.",
  "23.",
  "Replace letters with their values before calculating."
 ],
 [
  "7.3-p4",
  "Developing",
  "Equality and equivalence",
  "Inverse operations",
  "Solve 4x − 7 = 25.",
  "x = 8.",
  "Add seven, then divide by four."
 ],
 [
  "7.5-p2",
  "Developing",
  "Fraction, decimal, percentage equivalence",
  "Convert fractions",
  "Convert 9/25 to a decimal and percentage.",
  "0.36 and 36%.",
  "Make the denominator 100."
 ],
 [
  "7.6-p2",
  "Developing",
  "Addition and subtraction",
  "Mental compensation",
  "Calculate 599 + 248 mentally. Explain a useful adjustment.",
  "847. Calculate 600 + 248 − 1.",
  "Add one to 599, then take the extra one away."
 ],
 [
  "7.1-p3",
  "Challenge",
  "Sequences",
  "Missing sequence terms",
  "A sequence has first term 9 and a constant difference. Its fifth term is 33. Find its second term.",
  "15.",
  "There are four equal jumps between the first and fifth terms."
 ],
 [
  "7.2-p5",
  "Challenge",
  "Algebraic notation",
  "Compare expressions",
  "Machine A doubles a number x and then subtracts 3. Machine B subtracts 3 from x then doubles. Find an expression for how much greater A's output is.",
  "A = 2x − 3, B = 2x − 6. A is always 3 greater.",
  "Follow the order of operations for each machine."
 ],
 [
  "7.3-p5",
  "Challenge",
  "Equality and equivalence",
  "Equivalent expressions",
  "Explain whether 5(a + 2) and 5a + 10 are equivalent for all values of a.",
  "Yes. Expanding 5(a + 2) gives 5a + 10.",
  "Multiply both terms in the brackets by 5."
 ],
 [
  "7.5-p3",
  "Challenge",
  "Fraction, decimal, percentage equivalence",
  "Interpret pie chart sectors",
  "A pie chart represents 120 students. A 72° sector shows students who walk to school. How many students walk?",
  "24 students. 72/360 × 120 = 24.",
  "Find the fraction of the full turn represented by 72°."
 ],
 [
  "7.6-p5",
  "Challenge",
  "Addition and subtraction",
  "Compare multi-step amounts",
  "A club collected £185 on Monday, £237 on Tuesday and £169 on Wednesday. How much more did it collect on Monday and Tuesday combined than on Wednesday?",
  "£253. Monday and Tuesday total £422, then £422 − £169 = £253.",
  "Combine the first two days before finding the difference."
 ],
 [
  "7.6-p6",
  "Challenge",
  "Addition and subtraction",
  "Add standard form",
  "Calculate (4.5 × 10³) + (2.7 × 10⁴) and write the answer in standard form.",
  "3.15 × 10⁴.",
  "Rewrite both quantities using the same power of ten before adding."
 ]
];
export const year7KeySkillsQuestions:KS3Question[]=seeds.map(([phaseId,difficulty,topic,step,prompt,solution,scaffold],index)=>({
 id:`ks3-key-skill-y7-${index+1}`,year:7,unit:phaseId.split("-")[0],topic,step,difficulty,
 marks:difficulty==="Accessible"?2:difficulty==="Developing"?3:4,prompt,solution,scaffold,rights:"original"
}));
export const year7KeySkillsPhaseById=new Map(year7KeySkillsQuestions.map((q,index)=>[q.id,seeds[index][0]]));
export const year7KeySkillsPhaseId=(id:string)=>year7KeySkillsPhaseById.get(id)??null;