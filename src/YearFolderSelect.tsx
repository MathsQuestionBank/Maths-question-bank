export const yearFolders=["Year 7","Year 8","Year 9","Year 10","Year 11"] as const;
export type YearFolder=typeof yearFolders[number];

export function isYearFolder(value:string):value is YearFolder {
 return (yearFolders as readonly string[]).includes(value);
}
export function optionalFolderOptions(existing:readonly string[]){
 const reserved=new Set(["all","unfiled","department resources",...yearFolders.map(name=>name.toLowerCase())]);
 const extra:string[]=[];
 for(const name of existing){
  const key=name.trim().toLowerCase();
  if(!key||reserved.has(key))continue;
  reserved.add(key);extra.push(name);
 }
 return [...yearFolders,...extra.sort((a,b)=>a.localeCompare(b,"en-GB",{numeric:true}))];
}
export default function YearFolderSelect({value,onChange,disabled,editing,existing=[]}:{value:string;onChange:(value:string)=>void;disabled:boolean;editing:boolean;existing?:readonly string[]}){
 const destinations=optionalFolderOptions(existing);
 // Retain a pending destination if the folder list is refreshed; its existence
 // is checked at save time before a worksheet can be filed there.
 if(value&&!destinations.includes(value))destinations.push(value);
 return <select className="save-year-folder" aria-label="Save to year folder (optional)" title="Choose a personal folder for this save" value={value} disabled={disabled} onChange={event=>{
  const next=event.target.value;onChange(destinations.includes(next)?next:"");
 }}>
  <option value="">{editing?"Keep current folder":"Folder (optional)"}</option>
  {destinations.map(name=><option key={name} value={name}>{name}</option>)}
 </select>;
}
