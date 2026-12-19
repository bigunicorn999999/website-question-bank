# Orbit Maps

[Open a course](https://bigunicorn999999.github.io/website-question-bank/?atlas=1) or choose **Maps** in the Question Bank. Choose a course in the upper left. Each course has its own sky. A star opens one map with units and topics. If the course is empty, select a suggested outline and confirm **Create map**, or start with **New map**. Suggestions are generated from the current question catalog. They never create records on their own.

## Study flow

1. Use the account button on both devices and select the same Google account. Check that the workspace reports **Synced**. Work created before signing in stays on that browser until you explicitly choose **Copy local items**.
2. Add a unit and use its plus button for topics. Use **Edit** for color, symbol, name, parent, note and tags. Enter new tags separated by commas. Reuse the same tag on two topics to see related items across units and maps in a course. Use Maps → Tags to rename or recolor a tag.
3. Choose **Questions** on a unit or topic. Select a question to link it. Opening a linked question returns you to the existing bank and its normal answer and progress controls. The small branch control on a question links it back to a map.
4. On Android, open Maps from the Orbit library or toolbox. Select a unit, topic or practice item and tap **Open in Orbit**. Link the open notebook or create a practice canvas inside the chosen notebook folder. Reopening that item offers the linked notebook. The file association belongs to this Android installation.
5. To share a preview, use **Save page preview for Maps** in the native study menu. Save the JPEG, then select it under **Add preview** on the topic and confirm. Replace the preview after further writing. Only the selected compressed image syncs. On PC, **Copy tablet link** gives you the topic URL to open on the tablet.

## Interaction and visual preferences

- Keep coursework in the existing bank and native handwriting in the Android editor. Keep the map universe free of sidebars, persistent instructions and sample ink.
- Give each course a distinct center with a tilted hot disk, a dark shadow, fine lens detail and a slowly moving highlight. Use a restrained halo, continuous orbit trails and a star field that moves with the pointer. Pause the orbit on hover and show a short branch preview. Touch and keyboard users can open the same branches directly.
- Use the bank's palettes, including monochrome, independent accent and nebula colors, stars, nebula clouds and meteor showers. Keep surface choices consistent with the existing instrument, smoked glass, liquid glass and borderless styles. Motion, speed, glow and label visibility can be set from the workspace. Respect reduced motion.
- Prioritize the 12 by 25 tablet pane alongside desktop. Keep settings in scrollable dialogs. Use a compact vertical tree below 660 CSS pixels, retaining the wide layout's saved positions for desktop and landscape. Pan, pinch or use zoom and fit controls. Desktop and landscape support dragging nodes. Search and the map list remain available at every zoom.
- Preserve Question Bank navigation, planner and review behavior outside the map. Keep writing, erasing, selection, local undo and front buffering independent of network callbacks and map animation.

## Maintenance

| Area | Responsibility |
| --- | --- |
| atlas-core.js | Validate and store a record per map, unit, topic, tag, practice item, preview and preference set. Keep account caches separate from guests. |
| atlas-cloud.js | Use the current Question Bank Firebase session. Merge changes by revision and operation ID. Retry offline writes after reconnection. |
| atlas.js | Course catalog, question IDs, dialogs, touch gestures, graph layout and action handling. |
| atlas-sky.js and atlas.css | Cache large sky layers, animate the orbit when visible and isolate map controls from bank styles. |
| themes.js, orbit.js, universe.js | Share the active course, apply appearance settings and pause the covered bank scene. |
| progress-sync.mjs | Keep question progress under existing owner checks. Retry without the optional review date if older rules reject it. |
| OrbitWorkspace.kt | Open the browser-backed workspace, validate opaque topic links and handle explicit local JPEG export. |

The shared website runs in a browser-backed Android tab so Google sign-in uses the browser session. The narrow embedded reader remains separate. No password, token, ink file or notebook address belongs in a map link. The Android development package is com.xnotes.orbit.debug. Coordinate the intent package with any future release build.

Maps use the same owner-only collection as the planner under a reserved __orbit_atlas_1__ prefix. Each draft stays inside the existing size limit. A preview is one JPEG data URL under 47,000 characters. Browser storage is finite. Keep originals in Orbit and back up notebooks independently. Sync is per record. Concurrent edits to two different topics combine. Edits to the same record resolve by revision, then operation ID. Deletions are tombstones. A large imported outline can appear in stages as batches arrive.

Run `node --test tests/orbit-maps.test.cjs`. The tests use an in-memory database. For a release, also sign in using the same test account in two independent browsers, edit both ways, check account switching, verify a real question's progress and open a practice canvas on Android. Verify that a handwritten change stays local until a replacement preview is selected.
