# Portfolio and toolbox objective

Build and maintain a polished, factual portfolio with useful browser tools. Keep it readable, responsive, keyboard-operable, and consistent across light and dark palettes.

## Completed first release
- [x] Seven useful utilities, local processing, explicit downloads, bounded inputs, errors and recovery.
- [x] Search across tools and projects; favorites/recent tools retain IDs only.
- [x] Direct tool links with no pasted text or file data.
- [x] More selectable decoder examples.
- [x] Device reduced-motion support; no manual animation toggle.
- [x] Matched collapsed preview cards and aligned disclosure controls.

## Continuation release
- [x] Keyboard-operable image comparison slider with a side-by-side alternative.
- [x] In-memory handoff from edited image to screenshot presentation.
- [x] Solid-color contrast checker and readable foreground suggestions.
- [x] Dedicated static tool pages with crawlable metadata and generated PNG share cards.
- [x] Background comparison worker, larger bounded inputs, cancellation, stale-output protection and measured processing time.
- [x] Opt-in offline resources with explicit update/reload, removal, and separate saved-preference clearing.
- Validation and release evidence: [TOOLBOX_VERIFICATION.md](TOOLBOX_VERIFICATION.md). PR #21 contains the validated continuation release and its exact merge revision.

## Everyday essentials extension
- [x] Text cleanup and word counts, everyday unit conversion, local password generation, and URL cleanup.
- [x] Eleven tools with six starting cards, categories, search, favorites, and an optional compact list.
- [x] A labeled demo image opens automatically in both image tools.
- [x] Source details are grouped under About this tool; identical destinations appear once.
- Acceptance: 63 browser tests and 37 unit tests passed on the implementation revision in PR #22.

## Completion gates
- Typecheck/build, unit tests, browser workflows and relevant contrast checks.
- Verify outputs: image dimensions/format, hashes, conversion math and literal text rendering.
- Exercise errors, reload, unavailable storage, mobile layouts, keyboard behavior and offline lifecycle.
- Merge/deploy validated work and record practical limits.

## Improvement loop
1. Identify a concrete user-visible defect or useful improvement.
2. Implement the whole workflow, sample input, limits and recovery.
3. Test normal/failure paths and review the rendered interface.
4. Fix remaining defects, publish verified work, and update the evidence.
5. Stop at a coherent release boundary. This file is a continuation plan, not a native Goal or background worker.

## Ongoing review areas
These are future quality checks, not unfinished items from the original continuation list:
- Real images and varied aspect ratios, color/orientation behavior, and keyboard-only use.
- Mobile browser storage eviction and offline updates across real deployments.
- Share-preview caches on external social platforms.
- Larger comparison performance across lower-powered devices.
- Keep language factual and avoid making input data persistent without a clear user choice.

## Principles
Useful and tested beats unsupported claims. Never present synthetic usage as real. Inputs are not analytics or search indexes. Follow current user direction before older design preferences.
