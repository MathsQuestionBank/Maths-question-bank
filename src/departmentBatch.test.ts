import {describe,expect,it} from "vitest";
import {departmentBatchMaxFiles,prepareDepartmentBatch} from "./departmentBatch";

const make=(name:string,type="application/pdf",text="sample")=>new File([text],name,{type,lastModified:100});
describe("department batch sharing",()=>{
 it("prepares papers and separate mark schemes without entering any fields",()=>{
  const files=[make("GCSE 2027 Foundation 2F.pdf"),make("GCSE 2027 Foundation 2F Worked Mark Scheme.pdf")];
  const batch=prepareDepartmentBatch(files,"prediction","Predicted 2027 rough guesses");
  expect(batch.rejected).toEqual([]);
  expect(batch.accepted.map(x=>x.details)).toEqual([
   {title:"GCSE 2027 Foundation 2F",description:"",category:"Predicted paper",stage:"GCSE Maths",folder_id:"prediction"},
   {title:"GCSE 2027 Foundation 2F Worked Mark Scheme",description:"",category:"Mark scheme",stage:"GCSE Maths",folder_id:"prediction"},
  ]);
 });
 it("accepts only supported files, avoids duplicate selections and respects the folder path",()=>{
  const work=make("Fractions worksheet.pdf");
  const batch=prepareDepartmentBatch([work,work,make("secret.txt","text/plain"),make("empty.pdf","application/pdf","")],"nested","Year 7 / Fractions");
  expect(batch.accepted).toHaveLength(1);
  expect(batch.accepted[0].details).toMatchObject({category:"Worksheet",stage:"KS3",folder_id:"nested"});
  expect(batch.rejected).toHaveLength(3);
 });
 it("rejects a too-large batch instead of confirming only the first entries",()=>{
  const files=Array.from({length:departmentBatchMaxFiles+1},(_,i)=>make("file "+i+".pdf"));
  expect(prepareDepartmentBatch(files,null,"Department Resources")).toEqual({accepted:[],rejected:["Choose up to 30 files at a time."]});
 });
});
