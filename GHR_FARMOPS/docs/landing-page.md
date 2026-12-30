# Landing page implementation

The September 19 brief starts with the public landing page. The current pass adds `/`, `/guide`, and `/contact`, and connects every Dashboard link to `/dashboard`, which uses the existing Google OAuth gate and backend-assigned role. Existing role-specific URLs and `/auth/callback` remain available.

## Design decisions

Light surfaces, restrained forest-green controls, self-hosted Mukta, and the user's Indian folk-art illustrations. Design variance 3, motion intensity 2, visual density 3. The desktop page contains a text-first hero, a full-width illustration, four equal role cards, one closing action, and a footer with wheat at the bottom. Mobile uses one card per row and full-width actions. No invented impact statistics or testimonials.

The explicitly requested four-card grid, Google Icons, light appearance and supplied art override conflicting defaults in the named skills. Refined Web UI informed control proportions and spacing; High-end Visual Design informed spacing and contained button feedback; Design Taste informed hierarchy, literal copy, responsiveness and asset loading. UI Skills routed to `ibelick/fixing-accessibility`. Rams supplied the accessibility and visual review checklist.

References inspected: https://www.devl.dev/, https://coss.com/ui, https://fonts.google.com/icons, and https://developers.google.com/fonts/docs/material_symbols. Existing Radix components remain the dashboard foundation; the public page uses native links, buttons and disclosure elements.

## Assets

The supplied paths resolve to `C:/Users/udays/Downloads/AgriBridge_illustrations`. The original PNGs remain untouched. Responsive WebP exports preserve their transparency and composition.

| Asset | Export width | Bytes |
| --- | --- | --- |
| Ecosystem, mobile | 768 | 73,494 |
| Ecosystem, desktop | 1440 | 192,712 |
| Ecosystem, large display | 2172 | 352,996 |
| Farmer | 640 | 109,438 |
| Transporter | 640 | 66,514 |
| Operator | 640 | 47,458 |
| Buyer | 640 | 72,848 |
| Wheat, mobile | 768 | 94,412 |
| Wheat, desktop | 1600 | 309,472 |

The original ecosystem PNG is 2,014,722 bytes. The default desktop export reduces its size by about 90.4%; the mobile export reduces it by about 96.4%. The hero uses responsive sources, intrinsic dimensions and high fetch priority. Below-the-fold images load lazily. Maps, authentication, Radix dashboard styles and dashboard code are split from the initial landing bundle.

Google Material Symbols are served as a six-glyph local font subset. The icon family is licensed under Apache 2.0: https://github.com/google/material-design-icons/blob/master/LICENSE. The project's existing self-hosted Mukta files retain their package license.

## Deployment boundary

Published privately as Sites version 2 at https://agribridge-ai.udaysethi-200407.chatgpt.site. Sites enforces its own owner sign-in before showing the page. Source commit: `6f63984832966f1fec3dad7b90d5c4e7bc3967b7`. The project ID is persisted in `.openai/hosting.json`; reuse it for future updates. The isolated deployment checkout is `output/sites-source`, with its Vite output set to the root `dist` directory required by Sites. The main application retains its existing `apps/web/dist` build location. No GitHub push was performed for this pass.

The local API is currently `http://127.0.0.1:3000`. A published static frontend cannot treat that loopback URL as its production backend. The Sites version is built without local environment files and shows an honest sign-in-unavailable state until the production frontend is configured. Set the public `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and a reachable HTTPS `VITE_API_URL` at build time, and allow the published `/auth/callback` URL in the existing OAuth configuration. Do not bundle server-side credentials.

## Next dashboard pass from the brief

- Simple sign-in/sign-up followed by choosing Farmer, Transporter, Operator or Buyer. Reconcile this with the existing server-side role rules: new users are farmers, buyer/transporter roles require approval, and operator access is administratively assigned. A client-side selection must not grant privileges.
- Crop search and filters over the mandi API. After explicit location consent, prioritize up to four nearest districts or markets. Provide manual location selection and unavailable/denied-location states, and check available market coordinates before claiming distance sorting.
- Dark charcoal dashboard sidebar with a low-opacity repeating version of `C:/Users/udays/Downloads/leaf svg.svg`. Preserve the asset's author attribution (Royyan Wijaya / Noun Project).
- Replace Help & support with each role's own guide. Public role FAQs now exist at `/guide?role=farmer`, `/guide?role=transporter`, `/guide?role=operator`, and `/guide?role=buyer`.
- Migrate remaining dashboard icons to Google Material Symbols, and apply the new spacing, light surfaces and folk-art direction to each panel.
- Preserve the earlier requirements for trustworthy price timestamps, retry/offline states, role-aware access, English/Hindi/Marathi readiness and low-end device performance.

No role policy or live mandi API changes are included in this landing-page pass. The contact page uses the verified project repository until a contact email is provided.
