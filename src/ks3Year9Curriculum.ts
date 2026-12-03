import {year9RemainingCurriculum} from "./ks3Year9RemainingCurriculum";
/** Exact Year 9 9.1 learning intentions and objectives transcribed from the uploaded department 2026–27 scheme. Remaining 16 Year 9 units are not yet exposed as empty options. */
export type Year9Phase={id:string;phase:number;intention:string;objectives:string[]};
export type Year9Unit={code:string;topic:string;phases:Year9Phase[]};
const year9OpeningCurriculum:Year9Unit[]=[
  {
    "code": "9.1",
    "topic": "Straight line graphs",
    "phases": [
      {
        "id": "9.1-p1",
        "phase": 1,
        "intention": "To draw straight lines parallel to the axis, y=x and y=-x",
        "objectives": [
          "Reading and plotting co-ordinates in all 4 quadrants",
          "Observe connections between co-ordinates and equation of line",
          "Plot and recognise straight line graphs parallel to x and y axis",
          "Plot y=x and y=-x"
        ]
      },
      {
        "id": "9.1-p2",
        "phase": 2,
        "intention": "To use a table of values to plot straight line graphs",
        "objectives": [
          "Substitute values of x into y=mx+c",
          "Complete a table of values for y=mx+c",
          "Using table of values to plot y=mx+c where m and c both positive and integers",
          "Using table of values to plot y=mx+c where m and c can be fractional and negative"
        ]
      },
      {
        "id": "9.1-p3",
        "phase": 3,
        "intention": "To use y=mx+c to draw and recognise graphs",
        "objectives": [
          "Connecting y=mx with gradient from drawing as the steepness of the line",
          "Connecting y=mx with common difference between values",
          "Understanding same gradient from rearranging into y=mx+c",
          "Connecting y=mx+c with y-intercepts from drawing as the y-intercept of the line & co-ordinate (0,c)",
          "Connecting y=mx+c with when x=0",
          "Understand y=mx+c as the equation of a line",
          "Find gradient from y=mx+c",
          "Find y-intercept from y=mx+c",
          "Using a graph to find equation of a line",
          "Explore parallel lines",
          "Explore perpendicular lines including m1 x m2"
        ]
      },
      {
        "id": "9.1-p4",
        "phase": 4,
        "intention": "To rearrange y=mx+c",
        "objectives": [
          "Rearranging an equation into the form y=mx+c",
          "Rearranging an equation into the form y=mx+c to find gradient and y-intercept"
        ]
      },
      {
        "id": "9.1-p5",
        "phase": 5,
        "intention": "To interpret and use real-life graphs",
        "objectives": [
          "Interpreting a real-life graph with links to gradient and y-intercept",
          "Representing real-life scenarios on a graph using rate of change and initial cost"
        ]
      }
    ]
  }
];
export const year9Curriculum:Year9Unit[]=[...year9OpeningCurriculum,...year9RemainingCurriculum];
export const year9Units=year9Curriculum.map(({code,topic})=>({code,topic}));
export const year9DepartmentMiniSteps=year9Curriculum.flatMap(u=>u.phases.map(p=>({...p,unit:u.code,topic:u.topic})));
