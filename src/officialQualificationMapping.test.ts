import {describe,it,expect} from "vitest";
import {parseOfficialMapping} from "./officialQualificationMapping";
const row=(entries:Record<number,string>)=>Object.assign(Array<string>(34).fill(""),entries);
describe("official qualification mapping",()=>{
 it("normalises Edexcel percentages and preserves missing grades",()=>{
 const result=parseOfficialMapping([[],row({1:"Series",2:"Paper",3:"Question",11:"Skill",14:"Total Marks available"}),row({19:"9 (%)"}),row({1:"June 2025",2:"1H",3:"Q01a",4:"Collection of Data",5:"1c.06",6:"2",11:"Sampling",12:"Population and sampling",14:"2",15:"50",19:"0.8425",21:"0"})],"statistics");
 expect(result.rows[0]).toMatchObject({question:"1a",qualification:"GCSE Statistics",marks:2,meanPct:50,gradePercent:{9:84.25,8:0,7:null},calculator:true});
 expect(result.issues).toContain("June 2025 1H: 2 marks (expected 80)");
 });
 it("reads AQA serial dates, percentages and multiple specification categories",()=>{
 const result=parseOfficialMapping([[],row({1:"Series",2:"Paper",3:"Question Number",4:"Topic",11:"Max Mark"}),row({21:"9"}),row({1:"45809",2:"1",3:"3a",4:"Functions",6:"2.2000000000000002",7:"4.3",9:"3",11:"3",13:"60",21:"84.25"})],"further");
 expect(result.rows[0]).toMatchObject({series:"June 2025",tier:"Untiered",calculator:false,topic:"Algebra",strands:"Algebra; Calculus",spec:"Algebra: 2.2; Calculus: 4.3",review:"Review primary topic (multiple AQA strands)",gradePercent:{9:84.25,8:null,3:null}});
 });
 it("rejects unexpected headers",()=>expect(()=>parseOfficialMapping([[],[],[]],"statistics")).toThrow());
 it("applies the owner's June 2024 2H Q8 primary classification while preserving the source labels",()=>{
  const result=parseOfficialMapping([[],row({1:"Series",2:"Paper",3:"Question",11:"Skill",14:"Total Marks available"}),row({19:"9 (%)"}),row({1:"June 2024",2:"2H",3:"Q08",4:"Probability",5:"1d.02",6:"3",8:"3",11:"Characteristics of a normal distribution",12:"Probability",14:"6"})],"statistics");
  expect(result.rows[0]).toMatchObject({question:"8",topic:"Data collection and presentation",skills:"Evaluate plans for data collection and presentation",sourceTopic:"Probability",sourceSubtopic:"Probability",sourceSkill:"Characteristics of a normal distribution",review:""});
  expect(result.rows[0].correction).toContain("Owner decision");
  const changed=parseOfficialMapping([[],row({1:"Series",2:"Paper",3:"Question",11:"Skill",14:"Total Marks available"}),row({19:"9 (%)"}),row({1:"June 2024",2:"2H",3:"Q08",4:"Probability",5:"1d.02",6:"3",8:"3",11:"Unexpected changed skill",12:"Probability",14:"6"})],"statistics");
  expect(changed.rows[0]).toMatchObject({topic:"Probability",skills:"Unexpected changed skill",review:"Review changed source classification for June 2024 2H Q8"});
 });
});
