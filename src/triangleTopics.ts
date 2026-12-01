// Broad topic memberships are separate from detailed enhanced skills.
// Combined legacy wording is not evidence of either method individually.
export const triangleTopics=["Pythagoras","Trigonometry","Pythagoras / Trigonometry — needs review"] as const;
export function triangleTopicMemberships(skill:string):string[]{
 const result=new Set<string>();
 for(const raw of skill.split(";")){
  const s=raw.normalize("NFKC").toLowerCase().replace(/[’']/g,"").replace(/\s+/g," ").trim();
  const p=/\bpythagor(?:as|ass|ean)\b/.test(s);
  const t=/\btrig(?:onometry|onometric)?\b|\b(?:sine|cosine)\s+(?:and\s+(?:sine|cosine)\s+)?rules?\b|\b(?:sine|cosine|tangent)\s+graph\b|\bexact values of (?:sin|sine)\b|\bsohcahtoa\b/.test(s);
  if(p&&t){result.add(triangleTopics[2]);continue}
  if(p)result.add(triangleTopics[0]);
  if(t)result.add(triangleTopics[1]);
 }
 return [...result];
}
export function matchesTriangleTopic(skill:string,topic:string):boolean{
 return triangleTopicMemberships(skill).includes(topic);
}
export function triangleSearchIntent(query:string):string|null{
 const s=query.toLowerCase().trim().replace(/[’']/g,"").replace(/\s+/g," ");
 if(["pythagoras","pythagoras theorem","pythagorass theorem","pythagorean theorem","pythag"].includes(s))return triangleTopics[0];
 if(["trig","trigonometry","trigonometric"].includes(s))return triangleTopics[1];
 return null;
}
