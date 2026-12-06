import {it,expect,vi,beforeEach} from "vitest";
const {range,query,sign,invoke}=vi.hoisted(()=>{const range=vi.fn(),sign=vi.fn(),invoke=vi.fn();const query={select:vi.fn(),eq:vi.fn(),in:vi.fn(),is:vi.fn(),order:vi.fn(),range};return {range,query,sign,invoke};});
vi.mock("./supabase",()=>({supabase:{auth:{getSession:async()=>({data:{session:{}}})},from:()=>query,storage:{from:()=>({createSignedUrls:sign})},functions:{invoke}}}));
import {loadBankQuestions} from "./questionData";
beforeEach(()=>{range.mockReset();query.select.mockReturnValue(query);query.eq.mockReturnValue(query);query.in.mockReturnValue(query);query.is.mockReturnValue(query);query.order.mockReturnValue(query);});
it("loads older rows beyond the first thousand without altering review status",async()=>{
 const row=(id:number)=>({id:String(id),metadata:{image_status:"not_uploaded",crop_review:{mark:"approved"}},question_storage_path:"q",mark_scheme_storage_path:"m"});
 range.mockResolvedValueOnce({data:[]}).mockResolvedValueOnce({data:[]}).mockResolvedValueOnce({data:Array.from({length:1000},(_,i)=>row(i))}).mockResolvedValueOnce({data:[row(1000)]});
 const result=await loadBankQuestions();
 expect(query.eq).toHaveBeenCalledWith("exam_papers.qualification","GCSE Mathematics");
 expect(query.is).toHaveBeenCalledWith("paper_id",null);
 expect(range.mock.calls).toEqual([[0,999],[0,999],[0,999],[1000,1999]]);
 expect(result).toHaveLength(1001);expect(result[1000]).toMatchObject({id:"1000",imagePending:false,cropReview:{question:"unreviewed",mark:"approved"}});
});

it("publishes a 100-record scoped maths page before completing a 5001-record catalogue",async()=>{
 const paper={id:"p",qualification:"GCSE Mathematics",exam_board:"Edexcel",series:"June 2025",paper_code:"1H",tier:"Higher"};
 const row=(id:number)=>({id:String(id),paper_id:"p",metadata:{},question_storage_path:"q",mark_scheme_storage_path:"m"});
 let release!:()=>void;
 const gate=new Promise<void>(resolve=>{release=resolve});
 range.mockResolvedValueOnce({data:[paper]}).mockImplementation(async(offset:number,end:number)=>{
  if(offset>0)await gate;
  // The final offset-zero request is the legacy null-paper query.
  if(offset===0&&end===999)return {data:[]};
  return {data:Array.from({length:Math.max(0,Math.min(end-offset+1,5001-offset))},(_,i)=>row(offset+i))};
 });
 const first=vi.fn();
 const pending=loadBankQuestions(undefined,900,first);
 try{
  await vi.waitFor(()=>expect(first).toHaveBeenCalledTimes(1));
  expect(first.mock.calls[0][0]).toHaveLength(100);
  expect(range.mock.calls).toEqual([[0,999],[0,99],[100,1099],[1100,2099]]);
  expect(query.in).toHaveBeenCalledWith("paper_id",["p"]);
 }finally{release()}
 const result=await pending;
 expect(result).toHaveLength(5001);
 expect(result.map(q=>q.id)).toEqual(Array.from({length:5001},(_,i)=>String(i)));
});

it("routes published shadow assets through the broker after progressive loading",async()=>{
 range.mockReset();sign.mockReset();invoke.mockReset();
 const original={id:"11111111-1111-4111-8111-111111111111",metadata:{},question_storage_path:"questions/original.svg",mark_scheme_storage_path:"marks/original.svg"};
 const published={id:"22222222-2222-4222-8222-222222222222",metadata:{},shadow_paper_id:"33333333-3333-4333-8333-333333333333",shadow_publication_state:"published",question_storage_path:"shadow-paper-intake/question.svg",mark_scheme_storage_path:"shadow-paper-intake/mark.svg"};
 range.mockResolvedValueOnce({data:[]}).mockResolvedValue({data:[original,published]});
 sign.mockResolvedValue({data:[{path:"questions/original.svg",signedUrl:"original-question"},{path:"marks/original.svg",signedUrl:"original-mark"}]});
 invoke.mockResolvedValue({data:{assets:[{path:published.question_storage_path,signedUrl:"published-question"},{path:published.mark_scheme_storage_path,signedUrl:"published-mark"}]}});
 const callback=vi.fn();
 const rows=await loadBankQuestions(callback);
 expect(rows[1].shadowPublicationState).toBe("published");
 await vi.waitFor(()=>expect(callback).toHaveBeenCalledTimes(1));
 expect(sign).toHaveBeenCalledWith(["questions/original.svg","marks/original.svg"],3600);
 expect(invoke).toHaveBeenCalledWith("shadow-publication-assets",{body:{ids:[published.id]}});
 expect(callback.mock.calls[0][0][1]).toMatchObject({questionUrl:"published-question",markSchemeUrl:"published-mark"});
});

it("scopes Further Maths by visible paper IDs and excludes unrelated rows",async()=>{
 const paper={id:"further-paper",qualification:"Level 2 Further Mathematics",exam_board:"AQA",series:"June 2025",paper_code:"1",tier:"Untiered"};
 range.mockResolvedValueOnce({data:[paper]}).mockResolvedValueOnce({data:[{id:"further-question",paper_id:paper.id,metadata:{}},{id:"unrelated",paper_id:"maths-paper",metadata:{}}]});
 const rows=await loadBankQuestions(undefined,900,undefined,paper.qualification);
 expect(query.eq).toHaveBeenCalledWith("qualification",paper.qualification);
 expect(query.in).toHaveBeenCalledWith("paper_id",[paper.id]);
 expect(rows).toHaveLength(1);
 expect(rows[0]).toMatchObject({id:"further-question",qualification:paper.qualification,examBoard:"AQA",paperCode:"1"});
});
it("does not query questions when the qualification has no visible papers",async()=>{
 range.mockResolvedValueOnce({data:[]});
 expect(await loadBankQuestions(undefined,900,undefined,"GCSE Statistics")).toEqual([]);
 expect(range).toHaveBeenCalledTimes(1);
});
