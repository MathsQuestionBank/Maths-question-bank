import {year8RemainingObjectives} from "./ks3Year8RemainingObjectives";
/** Year 8 department SoL 2026–27 topic and teaching phase sequence.
 * The 56 phase intentions follow the supplied workbook. Objectives are transcribed for all 56 phases; remaining-unit objectives
 * are attached without modifying the original subject order.
 * This is curriculum metadata only, not copied publisher questions.
 */
export type Year8Phase={id:string;phase:number;intention:string;objectives:string[]};
export type Year8Unit={code:string;topic:string;phases:Year8Phase[]};
const year8CurriculumCore:Year8Unit[]=[
  {
    "code": "8.1",
    "topic": "Ratio and scale",
    "phases": [
      {
        "id": "8.1-p1",
        "phase": 1,
        "intention": "To develop understanding of ratios",
        "objectives": [
          "Understand the meaning and representation of ratio",
          "Understand and use ratio notation (Including ratio with line segments)",
          "Solve problems involving ratios of the form 1 : n (or n : 1) (Includes scaling up the ratio)",
          "Solve proportional problems involving the ratio m : n (scaling up and know a:b is different to b:a)"
        ]
      },
      {
        "id": "8.1-p2",
        "phase": 2,
        "intention": "To use ratios",
        "objectives": [
          "Divide a value into a given ratio with a 2 or more way ratio",
          "Divide angles in a given ratio (includes triangles, straight line, quadrilateral, around a point etc.)",
          "Ratio with algebra (e.g. x:y = 4:9, x+y = 52, work out x and y)",
          "Express ratios in their simplest integer form (includes converting units)",
          "Identifying equivalent ratios",
          "Express ratios in the form 1 : n and n : 1 (including converting units)"
        ]
      },
      {
        "id": "8.1-p3",
        "phase": 3,
        "intention": "To create links with ratios",
        "objectives": [
          "Convert from ratio to fraction and fraction to ratio",
          "Find ratio of 3 quantities given the proportion of 2 (may be given as fractions where denominators are different)",
          "Understand π as the ratio between diameter and circumference",
          "Find the circumference using the ratio of diameter : circumference is 1 : π",
          "Understand gradient of a line as a ratio of distance across to distance up in the form 1:n where n is the gradient (including negatives)",
          "Use understanding of gradient to draw a line with a given gradient"
        ]
      }
    ]
  },
  {
    "code": "8.2",
    "topic": "Multiplicative change",
    "phases": [
      {
        "id": "8.2-p1",
        "phase": 1,
        "intention": "To use proportion",
        "objectives": [
          "Solve problems involving direct proportion e.g. 12 pens cost £2.40, how many do 8 cost? With and without a calc",
          "Solve recipe problems involving direct proportion (including max amount that can be made with a given amount if an ingredient"
        ]
      },
      {
        "id": "8.2-p2",
        "phase": 2,
        "intention": "To use and understand proportion graphs",
        "objectives": [
          "Explore conversion graphs (includes distance, capacity and temperature)",
          "Use conversions graphs to find equivalent conversion of values not included on the graph",
          "Convert between currencies (including comparing 2 prices)",
          "Given pounds to two currencies write, one of the currencies in terms of the other",
          "Identify and use direct proportion graphs (some already covered)",
          "Draw/sketch direct proportion graphs",
          "Identify/complete direct proportion relationships from a table"
        ]
      },
      {
        "id": "8.2-p3",
        "phase": 3,
        "intention": "To use proportion in contexts",
        "objectives": [
          "Work out missing lengths of similar shapes",
          "Draw similar shapes given one shape",
          "Write lengths of similar shapes as ratios",
          "Solve problems involving similar shapes such as finding the perimeter",
          "Understand scale factors as multiplicative representations",
          "Work out scale factors (positive and fractional)",
          "Write a scale as a ratio of lengths of a:b as 1:n where n is the scale factor of a to b",
          "Draw and interpret scale diagrams",
          "Interpret maps using scale factors and ratios (including converting units e.g. 1:120000 what is 3cm on a map in km)"
        ]
      }
    ]
  },
  {
    "code": "8.3",
    "topic": "Multiplying and dividing fractions",
    "phases": [
      {
        "id": "8.3-p1",
        "phase": 1,
        "intention": "To understand and perform fraction multiplication",
        "objectives": ["Represent multiplication of fractions (in bar models, number lines and shapes).","Multiply a fraction by an integer.","Find the product of a pair of unit fractions (inc using diagrams).","Find the product of a pair of any fractions (inc using diagrams).","Find the product of a pair of any fractions by cancelling down first."]
      },
      {
        "id": "8.3-p2",
        "phase": 2,
        "intention": "To understand and perform fraction division",
        "objectives": ["Understand and use the reciprocal (understand that dividing is same as multiplying by the reciprocal).","Divide an integer by a fraction (using multiplying by the reciprocal).","Divide a fraction by a unit fraction (using multiplying by the reciprocal).","Divide any pair of fractions (including converting decimals to fractions)."]
      },
      {
        "id": "8.3-p3",
        "phase": 3,
        "intention": "To complete more complex multiplication/division",
        "objectives": ["Multiply and divide improper and mixed fractions (need to be able to convert between improper and mixed numbers).","Multiply and divide algebraic fractions."]
      }
    ]
  },
  {
    "code": "8.4",
    "topic": "Working in the cartesian plane",
    "phases": [
      {
        "id": "8.4-p1",
        "phase": 1,
        "intention": "To plot coordinates",
        "objectives": ["Work with coordinates in all four quadrants (need to name quadrilaterals)."]
      },
      {
        "id": "8.4-p2",
        "phase": 2,
        "intention": "To identify and draw lines parallel to the axis",
        "objectives": ["Identify and draw lines that are parallel to the axes."]
      },
      {
        "id": "8.4-p3",
        "phase": 3,
        "intention": "To identify and draw single step equations",
        "objectives": ["Recognise and use the line y = x (need formula for area of triangle).","Recognise and use lines of the form y = kx (being able to complete a table of values).","Link y = kx to direct proportion problems.","Explore the gradient of the line y = kx.","Recognise and use lines of the form y = x + a (being able to complete a table of values).","Explore graphs with negative gradient (y = -kx, y = a - x, x + y = a) (being able to complete a table of values)."]
      },
      {
        "id": "8.4-p4",
        "phase": 4,
        "intention": "To plot graphs in the form y=mx+c",
        "objectives": ["Link graphs to linear sequences (need to know how to find the nth term of a linear sequence).","Plot graphs of the form y = mx + c"]
      },
      {
        "id": "8.4-p5",
        "phase": 5,
        "intention": "To explore non linear graphs",
        "objectives": ["Explore non-linear graphs (be able to plot quadratic and cubic graphs)."]
      },
      {
        "id": "8.4-p6",
        "phase": 6,
        "intention": "To find the midpoint of line segments",
        "objectives": ["Find the midpoint of a line segment (both using a line on a graph and without a graph)."]
      }
    ]
  },
  {
    "code": "8.5",
    "topic": "Representing data",
    "phases": [
      {
        "id": "8.5-p1",
        "phase": 1,
        "intention": "To identify different types of data",
        "objectives": []
      },
      {
        "id": "8.5-p2",
        "phase": 2,
        "intention": "To draw and use scatter graphs",
        "objectives": []
      },
      {
        "id": "8.5-p3",
        "phase": 3,
        "intention": "To read, interpret and draw frequency tables",
        "objectives": []
      },
      {
        "id": "8.5-p4",
        "phase": 4,
        "intention": "To represent data in two-way tables",
        "objectives": []
      }
    ]
  },
  {
    "code": "8.6",
    "topic": "Tables and probability",
    "phases": [
      {
        "id": "8.6-p1",
        "phase": 1,
        "intention": "To draw and use sample space diagrams",
        "objectives": []
      },
      {
        "id": "8.6-p2",
        "phase": 2,
        "intention": "To find probabilities from tables/diagrams",
        "objectives": []
      },
      {
        "id": "8.6-p3",
        "phase": 3,
        "intention": "To find the total number of possible outcomes",
        "objectives": []
      }
    ]
  },
  {
    "code": "8.7",
    "topic": "Brackets, equations and inequalities",
    "phases": [
      {
        "id": "8.7-p1",
        "phase": 1,
        "intention": "To form and simplify algebraic expressions",
        "objectives": []
      },
      {
        "id": "8.7-p2",
        "phase": 2,
        "intention": "To expand and factorise expressions",
        "objectives": []
      },
      {
        "id": "8.7-p3",
        "phase": 3,
        "intention": "To form and solve algebraic equations",
        "objectives": []
      },
      {
        "id": "8.7-p4",
        "phase": 4,
        "intention": "To identify and use formulae, expressions, identities and equations",
        "objectives": []
      }
    ]
  },
  {
    "code": "8.8",
    "topic": "Sequences",
    "phases": [
      {
        "id": "8.8-p1",
        "phase": 1,
        "intention": "To be able to generate a sequence",
        "objectives": []
      },
      {
        "id": "8.8-p2",
        "phase": 2,
        "intention": "To be able to generate a sequence using an algebraic rule",
        "objectives": []
      },
      {
        "id": "8.8-p3",
        "phase": 3,
        "intention": "To find the nth term of a sequence",
        "objectives": []
      }
    ]
  },
  {
    "code": "8.9",
    "topic": "Indices",
    "phases": [
      {
        "id": "8.9-p1",
        "phase": 1,
        "intention": "To simplify expressions with indices",
        "objectives": []
      },
      {
        "id": "8.9-p2",
        "phase": 2,
        "intention": "To use the laws of indices",
        "objectives": []
      }
    ]
  },
  {
    "code": "8.10",
    "topic": "Fractions and percentages",
    "phases": [
      {
        "id": "8.10-p1",
        "phase": 1,
        "intention": "To convert between and use fractions, decimals and percentages",
        "objectives": []
      },
      {
        "id": "8.10-p2",
        "phase": 2,
        "intention": "To use a multiplier to do a percentage increase/decrease",
        "objectives": []
      },
      {
        "id": "8.10-p3",
        "phase": 3,
        "intention": "To express one number as a fraction or percentage of another",
        "objectives": []
      },
      {
        "id": "8.10-p4",
        "phase": 4,
        "intention": "To solve percentages problems including reverse percentages",
        "objectives": []
      }
    ]
  },
  {
    "code": "8.11",
    "topic": "Standard index form",
    "phases": [
      {
        "id": "8.11-p1",
        "phase": 1,
        "intention": "To work with standard form",
        "objectives": []
      },
      {
        "id": "8.11-p2",
        "phase": 2,
        "intention": "To perform arithmetic calculations with standard form",
        "objectives": []
      },
      {
        "id": "8.11-p3",
        "phase": 3,
        "intention": "To use the laws of indices",
        "objectives": []
      }
    ]
  },
  {
    "code": "8.12",
    "topic": "Angles in parallel lines and polygons",
    "phases": [
      {
        "id": "8.12-p1",
        "phase": 1,
        "intention": "To revisit basic angle rules and notation",
        "objectives": []
      },
      {
        "id": "8.12-p2",
        "phase": 2,
        "intention": "To solve angle problems involving angles in parallel lines",
        "objectives": []
      },
      {
        "id": "8.12-p3",
        "phase": 3,
        "intention": "To construct and understand the properties of triangles and special quadrilaterals",
        "objectives": []
      },
      {
        "id": "8.12-p4",
        "phase": 4,
        "intention": "To understand and use interior and exterior angles",
        "objectives": []
      },
      {
        "id": "8.12-p5",
        "phase": 5,
        "intention": "To use algebra and knowledge of angles to prove geometric facts",
        "objectives": []
      },
      {
        "id": "8.12-p6",
        "phase": 6,
        "intention": "To construct bisectors",
        "objectives": []
      }
    ]
  },
  {
    "code": "8.13",
    "topic": "Area of trapezia and circles",
    "phases": [
      {
        "id": "8.13-p1",
        "phase": 1,
        "intention": "To find the area of 2D shapes",
        "objectives": []
      },
      {
        "id": "8.13-p2",
        "phase": 2,
        "intention": "To find the area and perimeter of compound shapes",
        "objectives": []
      },
      {
        "id": "8.13-p3",
        "phase": 3,
        "intention": "To find the area and circumference of circles",
        "objectives": []
      }
    ]
  },
  {
    "code": "8.14",
    "topic": "Line symmetry and reflection",
    "phases": [
      {
        "id": "8.14-p1",
        "phase": 1,
        "intention": "To identify lines of symmetry",
        "objectives": []
      },
      {
        "id": "8.14-p2",
        "phase": 2,
        "intention": "To reflect a shape",
        "objectives": []
      }
    ]
  },
  {
    "code": "8.15",
    "topic": "The data handling cycle",
    "phases": [
      {
        "id": "8.15-p1",
        "phase": 1,
        "intention": "To understand how to carry out a statistical enquiry",
        "objectives": []
      },
      {
        "id": "8.15-p2",
        "phase": 2,
        "intention": "To represent data graphically",
        "objectives": []
      },
      {
        "id": "8.15-p3",
        "phase": 3,
        "intention": "To interpret and compare distributions",
        "objectives": []
      },
      {
        "id": "8.15-p4",
        "phase": 4,
        "intention": "To identify misleading graphs",
        "objectives": []
      }
    ]
  },
  {
    "code": "8.16",
    "topic": "Number sense",
    "phases": [
      {
        "id": "8.16-p1",
        "phase": 1,
        "intention": "To round and estimate values",
        "objectives": []
      },
      {
        "id": "8.16-p2",
        "phase": 2,
        "intention": "To calculate with multiple operations",
        "objectives": []
      },
      {
        "id": "8.16-p3",
        "phase": 3,
        "intention": "To convert units and solve problems involving time",
        "objectives": []
      }
    ]
  }
];
export const year8Curriculum:Year8Unit[]=year8CurriculumCore.map(unit=>({...unit,phases:unit.phases.map(p=>({...p,objectives:year8RemainingObjectives[p.id]??p.objectives}))}));
export const year8Units=year8Curriculum.map(({code,topic})=>({code,topic}));
export const year8DepartmentMiniSteps=year8Curriculum.flatMap(({code,phases})=>phases.map(p=>({unit:code,...p})));
