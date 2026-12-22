---
'@techsquidtv/canvas-timeline-core': patch
---

Fix several editing results:

- `ripple-trim` on a clip's start now keeps the clip in place and shifts later clips by the change in duration. It previously opened a gap or overlapped the next clip.
- Moves, slides, inserts, and overwrites stop at timeline zero. Linked and grouped clips keep their relative offsets.
- `slide` respects locks on linked clips, and grouped inserts and overwrites respect `minStart` and `maxEnd`.
- Insert and overwrite previews report the snap that positioned the clip, including end-edge snaps.
- Linked clips no longer snap to their own partners while moving.
- Clips split off by an insert or overwrite are no longer selected.
- Removing a track cancels an active edit preview, so the removed track is no longer drawn.
