---
'@techsquidtv/canvas-timeline-react': patch
---

Fix several interaction results:

- `useTimelineClipNavigation` move and trim helpers apply the exact requested change instead of snapping back to a touching clip, and vertical navigation skips empty tracks.
- `TimecodeField` no longer commits a rounded value when an unedited field loses focus.
- Keyframes can be dragged to clip edges stored at another time rate.
- Dragging the vertical scrollbar's start handle to the top no longer throws on a rounding error.
- `useTimelineSelector` returns current state on its first render after all earlier subscribers unmount.
