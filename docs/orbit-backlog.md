# Orbit backlog

Completed items from this list and follow-up additions are checked off below.

## Antigravity handoff

### Observed in Chrome

- [x] **Map overlap after wheel zoom.** At 1482 × 830 with Crescent expanded, focus the weekly black hole, then wheel out toward the middle of the map. With 326 all-time and 180 weekly reviews, the left edge of the galaxy passes under the course arrows and the black hole reaches the zoom controls. Check intermediate scales and preserve intentional overflow at large totals. Both counts stayed correct.

### Code findings to reproduce

- [x] **Weekly progress across devices.** In `progress-sync.mjs`, the synced fields omit `reviewedOn`. Review a question, sync to a second browser and compare both figures and Weekly History. Also test reviewing a previously completed question on a different date. Preserve undated legacy records without assigning them today's date.
- [x] **Missing Crescent unit links.** In a chapter with multiple sections, mark a new question reviewed without changing chapters. In `orbit.js`, `rebuildWeeklyNav()` invalidates the tree but keeps `lastFocus`. Check that `.arc-units` is restored when the tree is rebuilt with unchanged focus.
- [x] **Stale week after midnight or sleep.** Leave Orbit open across local Saturday night into Sunday, then compare Weekly History with the black hole. In `orbit.js`, the timer and visibility handlers refresh counts separately from the navigation tree. Check that the sidebar and streak refresh without navigating.
- [x] **Sync startup retry.** On the hosted site, temporarily return an unsuccessful response for the sync config, then restore it. Early returns in `library.js` can leave `progressSyncStarted` set and block retries until reload. Offline previews intentionally disable sign-in.
- [x] **Weekly History color in Original.** Pick a monochrome or custom palette and change this week's progress. Check whether the folder header turns gold. In `orbit.js`, `rebuildWeeklyNav()` reads `options.orbitPalette` while `themes.js` supplies `options.palette`.

## Question practice

- [x] Keep weekly and all-time figures tied to saved progress through focus, zoom and recenter.
- [ ] Retain dated repeat reviews. All-time currently counts distinct questions marked reviewed. Unmarking a question lowers the total, and only the most recent review date is retained.

- [x] In single-question Focus mode, put the next-question arrow inside the question panel at the bottom right.
- [x] Move Focus beside Shuffle at the top. Shorten the search field to make room.
- [x] Give Cross out its own button. Make Shuffle, Cross out, and Focus independent toggles with clear on and off states.
- [x] Add a separate circular-arrows button to reshuffle without turning Shuffle off.

## Layout and color

- [x] Fix clipping and buttons that clash with the background, including Return to Orbit.
- [x] Align the ENGR and MATH 251 Final Review tabs with the other review tabs.
- [x] Refine the dark gray used in the dark blue theme.
- [x] Add a color chart for custom Orbit colors alongside the presets.

## Universe & Navigation

- [ ] Animate changes between study themes, including Orbit and Classic.
- [ ] Animate the return from the question bank to Home.

- [x] Black hole icon for the Orbit theme in Customize + gravitational warp transition when entering courses.
- [x] Crescent Orbit sidebar revamp with Customize option between Original and Crescent.
- [x] Automatic smooth scrolling when clicking a course/unit in the sidebar.
