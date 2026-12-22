---
'@techsquidtv/canvas-timeline-react': minor
---

**BREAKING:** The `useTimelineClipNavigation` move, trim, and move-to-track helpers apply the exact requested change and no longer snap. They previously snapped a nudged clip back to a clip it was touching. To keep snapping for keyboard edits, call `prepareSnapping()` from `useTimelineSnapping()`, then `moveClip()` or `trimClip()` from `useTimelineEditCommands()`.

Also fixes several interaction results:

- Vertical navigation in `useTimelineClipNavigation` skips empty tracks.
- `TimecodeField` no longer commits a rounded value when an unedited field loses focus.
- Keyframes can be dragged to clip edges stored at another time rate.
- Dragging the vertical scrollbar's start handle to the top no longer throws on a rounding error.
- `useTimelineSelector` returns current state on its first render after all earlier subscribers unmount.
