import type {KeySkillsCollection,KeySkill} from "./ks3KeySkills";
import type {KS3Level} from "./ks3OriginalYear7Questions";
import {year7DepartmentMiniSteps} from "./ks3Year7DepartmentMiniSteps";
import {year8DepartmentMiniSteps} from "./ks3Year8Curriculum";
import {year9DepartmentMiniSteps} from "./ks3Year9Curriculum";
import {year8OpeningQuestions} from "./ks3Year8OpeningQuestions";
import {year8RatioDepthQuestions} from "./ks3Year8RatioDepthQuestions";
import {year8FractionsCartesianDepthQuestions} from "./ks3Year8FractionsCartesianDepthQuestions";
import {year8DeepPractice5to8} from "./ks3Year8DeepPractice5to8";
import {year8DeepPractice9to12} from "./ks3Year8DeepPractice9to12";
import {year8DeepPractice13to16} from "./ks3Year8DeepPractice13to16";
import {year8FractionsQuestions} from "./ks3Year8FractionsQuestions";
import {year8CartesianQuestions} from "./ks3Year8CartesianQuestions";
import {year8Units5to7Questions} from "./ks3Year8Units5to7Questions";
import {year8Units8to10Questions} from "./ks3Year8Units8to10Questions";
import {year8Units11to13Questions} from "./ks3Year8Units11to13Questions";
import {year8Units14to16Questions} from "./ks3Year8Units14to16Questions";

/** Carefully selected individual teaching phases, not broad topic-wide filters.
 * All checkpoints respect the department 2026–27 scheme. A Year 7 collection
 * deliberately includes 12 independently selectable mini-skills; other years
 * offer six, each represented by at least two original questions at its level.
 * This is a curriculum-linked first-pass audit, not a human review of answers.
 */
type Year=7|8|9;
type Checkpoint="Christmas"|"End of Spring"|"End of Summer";
type Plan={year:Year;checkpoint:Checkpoint;calculator:KeySkillsCollection["calculator"];units:{unit:string;perLevel:number[][]}[]};
const plans:Plan[]=[
 {
  "year": 7,
  "checkpoint": "End of Spring",
  "calculator": "Non-calculator",
  "units": [
   {
    "unit": "7.2",
    "perLevel": [
     [
      1,
      3
     ],
     [
      2,
      6
     ],
     [
      5,
      8
     ]
    ]
   },
   {
    "unit": "7.6",
    "perLevel": [
     [
      1,
      3
     ],
     [
      2,
      4
     ],
     [
      5,
      6
     ]
    ]
   },
   {
    "unit": "7.7",
    "perLevel": [
     [
      1,
      2
     ],
     [
      2,
      3
     ],
     [
      1,
      3
     ]
    ]
   },
   {
    "unit": "7.8",
    "perLevel": [
     [
      1,
      2
     ],
     [
      1,
      2
     ],
     [
      2,
      3
     ]
    ]
   },
   {
    "unit": "7.9",
    "perLevel": [
     [
      1,
      2
     ],
     [
      2,
      3
     ],
     [
      1,
      3
     ]
    ]
   },
   {
    "unit": "7.10",
    "perLevel": [
     [
      1,
      2
     ],
     [
      1,
      2
     ],
     [
      2,
      3
     ]
    ]
   }
  ]
 },
 {
  "year": 7,
  "checkpoint": "End of Summer",
  "calculator": "Non-calculator",
  "units": [
   {
    "unit": "7.10",
    "perLevel": [
     [
      1,
      2
     ],
     [
      1,
      2
     ],
     [
      2,
      3
     ]
    ]
   },
   {
    "unit": "7.11",
    "perLevel": [
     [
      1,
      3
     ],
     [
      2,
      4
     ],
     [
      4,
      5
     ]
    ]
   },
   {
    "unit": "7.12",
    "perLevel": [
     [
      1,
      2
     ],
     [
      1,
      2
     ],
     [
      2,
      3
     ]
    ]
   },
   {
    "unit": "7.13",
    "perLevel": [
     [
      1,
      2
     ],
     [
      1,
      2
     ],
     [
      1,
      2
     ]
    ]
   },
   {
    "unit": "7.14",
    "perLevel": [
     [
      1,
      2
     ],
     [
      1,
      2
     ],
     [
      2,
      3
     ]
    ]
   },
   {
    "unit": "7.15",
    "perLevel": [
     [
      1,
      2
     ],
     [
      3,
      4
     ],
     [
      5,
      6
     ]
    ]
   }
  ]
 },
 {
  "year": 8,
  "checkpoint": "Christmas",
  "calculator": "Non-calculator",
  "units": [
   {
    "unit": "8.1",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "8.2",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "8.3",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "8.5",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "8.6",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "8.7",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   }
  ]
 },
 {
  "year": 8,
  "checkpoint": "End of Spring",
  "calculator": "Calculator",
  "units": [
   {
    "unit": "8.4",
    "perLevel": [
     [
      1
     ],
     [
      3
     ],
     [
      4
     ]
    ]
   },
   {
    "unit": "8.7",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "8.8",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "8.9",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      2
     ]
    ]
   },
   {
    "unit": "8.10",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      4
     ]
    ]
   },
   {
    "unit": "8.11",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   }
  ]
 },
 {
  "year": 8,
  "checkpoint": "End of Summer",
  "calculator": "Calculator",
  "units": [
   {
    "unit": "8.11",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "8.12",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      4
     ]
    ]
   },
   {
    "unit": "8.13",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "8.14",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      2
     ]
    ]
   },
   {
    "unit": "8.15",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "8.16",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   }
  ]
 },
 {
  "year": 9,
  "checkpoint": "Christmas",
  "calculator": "Non-calculator",
  "units": [
   {
    "unit": "9.1",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "9.2",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      4
     ]
    ]
   },
   {
    "unit": "9.3",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "9.4",
    "perLevel": [
     [
      1
     ],
     [
      3
     ],
     [
      5
     ]
    ]
   },
   {
    "unit": "9.5",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "9.6",
    "perLevel": [
     [
      1
     ],
     [
      4
     ],
     [
      5
     ]
    ]
   }
  ]
 },
 {
  "year": 9,
  "checkpoint": "End of Summer",
  "calculator": "Calculator",
  "units": [
   {
    "unit": "9.12",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "9.13",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "9.14",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      4
     ]
    ]
   },
   {
    "unit": "9.15",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      2
     ]
    ]
   },
   {
    "unit": "9.16",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   },
   {
    "unit": "9.17",
    "perLevel": [
     [
      1
     ],
     [
      2
     ],
     [
      3
     ]
    ]
   }
  ]
 }
];
const phaseById=new Map([...year7DepartmentMiniSteps,...year8DepartmentMiniSteps,...year9DepartmentMiniSteps].map(p=>[p.id,p]));
const y8Questions=[...year8OpeningQuestions,...year8RatioDepthQuestions,...year8FractionsCartesianDepthQuestions,...year8DeepPractice5to8,...year8DeepPractice9to12,...year8DeepPractice13to16,...year8FractionsQuestions,...year8CartesianQuestions,...year8Units5to7Questions,...year8Units8to10Questions,...year8Units11to13Questions,...year8Units14to16Questions];
const levels:KS3Level[]=["Accessible","Developing","Challenge"];
const checkpointSlug=(checkpoint:Checkpoint)=>checkpoint==="Christmas"?"christmas":checkpoint==="End of Spring"?"spring":"summer";
const genericSteps=new Set(["Recall","Apply","Reason","Calculate","Problem solving","One-step practice","Multi-step practice","Recognise","Identify","Find","Understand"]);
function preciseTitle(phaseId:string,difficulty:KS3Level):string{
 const phase=phaseById.get(phaseId);
 if(!phase)throw new Error("Unknown KS3 curriculum phase: "+phaseId);
 // Year 8 question steps provide more exact assessable actions than topic titles.
 const y8=phaseId.startsWith("8.")?y8Questions.find(q=>{
  const m=q.id.match(/^ks3-phase-8-(\d+)-(\d+)-\d+$/);
  return q.difficulty===difficulty&&m&&`8.${m[1]}-p${m[2]}`===phaseId;
 }):undefined;
 const title=y8&&!genericSteps.has(y8.step)?y8.step:phase.intention;
 return title.replace(/^To /i,"").replace(/\.$/,"").trim();
}
function makeCollection(plan:Plan,difficulty:KS3Level):KeySkillsCollection{
 const id=`y${plan.year}-${checkpointSlug(plan.checkpoint)}-${difficulty.toLowerCase()}`;
 const tier=levels.indexOf(difficulty);
 const skills:KeySkill[]=[];
 for(const {unit,perLevel} of plan.units){
  for(const phaseNumber of perLevel[tier]){
   const phaseId=`${unit}-p${phaseNumber}`;
   const title=preciseTitle(phaseId,difficulty);
   skills.push({id:`${id}-skill-${skills.length+1}`,title,phaseIds:[phaseId]});
  }
 }
 // Keep existing stable skill IDs, then append explicitly audited Year 9
 // retrieval skills that previously appeared only in other difficulty levels.
 if(plan.year===9&&(plan.checkpoint==="Christmas"||plan.checkpoint==="End of Summer")){
  const extra=plan.checkpoint==="Christmas"
   ? ["9.3-p2","9.4-p5","9.6-p3"]
   : ["9.12-p2","9.14-p1","9.17-p2"];
  for(const phaseId of extra){
   if(skills.some(skill=>skill.phaseIds.includes(phaseId)))continue;
   skills.push({
    id:`${id}-skill-${skills.length+1}`,
    title:preciseTitle(phaseId,difficulty),
    phaseIds:[phaseId]
   });
  }
 }
 return {id,year:plan.year,checkpoint:plan.checkpoint,calculator:plan.calculator,difficulty,skills};
}
export const expandedKeySkillsCollections:KeySkillsCollection[]=plans.flatMap(p=>levels.map(l=>makeCollection(p,l)));
