# MediVoice — Stage 5 additional features

This update integrates the eight remaining functional requirements with the Stage 4 core.

- FR-03: front/back body map and equivalent text buttons, eight body regions.
- FR-04: 0–10 pain intensity, with numeric labels and illustrative faces (not a validated clinical faces scale). No selection is distinct from 0.
- FR-05: Web Speech API (matching localService voice only), Speak/Stop, text fallback.
- FR-06: Mongolian and English JSON resources; selected message translates without losing its semantic ID.
- FR-07/08: 100/150/200% type size and high contrast, keyboard focus and responsive layout.
- FR-10: service worker caches the explicit static asset allowlist after first successful installation, supports offline revisits to the root/index URL.
- FR-11: LocalStorage persists only language, font size and contrast. Patient state is never stored, cached or transmitted.
- Favicon and manifest provided.

## Run
From project root: python -m http.server 8000 (or py -m http.server 8000). Open http://localhost:8000.
The service worker requires localhost or HTTPS. First load requires online access and the offline-ready status. If the browser blocks/clears storage, the app may need another online load. Use a recent browser.

## Smoke checks (Node.js optional)
node tests/stage4-smoke.cjs
node tests/stage5-smoke.cjs
node tests/sw-smoke.cjs

These simulated tests passed in the creation environment. Also validated JavaScript syntax, matching translation keys, SVG XML, and the explicit cache list. Real browser, screen reader, actual voice playback, offline reload and device checks remain to be performed in Stage 6; no clinical validation is claimed.

## Local manual review
1. Select water; switch English/Mongolian; selection remains and message translates.
2. Open Pain; click a body region, choose 0 then 10; confirm the body region and level, then clear. Text buttons provide an equivalent selection path.
3. Test Speak and Stop if a language-matched local voice is available. If not, verify the explanatory notice and text fallback. Mongolian voices are not guaranteed.
4. Change font to 200% and high contrast; refresh and confirm the settings remain while the message is empty.
5. Wait until "Ready for offline use". In Chrome DevTools > Network, select Offline, refresh the root page and verify core text communication and language switching. Switch back to Online afterwards.
6. Test keyboard and narrow/mobile viewport. Inspect LocalStorage (only preferences) and Cache Storage (only static resources).

Before deploying a changed version, increment the service worker CACHE version (v1 -> v2 etc.) whenever application assets change, then verify the updated cache. The default app should be viewed from its root or index.html without query parameters.

Clinical language and symbols require professional/user review; MediVoice does not diagnose, treat, triage or call emergency services. Do not enter or distribute actual patient information.
