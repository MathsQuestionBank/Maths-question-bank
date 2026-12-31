import { describe, expect, it } from "vitest";
import { readShadowMarkingGuidance } from "./shadowMarkingGuidance";

const hash = "bf0ef07dbea28e9c66521182d9edd78ce1cdeeb9be69d73048b7fe831fef678a";
const path = `shadow-paper-intake/2h/drafts/Q01/mark-${hash}.png`;
const metadata = { shadow_marking_guidance_v1: {
 version: 1, text: "Use 5(3y³ + 2xy²) for M1.", approval_event_id: 42, source_mark_sha256: hash,
} };

describe("approved shadow marking guidance", () => {
 it("reads versioned guidance only for its published, unchanged source crop", () => {
  expect(readShadowMarkingGuidance(metadata, path, true)?.text).toBe("Use 5(3y³ + 2xy²) for M1.");
  expect(readShadowMarkingGuidance(metadata, path, false)).toBeUndefined();
  expect(readShadowMarkingGuidance(metadata, path.replace(hash, "0".repeat(64)), true)).toBeUndefined();
 });
 it("rejects incomplete or unversioned metadata", () => {
  expect(readShadowMarkingGuidance({shadow_marking_guidance_v1:{...metadata.shadow_marking_guidance_v1,approval_event_id:null}},path,true)).toBeUndefined();
  expect(readShadowMarkingGuidance({shadow_marking_guidance_v1:{...metadata.shadow_marking_guidance_v1,version:2}},path,true)).toBeUndefined();
 });
});
