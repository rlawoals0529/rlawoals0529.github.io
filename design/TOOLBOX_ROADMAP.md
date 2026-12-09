# Portfolio and toolbox objective

Build and maintain a polished, factual portfolio with useful browser tools. Keep the interface readable, responsive, keyboard-operable, and consistent across light and dark palettes.

## Authorized first release
- Seven utilities: palette playground, mouse setup calculator, image quick tools, text inspector, screenshot presenter, text comparison, file inspector.
- Search across tools and public projects; favorites and recent tools persist tool IDs only.
- Bookmarkable tool links contain tool IDs, never pasted text or file data.
- More selectable decoder examples.
- Local processing, explicit downloads, bounded inputs, clear unsupported-file errors.
- No manual animation toggle; respect device reduced-motion preference.

## Completion gates
- Typecheck/build, unit tests, browser workflows and relevant contrast checks.
- Verify actual output: file dimensions, hashes, image format, conversion math and literal text rendering.
- Exercise errors, reload, storage unavailable, mobile layouts and keyboard interactions.
- Merge/deploy only validated work; record release and remaining limitations.

## Improvement loop
1. Choose a concrete useful improvement supported by the current code and user intent.
2. Implement the complete workflow, limits, empty states, sample input and recovery.
3. Test normal and failure paths and check interface readability.
4. Resolve defects, publish verified work, and update this roadmap.
5. Stop at a coherent release boundary and report what is done and what remains. This file does not create a background worker or native ChatGPT Goal.

## Next candidates after the first release
- Image comparison slider and keyboard equivalent.
- File handoff from image editing to screenshot presentation.
- Palette contrast checker and explicit accessible foreground suggestions.
- Dedicated tool metadata and richer share cards.
- Improve diff handling for large inputs using a worker, with performance measurements.
- Add offline availability only with explicit cache update and data-clearing behavior.

## Principles
Prefer a small useful, tested capability over an unsupported claim. Never present synthetic usage or unverified outcomes as real. User inputs are not analytics or search indexes. Follow current user direction before older design preferences.
