---
'@techsquidtv/canvas-timeline-core': patch
---

Keep engine state consistent when content or input goes out of bounds:

- Horizontal scroll is clamped, with a `scroll:change` event, when an edit or track removal shortens the timeline or the viewport widens. It previously stayed past the end of the content.
- Resizing the viewport emits `render` when it moves the scroll position, so the canvas no longer keeps drawing the old one.
- `setInPoint`, `setOutPoint`, and restored In/Out points stop at timeline zero instead of storing negative times.
- `cutSelection` replaces the clipboard only when the clips are removed. A cut rejected by a locked track or an empty selection keeps the previous clipboard.
