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

## Restricted runtime inspection (pilot)
The native loader renders static opaque triangle primitives with base-color factors, embedded buffers, affine transforms and verified same-origin SHA-256. It rejects images, textures, extensions, animations and skinning, caps input at 16 MiB and 16,000 triangles, and normalizes camera coordinates only. Review Y-up/Z-longitudinal orientation. A full glTF/PBR renderer and reviewed node replacement remain required for exact commercial configuration. No candidate has been approved or imported.

## Sourcing candidates (not approved)
- Dacia Logan MCV MK1 2006–2013 by Merc_TV: https://sketchfab.com/3d-models/dacia-logan-mcv-mk1-2006-2013-5870ef488734415bb74eb8f3232d42aa — page reports CC Attribution, 1.8M triangles / 1M vertices. Requires provenance/rights and brand review, substantial optimization, exact variant confirmation and geometry inspection; unsuitable as-is.
- Toyota Auris 2013: https://3dexport.com/3d-model-toyota-auris-2013-62078 — commercial licensing advertised subject to terms. No purchase or redistribution rights verified. Requires explicit browser distribution/derivative authorization and asset review.
- Khronos concept car: https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept — possible general renderer benchmark, not an exact vehicle; material variants extension unsupported by current native pilot.

## Pilot component replacement
For wheel previews, the registry anchor node names must designate the complete original replaceable mesh subtrees, not empty markers. Each position and XYZ Euler rotation is expressed in vehicle GLB world coordinates, metres/degrees. Product GLB origin is the reviewed mount reference; no auto scaling or mirroring. Runtime removes named subtrees, inserts product geometry, and fits camera using the original vehicle bounds. Missing, duplicate, nested, empty nodes or excessive triangles fail closed. The active listing and version-linked reviewed compatibility must both exist before the preview button appears. Preview is not engineering certification or an automatic purchase; product quantity and installation remain separate. No production assets have been approved yet.
