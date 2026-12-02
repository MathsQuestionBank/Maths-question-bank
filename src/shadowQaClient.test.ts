import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createShadowQaPort } from "./shadowQaClient";

const paperId = "44444444-4444-4444-4444-444444444444";
const intake = {
 id: "abc38cf5-2b63-48ea-aeea-c58818873f61",
 original_paper_id: paperId,
 shadow_set: "Set SYNTHETIC",
 intake_manifest_path: "shadow-paper-intake/" + paperId +
  "/set-synthetic/11111111-1111-1111-1111-111111111111/bundles/" + "a".repeat(64) + "/intake.json",
};

function manifestReader(shadowSet: string) {
 const download = vi.fn().mockResolvedValue({ data: new Blob([JSON.stringify({
  version: 1, kind: "official-shadow", status: "awaiting-review", original_paper_id: paperId,
  shadow_set: shadowSet, assets: [], parts: [],
 })]), error: null });
 const client = { storage: { from: () => ({ download }) } } as unknown as SupabaseClient;
 return createShadowQaPort(client);
}

describe("private shadow QA client", () => {
 it("reads the manifest with the canonical set name used by staging", async () => {
  await expect(manifestReader("Set Synthetic").readQaManifest(intake)).resolves.toMatchObject({ assets: [] });
 });
 it("rejects a genuinely different set", async () => {
  await expect(manifestReader("Set Other").readQaManifest(intake)).rejects.toThrow("stored intake manifest is invalid");
 });
});
