import {expect,it} from "vitest";
import {assertQualificationPublicationEnabled,qualificationPublicationProfile} from "./qualificationPublicationProfile";
import type {PilotManifest} from "./qualificationPilotIntake";

it("allows June 2024 Statistics 2H into owner review but blocks its publication",()=>{
 const questions=Array.from({length:11},(_,i)=>({number:i+1,parts:Array.from({length:i<4?4:3},()=>({}))}));
 const manifest={papers:[{exam_board:"Edexcel",qualification:"GCSE Statistics",specification_code:"1ST0",series:"June 2024",paper_code:"2H",tier:"Higher",questions}]} as unknown as PilotManifest;
 expect(qualificationPublicationProfile(manifest)).toBe("statistics-2024-2h-review");
 expect(()=>assertQualificationPublicationEnabled("statistics-2024-2h-review")).toThrow("review-only");
 expect(()=>assertQualificationPublicationEnabled("statistics-2024-1h")).not.toThrow();
 expect(()=>assertQualificationPublicationEnabled("pilot-2025")).not.toThrow();
});
