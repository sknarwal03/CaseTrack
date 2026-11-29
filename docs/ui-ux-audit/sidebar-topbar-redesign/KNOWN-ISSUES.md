# Visual Defect Register and Remaining Differences

## Corrected in the transparent-cutout pass

| ID | Defect / root cause | Corrective change | Verification |
|---|---|---|---|
| V-01 | Scenic police artwork was applied as a full-height sidebar background, causing the scene to sit behind navigation. | Removed scenic background and overlay layers; added the supplied transparent PNG as a standalone, bottom-anchored shared sidebar image. | Browser checks confirm sidebar `background-image: none`, image loaded, transparent corners, and image below navigation. |
| V-02 | Fixed-width and fixed-height sizing could stretch the image when the remaining art stage was short. | Image now uses intrinsic dimensions with `max-width` and `max-height` constraints; browser scales it proportionally. | At every tested size, rendered aspect ratio differs from natural ratio by less than 0.0001. |
| V-03 | Sidebar flex space could be claimed by the artwork before confirming navigation fit. | Navigation is laid out before a shrinking art stage; compact nav spacing applies at short heights. Decorative art is hidden at heights of 440px and less. | All 8 visible nav items fit; sidebar has no independent scroll or horizontal overflow across the matrix. |
| V-04 | A shared `position: sticky` rule could override the existing mobile fixed drawer. | Retained the mobile fixed off-canvas drawer rule and tested drawer open/close. | Mobile drawer is viewport-height; Escape and backdrop close it; topbar begins at viewport top. |
| V-05 | The previous implementation used a raster scene and graduated overlay rather than an alpha cutout. | Removed the previous scenic background references and overlay pseudo-layer; sidebar background now follows `--page-bg`. | Theme matrix confirms no image background on the rail in either theme. |

## Remaining visual differences

- Desktop rail stays at the approved 244px. On compact mobile widths the existing drawer remains 280px (or viewport width minus its 56px backdrop margin) to preserve its established responsive behavior.
- At short viewport heights, the cutout scales down into the remaining space; it is hidden at 440px and below. Navigation remains visible.
- The updated dashboard content and synthetic profile differ from the supplied reference. Page-specific content was not changed.
- The browser screenshots use a synthetic authenticated user, so the profile name and role are test data.

No routes, navigation permission checks, search behavior, notification state, theme logic, profile/logout events, authentication, authorization, or Firestore operations were changed.
