import { describe, expect, it, vi } from "vitest";
import { signCurrentShadowAssets } from "../supabase/functions/shadow-publication-assets/sign";
import { isDirectOriginalAsset } from "./questionData";

const row={question_id:"one",question_path:"exact/question.png",mark_path:"exact/mark.png"};
describe("published shadow signing",()=>{
 it("reserves direct Storage fallback for original assets",()=>{
  expect(isDirectOriginalAsset("questions/original.png")).toBe(true);
  expect(isDirectOriginalAsset("questions/draft.png","intake")).toBe(false);
  expect(isDirectOriginalAsset("questions/withdrawn.png",null,"withdrawn")).toBe(false);
  expect(isDirectOriginalAsset("questions/published.png",null,"published")).toBe(false);
  expect(isDirectOriginalAsset("shadow-paper-intake/paper/set/user/bundles/hash/crop.png")).toBe(false);
 });
 it("signs only authorized paired paths and caps expiry at five minutes",async()=>{
  const authorize=vi.fn().mockResolvedValue([row,{...row,question_id:"second"}]);
  const sign=vi.fn().mockResolvedValue([
   {path:row.question_path,signedUrl:"signed"}, {path:"arbitrary.png",signedUrl:"ignored"},
  ]);
  await expect(signCurrentShadowAssets(["one","second","not-visible"],authorize,sign))
   .resolves.toEqual([{path:row.question_path,signedUrl:"signed"}]);
  expect(sign).toHaveBeenCalledWith([row.question_path,row.mark_path],300);
 });
 it("drops both URLs if withdrawal happens during signing",async()=>{
  const authorize=vi.fn().mockResolvedValueOnce([row]).mockResolvedValueOnce([]);
  const sign=vi.fn().mockResolvedValue([{path:row.mark_path,signedUrl:"discard"}]);
  await expect(signCurrentShadowAssets(["one"],authorize,sign)).resolves.toEqual([]);
 });
 it("does not sign any path for a denied caller",async()=>{
  const sign=vi.fn();
  await expect(signCurrentShadowAssets(["one"],async()=>[],sign)).resolves.toEqual([]);
  expect(sign).not.toHaveBeenCalled();
 });
});
