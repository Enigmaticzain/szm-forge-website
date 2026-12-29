# SZM Forge · Inside the machine

[Visual brief](README.md) · [Compact frame](frames/03-compact.png) · [Help page](frames/help.png) · [Interactive timing study](examples/motion.html) · [12-second example](examples/motion.mp4)

Work in `Enigmaticzain/szm-forge-website`. Implement a complete visual redesign of the existing public website and customer portal on a fresh review branch from the latest `main`. Keep all current functionality. Preserve other work. Run the site, look at it, correct it and return a working preview with evidence. Leave merging, production deployment, sales and release activation to the owner.

**My first review will start halfway down the homepage.** I should see the inside of a working machine, understand the sentence next to it and be able to change what happens. I will scroll down to the drawing, the download or early-access area and the last line of the footer. Then I will open Help and Pricing. All of these screens must look like the same team designed them with equal care. A beautiful opening followed by ordinary content fails this brief.

SZM Forge is desktop engineering software in development. The LM-01 pen plotter is an illustrative engineering example. Let someone who has never used CAD understand how a design decision changes a machine. Make it obvious from the first screen what the software is and where to get it. Keep a direct path to downloads, pricing, help, account and support throughout. Visitors can skip the story.

## Start with the problem we can see

Review current main and the supplied references. The baseline for this brief is merged PR [#2](https://github.com/Enigmaticzain/szm-forge-website/pull/2), commit `69100ae`. Preserve newer work if the source has moved.

- In the 24-second review recording, around 0–3 s and 17–23 s the compact preview shows a large dark block, shiny spring-like thread and a Reset button. The useful explanation has left the frame. At 4–8 s the drawing and list read like documentation. At 9–12 s the signup box and footer could belong to any site. At 14–16 s the seam between the machine and the next heading is obvious. Reproduce these conditions at **650 × 575 CSS pixels**, including a short variant around 640 × 520. Treat them as real target sizes.
- In `web/src/styles/forge.css`, inspect the 520vh film, the stacked layout under 900px, annotations hidden at 720px and the auto-height override below 620px. In `web/src/components/ForgeExperience.tsx` progress depends on film height minus viewport height. That can compress the story or leave no usable scroll range. The labels also depend on the inspector being open. Solve these together.
- Inspect `nutRing`, `rebuildThread`, the section plane, `PaperSurface`, camera fit and the hardcoded outcome headlines. A torus and a round tube cannot explain thread engagement. The renderer already requests antialiasing and caps pixel ratio at 2. Increasing that number alone will leave the major visual problems intact.
- In `web/src/pages/HomePage.tsx` the film ends before `CarriagePlateDrawing`, the steps and `EarlyAccessForm`. In `web/src/components/Layout.tsx` a separate footer follows. Redesign that handoff as part of the story. Read `web/src/App.tsx`, `web/src/styles/styles.css`, `web/src/lib/travel.ts`, the actual route components, shared product data and tests before changing claims or behavior.

**Build in this order.** Capture the baseline. Prove the hardest three frames first at desktop and compact sizes — the working section view, the drawing becoming a part, and the release area meeting the footer. Then build the opening, connect every shot and finish all routes. Continue through implementation and checks in this task. If time is tight, simplify decorative effects and protect that scope.

## 1 · Direct six scenes with live words

Give each scene its own composition, a physical action, a short line that explains it and a still moment to read it. One recognizable amber measurement line travels through the experience. It begins as the missing distance, becomes a pointer into the mechanism, then a construction line and finally a print rule above the footer. Keep unrelated dimensions independent. A visitor should be able to follow the idea by looking at six paused frames.

### 01 / Meet the machine

**“What moves the pen?”**<br>
“SZM Forge is desktop engineering software for designing machines on your workstation.”

Open on a beautifully lit, complete three-quarter view of the LM-01, grounded on a graphite work surface. The viewer can trace the handwheel, supported shaft, bridge, pen and sheet in one glance. Give the machine most of the width, reserve quiet space for the headline and place a small “LM-01 · Illustrative mechanism” caption near the bed. Include **Download SZM Forge** when a verified release exists, otherwise **Request early access**. The other action is **Look inside ↓**. No loading curtain.

As the visitor moves forward, follow the pen down. Let the headline leave just as a machined collar catches the light. Keep the sheet still as the nib approaches. A fine ink line should already be visible on first paint.

### 02 / Find the gap

**“One millimetre short.”**<br>
“The pen needs to travel 5.00 mm. Four turns moved it 4.00 mm.”

These words describe the initial state. Use current values on return. Frame the tip, last stroke and target together in a bright macro on warm paper. The missing distance needs visible space. Draw a thin dimension with two witness marks exactly between the ink endpoint and the corner. Attach “1.00 mm short” to it in high-contrast live type. Keep a faint, precise reference to the target. Remove the large floating ring. Make the visitor wonder why the pen stopped.

Use the dimension leader to guide the eye up the pen mount to the carriage. **Follow the drive** also performs that transition with a keyboard or tap.

### 03 / Open it up

**“Inside the carriage.”**<br>
“The screw turns. The guide keeps the nut moving straight.”

This is the signature shot and it must happen on the normal scroll path. Stop the carriage. Show the cover screws backing out on their axes, lift the cover away, then move into a **longitudinal cutaway** through the nut and shaft axis. Keep enough of the outer shell and rail in view to explain exactly where we are. Hold the section across the middle of the experience. A one-frame fly-through fails.

First introduce a fine leader to the rotating **Lead screw**. Bring in **Travelling nut** when the bronze internal thread is readable. Point at the guide while explaining why the nut cannot spin. Limit to two leaders at one time. Give each a real target on the mesh. The caption, physical part and control must share the same viewport. Show the cutaway by default without requiring Inspect, orbit or hover.

Provide **Turn once**. In a clearly labelled one-turn detail, rotate the shaft exactly 360° and move the non-rotating nut and attached carriage by the selected lead. The label changes from “0.00 mm” through the live distance to “1.00 mm per turn” or “1.25 mm per turn”. Keep the rail fixed. Reset the local demonstration before the next play. Preserve the visitor’s selected programme. Use the same close camera for both pitches.

### 04 / Let the visitor change the result

**“Same four turns. Different travel.”**<br>
“Choose a matching screw and nut. Watch where the pen stops.”

Offer **1.00 mm pitch**, **1.25 mm pitch** and **Replay 4 turns** without a drawer. During a swap, briefly separate the matched components, change both thread profiles and seat them again. Return to the same origin. Hold the camera on a view of the cutaway and a synchronized magnified view of the nib on paper. On compact screens reserve a slim live stroke diagram beneath the mechanism. The pen tip draws as the nut advances. The wheel index and the measurement move together. Keep the target fixed.

Use the 2D study in `examples/motion.html` to understand timing. For a four-turn replay, start with **“The screw turns.”** as the index mark leaves zero. Around the second revolution, transfer the highlight to the pen linkage and switch to **“The pen follows.”** When the wheel actually stops, give the result. Drive those cues from the mechanism state, so changing a setting or interrupting a replay cannot leave the previous sentence behind. The supplied PNGs set the visual standard. The schematic only shows cause and timing.

After motion stops, return to the exact macro from 02. At 4.00 mm show the shortfall. At 5.00 mm the ink meets the corner, the dimension collapses and **“The corner closes.”** appears. A longer stroke continues visibly past the target with its actual distance. Let the user reverse the choice immediately. No autoplay loop, automatic success, confetti or scroll reset. Offer a clear way onward even when the visitor keeps the original pair.

### 05 / Turn the drawing into a part

**“From line to part.”**<br>
“Trace the profile. Cut the slot. Fit the plate to the carriage.”

As the camera squares up to the page, let ivory paper fill the entire viewport. The measurement line becomes a construction line on an original drawing of the same carriage plate. Make the page feel like a drafter's desk in daylight. A thin amber rule travels across the drawing, revealing a brushed aluminium solid in perfect registration. The profile acquires thickness, the slot opens and the corner counterbores catch light. Pull back enough to show the plate seating on the actual carriage. The local heading and explanation change with each operation.

Build **Sketch / Solid / Fit** as three keyboard-selectable stops on a scrubber. Each stop has one active sentence and an aligned visual. Use one parametric outline for drawing, section and solid, with common scale and camera. Remove the detached three-step list. Check scale carefully. The former SVG puts a 72-unit “5.00 mm” span on a 420-unit “84.00” plate. At that scale 5 mm spans 25 units. The pen's travel does not define an arbitrary plate feature. Omit the unrelated dimension, scale claim or tolerance unless the geometry supports it.

Introduce the product here. Show real approved Forge footage or a verified screen capture if the repository contains it. Otherwise label the interactive study “Illustrative workflow” and link **Explore SZM Forge** to `/product` and **Try your first project** to `/help/first-project`. Avoid inventing desktop UI or promising simulation capabilities. The study itself must remain visually complete.

### 06 / Finish at the workbench

**“Get the next build.”**<br>
“We’ll email you when a build is ready.”

Leave the camera directly overhead. The plate settles into a fine drawing on a warm sheet. The knurled pen comes to rest alongside it. Move the sheet to one side so the dark work surface becomes quiet space for a beautifully typeset release area. Keep a real email field, explicit unchecked consent, privacy wording and **Join early access** integrated into the composition. When a build exists, replace that message and form with actual release data and **Download SZM Forge**. No false availability on loading or failure.

Below the release action, make **Download**, **Compare plans**, **Read a guide** and **Ask for help** a useful, ruled index. Focus or hover changes one adjacent technical detail in the drawing. Tap goes directly to the destination. Keep a complete still at rest. A line drawn by the pen becomes the footer rule. Finish with a large, deliberately spaced SZM Forge wordmark, short truthful prototype status, account and legal links, and **Back to top**. Do not leave a second generic footer underneath. Stop all motion while someone types and once the composition settles.

## 2 · Extend the design through the portal

One visual system, different layouts for different tasks. Use the same baseline grid, brand, typography, rules, focus treatment and mechanical illustration language. Use light, original, static or gently interactive part studies on utility pages. Keep the main 3D bundle off these routes. Put the task within reach on entry.

| Destination | Composition and interaction to build |
| --- | --- |
| `/product` | An illustrated engineering notebook. Let a visitor switch between a part, its assembly and a movement study. Pair each with one explanation and a truthful capability label. Keep the complete available, experimental and planned breakdown accessible, with real links into relevant guides. |
| `/download` | A release sheet with the recommended supported platform first, a small line drawing of the assembly and a clearly separated stable/preview index. Show OS, architecture, size, checksum with a usable copy action, install, uninstall, requirements and release notes. The empty state gets an equally composed illustration and early access. |
| `/pricing` | A precise comparison spread. Annual/monthly changes update aligned figures and the billing period together. Show the real total, currency and current availability. If sales are gated, explain that once, distinguish sample data and keep checkout unavailable. Preserve cancellation, signed-out redirect and error handling. |
| `/help` and `/help/:slug` | A searchable service manual. Put search first. On wide screens the selected guide has an adjacent useful diagram, such as install → verify → open. On mobile integrate it with that step. Keep guide links, deep links, no-results recovery, the bolt example and a visible path to support. Fix any stale guide reference to the old homepage calculator. |
| `/support` and `/account/tickets/:id` | A service sheet and a legible correspondence timeline. Use a small sectional drawing in the margin, persistent labels and clear states for submission, errors and ticket references. Preserve guest and signed-in workflows, privacy guidance, authentication and ticket ownership checks. |
| `/early-access`, `/signin`, `/signup`, `/verify-email`, `/forgot-password`, `/reset-password` | A quiet form on a drafting margin and one considered crop of the instrument. Use the margin to explain the next step. Show the form first on phones. Keep autocomplete, validation, verification and recovery intact. Avoid moving anything behind inputs. |
| `/account` and missing pages | A clean workstation record for real account data, access status, billing, devices and tickets as supported by the existing API. A 404 shows an open contour with one missing segment and useful return links. Every route gets deliberate loading, empty, error, success and narrow layouts where applicable. |

## 3 · Skills to apply during the build

### Industrial modelling and photography

Model the parts the camera will actually see. Replace the amber torus with a bored, captured bronze nut with matching helical internal flanks, wall thickness and seating faces. Build a continuous trapezoidal thread on a solid shaft with a crest, root and coherent normals. Use the same hand, lead and phase in both parts. Section the near wall of the nut and housing along the shaft. Keep the shaft intact. Make the cut boundaries solid with real section faces. A transparent box, a global clipping plane through the entire machine or a floating exploded stack will not show the engagement. Show bearing races and the supported shaft at the ends where visible. Keep all other detail subordinate.

Use small functional features to catch light — chamfers, counterbores, recessed hex sockets, stepped collars, knurling, credible joint gaps and restrained engraving. Give brushed aluminium broad highlights, steel tighter highlights, bronze a warm edge and graphite a matte finish. Use carbon fibre only where it belongs. Build long studio reflections with a broad key, strip rim, dark flags and soft grounding shadows. Inspect at 100% size. Keep the thread flanks and ink sharp. Avoid haze, heavy depth of field, bloom, chrome everywhere and noisy procedural surfaces.

### Camera, typography and timing

Use a shared scene timeline for pose, section depth, part visibility, active sentence, label anchors and progress. In a typical scene use the first 20% to move, the middle 60% to read and manipulate and the final 20% to transfer attention. Give the cutaway more time. At rest the camera stops. Use normal scrolling, reversible motion, explicit chapter links and a skip action. Avoid scroll traps and wheel interception. Manual choices survive scrolling in either direction.

Compose each keyframe for the actual canvas bounds. The opening is a wide silhouette, the gap is a paper macro, the cutaway fills the centre, the comparison is aligned, the workshop reverses the layout and the last scene is overhead. Avoid six repetitions of the same split screen. Project anchors after camera matrices update. Offset leaders from the mesh, resolve collisions with controls and hide occluded labels with a useful inline alternative. Reveal words with the event they explain. Avoid paragraph fly-ins, typewriter effects and per-letter noise.

Use real, selectable HTML with one stable H1 and meaningful section headings. Start with a loaded wide grotesk and a restrained mono for dimensions. Verify actual glyphs and fallback fonts, including offline Linux. Aim for 16–19 px body text, short lines, tabular numerals and high contrast. Keep the existing mark. Let graphite, ivory, real metal and a single amber accent do the work. Avoid badges, generic feature tiles, ornamental HUD graphics, slogan filler and unnecessary paragraphs.

### Responsive motion and sharpness

- At 650 × 575 budget roughly 56px for navigation, 100px for title and explanation, 300px for the visual and 100px for the result and action. Reflow as needed. At short heights use chapter-sized compositions with inline controls and manual steps. If the copy grows, allow natural height. Give each scene its own visible caption and interaction. Never strand a giant canvas between text screens.
- At 390px wide, reframe the camera and keep a short heading above the subject and the key result just below. Use tap targets of at least 44px and one compact inline label when leaders would overlap. No hover dependency. Preserve touch scrolling. At 200% zoom prioritize legibility and natural flow.
- Size the drawing buffer from measured CSS dimensions and effective device pixel ratio, accounting for zoom and display changes, with a tested GPU budget. Log CSS size, drawing buffer size and effective ratio for the sharpness checks. Avoid CSS upscaling. Use antialiasing, mipmaps, appropriate anisotropy, sufficient radial subdivisions and tighter shadow bounds. Check paper detail in close-up. Prefer vector or procedural ink and projected DOM measurements over enlarging the current 1024 × 676 raster. Use a higher detail level for the threaded macro and lighter geometry for the wide shot.
- Start with a crisp matching still derived from the actual scene. Keep one active renderer, lazy-load assets, dispose replaced geometry, pause offscreen and stop rendering at rest. Restore full detail promptly after a temporary reduction during motion. Aim for smooth 60 fps on suitable desktops and usable 30 fps on midrange phones. Report what you measured and on which device. A still screenshot cannot establish frame rate.
- Respect reduced motion with discrete, meaningful poses, instantly updated controls and no forced camera travel. With WebGL unavailable use aligned original diagrams or renders for **every** chapter and the same accessible comparison. Keep navigation, forms, skip links, keyboard access, visible focus and status announcements usable.

### Mechanism and product integrity

Retain the typed React, Vite and Three.js stack. Separate scene geometry, shot definitions, UI and numerical state so each can be checked. Use `web/src/lib/travel.ts` as the source for settled results. Feed the pen, ink, nut, angle, measurement, copy, inspector and fallback from one consistent motion state. Keep planned values separate from current travel. During replay lift, reset, lower, drive, then announce the settled result once. Always use the actual selected turns in labels. Keep inspect, exploded view, section, wireframe, orbit, dimensions, turns, reset and replay accessible.

| Matched single-start pitch | Turns | Travel | What the viewer sees |
| --- | ---: | ---: | --- |
| 1.00 mm | 4 | 4.00 mm | 1.00 mm gap |
| 1.25 mm | 4 | 5.00 mm | Exact closure, no remaining marker |
| 1.00 mm | 5 | 5.00 mm | Same endpoint with another turn |
| 1.25 mm | 5 | 6.25 mm | 1.25 mm past target |
| 1.00 mm | 3.25 | 3.25 mm | 1.75 mm short, including the heading |

Use the existing range and quarter-turn precision. Distinguish the sheet limit from theoretical travel. Do not silently clamp one view. Avoid unverified collision, tolerance, AI or solver claims. Preserve server contracts, authentication, email consent, download checks, feature flags, subscription gates, legal text and entitlement logic. Never invent builds, pricing, customer logos, testimonials or dates. Keep the site international and compatible with its existing low-cost deployment. No new paid service.

## 4 · Show the result before calling it done

1. Run the repo's documented setup and `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. Add regression coverage for the five outcomes, replay interruption, compact scene progression, fallback and release states. Keep meaningful assertions when updating copy.
2. Capture the actual running site at **1440 × 900**, **650 × 575**, **640 × 520** and **390 × 844**. Inspect all six scenes, including the last two, at rest. Capture a high-resolution desktop cutaway at 2× device scale and inspect a 100% crop of the thread and labels. Provide before/after images of the compact cutaway and the lower half of the page.
3. Supply a continuous recording from top to footer, including opening the housing, turning once, switching the pair, seeing the result, scrubbing Sketch → Solid → Fit, reaching the release action, opening Help and returning. Show a reverse scroll and a compact pass. Check fast scrolling, resize, keyboard, touch, low motion and WebGL failure. Verify there is no viewport containing only an unexplained machine or detached marketing prose.
4. Open every route in `App.tsx` and check relevant signed-in, signed-out, gated, error and empty states using local fixtures. Show a compact contact sheet for Product, Download, Pricing, Help, Support, Account and one authentication screen. Do not send real emails, take payments or publish releases.
5. Review actual pixels, repair collisions, abrupt cuts, empty space, blurry surfaces, weak copy and any unchanged template page, then recapture. Report branch, files changed, checks, measured behavior and specific remaining limits. If the environment cannot render or record, say exactly what is unverified. Never present an art reference, a build log or a jsdom test as visual proof.

## Art references

Use the supplied [cutaway](frames/03-cutaway.png), [workshop](frames/05-workshop.png) and [closing composition](frames/06-closing.png) as lighting, hierarchy and composition targets. They are generated concept stills. The specification, verified app state and mechanism take priority over any generated text or geometry. Build the working machine in 3D, keep type live and create original responsive layouts. Do not ship these stills as a website or warp them to fake movement.

Study [Mechanical Watch](https://ciechanow.ski/mechanical-watch/) for how an isolated component returns to the whole, [Gears](https://ciechanow.ski/gears/) for how one input explains one outcome, and [Shapr3D](https://www.shapr3d.com/) for how a physical part connects to software. Use the principles with original assets and layouts. The brief is self-contained if external sites are unavailable.
