import type {KeySkillsCollection,KeySkill} from "./ks3KeySkills";
import type {KS3Level} from "./ks3OriginalYear7Questions";
import {year7Units} from "./ks3OriginalYear7Questions";
import {year7DepartmentMiniSteps} from "./ks3Year7DepartmentMiniSteps";
import {year8Units,year8DepartmentMiniSteps} from "./ks3Year8Curriculum";
import {year9Units,year9DepartmentMiniSteps} from "./ks3Year9Curriculum";

/** Checkpoints are aligned to the department 2026–27 Overview sheet.
 * Autumn: 7.1–7.6 / 8.1–8.7 / 9.1–9.6.
 * Spring: 7.1–7.10 / 8.1–8.11 / 9.1–9.11.
 * Summer: 7.1–7.15 / 8.1–8.16 / 9.1–9.17.
 *
 * These are curated retrieval priorities rather than an exhaustive list of
 * everything taught by a checkpoint. Every difficulty has its own collection
 * and selects original questions at that difficulty from the stated phases.
 */
type Year=7|8|9;
type Checkpoint="Christmas"|"End of Spring"|"End of Summer";
type NewCheckpoint={year:Year;checkpoint:Checkpoint;calculator:KeySkillsCollection["calculator"];units:string[]};
const plans:NewCheckpoint[]=[
 {year:7,checkpoint:"End of Spring",calculator:"Non-calculator",units:["7.2","7.6","7.7","7.8","7.9","7.10"]},
 {year:7,checkpoint:"End of Summer",calculator:"Non-calculator",units:["7.10","7.11","7.12","7.13","7.14","7.15"]},
 {year:8,checkpoint:"Christmas",calculator:"Non-calculator",units:["8.1","8.2","8.3","8.5","8.6","8.7"]},
 {year:8,checkpoint:"End of Spring",calculator:"Calculator",units:["8.4","8.7","8.8","8.9","8.10","8.11"]},
 {year:8,checkpoint:"End of Summer",calculator:"Calculator",units:["8.11","8.12","8.13","8.14","8.15","8.16"]},
 {year:9,checkpoint:"Christmas",calculator:"Non-calculator",units:["9.1","9.2","9.3","9.4","9.5","9.6"]},
 {year:9,checkpoint:"End of Summer",calculator:"Calculator",units:["9.12","9.13","9.14","9.15","9.16","9.17"]}
];
const unitTopics=new Map([...year7Units,...year8Units,...year9Units].map(u=>[u.code,u.topic]));
const phases=[...year7DepartmentMiniSteps,...year8DepartmentMiniSteps,...year9DepartmentMiniSteps];
const levels:KS3Level[]=["Accessible","Developing","Challenge"];
const checkpointSlug=(checkpoint:Checkpoint)=>checkpoint==="Christmas"?"christmas":checkpoint==="End of Spring"?"spring":"summer";
const levelVerb:Record<KS3Level,string>={Accessible:"Core",Developing:"Apply",Challenge:"Reason with"};
function makeCollection(plan:NewCheckpoint,difficulty:KS3Level):KeySkillsCollection{
 const id=`y${plan.year}-${checkpointSlug(plan.checkpoint)}-${difficulty.toLowerCase()}`;
 const skills:KeySkill[]=plan.units.map((unit,index)=>{
  const title=unitTopics.get(unit)??unit;
  const phaseIds=phases.filter(p=>p.unit===unit).map(p=>p.id);
  if(phaseIds.length===0)throw new Error(`Missing curriculum phases for ${unit}`);
  return {id:`${id}-skill-${index+1}`,title:`${levelVerb[difficulty]} ${title.toLowerCase()}`,phaseIds};
 });
 return {id,year:plan.year,checkpoint:plan.checkpoint,calculator:plan.calculator,difficulty,skills};
}
export const expandedKeySkillsCollections:KeySkillsCollection[]=plans.flatMap(plan=>levels.map(level=>makeCollection(plan,level)));
