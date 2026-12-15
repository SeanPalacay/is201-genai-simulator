# Generative AI in Universities: An Ethics Simulator

IS 201 Computer Ethics Final Project. Group: **The Anonymous Hackers**
Scenario 4: Generative AI in Universities (institutional policy on GenAI in teaching, assessment, and admin).

A rule-based ethics simulator. The visitor plays a university student completing one graded assignment with generative AI, under the AI tool the university provides and the course AI policy.

- 7 decisions, 21 main rules, 8 plot twists (interactions), 6 indicators
- Score = 50 + main effects + plot twists, capped at 0–100
- All point values are hypothetical

It is a static website: HTML, CSS, and vanilla JavaScript, with no build step. Chart.js and Google Fonts load from a CDN.

## Files

| File | Purpose |
|---|---|
| `index.html` | Home: scenario, group members, live preview, video |
| `simulator.html` | The simulator: decisions, live chart, "Who gains, who loses", "Why the scores changed" |
| `how-it-works.html` | Scoring formula, point values, indicators, course concepts, every rule and plot twist, the no-perfect-score check, limitations |
| `references.html` | APA references, AI use declaration, contributions |
| `style.css` | Shared styles |
| `script.js` | The model, the calculation, and the page logic |
| `up-seal.png` | The UP seal for the header (add this file yourself) |

## Before submitting

- [ ] **Video:** in `index.html`, put the YouTube video ID in `data-video-id=""`.
- [ ] **Logo:** save the UP seal as `up-seal.png` next to `index.html`.
- [ ] **Read the rules and text** on the How the Model Works page and confirm the group agrees with them.
- [ ] **Open each reference** and confirm it supports the rules that cite it.
- [ ] Open the live link in a private window and on a phone, and test every page.

## Deploy to GitHub Pages

1. Upload all files to the root of a **public** repository.
2. Go to **Settings → Pages**. Choose **Deploy from a branch**, then `main` and `/ (root)`.
3. The site is live at `https://<username>.github.io/<repo>/` after a minute or two.

## Changing the model

Every rule lives in section 1 of `script.js`:

- `INDICATORS`: the six indicators
- `MODES.student.variables`: the seven decisions; each option carries its main rule
- `MODES.student.twists`: the plot twists
- `RULE_NOTES`: the source and assumption for each rule
- `SOURCE_FINDINGS`: what each reference shows

The simulator, the rule tables, the evidence table, and the no-perfect-score check all read from that data, so a change there updates every page.

## Extras

- **Timby the mascot** is an original robot drawn in code (`mascot()` in `script.js`). The name comes from *timbang*, Filipino for "to weigh". Timby's mood follows the scores.
- **Icons and the student avatar** are original inline SVG drawings (`ICONS`, `AVATARS`).
- **Sound** is generated in the browser. The "Sound on / Sound off" button in the header remembers the choice.
- **Motion** switches off for visitors who set "reduce motion" on their device.
- **Present view** on the Simulator page hides everything except the simulator, for the video demo.

## Light and dark theme

The site always opens in light mode, whatever the visitor's device setting. The sun/moon button in the header switches to dark for the current visit only. All colours are CSS variables at the top of `style.css`; the dark values are in the "Dark theme" section at the end of that file.
