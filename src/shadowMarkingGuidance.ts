export type ShadowMarkingGuidance = {
 version: 1;
 text: string;
 approvalEventId: number;
 sourceMarkSha256: string;
};

// Guidance is shown only when its approved source crop is still the one in use.
export function readShadowMarkingGuidance(
 metadata: Record<string, unknown>, markPath: string | null | undefined, published: boolean,
): ShadowMarkingGuidance | undefined {
 if (!published || !markPath) return;
 const value = metadata.shadow_marking_guidance_v1;
 if (!value || typeof value !== "object" || Array.isArray(value)) return;
 const item = value as Record<string, unknown>;
 if (item.version !== 1 || typeof item.text !== "string" || !item.text.trim()
  || item.text.length > 4000 || !Number.isSafeInteger(item.approval_event_id)
  || Number(item.approval_event_id) <= 0 || typeof item.source_mark_sha256 !== "string"
  || !/^[0-9a-f]{64}$/.test(item.source_mark_sha256)
  || !markPath.endsWith(`/mark-${item.source_mark_sha256}.png`)) return;
 return { version: 1, text: item.text.trim(), approvalEventId: Number(item.approval_event_id),
  sourceMarkSha256: item.source_mark_sha256 };
}
