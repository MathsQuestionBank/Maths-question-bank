import type {resourceCategories,resourceStages} from "./departmentResources";

export type ShareDraft={title:string;file?:File;files?:File[];category?:typeof resourceCategories[number];stage?:typeof resourceStages[number];savedCopy?:true;error?:string};
export function shareDraftForFile(file:File):ShareDraft{
 return {title:file.name.replace(/\.[^.]+$/,"").slice(0,120),file};
}
