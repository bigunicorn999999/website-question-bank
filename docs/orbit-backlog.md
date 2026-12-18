# Orbit backlog

Completed items from this list and follow-up additions are checked off below.

## Visual audit, December 17

The following original observations were addressed in the December 17 release. Checkmarks indicate implementation. Chrome checks used a 1482 × 830 desktop and a 390 × 844 phone viewport. Orbit used Crescent, Liquid Glass and Nebula Clouds with empty local progress. The review samples were Easy Daily Integrals and MATH 251 Final Review. Some findings are design judgments.

### Readability and clipping

- [x] **MATH 251 Final Review, FR-001, dark.** The source text "Final Exam Practice Exam · Q1" is very dark teal on a dark gray rectangle. It is harder to read than any surrounding metadata.
- [x] **Final Review, dark.** The search placeholder and two first-card checkbox captions are much dimmer than their neighbors. The native gray checkbox squares also nearly disappear.
- [x] **Transition into light practice.** A bright native scrollbar appears at the right edge while the black hole still covers the screen. The center of the animation shifts left as the scrollbar appears.
- [x] **Phone, Final Review.** At the top of the page, the first question starts below the fold. Reset and Session settings take separate rows. Bookmarked, Original practice and Guide each occupy another row. The filters use three more rows.
- [x] **Phone, map.** The outer Semester I particle belt reaches the left screen edge. The most extended part disappears as particles rotate.
- [x] **Phone, Time Lens.** The top of the replay tray touches the bottom of the pan control. Their glowing outlines merge. Empty-history playback buttons are hard to distinguish.
- [x] **Customize, light bank.** The first Black & white swatch disappears into its pale button. The lightest Aurora dot has similar contrast.
- [x] **Planner.** The inactive weekday letters and dots are extremely dim compared with the streak badge.

### Rectangular fills and inconsistent shapes

- [x] **Easy Daily Integrals.** Hints summaries have their own opaque rectangular fill in both modes. Check the seam against the enclosing disclosure when expanded.
- [x] **MATH 251.** The MCQ tag is a small, nearly square block directly beside the topic. Its shape differs from the three rounded practice-set pills above.
- [x] **Final Review.** The vertical Guide tab uses a separate hard-edged panel at the far right. The same action also appears with a different shape in the question header.
- [x] **Practice header.** Copy, Guide and Save use smaller corner radii and thinner outlines than the controls directly above. The reshuffle icon has a different height from the adjacent dropdowns.
- [x] **Question tabs.** The count badges are small filled squares. When Bookmarked wraps, its badge and label occupy a second row alone above a full-width divider.
- [x] **Planner.** The constellation has a distinct black inset rectangle. It is most noticeable when a bright dust cloud is visible through the surrounding glass.
- [x] **Planner.** Month arrows and Add exam have squarer corners than the date cells and parent cards. The arrows are very small within their hit areas.
- [x] **Customize.** The galaxy color pickers are flat, rectangular native swatches beside rounded preview buttons. The glass strength range has a native blue thumb unlike the white map slider.
- [x] **Shanshui Customize.** A white native scrollbar cuts into the cream panel and visually squares off its right corners. A second page scrollbar is visible behind it.

### Spacing, hierarchy and state

- [x] **Desktop practice.** The title, counts, progress bar and Session settings cluster on the left, leaving a large unused area before Reset page progress. There is a second large gap above the tabs.
- [x] **Final Review navigation.** The topic numbers appear in the order 16.2, 16.7, 16.9, 16.8 and so on. The long 16.3 title wraps with "Integrals" alone on the next line.
- [x] **Dark Crescent.** The selected course creates a wide gray highlight while the selected chapter and topic use white glows. All three levels can look active at once.
- [x] **Crescent, long lists.** The straight sidebar scrollbar runs very close to the disclosure arrows and stands out against the curved guide lines. The page has a separate scrollbar.
- [x] **Orbit home, empty progress.** The all-time beam is much smaller than its caption and the weekly black hole. It can resemble a passing meteor.
- [x] **Home, dense orbits.** Course planets briefly merge with the central glow as they cross the star. Their individual outlines disappear during conjunctions.
- [x] **Desktop planner.** Empty streak and exam cards leave large blank columns beside the tall calendar. A bright cloud behind the exam card makes it appear lighter than the other two.
- [x] **Customize, scrolled down.** The heading and close button leave the viewport. The all-time colors caption can sit alone at the panel edge with all options below it.
- [x] **Customize, theme picker.** Classic uses a schematic placeholder while Orbit and Shanshui have illustrated thumbnails. The selected theme is indicated primarily by a thin outline.

### Additional breakpoint checks from the stylesheets

The release includes breakpoint and immersion adjustments. Chrome spot checks covered the 780 × 420 statistics bar, phone replay spacing, desktop planner and MATH 251 review. Other theme and viewport combinations still need hands-on verification.

- [x] At 510px height or less, the normal bottom statistics are hidden even when the map controls are enabled. Check the blank lower area when switching back from Time Lens.
- [x] Around 680–820px wide, opening navigation changes the visibility and positioning of the top-right tools. Check long breadcrumb text and the Planner tab against both theme buttons.
- [x] In Borderless dark practice, the background has a fixed low opacity. Compare Full and Subtle immersion for a perceptible difference.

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
