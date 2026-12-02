import {it,expect,vi} from "vitest";
const {range,query}=vi.hoisted(()=>{const range=vi.fn();const query={select:vi.fn(),order:vi.fn(),range};return {range,query};});
vi.mock("./supabase",()=>({supabase:{auth:{getSession:async()=>({data:{session:{}}})},from:()=>query}}));
import {loadBankQuestions} from "./questionData";
it("loads older rows beyond the first thousand without altering review status",async()=>{
 query.select.mockReturnValue(query);query.order.mockReturnValue(query);
 const row=(id:number)=>({id:String(id),metadata:{image_status:"not_uploaded",crop_review:{mark:"approved"}},question_storage_path:"q",mark_scheme_storage_path:"m"});
 range.mockResolvedValueOnce({data:Array.from({length:1000},(_,i)=>row(i))}).mockResolvedValueOnce({data:[row(1000)]});
 const result=await loadBankQuestions();
 expect(range.mock.calls).toEqual([[0,999],[1000,1999]]);
 expect(result).toHaveLength(1001);expect(result[1000]).toMatchObject({id:"1000",imagePending:false,cropReview:{question:"unreviewed",mark:"approved"}});
});

it("publishes the first page before completing a 5001-record catalogue",async()=>{
 range.mockReset();
 const row=(id:number)=>({id:String(id),metadata:{},question_storage_path:"q",mark_scheme_storage_path:"m"});
 let release!:()=>void;
 const gate=new Promise<void>(resolve=>{release=resolve});
 range.mockImplementation(async(offset:number)=>{
  if(offset>0)await gate;
  return {data:Array.from({length:Math.max(0,Math.min(1000,5001-offset))},(_,i)=>row(offset+i))};
 });
 const first=vi.fn();
 const pending=loadBankQuestions(undefined,900,first);
 try{
  await vi.waitFor(()=>expect(first).toHaveBeenCalledTimes(1));
  expect(first.mock.calls[0][0]).toHaveLength(1000);
  expect(range.mock.calls).toEqual([[0,999],[1000,1999],[2000,2999]]);
 }finally{release()}
 const result=await pending;
 expect(result).toHaveLength(5001);
 expect(result.map(q=>q.id)).toEqual(Array.from({length:5001},(_,i)=>String(i)));
});
