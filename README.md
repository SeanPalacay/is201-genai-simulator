# Generative AI in Higher Education: An Ethics Simulator

IS 201 Computer Ethics Final Project. Group: **The Anonymous Hackers**

A rule-based ethics simulator with three modes: **University Mode** (the institution sets policy), **Teacher Mode** (teaching), and **Student Mode** (assessment).
Score = 50 + main effects + plot twists, capped at 0–100.

This is a static website built with HTML, CSS, and vanilla JavaScript. It has no build step. Chart.js and Google Fonts load from a CDN.

## Files

| File | Purpose |
|---|---|
| `index.html` | Home: scenario text, the two modes, video |
| `simulator.html` | Simulator with the Student Mode / Teacher Mode switch, live chart, "Why the scores changed" |
| `how-it-works.html` | Scoring formula, all rules and plot twists per mode in IF–THEN–BECAUSE form, the no-perfect-score check, limitations |
| `references.html` | APA references, AI use declaration, contributions |
| `style.css` | Shared styles |
| `script.js` | Model data, calculation, and page logic (see section 1 for the rules) |

## Simulator extras

- **Latest change:** the line under the chart says which rule the last click fired, how each score moved, and whether a plot twist started or ended. For a moment the chart marks where each bar was and fades the bars that did not move.
- **Present view:** the button beside the presets hides everything except the simulator and goes full screen where the browser allows it. Press it again (or Esc) to leave.

## Timby the mascot

Timby is an original robot drawn as inline SVG by the `mascot()` function in `script.js` (the name comes from *timbang*, Filipino for "to weigh"). Timby has three moods (happy, neutral, worried) chosen by `coach()` from the current scores, and appears in the home page preview and beside the "Latest change" line in the simulator. To rename Timby, change the name in the `aria-label` inside `mascot()`.

## Icons and avatars

All icons and the two role avatars are original inline SVG drawings defined at the top of section 1 in `script.js` (`ICONS`, `AVATARS`). There are no image files or icon libraries to credit.

## Sound and motion

Click sounds, score tones, and plot-twist cues are generated in the browser (Web Audio API), so there are no audio files. The **Sound on / Sound off** button in the header turns them off and remembers the choice. Content fades in as you scroll, the header gains a shadow, and long pages show a progress bar and a back-to-top button. Animations switch off automatically for people who set "reduce motion" on their device.

## Deploy to GitHub Pages

1. Create a **public** repository and upload all files to the repository root.
2. Go to **Settings → Pages**. Under "Build and deployment", choose **Deploy from a branch**, then select `main` and the `/ (root)` folder.
3. After about a minute the site is live at `https://<username>.github.io/<repo>/`.

## Before submitting

- [ ] **Model change to approve:** Student rules R14 (E −5) and R15 (E +5) were added so Equity is moved by two decisions, not one. Revert them in `script.js` if the group disagrees.
- [ ] **University Mode to approve:** it is built from the group's first model. Point values were rounded to the ±5/10/15/20 scale, and effects on Equity, Time Efficiency (staff time), Sustainability and Privacy were added so every policy has a cost. Read the rules on the How the Model Works page and confirm the group agrees.
- [ ] **Teacher Mode addition to approve:** a sixth decision, "School AI policy" (rules R17–R19) and plot twist X7, was added so Teacher Mode includes an institutional policy. Remove the `D6` block and `X7` in `script.js` if the group disagrees.
- [ ] **Logo:** download https://up.edu.ph/wp-content/uploads/2020/01/UP-Seal.png, rename it `up-seal.png`, and put it next to `index.html`.
- [ ] **Video:** in `index.html`, put the YouTube video ID in `data-video-id=""`.
- [ ] **AI use declaration:** check that `references.html` describes your AI use accurately.
- [ ] Open the live link in a private window and test every page.

## Changing the model

Every rule lives in **one place**: section 1 of `script.js`, inside `MODES` (each option carries its main rule; `twists` holds the plot twists). The simulator, the rule tables, and the no-perfect-score check all read from that data, so a change there updates every page.
