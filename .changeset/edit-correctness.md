---
'@techsquidtv/canvas-timeline-core': minor
---

**BREAKING:** Some edit commands now produce different results. Remove any code that repositions clips after a start `ripple-trim`, and do not rely on edits placing clips before timeline zero.

- `ripple-trim` on a clip's start now keeps the clip in place and shifts later clips by the change in duration. It previously opened a gap or overlapped the next clip.
- Moves, slides, inserts, and overwrites stop at timeline zero. Linked and grouped clips keep their relative offsets.

Also fixes several editing results:

- `slide` respects locks on linked clips, and grouped inserts and overwrites respect `minStart` and `maxEnd`.
- Insert and overwrite previews report the snap that positioned the clip, including end-edge snaps.
- Linked clips no longer snap to their own partners while moving.
- Clips split off by an insert or overwrite are no longer selected.
- Removing a track cancels an active edit preview, so the removed track is no longer drawn.
