# AgriBridge UI reference extraction

## Design read

Farmer-first daily workspace, warm Indian agricultural identity, practical modern components. The redesign uses a folk-print system across every screen: Mukta typography, selective crop-specific medallions, forest-green ink, and square paper surfaces. Motion intensity remains low for operational actions.

The user's crop greens and two yellow shades take precedence over generic palette defaults. The illustrative cream scene is derived from the user's folk-art references. The screenshot with classical figures informs immersive composition only; its imagery is not copied.

## Inspected sources and extracted patterns

| Source | Observed pattern | AgriBridge adaptation |
| --- | --- | --- |
| [devl.dev App shell](https://www.devl.dev/c/layouts/app-shell) | Compact left navigation, selected row, count badges, workspace selector, profile anchored at the bottom; source view uses coss-related Orbit components | Farmer sidebar, role preview selector, active-shipment counter, bottom profile and support controls |
| [Beautiful UI Recommendation Card](https://www.beautifului.dev/#recommendation-card) | A concise recommendation followed by alternatives and explicit acceptance; alternatives interaction inspected in the rendered page | Net-return recommendation cards reveal all costs and require a separate transport confirmation |
| [Beautiful UI Task Rows](https://www.beautifului.dev/#task-rows) | Clear task state and secondary details in compact rows | Harvest list and shipment event rows with readable state labels |
| [Fluid Functionalism](https://www.fluidfunctionalism.com/) | Soft control surfaces, inset controls, restrained functional transitions, grouped navigation | Press feedback, selected filters, availability switch and consistent focus/hover states |
| [Radix Themes Button](https://www.radix-ui.com/themes/docs/components/button) | Accessible button variants, sizes and loading behavior | One shared action treatment with a print-like square corner treatment |
| [Radix Themes Segmented Control](https://www.radix-ui.com/themes/docs/components/segmented-control) | State-aware view switching | Harvest and shipment filters |
| [Radix Themes Dialog](https://www.radix-ui.com/themes/docs/components/dialog) | Focus-managed dialog, title, description and close action | Harvest, confirmation, passport, notification and settings dialogs |

The reference experiments' application code was not vendored: devl's source uses internal `@orbit/ui` imports rather than this project's package layout. This build extracts visual and interaction patterns into original components while using Radix Themes as the documented component foundation. It is reference-inspired, not a pixel clone or an installed devl.dev component pack. Beautiful UI's MIT license is published at https://www.beautifului.dev/license.

AI conversation, code-streaming, dot-matrix and refraction libraries in refined-web-ui were not imported because this first Farmer journey does not need those surfaces.

## Skills applied

- `refined-web-ui`: reference selection, live visual/interaction inspection, Radix documentation verification, coherent adaptation instead of mixing every library.
- `high-end-visual-design`: nested surface shells, calculated inner radii, quiet green-tinted depth, pill actions with nested arrows, intentional transition curves.
- `design-taste-frontend` and `design-taste-frontend-v1`: redesign audit, typography hierarchy, responsive layout, contrast, real art assets, and reduced-motion support. Their marketing-only layout prescriptions do not govern operational data screens.
- `ui-skills-root` routed to `ibelick/fixing-accessibility`: native form controls, accessible names, focus outlines, focus-managed dialogs, reduced motion and status announcements.
- `imagegen`: original project-bound farm illustration generated with the built-in image tool.

## Asset provenance

`apps/web/public/images/harvest-story.png` is original generated artwork, not a copied website asset. The full generation prompt is saved in `docs/harvest-art-prompt.txt`. It is a farm banner, not a screenshot of a UI.

Font: self-hosted Mukta for readable headings, controls, and data. Before regional-language rollout, bundle suitable Indic fonts and translated copy. Icons: Tabler Icons React, used consistently for product controls. The crop medallion atlas at `apps/web/public/images/crop-medallions.png` is original generated artwork, not an icon library asset.

## Theme and motion

The initial light theme matches the user's illustrated reference; Settings exposes a dark theme. Main actions retain one crop-green family, with yellow/ochre used for accents and status distinctions. All states have text labels. Animation is limited to opacity/transform entry and interaction feedback; reduced-motion preference disables it.
