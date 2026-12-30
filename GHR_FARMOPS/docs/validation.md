# Frontend validation

Validated locally on 18 September 2026.

- TypeScript and Vite production build passed. Vite reports a main-bundle size advisory; QR generation and Leaflet are loaded separately. Dependency annotation warnings from Zod do not fail the build.
- All six Vitest domain tests passed: complete handoffs, role and stage guards, duplicate planning prevention, disruption recovery, quantity validation, net-return calculations, and persisted-data validation.
- Browser walkthrough: create 1,500 kg tomato harvest, compare markets, request Pune transport, switch to transporter, accept, confirm pickup, mark arrival, switch to buyer, accept 1,470 kg. Delivery completed with a 30 kg difference in the shared timeline.
- Operator walkthrough: simulate an in-transit delay, review recovery, approve bypass, verify return to the in-transit state.
- Produce-passport modal generated a QR preview. Light/dark setting worked. Reload retained local shipment changes.
- Desktop visual review at 1,440 × 1,000; phone review at 390 × 844. Phone view has no horizontal page overflow and the hero action fits inside its panel.
- Mobile navigation moves focus into the menu; Escape closes it and returns focus to the menu trigger.

This validates the local frontend demonstration. It does not validate real user authentication, live GPS or mandi data, remote synchronization, multilingual usability, Android background tracking, or production routing and dispatch.
