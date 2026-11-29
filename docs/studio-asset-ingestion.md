# Studio commercial 3D asset ingestion — v1

Issue #135. The initial runtime registry is deliberately empty: generic geometry is not OEM geometry.

## Asset intake
1. Identify one exact vehicle variant (manufacturer, generation, trim, market and model years); retain documented sources.
2. Acquire an original or licensed GLB with explicit commercial display and derivative-use permission. Record evidence and review date. No unapproved purchase or scraping.
3. Inspect dimensions, materials, transforms, units (metres), coordinate frame, and named anchors for wheels, exterior and cabin. Verify visual fidelity against reference material; document unsupported slots.
4. For a real merchant listing, confirm manufacturer commercial reference, geometry rights, version, dimensions and correct slot. Record stock/price independently of the geometry.
5. Document variant-to-SKU fitment (PCD, width, diameter, ET, bore, clearance, tyre/load/speed requirements where applicable). Only reviewed evidence is verified. Conflicting/rejected evidence blocks preview eligibility; unknown never becomes verified.
6. Add reviewed immutable assets under public/studio-assets and pin SHA-256. The runtime contract validates metadata format and rights declarations, NOT file content or the truth of those declarations. Before shipping real assets, add automated file hash verification, GLB validation, size limits, human geometry/licence review, a real renderer and device/browser QA.
7. Revalidation on asset/version change. Actual order flow must recheck current stock and price server-side.

## Important boundaries
- Current type contract and eligibility logic are a foundation, not a renderer, fitment certification, verified product or licensed asset.
- No generic body substituted as exact. No brand logo/asset without rights.
- Product price/availability from live marketplace listings only. No order or payment triggered by selecting an appearance.
- Exact vehicle identity must not include VIN, private garage ID or personal data in shared links.
- Pilot one exact car + one exact SKU, then extend to interior and other categories.

## Automated intake gate
The PR workflow checks registered GLB hashes, header/chunk layout, embedded buffer/image references, preliminary geometry/vertex and file budgets, active scene graph and unique named anchors. Only core GLB 2 assets (no extensions) are accepted initially. It is a limited preflight, not full glTF conformance or a security proof. Add official Khronos validation, image decoding limits, geometry and rights review, and real renderer testing before publishing assets. An empty registry passes without proving any actual vehicle coverage.
