import {bracketReviewFor,type SkillQuestion} from "./bracketSkillClassification";
import triangleReviews from "./triangleTaskReview.json";

// These summaries are for exact items whose printed tasks were independently
// inspected in the bracket review. No summary is inferred from a skill label.
const descriptions:Readonly<Record<string,string>>={
 "EDX-F-JUNE2018-1F-Q16B":"Multiply an algebraic bracket by a term in the same letter.",
 "EDX-F-JUNE2018-3F-Q20":"Expand two brackets separately, subtract the second and collect like terms.",
 "EDX-H-JUNE2018-3H-Q02":"Expand two brackets separately, subtract the second and collect like terms.",
 "EDX-F-JUNE2019-1F-Q16A":"Multiply both terms in a bracket by the number outside.",
 "EDX-F-JUNE2022-2F-Q21B":"Expand two brackets separately, add the results and collect like terms.",
 "EDX-H-JUNE2022-2H-Q01B":"Expand two brackets separately, add the results and collect like terms.",
 "EDX-F-JUNE2022-3F-Q17A":"Expand a bracket that contains a negative algebraic term.",
 "EDX-F-JUNE2023-3F-Q20C":"Multiply a bracket containing a square by an algebraic term.",
 "EDX-H-JUNE2023-3H-Q01C":"Multiply a bracket containing a square by an algebraic term.",
 "EDX-H-JUNE2025-2H-Q09":"Expand a bracket with a negative-index multiplier, then identify the coefficients and power.",
 "EDX-F-JUNE2025-3F-Q21C":"Multiply a bracket containing a squared term and a constant by a variable.",
 "EDX-F-JUNE2025-3F-Q21D":"Expand the product of two linear brackets with opposite signs in the constant terms.",
 "EDX-F-NOVEMBER2017-2F-Q24B":"Multiply two linear brackets with different leading coefficients, then simplify.",
 "EDX-F-NOVEMBER2018-2F-Q26A":"Multiply two linear brackets with different leading coefficients, then simplify.",
 "EDX-F-NOVEMBER2019-3F-Q22A":"Multiply two linear brackets, one with a positive constant and one with a negative constant.",
 "EDX-H-NOVEMBER2019-3H-Q01A":"Multiply two linear brackets, one with a positive constant and one with a negative constant.",
 "EDX-F-NOVEMBER2020-1F-Q19A":"Multiply each term in a bracket by the variable outside.",
 "EDX-F-NOVEMBER2021-1F-Q15A":"Multiply both terms in a two-variable bracket by the number outside.",
 "EDX-F-NOVEMBER2021-3F-Q17A":"Multiply each term in a bracket by the variable outside.",
 "EDX-F-NOVEMBER2023-1F-Q27A":"Multiply two linear brackets with different leading coefficients, then simplify.",
 "EDX-F-NOVEMBER2023-2F-Q22A":"Expand two brackets separately, add the results and collect like terms.",
 "EDX-H-NOVEMBER2023-2H-Q01A":"Expand two brackets separately, add the results and collect like terms.",
};

// Exact original question parts checked against the supplied Pythagoras or Trig teacher copy.
const triangleById=new Map(triangleReviews.map(record=>[record.identity.id,record]));

export function questionTaskDescription(q:SkillQuestion):string|undefined {
 const triangle=q.id?triangleById.get(q.id):undefined;
 if(triangle&&Object.entries(triangle.identity).every(([key,value])=>q[key as keyof SkillQuestion]===value))return triangle.description;
 if(!q.sourceId||!Object.prototype.hasOwnProperty.call(descriptions,q.sourceId))return;
 const reviewed=bracketReviewFor(q);
 if(reviewed?.status==="source_verified"&&!reviewed.needsTeacherReview)return descriptions[q.sourceId];
}
