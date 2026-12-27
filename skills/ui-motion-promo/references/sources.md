# Sources

What each source said, and the rule it backs.

| Source | What it says | Backs |
|---|---|---|
| Remotion, CameraMotionBlur docs (remotion.dev/docs/motion-blur/camera-motion-blur) | Renders several time-offset frames and averages them; "destructive to colors"; costly | Use per-object directional speed blur instead (it lagged and ghosted in practice) |
| Jake in Motion, motion blur (docs.jakeinmotion.com) | "Too much motion blur can make small UI-style layouts feel soft"; use it only when things move fast | Blur only moving objects, scaled to speed, none when still |
| Tella, animated cursors (tella.com/blog/animated-cursors-for-screen-recordings) | Smooth the path; "movement tilt leans the cursor slightly"; "click spring shrinks the cursor on each click and springs it back" | Cursor rules |
| Screen Studio review (daveswift.com/screen-studio) | Records cursor separately, auto-zooms on clicks, adds motion blur | Cursor in screen space (its auto-zoom is not used: zoom read as generated) |
| Emil Kowalski, animations.dev guidance | Ease-out as default; custom cubic-bezier over built-ins, which "lack the punch"; UI moves mostly under 300ms | Easing curves and entry timing |
| Motion typewriter docs (motion.dev/docs/react-typewriter) | Real typing varies, pauses between sentences, slows on long words | Natural typing |
| Walnut typing simulation | Demo typing should run at a natural, human cadence | Natural typing |
| Disney principles for UI (animation-principles skills) | Ease in/out, arcs, follow-through, stagger, small anticipation and overshoot | Arcs on drags, staggered fills, landing overshoot |
| Agent Skills spec (agentskills.io) | `name` and `description` required; SKILL.md under 500 lines; references one level deep | This skill's layout |
| Claude design breakdown (webdesignhot.com/design.md/claude-ai) | Cream page, near-black text, clay accent; reply serif with Source Serif fallback | `chat-ui.md` colours and fonts |
| Higgsfield Astra paid-ad banner (static.higgsfield.ai/gpt-astra/astra-paid-ad-banner.mp4), studied frame by frame | Fast arrival with long ease-out, hover, drop; lists fill about 2 frames apart; placeholders resolve from a colour wash; camera never fully still; UI fills the frame height | Drag rhythm, fills, wash, camera, framing |
| Anthropic, Skill authoring best practices (platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices) | "Copy this checklist and track your progress"; "Run validator → fix errors → repeat"; pre-made scripts are "more reliable than generated code"; third-person description; references one level deep | The workflow checklist, the check-fix loop, `scripts/check-frames.sh`, this layout |
| Clarifying-question skills (ask-questions-if-underspecified) | "Ask 1-5 questions in the first pass"; numbered, short, multiple choice where possible | The one-message intake in step 1 |
| Remotion motion blur guide (remotion.dev/docs/motion-blur-guide) | Lists HTML-in-canvas blur, `CameraMotionBlur` ("layered blending can change colors and opacity") and Trail ("repeats earlier positions behind the current one") | Why the skill samples centred rather than behind |
| Remotion HtmlInCanvasMotionBlur (remotion.dev/docs/motion-blur/html-in-canvas-motion-blur) | Needs Remotion 4.0.529+, Chrome only; `samples` 1-64, `shutterAngle` | The upgrade note in Motion blur |
| Higgsfield Astra ad, measured with `scripts/measure-camera.py` | Camera still on the UI; each move slow-start, one fast frame (~200px), long settle; ~0.6s hold after a drop before moving | Camera curve, no zoom, hold after the drop |
| Higgsfield Ads Studio launch film (75s), studied shot by shot | 37 shots, ~2s each; 118 bpm music bed; status lines type in with a coloured front; no extra hit on cuts | Text streaming, sound placement |
| Streamdown animation docs (streamdown.ai/docs/animation) | Per-word `fadeIn` default 150ms, opacity only | Text arriving like LLM output |
| ChatGPT-4o-style image reveal (cssscript.com, progressive image loading) | Frosted blur first, then the image revealed top to bottom | Image build-up |
| AI loading UX (dev.to, SAP Fiori AI busy state) | Progress text tied to the user's request reads faster than a spinner | Status copy names what happens to their files |
| SaaS motion guides (trydemotion.com) | 60 fps, eased motion, slight spring settle | 60 fps renders, spring arrivals |
