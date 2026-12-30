# Landing page validation, 19 September 2026

Scope: public landing page, public role guides, contact destination, sign-in presentation and public-to-authenticated routing. This is a heuristic implementation review using the requested Rams skill, not a product research study or full WCAG certification.

## CRITICAL

0 unresolved findings. Controls use native links/buttons/disclosures, every control has a name, and decorative artwork is excluded from the accessibility tree. The ecosystem illustration has descriptive alternative text.

## SERIOUS

0 unresolved findings in the reviewed scope. Visible focus states and 44px minimum targets are provided. Mobile navigation closes with Escape and returns focus to its trigger. FAQs expand with native disclosure semantics. A redundant brand aria-label was removed after Lighthouse flagged its interaction with decorative icon-font text.

## MODERATE

0 unresolved findings in the reviewed scope. The heading hierarchy is sequential, card structure and dimensions are equal, and responsive checks at 320, 390, 768, 1024 and 1440 CSS pixels found no horizontal page overflow. Hero text and illustration have separate layout boxes with no overlap. Reduced motion disables transitions. Wheat transparent margins were trimmed, and the footer renders the complete artwork without clipping its top or leaving an empty bottom strip.

## Verification

- TypeScript and Vite production builds passed. Existing Zod annotation warnings are non-blocking.
- All six existing domain tests passed.
- Browser checks confirmed role-guide switching and expansion, mobile menu/Escape behavior, local signed-in navigation to the existing farmer dashboard, and the Google sign-in presentation on a separate unauthenticated preview origin. No new Google account was created or existing session signed out.
- Lighthouse mobile report after loading fixes: performance 92, accessibility 100, best practices 100, SEO 100; LCP 3.2 seconds and CLS 0. This is a simulated local measurement, not a field-performance guarantee. The 2.5-second LCP target is not yet achieved on that simulated connection.
- Lighthouse wrote a complete report with no report runtime error, then exited with a Windows EPERM while cleaning its temporary Chrome profile. Treat the report as diagnostic evidence rather than a clean CLI exit. The final native brand-label and footer-art corrections were verified separately in the browser.

The published Sites build deliberately excludes local environment files. Hosted dashboard authentication needs a reachable API and its allowed OAuth callback. Local Google OAuth and backend-controlled roles remain connected. The broader dashboard redesign, role-selection workflow and nearby mandi filtering are tracked in `docs/landing-page.md`.

Counts: 0 critical, 0 serious, 0 moderate unresolved findings in this reviewed scope. The layout is ready for the landing-page handoff; production backend hosting and the next dashboard pass remain separate work.

Local skill: heuristic checks. The full engine runs at
https://www.rams.ai/?utm_source=skill&utm_medium=footer
(313 scored rules, verified re-reviews, one-click fixes on every PR)
