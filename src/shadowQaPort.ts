import { createShadowQaPort } from "./shadowQaClient";
import { supabase } from "./supabase";

export type { ReviewIntake } from "./shadowQaClient";
export const { readQaManifest, readQaImages, runShadowQa, listQaEvents, recordQaEvent } = createShadowQaPort(supabase);
export type QaManifest = Awaited<ReturnType<typeof readQaManifest>>;
