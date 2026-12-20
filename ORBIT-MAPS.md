# Orbit

[Universe](https://bigunicorn999999.github.io/website-question-bank/) opens the course sky. [Question Bank](https://bigunicorn999999.github.io/website-question-bank/?atlas=bank) goes straight to the existing questions. The Android app opens the same workspace beside the native navigation rail.

## Study flow

1. Select the account icon on both devices. On Android, finish Google authorization in the system browser and tap **Return to Orbit**. Use the same account on the web. Look for **Synced**. To move local maps to the account, choose **Copy local items**. Guest work stays separate until you choose this.
2. Each black hole represents a course. Use the course list to change courses or move them earlier and later in the orbit order. Drag diagonally, pinch or scroll to zoom, and twist with two fingers or hold Shift while dragging to rotate. The overview icon shows the full set. The house on the camera rail resets the view. Use the list, search and bottom buttons to navigate without catching moving objects. Pause animation when desired.
3. Select a star to enter its map. Suggested outlines are previews until you choose **Create map**. Alternatively choose **New map**, then add units and topics. **Edit** changes the symbol, color, name, notes, tags and parent. Tag two topics alike to connect them across units or maps. Use **Maps** then **Tags** to rename or recolor a tag. The main settings button opens Question Bank settings. The sliders on the camera rail include map motion, glow and names.
4. On Android, select a unit or topic and choose **Go to notes**. Pick or create the course canvas once. Pan and zoom to your notes, then choose **Set here** or use the bookmark icon to select an existing waypoint. Reopen the topic to jump there. **Set waypoint** adjusts the destination. Use the map icon by a saved waypoint to return. The map shortcut near a linked location returns to its topic. Different topics use different locations in the same course canvas. **Change canvas** changes the course association on this installation.
5. Use **Place map on course canvas** to insert the current graph as a snapshot. Expand folded branches before placing it. The lasso can move or resize the snapshot. Later map edits do not change existing snapshots.
6. To share handwriting, choose **Add preview** on a topic. With the editor open, select **Use current page** and confirm. You can also choose a JPEG, PNG or WebP. Review it and select **Save preview**. Replace the preview to share later changes. Only selected compressed previews sync. Editable ink, notebook permissions and waypoint links stay with the Android installation.
7. Open Question Bank from the app rail or the book button. Answer progress uses the bank's existing account. Questions do not create canvases or get assigned to map topics. Existing notes and legacy links are retained. With a notebook open, use the study controls to dock the workspace or expand it.

## Interaction and visual preferences

- Keep coursework in the existing bank and native handwriting in the Android editor. Keep the map universe free of sidebars, persistent instructions and sample ink.
- Give each course a distinct center with a tilted hot disk, a dark shadow, fine lens detail and a slowly moving highlight. Use a restrained halo, continuous orbit trails and a star field that moves with the pointer. Pause the orbit on hover and show a short branch preview. Touch and keyboard users can open the same branches directly.
- Use the bank's palettes, including monochrome, independent accent and nebula colors, stars, nebula clouds and meteor showers. Keep surface choices consistent with the existing instrument, smoked glass, liquid glass and borderless styles. Motion, speed, glow and label visibility can be set from the workspace. Respect reduced motion.
- Prioritize the 12 by 25 tablet pane alongside desktop. Keep settings in scrollable dialogs. Use a compact vertical tree below 660 CSS pixels, retaining the wide layout's saved positions for desktop and landscape. Pan, pinch or use zoom and fit controls. Desktop and landscape support dragging nodes. Search and the map list remain available at every zoom.
- Preserve Question Bank navigation, planner and review behavior outside the map. Keep writing, erasing, selection, local undo and front buffering independent of network callbacks and map animation.

## Implementation

| Component | Responsibility |
| --- | --- |
| atlas-core.js and atlas-cloud.js | Per-user records, revisions, tags, order, preview bounds, undo and Firestore updates |
| atlas.js and atlas.css | Course selection, maps, graph editing, search and navigation |
| atlas-sky.js | Worker-generated lens and nebula textures, cached star field, depth projection, touch and keyboard camera |
| orbit.js, orbit.css, themes.js, universe.js | Shared camera controls, live visual settings and suspension of covered scenes |
| library.js and progress-sync.mjs | Shared questions, progress, account and catalog fallback |
| orbit-login.html and orbit-account.mjs | Browser-only Google authorization with an ephemeral, encrypted return to the Android session |
| OrbitStudy.kt, StudyAssets.kt and StudyRoutes.kt | Activity-owned Android workspace, packaged site, scoped asset loading and message validation |
| CourseNavigation.kt | Native course selection, local waypoint associations and graph image import |

Android packages the same web sources with `tools/Import-Workspace.ps1 -Site <site-directory>`. Rerun it before building after website code changes. Question data refreshes separately over HTTPS. The last cached set or the bundled catalog is used if a fresh response is unavailable. A late download is for the next load. Cloud access, new sign-ins and uncached external illustrations require a connection. The helper page stays on GitHub Pages. Keep the Android package in the return intent consistent with the signed APK.

Graph records use the existing account's progress collection under the reserved `__orbit_atlas_1__` prefix. Changes to different topics combine. Concurrent edits to one record resolve by revision and operation ID. Deletions are tombstones. Each preview has a 47,000-character limit. Local storage is finite. Back up original notebooks separately.

Run `node --test tests/orbit-maps.test.cjs` and the Android `tools/Check-Orbit.ps1` suite. Use a test account for a two-device sign-in, map edits in both directions, account switching, actual progress updates and preview replacement. Exercise split mode with a pen, link and revisit two locations on one course canvas, then test an offline relaunch.
