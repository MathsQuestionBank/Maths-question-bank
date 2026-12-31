import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import ApprovedShadowGuidance from "./ApprovedShadowGuidance";

describe("teacher mark scheme preview guidance", () => {
 it("shows the approved correction as text beside the unchanged source image", () => {
  const html=renderToStaticMarkup(<div>
   <img src="original-mark-crop.png" alt="Original mark scheme"/>
   <ApprovedShadowGuidance guidance={{version:1,approvalEventId:42,
    sourceMarkSha256:"bf0ef07dbea28e9c66521182d9edd78ce1cdeeb9be69d73048b7fe831fef678a",
    text:"M1: 5(3y³ + 2xy²) or y²(15y + 10x). A1: 5y²(3y + 2x)."}}/>
  </div>);
  expect(html).toContain("original-mark-crop.png");
  expect(html).toContain("5(3y³ + 2xy²)");
  expect(html).toContain("y²(15y + 10x)");
  expect(html).toContain("Original mark scheme retained");
  expect(renderToStaticMarkup(<ApprovedShadowGuidance/>)).toBe("");
 });
});
