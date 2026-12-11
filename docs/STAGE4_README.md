# MediVoice — Stage 4 core development

This is the first implementation, based on the Stage 3 design. It includes FR-01 (picture communication), FR-02 (phrases), and FR-09 (message selection, replacement, clearing). Mongolian content is displayed. English translations are prepared but language switching is deferred to Stage 5.

## Run locally
From the MediVoice repository root, run `python -m http.server 8000` (or `py -m http.server 8000` on Windows) and open http://localhost:8000 .
Do not open index.html via file://; JSON is loaded through fetch.

## Review
1. Needs > Water: message appears.
2. Select Food: message updates and the selected card is marked.
3. Select Symptoms or Phrases: correct cards appear, previous selection clears.
4. Clear: message returns to empty and focus moves to the first card.
5. Tab / Enter / Space: navigate and select.
6. Resize the browser and confirm cards reflow.
7. Refresh: selected message is cleared.

Source is organized into HTML, CSS, JS, JSON and original SVG pictograms. No backend, analytics, remote speech, or patient data persistence. The sample healthcare wording and icons need review before real use. Stage 5 will implement pain, speech, settings and offline caching. Full WCAG/device testing belongs to Stage 6.

Automated validation here covers JS syntax, bilingual data parity, icon XML and a simulated DOM interaction test; actual browser review remains pending.
