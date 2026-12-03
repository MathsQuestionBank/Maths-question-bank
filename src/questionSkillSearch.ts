import {triangleSearchIntent,matchesTriangleTopic,triangleTopics} from "./triangleTopics";
import {gcseSearchFamilies} from "./gcseSearchVocabulary";
import type {BankQuestion} from "./questionData";
import {canonicalInsightSkills,insightSkillMatchesText,resolveInsightSkill,type InsightSkill} from "./insightsSkills";
import {bracketSearchIntent} from "./bracketSkillClassification";
export function buildQuestionSkillIndex(questions:BankQuestion[]) {
 const memberships=new Map(questions.map(q=>[q.id,canonicalInsightSkills(q)]));
 const originals=new Map<string,Set<string>>(),names=new Map<string,string>();
 for(const list of memberships.values())for(const skill of list){
  if(!originals.has(skill.id))originals.set(skill.id,new Set());
  for(const raw of skill.originalLabels)originals.get(skill.id)!.add(raw);
  const old=names.get(skill.id),order=(s:string)=>(s===s.toUpperCase()?"1":"0")+s;
  if(!old||order(skill.label).localeCompare(order(old),"en-GB")<0)names.set(skill.id,skill.label);
 }
 return {memberships,originals,names,labels:[...names.values()].sort((a,b)=>a.localeCompare(b))};
}
export type QuestionSkillIndex=ReturnType<typeof buildQuestionSkillIndex>;
export function matchesQuestionSkill(q:BankQuestion,selected:string,index:QuestionSkillIndex) {
 if(selected==='All')return true;
 if(selected.startsWith('original:'))return q.skill===selected.slice(9);
 const id=resolveInsightSkill(selected).id;
 return (index.memberships.get(q.id)||[]).some(skill=>skill.id===id);
}
// Search aliases expand retrieval only; they never change canonical skill classifications.
const vocabulary=[
 ["similarity","similar","similar shapes","similar figures","similar triangles","similar solids"],
 ["pythagoras","pythagorean theorem","pythagoras theorem"],
 ["trig","trigonometry","trigonometric"],
 ["hcf","highest common factor"],["lcm","lowest common multiple"],
 ["recurring decimals","repeating decimals","recurring decimal","repeating decimal"],
 ["cumulative frequency","cf"],
 ["changing the subject","change the subject","rearranging formulae","rearranging formulas","rearrange formula"],
 ["direct proportion","direct proportionality"],["inverse proportion","inverse proportionality"],
 ["factorise","factorize","factorising","factorisation"],
 ["differentiation","differentiating","derivative","derivatives"],
 ["standard form","scientific notation"],["gradient","slope"],
];
const normalize=(value:string)=>value.normalize("NFKC").toLowerCase().replace(/[’']/g,"").replace(/[^a-z0-9]+/g," ").trim();
const contains=(field:string,term:string)=>(" "+field+" ").includes(" "+term+" ");
const singular=(word:string)=>word.length>4&&word.endsWith("s")&&!word.endsWith("ss")?word.slice(0,-1):word;
const words=(value:string)=>value.split(" ").map(singular);
// Prime-factor vocabulary is a search family, not a canonical skill merger.
const primeFactorTerms=["prime factorisation","prime factorization","prime factorisations","prime factorizations","prime factor","prime factors","product of prime factors","product of primes","prime factor tree","prime factor trees","factor tree","factor trees","prime factor decomposition","decomposing into prime factors","prime factorise","prime factorize"];
const trigMnemonic=/^(?:soh|cah|toa|sohcah|cahtoa|sohtoa|sohcahtoa|sohca|sohcaht|sohcahto|caht|cahto)$/;
const normalizeSearchTerm=(value:string)=>{
 const term=normalize(value),compact=term.replace(/ /g,"");
 return trigMnemonic.test(compact)?"sohcahtoa":term;
};
const primeFactorField=(field:string)=>primeFactorTerms.some(term=>contains(field,term));
const gcdLcmTerms=["hcf","highest common factor","lcm","lowest common multiple"];
function primeFactorScore(term:string,fields:string[]):number|null{
 const qualifiers=gcdLcmTerms.filter(t=>contains(term,t));
 const remainder=qualifiers.reduce((value,t)=>value.replace(t,""),term).replace(/\b(from|using|with|find|calculate|of|the|a|by)\b/g," ").replace(/\s+/g," ").trim();
 const isPrimeTerm=(value:string)=>primeFactorTerms.includes(value)||(value.length>=6&&primeFactorTerms.some(alias=>alias.startsWith(value))&&/^(prime factor|product of prime|factor tree|decomposing into prime)/.test(value));
 if(!isPrimeTerm(term)&&!(qualifiers.length&&isPrimeTerm(remainder)))return null;
 const matching=fields.filter(primeFactorField);
 if(!matching.length)return 0;
 if(qualifiers.length){
  const groups=[["hcf","highest common factor"],["lcm","lowest common multiple"]];
  return groups.filter(group=>group.some(t=>qualifiers.includes(t))).every(group=>fields.some(field=>group.some(t=>contains(field,t))))?90:0;
 }
 return matching.some(field=>!gcdLcmTerms.some(t=>contains(field,t)))?95:70;
}
function oneEdit(a:string,b:string){
 if(a===b)return true;
 if(Math.abs(a.length-b.length)>1)return false;
 if(a.length===b.length){const diff=[...a].map((c,i)=>c===b[i]?-1:i).filter(i=>i>=0);return diff.length===1||(diff.length===2&&diff[1]===diff[0]+1&&a[diff[0]]===b[diff[1]]&&a[diff[1]]===b[diff[0]]);}
 const [short,long]=a.length<b.length?[a,b]:[b,a];
 let i=0;while(i<short.length&&short[i]===long[i])i++;
 return short.slice(i)===long.slice(i+1);
}
const normalizedFamilies=gcseSearchFamilies.map(group=>group.map(normalize));
const familyIndex=new Map<string,string[]>();
for(const group of normalizedFamilies)for(const term of group)familyIndex.set(term,[...(familyIndex.get(term)||[]),...group]);
const prefixFamilies=[...normalizedFamilies,...vocabulary.map(group=>group.map(normalize))];
const aliasCache=new Map<string,string[]>();
function searchAliases(term:string):string[]{
 const cached=aliasCache.get(term);if(cached)return cached;
 const family=familyIndex.get(term)||[];
 const qualified=/\b(simultaneous linear|simultaneous quadratic|linear and quadratic|sine graph|cosine graph|tangent graph|interior angles|exterior angles|compound interest|percentage depreciation|instantaneous acceleration|upper bound|lower bound|positive correlation|negative correlation|rounding to decimal places|rounding to significant figures|rounding whole numbers|non monic quadratic|sector area)\b/.test(term);
 const extra=qualified?[]:family;
 const aliases=vocabulary.find(group=>group.includes(term))||[];
 // Broad similarity queries may retrieve the family; specific triangle/solid queries must retain their qualifiers.
 const broad=term==="similar"||term==="similarity"||term==="similar shapes"||term==="similar figures";
 const alternatives=aliases[0]==="similarity"&&!broad?[]:aliases;
 // Partial aliases use a word prefix, not arbitrary substrings. Keep completed
 // specific terms authoritative and avoid expanding very short generic fragments.
 const partial=term.length>=3&&!familyIndex.has(term)&&!aliases.length
  ? prefixFamilies.filter(group=>group.some(alias=>alias.startsWith(term)&&alias!==term)).flat()
  : [];
 const result=[...new Set([...alternatives,...extra,...partial].filter(Boolean))];
 if(aliasCache.size>=128)aliasCache.clear();
 aliasCache.set(term,result);
 return result;
}
/** Rank existing skill labels, not invented categories. No question/image requests. */
export function suggestQuestionSkills(query:string,index:QuestionSkillIndex,limit=12):string[]{
 const term=normalizeSearchTerm(query);if(!term)return [];
 const bracket=bracketSearchIntent(query);
 const exact=resolveInsightSkill(query);
 const aliases=searchAliases(term);
 return [...index.names].map(([id,label])=>{
  const fields=[label,...(index.originals.get(id)||[])].map(normalize);
  const prime=primeFactorScore(term,fields);
  let score=0;
  if(bracket)score=id===bracket.id?100:0;
  else if(prime!==null)score=prime;
  else if(id===exact.id)score=100;
  else if(fields.some(f=>contains(f,term)))score=90;
  else if(fields.some(f=>f.includes(term)))score=80;
  else if(aliases.some(alias=>fields.some(f=>contains(f,alias))))score=75;
  return {label,score};
 }).filter(item=>item.score>0).sort((a,b)=>b.score-a.score||a.label.localeCompare(b.label,"en-GB")).slice(0,limit).map(item=>item.label);
}
export function questionKeywordScore(q:BankQuestion,query:string,index:QuestionSkillIndex){
 const raw=query.trim();if(!raw)return 1;
 const triangle=triangleSearchIntent(raw);if(triangle)return matchesTriangleTopic(q.skill,triangle)?100:matchesTriangleTopic(q.skill,triangleTopics[2])?40:0;
 const memberships=index.memberships.get(q.id)||[];
 const bracket=bracketSearchIntent(raw);
 if(bracket)return memberships.some(skill=>skill.id===bracket.id)?100:0;
 const term=normalizeSearchTerm(raw);if(!term)return 0;
 const fields=[q.skill,q.prompt,q.topic,...memberships.flatMap(skill=>[skill.label,...(index.originals.get(skill.id)||[])])].map(normalize);
 const primeScore=primeFactorScore(term,fields);
 if(primeScore!==null)return primeScore;
 const exact=resolveInsightSkill(raw);
 if(exact.id.startsWith("canonical:"))return memberships.some(skill=>skill.id===exact.id)?100:0;
 if(fields.some(f=>f===term))return 100;
 if(fields.some(f=>contains(f,term)))return 90;
 // Use the same complete and partial vocabulary as autocomplete.
 if(searchAliases(term).some(alias=>fields.some(f=>contains(f,alias))))return 75;
 const tokens=words(term);
 if(fields.some(f=>tokens.every(t=>words(f).includes(t))))return 65;
 if(fields.some(f=>f.includes(term))||memberships.some(skill=>insightSkillMatchesText(skill,raw,index.originals.get(skill.id))))return 55;
 // Conservative typo tolerance: one edit in a single long query word, never short acronyms.
 if(tokens.length===1&&term.length>=6&&fields.some(f=>f.split(" ").some(w=>w.length>=6&&oneEdit(term,w))))return 30;
 return 0;
}
export function matchesQuestionKeywords(q:BankQuestion,query:string,index:QuestionSkillIndex) {
 return questionKeywordScore(q,query,index)>0;
}
export function displayedQuestionSkills(q:BankQuestion,index:QuestionSkillIndex):InsightSkill[]{
 return index.memberships.get(q.id)||[];
}
