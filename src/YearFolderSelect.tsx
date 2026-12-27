export const yearFolders=["Year 7","Year 8","Year 9","Year 10","Year 11"] as const;
export type YearFolder=typeof yearFolders[number];

export function isYearFolder(value:string):value is YearFolder {
 return (yearFolders as readonly string[]).includes(value);
}
export default function YearFolderSelect({value,onChange,disabled,editing}:{value:YearFolder|"";onChange:(value:YearFolder|"")=>void;disabled:boolean;editing:boolean}){
 return <select className="save-year-folder" aria-label="Save to year folder (optional)" title="Choose a personal folder for this save" value={value} disabled={disabled} onChange={event=>{
  const next=event.target.value;onChange(isYearFolder(next)?next:"");
 }}>
  <option value="">{editing?"Keep current folder":"Folder (optional)"}</option>
  {yearFolders.map(name=><option key={name} value={name}>{name}</option>)}
 </select>;
}
