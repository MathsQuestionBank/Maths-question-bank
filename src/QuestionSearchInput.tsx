import {parseNaturalSearch} from "./naturalSearch";
import {useEffect,useId,useMemo,useState} from "react";
import {suggestQuestionSkills,type QuestionSkillIndex} from "./questionSkillSearch";

export default function QuestionSearchInput({value,onChange,index,suggestionQuery=value,onChoose=onChange}:{value:string;onChange:(value:string)=>void;index:QuestionSkillIndex;suggestionQuery?:string;onChoose?:(value:string)=>void}){
 const id=useId();
 const [open,setOpen]=useState(false);
 const [active,setActive]=useState(-1);
 const suggestions=useMemo(()=>{
  const term=suggestionQuery.trim().toLowerCase().replace(/-/g," ");
  const commands=["Most frequent","Most frequent non-calculator","Most frequent calculator","Problem solving","Reasoning","Crossover skills","Most frequent crossover skills","Crossover non-calculator","Crossover calculator"];
  const commandTerm=value.trim().toLowerCase().replace(/-/g," ").replace(/\s+/g," ");
  const parsed=parseNaturalSearch(value);
  const matching=commands.filter(label=>{const normal=label.toLowerCase().replace(/-/g," ");return (!!term&&normal.startsWith(term))|| (!!commandTerm&&normal.startsWith(commandTerm))|| (!!parsed.values.frequency&&!parsed.values.calc&&!term&&normal.startsWith("most frequent"));});
  return [...new Set([...matching,...suggestQuestionSkills(suggestionQuery,index)])].slice(0,10);
 },[suggestionQuery,index,value]);
 const visible=open&&suggestions.length>0;
 useEffect(()=>setActive(-1),[value,index]);
 const choose=(label:string)=>{onChoose(label);setOpen(false);setActive(-1);};
 return <div className="cb-search-field">
  <input aria-label="Search questions, topics or skills" placeholder="Search questions, topics or skills…" value={value} role="combobox" aria-autocomplete="list" aria-expanded={visible} aria-controls={visible?id:undefined} aria-activedescendant={visible&&active>=0?id+"-"+active:undefined} autoComplete="off"
   onChange={e=>{onChange(e.target.value);setOpen(true);setActive(-1);}}
   onFocus={()=>setOpen(true)} onBlur={()=>{setOpen(false);setActive(-1);}}
   onKeyDown={e=>{
    if(e.key==="Escape"){setOpen(false);setActive(-1);}
    if(e.key==="ArrowDown"&&suggestions.length){e.preventDefault();setOpen(true);setActive(i=>Math.min(i+1,suggestions.length-1));}
    if(e.key==="ArrowUp"&&visible){e.preventDefault();setActive(i=>Math.max(-1,i-1));}
    if(e.key==="Enter"&&visible&&active>=0){e.preventDefault();choose(suggestions[active]);}
    else if(e.key==="Enter"){setOpen(false);}
   }}/>
  {visible&&<ul className="cb-suggestions" id={id} role="listbox" aria-label="Suggested skills">
   {suggestions.map((label,i)=><li id={id+"-"+i} key={label} role="option" aria-selected={active===i} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(label)}>{label}</li>)}
  </ul>}
 </div>;
}
