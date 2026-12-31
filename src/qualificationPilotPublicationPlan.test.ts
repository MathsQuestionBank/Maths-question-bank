import {describe,it,expect} from "vitest";
import {pilotPublicationPlan} from "./qualificationPilotPublicationPlan";
import {buildPilotReview,restorePilotReview} from "./qualificationPilotReviewState";
import type {PilotManifest} from "./qualificationPilotIntake";
const fixture=():PilotManifest=>({schema_version:1,status:"private-intake-only-not-publishable",papers:[{exam_board:"Edexcel",qualification:"GCSE Statistics",specification_code:"1ST0",series:"June 2025",paper_code:"1H",tier:"Higher",questions:Array.from({length:8},(_,i)=>({number:i+1,approved:false,review_status:"requires-final-visual-review",marks:10,question_asset:{path:"q"+i,sha256:"a".repeat(64),width:100,height:200},mark_asset:{path:"m"+i,sha256:"b".repeat(64),width:100,height:200},parts:[{source_id:"test-"+i,question_number:String(i+1),marks:10,topic:"Probability",skill:"Probability",grade_performance:{"9":75},assessment_objectives:["AO1","AO3"],assessment_objective_marks:{AO1:4,AO2:0,AO3:6},specification_refs:"3p.05",calculator:true}]}))}]});
describe("qualification pilot publication planning",()=>{
 it("preserves mapped parts and does not approve any question",()=>{
  const m=fixture(),before=JSON.stringify(m),p=pilotPublicationPlan(m)[0];
  expect(p.marks).toBe(80);expect(p.parts).toBe(8);expect(p.issues).toEqual([]);
  expect(p.items.every(q=>!q.approved&&q.selection_policy==="whole-parent-only")).toBe(true);
  expect(p.items[0].parts[0].ao).toBe("AO1, AO3");
  expect(p.items[0].parts[0].grade_percent).toEqual({"9":75});
  expect(JSON.stringify(m)).toBe(before);
 });
 it("reports unresolved topic, invalid objective allocation and calculator mismatch",()=>{
  const m=fixture(),part=m.papers[0].questions[0].parts[0];
  part.requires_topic_review=true;part.assessment_objective_marks={AO1:2,AO3:3};part.calculator=false;
  expect(pilotPublicationPlan(m)[0].issues).toHaveLength(3);
 });
 it("rejects duplicate papers, incorrect marks and mismatched question references",()=>{
  const m=fixture();m.papers.push(m.papers[0]);expect(()=>pilotPublicationPlan(m)).toThrow("Duplicate");
  const n=fixture();n.papers[0].questions[0].marks=9;expect(()=>pilotPublicationPlan(n)).toThrow("mark mismatch");
  const o=fixture();o.papers[0].questions[0].parts[0].question_number="2";expect(()=>pilotPublicationPlan(o)).toThrow("mismatched");
 });
 it("keeps structured AQA specification references",()=>{
  const m=fixture(),p=m.papers[0];p.exam_board="AQA";p.qualification="Level 2 Further Mathematics";p.specification_code="8365";p.tier="Untiered";p.paper_code="1";
  for(const q of p.questions)for(const part of q.parts){part.calculator=false;part.assessment_objectives=["AO1","AO2"];part.assessment_objective_marks={AO1:4,AO2:6};part.specification_refs={Algebra:"2.20"};}
  const plan=pilotPublicationPlan(m)[0];expect(plan.issues).toEqual([]);expect(plan.items[0].parts[0].spec).toBe('{"Algebra":"2.20"}');
 });
 it("applies the recorded June 2024 Statistics Q8 primary and secondary classification",()=>{
  const m=fixture(),paper=m.papers[0];paper.series="June 2024";paper.paper_code="2H";
  const part=paper.questions[7].parts[0];
  part.source_id="Edexcel/GCSE Statistics/June 2024/2H/08";
  part.topic="Probability";part.skill="Characteristics of a normal distribution";part.requires_topic_review=true;
  part.source_mapping={worksheet:"Higher Questions",row:375,skill:part.skill,subtopic:"Probability"};
  const original=JSON.stringify(m),plan=pilotPublicationPlan(m);
  expect(plan[0].issues).toEqual([]);
  expect(plan[0].items[7].parts[0]).toMatchObject({topic:"Data collection and presentation",skill:"Evaluate plans for data collection and presentation"});
  expect(plan[0].items[7].parts[0].tags).toContain("Normal distribution");
  expect(JSON.stringify(m)).toBe(original);
  part.skill="Changed source";
  expect(()=>pilotPublicationPlan(m)).toThrow("no longer matches");
 });
 it("applies only the three recorded June 2024 AQA teacher decisions",()=>{
  const make=(code:"1"|"2",count:number)=>({exam_board:"AQA",qualification:"Level 2 Further Mathematics",specification_code:"8365",series:"June 2024",paper_code:code,tier:"Untiered",questions:Array.from({length:count},(_,i)=>{
   const n=i+1,marks=i===0?81-count:1,ref=code==="2"&&n===12?"12b":String(n);
   const id=`AQA/Level 2 Further Mathematics/June 2024/${code}/${ref}`;
   const old=id.endsWith("/16")?{topic:"Number",skill:"Circle Theorem ratio"}:id.endsWith("/20")?{topic:"Algebra",skill:"Graphical solution of quadratic and linear"}:id.endsWith("/12b")?{topic:"Number",skill:"Solve quadratic equation"}:{topic:"Algebra",skill:"Other"};
   return {number:n,approved:false as const,review_status:"requires-final-visual-review",marks,question_asset:{path:`q${code}${n}`,sha256:"a".repeat(64),width:1,height:1},mark_asset:{path:`m${code}${n}`,sha256:"b".repeat(64),width:1,height:1},parts:[{source_id:id,question_number:ref,marks,...old,requires_topic_review:old.skill!=="Other",grade_performance:{},assessment_objectives:["AO1"],assessment_objective_marks:{AO1:marks},calculator:code==="2"}]};
  })});
  const manifest={schema_version:1,status:"private-intake-only-not-publishable",papers:[make("1",20),make("2",12)]} as PilotManifest;
  const original=JSON.stringify(manifest),plan=pilotPublicationPlan(manifest);
  expect(plan.flatMap(p=>p.issues)).toEqual([]);
  expect([plan[0].items[15].parts[0],plan[0].items[19].parts[0],plan[1].items[11].parts[0]].map(p=>[p.topic,p.skill])).toEqual([
   ["Geometry","Circle theorems"],["Algebra","Solve a quadratic graphically"],["Algebra","Line/circle intersection by solving quadratic and substituting"]]);
  expect(JSON.stringify(manifest)).toBe(original);
  manifest.papers[0].questions[15].parts[0].skill="Changed source";
  expect(()=>pilotPublicationPlan(manifest)).toThrow("no longer matches");
 });
 it("binds saved approvals to the complete mapped publication payload",()=>{
  const plan=pilotPublicationPlan(fixture()),bundle="c".repeat(64),owner="owner-id";
  const approved=Object.fromEntries(plan[0].items.map(q=>[plan[0].key+"/Q"+q.number,true]));
  const review=buildPilotReview(plan,approved,bundle,owner);
  expect(review.status).toBe("owner-reviewed-not-published");
  expect(restorePilotReview(review,plan,bundle,owner)).toEqual(approved);
  const altered=structuredClone(review);
  altered.entries[0].parts[0].topic="Different topic";
  expect(()=>restorePilotReview(altered,plan,bundle,owner)).toThrow("mappings");
  const oldVersion={...review,version:1};
  expect(()=>restorePilotReview(oldVersion,plan,bundle,owner)).toThrow("identity");
 });
});
