import type { ShadowMarkingGuidance as Guidance } from "./shadowMarkingGuidance";

export default function ShadowMarkingGuidance({ guidance }: { guidance?: Guidance }) {
 if (!guidance) return null;
 return <aside className="shadow-marking-guidance" aria-label="Approved shadow marking guidance">
  <strong>Approved teacher marking guidance · version {guidance.version}</strong>
  <p>{guidance.text}</p>
  <small>Original mark scheme retained · QA decision {guidance.approvalEventId}</small>
 </aside>;
}
