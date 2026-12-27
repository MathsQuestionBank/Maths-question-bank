// Explicit, deterministic search modifiers. No inferred difficulty or database writes.
export type SearchFilterKey="tier"|"calc"|"grade"|"ao"|"marks"|"series"|"paper"|"frequency"|"crossover";
export type SearchFilter={key:SearchFilterKey;value:string;label:string;start:number;end:number};
const rules:{key:SearchFilterKey;pattern:RegExp;value:(m:RegExpMatchArray)=>string;label?:(v:string)=>string}[]=[
 {key:"crossover",pattern:/\bcross[\s-]*over(?:\s+skills?)?\b/gi,value:()=>"shared",label:()=>"Crossover skills"},
 {key:"frequency",pattern:/\b(?:most[\s-]+frequent(?:ly(?:[\s-]+tested)?)?|most[\s-]+common|frequently[\s-]+tested)\b/gi,value:()=>"most-frequent",label:()=>"Most frequent"},
 {key:"tier",pattern:/\b(foundation|higher)(?:\s+tier)?\b/gi,value:m=>m[1][0].toUpperCase()+m[1].slice(1).toLowerCase()},
 {key:"calc",pattern:/\b(non[\s-]*calc(?:ulator)?|no\s+calculator|calculator(?:\s+allowed)?|calc)\b/gi,value:m=>/^(non|no)/i.test(m[0])?"Non-calculator":"Calculator"},
 {key:"grade",pattern:/\b(?:target\s+)?grade\s*([1-9])\b/gi,value:m=>m[1],label:v=>"Target grade "+v},
 {key:"ao",pattern:/\b(problem[\s-]+solving|reasoning|ao[123])\b/gi,value:m=>/^ao/i.test(m[0])?m[0].toUpperCase():/^reasoning$/i.test(m[0])?"AO2":"AO3",label:v=>v==="AO3"?"AO3 · Problem solving":v},
 {key:"marks",pattern:/\b([1-9]\d?)\s*[- ]?\s*marks?\b/gi,value:m=>m[1],label:v=>v+(v==="1"?" mark":" marks")},
 {key:"series",pattern:/\b(june|november|nov|summer|autumn)\s+(20\d{2})\b/gi,value:m=>(/^(june|summer)$/i.test(m[1])?"June":"November")+" "+m[2]},
 {key:"paper",pattern:/\bpaper\s*([123])\b/gi,value:m=>m[1],label:v=>"Paper "+v},
];
export function parseNaturalSearch(query:string){
 const found:SearchFilter[]=[];
 for(const rule of rules)for(const m of query.matchAll(rule.pattern)){
  const start=m.index!,end=start+m[0].length;
  // Do not interpret "higher powers", "higher bounds", "foundation of..." etc as tier filters.
  if(rule.key==="tier"&&/^higher$/i.test(m[0])&&/^\s+(?:powers?|order|degree|bounds?|values?|frequency|frequencies|number|numbers|than)\b/i.test(query.slice(end)))continue;
  if(rule.key==="calc"&&!found.some(f=>f.key==="frequency")&&/^calculator$/i.test(m[0])&&/^\s+(?:expression|skills?|method|functions?)\b/i.test(query.slice(end)))continue;
  if(found.some(f=>start<f.end&&end>f.start))continue;
  const value=rule.value(m);found.push({key:rule.key,value,label:rule.label?.(value)??value,start,end});
 }
 // Multiple contradictory terms for one dimension are not silently resolved.
 const conflicts=[...new Set(found.map(f=>f.key))].filter(k=>new Set(found.filter(f=>f.key===k).map(f=>f.value)).size>1);
 const filters=found.filter(f=>!conflicts.includes(f.key)).sort((a,b)=>a.start-b.start);
 let keyword=query;for(const f of [...filters].reverse())keyword=keyword.slice(0,f.start)+" "+keyword.slice(f.end);
 const values=Object.fromEntries(filters.map(f=>[f.key,f.value])) as Partial<Record<SearchFilterKey,string>>;
 keyword=keyword.replace(/\s+/g," ").trim();
 if((values.frequency||values.crossover)&&/^(?:skills?|questions?)$/i.test(keyword))keyword="";
 return {keyword,filters,values,conflicts};
}
export function removeSearchFilter(query:string,key:SearchFilterKey){
 let result=query;for(const f of parseNaturalSearch(query).filters.filter(f=>f.key===key).reverse())result=result.slice(0,f.start)+" "+result.slice(f.end);
 return result.replace(/\s+/g," ").trim();
}
export function replaceSearchKeyword(query:string,keyword:string){
 const selected=parseNaturalSearch(keyword);
 const modifiers=parseNaturalSearch(query).filters.filter(f=>!selected.values[f.key]).map(f=>query.slice(f.start,f.end));
 return [...modifiers,keyword].filter(Boolean).join(" ");
}
