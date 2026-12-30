# Landing and sign-in refinement — 19 September 2026

- Role cards use text above edge-to-edge artwork, with Google Material crop, bus, warehouse and basket icons.
- A shared decorative grid is used on the hero, closing CTA, guides and sign-in. It is stronger than the previous version, ignores pointer events on controls and suppresses ripple animation for reduced motion.
- Sign-in artwork fills the illustration panel without internal padding.
- Local Google authentication is configured in `apps/web/.env.local`. Start the API with `npm run api:dev` and the connected app with `npm run dev`. The callback origin is `http://127.0.0.1:5173`.
- The unconfigured static local preview links to that connected app. It does not embed or copy server credentials.
- Verified Supabase reports Google enabled and phone disabled. Existing authenticated access to the farmer dashboard works after starting the API. No user session was signed out, no new account was created, and no role permissions were changed.
- Hosted sign-in remains blocked by the absence of a deployed HTTPS AgriBridge API and production frontend configuration. A phone-number field alone would not resolve this dependency.

TypeScript/Vite build and six domain tests passed. Native control labels, mobile reflow and decorative grid isolation are checked in browser; a fresh full screen-reader or Lighthouse audit was not run for this refinement.
