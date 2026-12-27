import {describe,expect,it,vi} from "vitest";
import {questionsNeedingAssetRefresh, signQuestionAssets, retainQuestionAssetLinks, hasRenewedAssets, mergeRenewedAssetLinks, type BankQuestion} from "./questionData";
const fixtures=vi.hoisted(()=>({sign:vi.fn(),invoke:vi.fn()}));
vi.mock("./supabase",()=>({supabase:{storage:{from:()=>({createSignedUrls:fixtures.sign})},functions:{invoke:fixtures.invoke}}}));
const q=(id:string,extra:Partial<BankQuestion>={}):BankQuestion=>({id,questionPath:id+"/question.png",markSchemePath:id+"/mark.png",...extra} as BankQuestion);
const original=q("original"),other=q("other"),shadow=q("shadow",{shadowPaperId:"s",shadowPublicationState:"published"}),withdrawn=q("withdrawn",{shadowPaperId:"s",shadowPublicationState:"withdrawn"});
const catalogue=[original,other,shadow,withdrawn];
const minute=60_000,now=100*minute;
describe("independent image refresh",()=>{
 it("keeps fresh catalogue links and only renews shadows after three minutes",()=>{
  const times=new Map(catalogue.map(row=>[row.id,now-3*minute]));
  expect(questionsNeedingAssetRefresh(catalogue,times,now,false)).toEqual([shadow]);
 });
 it("renews selected originals, plus all shadows, without querying metadata",()=>{
  const times=new Map(catalogue.map(row=>[row.id,now-11*minute]));
  expect(questionsNeedingAssetRefresh(catalogue,times,now,false,new Set(["original"]))).toEqual([original,shadow]);
  expect(questionsNeedingAssetRefresh(catalogue,times,now,false)).toEqual([original,other,shadow]);
  expect(questionsNeedingAssetRefresh(catalogue,times,now,true)).toEqual([shadow]);
 });
 it("retains only identical links after metadata revalidation and discards withdrawn entries",()=>{
  const prior=[{...original,questionUrl:"retained"}, {...shadow,questionUrl:"revoked"}];
  const times=new Map(prior.map(row=>[row.id,now]));
  expect(retainQuestionAssetLinks([original,{...shadow,shadowPublicationState:"withdrawn"}],prior,times))
   .toEqual([{...original,questionUrl:"retained",markSchemeUrl:undefined},{...shadow,shadowPublicationState:"withdrawn"}]);
  expect([...times.keys()]).toEqual(["original"]);
 });
 it("does not mark partial results fresh; preserves only unexpired original links, not denied shadows",()=>{
  const incomplete=new Map([[original.questionPath!,"new"]]);
  expect(hasRenewedAssets(original,incomplete)).toBe(false);
  expect(mergeRenewedAssetLinks({...original,markSchemeUrl:"old"},incomplete,false).markSchemeUrl).toBe("old");
  expect(mergeRenewedAssetLinks({...original,markSchemeUrl:"old"},incomplete,true).markSchemeUrl).toBeUndefined();
  expect(mergeRenewedAssetLinks({...shadow,questionUrl:"old"},new Map(),false).questionUrl).toBeUndefined();
  const times=new Map(catalogue.map(row=>[row.id,now-12*minute]));
  expect(questionsNeedingAssetRefresh(catalogue,times,now,false,new Set(["original"]),new Map([["original",now+minute]]))).toEqual([shadow]);
 });
 it("never signs shadow or withdrawn paths directly, honours missing authorised assets",async()=>{
  fixtures.sign.mockResolvedValue({data:[{path:original.questionPath,signedUrl:"original link"}]});
  fixtures.invoke.mockResolvedValue({data:{assets:[]}});
  const result=await signQuestionAssets([original,shadow,withdrawn],900);
  expect(fixtures.sign).toHaveBeenCalledWith([original.questionPath,original.markSchemePath],900);
  expect(fixtures.invoke).toHaveBeenCalledWith("shadow-publication-assets",{body:{ids:["shadow"]}});
  expect([...result]).toEqual([[original.questionPath,"original link"]]);
 });
});
