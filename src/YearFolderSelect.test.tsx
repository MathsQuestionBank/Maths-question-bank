import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import YearFolderSelect,{optionalFolderOptions,yearFolders} from "./YearFolderSelect";

describe("optional personal save destinations",()=>{
 it("always offers all five years and includes only distinct personal folders",()=>{
  expect(optionalFolderOptions(["Revision","Homework","year 7","Year 10","Unfiled","Department Resources","All","revision"])).toEqual([...yearFolders,"Homework","Revision"]);
 });
 it("keeps the default optional and keeps an editing destination unchanged when blank",()=>{
  const render=(editing:boolean)=>renderToStaticMarkup(<YearFolderSelect value="" onChange={()=>{}} disabled={false} editing={editing} existing={["Revision"]}/>);
  expect(render(false)).toContain('value="" selected="">Folder (optional)');
  expect(render(true)).toContain('value="" selected="">Keep current folder');
  expect(render(true)).toContain('value="Revision">Revision');
 });
});
