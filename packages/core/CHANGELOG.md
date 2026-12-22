# @techsquidtv/canvas-timeline-core

## 0.9.0

### Minor Changes

- [#243](https://github.com/TechSquidTV/Canvas-Timeline/pull/243) [`d1c9525`](https://github.com/TechSquidTV/Canvas-Timeline/commit/d1c9525acf430485f84a72260e25eebcb27c3e90) Thanks [@KyleTryon](https://github.com/KyleTryon)! - **BREAKING:** Some edit commands now produce different results. Remove any code that repositions clips after a start `ripple-trim`, and do not rely on edits placing clips before timeline zero.
  
  - `ripple-trim` on a clip's start now keeps the clip in place and shifts later clips by the change in duration. It previously opened a gap or overlapped the next clip.
  - Moves, slides, inserts, and overwrites stop at timeline zero. Linked and grouped clips keep their relative offsets.
  
  Also fixes several editing results:
  
  - `slide` respects locks on linked clips, and grouped inserts and overwrites respect `minStart` and `maxEnd`.
  - Insert and overwrite previews report the snap that positioned the clip, including end-edge snaps.
  - Linked clips no longer snap to their own partners while moving.
  - Clips split off by an insert or overwrite are no longer selected.
  - Removing a track cancels an active edit preview, so the removed track is no longer drawn.

### Patch Changes

- Updated dependencies []:
  - @techsquidtv/canvas-timeline-utils@0.9.0

## 0.8.1

### Patch Changes

- [#244](https://github.com/TechSquidTV/Canvas-Timeline/pull/244) [`f0c414a`](https://github.com/TechSquidTV/Canvas-Timeline/commit/f0c414aab74ec974a2c7d73f70a9d7cde0a8c8f8) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Align ruler ticks, snapping distance, and visible-range values with clips when long timelines are zoomed out below 0.1 pixels per second.

- [#246](https://github.com/TechSquidTV/Canvas-Timeline/pull/246) [`f8a7ad4`](https://github.com/TechSquidTV/Canvas-Timeline/commit/f8a7ad42d00c4daa70cb8a53eb8ff51e2382f810) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Keep engine state consistent when content or input goes out of bounds:

  - Horizontal scroll is clamped, with a `scroll:change` event, when an edit or track removal shortens the timeline or the viewport widens. It previously stayed past the end of the content.
  - Resizing the viewport emits `render` when it moves the scroll position, so the canvas no longer keeps drawing the old one.
  - `setInPoint`, `setOutPoint`, and restored In/Out points stop at timeline zero instead of storing negative times.
  - `cutSelection` replaces the clipboard only when the clips are removed. A cut rejected by a locked track or an empty selection keeps the previous clipboard.

- Updated dependencies []:
  - @techsquidtv/canvas-timeline-utils@0.8.1

## 0.8.0

### Minor Changes

- [#234](https://github.com/TechSquidTV/Canvas-Timeline/pull/234) [`737c69c`](https://github.com/TechSquidTV/Canvas-Timeline/commit/737c69c7d6379d8d34f22270d6f27428187e137a) Thanks [@KyleTryon](https://github.com/KyleTryon)! - **BREAKING:** Undo and redo now emit a scrub when the restored timeline ends before the current playhead. Set an explicit sequence duration to retain a cursor in the empty tail.

- [#236](https://github.com/TechSquidTV/Canvas-Timeline/pull/236) [`0856cec`](https://github.com/TechSquidTV/Canvas-Timeline/commit/0856cec84069dcb9aa0ccc55f5e2bd7e31041fd9) Thanks [@KyleTryon](https://github.com/KyleTryon)! - **BREAKING:** Loading a timeline now rejects duplicate track IDs or duplicate clip IDs, matching the uniqueness requirement for added tracks. Assign unique IDs and update references in persisted documents before loading them.

- [#239](https://github.com/TechSquidTV/Canvas-Timeline/pull/239) [`571aed8`](https://github.com/TechSquidTV/Canvas-Timeline/commit/571aed89cf668ba4ebd3ad7327eddf149a6a4a16) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Align canvas tracks and drop indicators with engine hit testing for fractional track heights.

### Patch Changes

- [#233](https://github.com/TechSquidTV/Canvas-Timeline/pull/233) [`e7b14d9`](https://github.com/TechSquidTV/Canvas-Timeline/commit/e7b14d90bcf11659c11e36396af4b8caed02d999) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Preserve track placement when pasting multi-track selections, including overlapping audio and video clips.

- [#237](https://github.com/TechSquidTV/Canvas-Timeline/pull/237) [`923f225`](https://github.com/TechSquidTV/Canvas-Timeline/commit/923f225ba77ae2714bb520df4d77007c8ca5bb1d) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Reuse untouched rows and clips when preparing a move preview or committing a move.

- [#235](https://github.com/TechSquidTV/Canvas-Timeline/pull/235) [`a0e98e5`](https://github.com/TechSquidTV/Canvas-Timeline/commit/a0e98e523c46f2a79fea5f20af5faeaf86c7f635) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Return independently owned clip groups from public creation and lookup methods.

- [#238](https://github.com/TechSquidTV/Canvas-Timeline/pull/238) [`34e788e`](https://github.com/TechSquidTV/Canvas-Timeline/commit/34e788ea61e91fc1ec2260c431d4fa3d6ada6768) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Cull offscreen rows and clips before preparing canvas keyframe points and segments, and reuse property-sorted keys.
- Updated dependencies []:
  - @techsquidtv/canvas-timeline-utils@0.8.0

## 0.7.0

### Patch Changes

- [#222](https://github.com/TechSquidTV/Canvas-Timeline/pull/222) [`2076768`](https://github.com/TechSquidTV/Canvas-Timeline/commit/207676815064f0560939f749473f79e931a4d078) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Cache the timeline content end across playback, scrubbing, and viewport queries. Share the engine cache with playback and refresh it after content edits and history restoration.
- Updated dependencies []:
  - @techsquidtv/canvas-timeline-utils@0.7.0

## 0.6.0

### Minor Changes

- [#206](https://github.com/TechSquidTV/Canvas-Timeline/pull/206) [`90ab8ef`](https://github.com/TechSquidTV/Canvas-Timeline/commit/90ab8ef65fcbb772b865a985a505664bb6360192) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Split clips straddling single or grouped ripple insertions while preserving source offsets and keyframe curves. Split-off clips now appear in previews and emit `clip:created` events with reason `insert-split` and origin clip lineage.

  **BREAKING:** `ClipCreatedReason` includes `insert-split`. Update exhaustive switches and `clip:created` handlers to handle the new reason and use `originClipId` to identify the source clip.

### Patch Changes

- [#218](https://github.com/TechSquidTV/Canvas-Timeline/pull/218) [`1b15dbc`](https://github.com/TechSquidTV/Canvas-Timeline/commit/1b15dbc427d2431a9dcd4192111799bdb5bb107c) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Pause at the auto-end target when playback also enables looping, including when the target matches the timeline duration, content end, or Out point.

- [#207](https://github.com/TechSquidTV/Canvas-Timeline/pull/207) [`62983c5`](https://github.com/TechSquidTV/Canvas-Timeline/commit/62983c52ac6506f4cb5e2803031327f2c72f2592) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Fix `getFirstContentTime` returning the first matching clip in array order instead of the true earliest start when track clips are not sorted by `timelineStart` (for example when built from initial state or `addTrack`). Playback integrations that auto-seek to first content now land on the earliest matching clip.

- [#204](https://github.com/TechSquidTV/Canvas-Timeline/pull/204) [`434e765`](https://github.com/TechSquidTV/Canvas-Timeline/commit/434e765b7544fc5c70431a687188c0b8d4a52b81) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Clear crossed or collapsed In/Out points in individual setters and restored state, and pause loop playback when its restart point is not before the playback boundary to prevent stationary scrub event storms.

- [#203](https://github.com/TechSquidTV/Canvas-Timeline/pull/203) [`c2df09f`](https://github.com/TechSquidTV/Canvas-Timeline/commit/c2df09f528d6ea00ab35d41621a0835e57418a16) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Clamp the playhead to the new content end after committed edits and track removal, while preserving explicit duration bounds and undo playhead behavior.

- [#210](https://github.com/TechSquidTV/Canvas-Timeline/pull/210) [`293fc1d`](https://github.com/TechSquidTV/Canvas-Timeline/commit/293fc1d6c30082b245884216f96ed2d5db1b2151) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Fix roll-trim edits leaving stale out-of-range keyframes. Roll-trim now clips each affected clip's keyframes to its new timeline range with curve-preserving boundary keys, matching plain trim, split, overwrite, and range-removal behavior.

- [#205](https://github.com/TechSquidTV/Canvas-Timeline/pull/205) [`083949c`](https://github.com/TechSquidTV/Canvas-Timeline/commit/083949c2223c42c4bf66700562a84b765bdc4f32) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Reject unregistered keyframe properties when adding tracks or placing clips, and prevent boundary edits from throwing on such properties in existing state. Empty keyframe arrays remain valid.

- [#209](https://github.com/TechSquidTV/Canvas-Timeline/pull/209) [`90e3b56`](https://github.com/TechSquidTV/Canvas-Timeline/commit/90e3b569e8543da2f67ced607710a8e7825d6347) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Treat the content-derived end as a playback boundary when no explicit duration is set, so `play({ loop: true })` wraps at content end instead of pinning the playhead. Empty timelines now pause instead of spinning at zero, including zero-time external-clock ticks. Implicit auto-end targets track content edits during playback (explicit `toTime` targets are unchanged), and `ExternalPlaybackUpdate.reason` may report `duration` instead of `target` when auto-end resolves to the content end.

- [#208](https://github.com/TechSquidTV/Canvas-Timeline/pull/208) [`f5b6fa4`](https://github.com/TechSquidTV/Canvas-Timeline/commit/f5b6fa4e199b01db8984f850bd54cfbc592958da) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Reject trim commands whose post-trim bounds violate the clip's `minStart`/`maxEnd` locks and reject insert/overwrite placements that violate their own locks, instead of accepting them or throwing during trim resolution.
- Updated dependencies []:
  - @techsquidtv/canvas-timeline-utils@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies []:
  - @techsquidtv/canvas-timeline-utils@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies []:
  - @techsquidtv/canvas-timeline-utils@0.4.0

## 0.3.0

### Minor Changes

- [#90](https://github.com/TechSquidTV/Canvas-Timeline/pull/90) [`473ada4`](https://github.com/TechSquidTV/Canvas-Timeline/commit/473ada4bbc520ed135336aa7aee3620dc332f930) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Preserve animation curves when inserting keys, trimming, and splitting. Route keyframe edits through atomic preview/commit/cancel commands with non-destructive collision rejection and one undo step per gesture. Add multi-selection, group dragging, keyframe-only copy/paste, frame-aware snapping/nudges, linked tangents, and delegated keyboard/pointer layers with constant DOM size. Separate settled React keyframe state from scoped live geometry. Expand the source-backed demo with exact fields, curve presets, and a taller curve lane.

  **BREAKING:** Bezier handle Y is now an absolute normalized property value. Migrate each saved segment's explicit handles using `newY = normalize(left.value) + (normalize(right.value) - normalize(left.value)) * oldY` before loading the project. X is unchanged; omitted handles resolve dynamically from endpoint values. Replace `selectClipKeyframe` with `selectKeyframes`; `keyframe:select` now emits a reference array. Move point geometry reads/options to `useTimelineKeyframeGeometry`. Replace removed `startDrag`/`endDrag` calls with command preview/commit/cancel; `{ commit: false }` no longer mutates persisted state. Geometry control-point helpers require value-lane bounds, and double-click callbacks carry native pointer events. See the Keyframes migration guide. The seven public packages release together as the fixed pre-1.0 suite; no compatibility aliases or automatic data conversions are included.

### Patch Changes

- Updated dependencies []:
  - @techsquidtv/canvas-timeline-utils@0.3.0

## 0.2.0

### Minor Changes

- [#85](https://github.com/TechSquidTV/Canvas-Timeline/pull/85) [`e26b3f6`](https://github.com/TechSquidTV/Canvas-Timeline/commit/e26b3f6f818a5f3ddbd8fe6b51c5dbff3003ae7b) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Fix playback at low tick rates, fractional-time HTML media recovery, and drop-frame
  timecode cache collisions. Restore saved playback ranges, own constructor time
  values, and reject invalid track-height batches before applying any changes.

  **BREAKING:** Geometry, active-media, and keyframe queries now expose readonly
  document records. Accept `TimelineReadonly<Clip>` and `TimelineReadonly<Track>` in
  read-only helpers, and use engine commands to edit the document. Metadata uses
  `TimelineMetadata`: plain objects and arrays of strings, finite numbers, booleans,
  `null`, or `undefined`. Move Maps, Sets, Dates, buffers, class instances, and cyclic
  data into application-owned stores keyed by clip or source ID. These values are
  rejected instead of being retained in mutable history snapshots.

- [#60](https://github.com/TechSquidTV/Canvas-Timeline/pull/60) [`ceb3dd4`](https://github.com/TechSquidTV/Canvas-Timeline/commit/ceb3dd494a3c3cadc102630803f810dfe3e75b05) Thanks [@KyleTryon](https://github.com/KyleTryon)! - **BREAKING:** Redesign externally clocked media playback around Core-owned synchronization contracts, shared playback ranges, and asynchronous transport barriers.

  External clocks now enforce the same in/out and loop policy as engine playback. At the low-level `useTimelineMediaPlayback` boundary, replace the previous loop flag with a clock-realignment callback. Replace blocking `resumeClock()` implementations with non-blocking `requestClockActivation()`, and import framework-neutral media contracts such as `TimelineMediaSyncAdapter`, `TimelineLayerSyncDetails`, and `TimelineMediaError` from `@techsquidtv/canvas-timeline-core`.

  Media `play()` and `setPlaybackRate()` commands are now asynchronous and must be awaited when callers need their final result. Error callbacks receive a structured `TimelineMediaError` instead of a string. Concurrent play requests share one startup; pausing a pending start returns a non-error `cancelled` result; replacing an adapter cancels stale startup work, releases its owned clock, and primes the new paused preview.

  Custom `useTimelineMediaSync()` integrations that replace an underlying controller should pass it as `adapterIdentity`. Inline callback facades may omit this option and do not need to be memoized.

  See the [media adapter migration guide](https://canvastimeline.com/docs/media-adapter-migration) for complete examples.

- [#87](https://github.com/TechSquidTV/Canvas-Timeline/pull/87) [`46cfa6d`](https://github.com/TechSquidTV/Canvas-Timeline/commit/46cfa6dcd2bf9400e2aeb847b5e8ea5bdc2fc48d) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Keep history, paused active clips, content bounds, and pan/zoom constraints reactive in focused React hooks. Edit commands now read selection at invocation without subscribing to document changes. Add atomic `TimelineEngine.setInOutRange()` and expose current selected clip IDs for command integrations.

  **BREAKING:** `useTimelineRangeSelection().setRange()` and `clearRange()` return `TimelineCommandResult`. Invalid or reversed ranges are rejected without mutation. In/Out controls without an explicit duration or `max` use current content bounds instead of an arbitrary 100-second limit. The fixed package group releases together.

- [#84](https://github.com/TechSquidTV/Canvas-Timeline/pull/84) [`706989f`](https://github.com/TechSquidTV/Canvas-Timeline/commit/706989fccae05c8b22cade17d24ceb584edfe737) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Share unchanged track and clip snapshots across Core, history, and React. Track-row hooks share geometry and avoid unrelated collection subscriptions. Export `useTimelineSelector` for primitive and object selections with configurable equality, without subscribing to per-frame playback.

  **BREAKING:** React state and document-derived hook values are readonly. Use engine commands for edits instead of mutating returned snapshots. Core track commands, clip selection commands, and `updateClipProperties` now return `TimelineCommandResult` instead of void or booleans; check `result.ok`. React selection commands use the same contract. Missing selection IDs return `not-found` without changing the current selection, invalid track input returns `invalid-input`, and duplicate track/clip IDs are rejected. There are no compatibility aliases.

  Track commands validate current Core state, so consecutive commands in one handler work before React renders. Public examples use package imports and representative TSDoc examples compile against packed packages. Focused unit tests no longer generate API documentation.

- [#89](https://github.com/TechSquidTV/Canvas-Timeline/pull/89) [`210c46d`](https://github.com/TechSquidTV/Canvas-Timeline/commit/210c46d148aff9aa3ffeacc56a94b00e9242675f) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Add undoable track rename, reorder, and collapse commands. Expose subscription-free `useTimelineTrackCommands`, and include the same operations in collection and row hooks. Add atomic `deleteClips` and `deleteSelectedClips` commands and use bulk selection deletion in the full editor. All commands validate current engine state. The fixed package suite releases together.

- [#83](https://github.com/TechSquidTV/Canvas-Timeline/pull/83) [`3ed9794`](https://github.com/TechSquidTV/Canvas-Timeline/commit/3ed97949998bcc06f58223d830b1408c4170e9d2) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Unify editing around validated preview/commit transactions, including atomic clipboard batches. Commits re-evaluate current state, preserving intervening edits and current locks/policy. Pointer cancellation discards clip previews.

  **BREAKING:** replace direct engine clip mutators with `commitEdit`; use `engine.geometry`, `engine.media`, and `engine.keyframes` for their respective queries and operations. Engine read snapshots and rational times are readonly. React context carries only the engine; use `useTimelineEngine` for imperative access. Hook/geometry APIs no longer accept an unchecked track-kind generic. Command results now discriminate success payloads and failure reasons. RangeScrollbar exposes only axis-neutral thumb offset/size names. Query first content explicitly with `engine.media.getFirstContentTime`.

  Bound history by entries and serialized bytes, share unchanged history records, index active media intervals, isolate React state subscriptions, and coalesce worker updates without resending document content for viewport-only changes. Migrate package consumers and docs together.

  Active-media queries own their timing values and keep returned objects outside the membership cache. Clipboard batches preserve the rejecting edit’s reason and message.

### Patch Changes

- [#92](https://github.com/TechSquidTV/Canvas-Timeline/pull/92) [`91f1c26`](https://github.com/TechSquidTV/Canvas-Timeline/commit/91f1c26a251e6f613d1762f760283ee38f848173) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Validate keyframe updates before changing document state, enforce roll-trim bounds, and return owned marker copies. Restore history with cleared edit previews and valid viewport bounds. Keep clip drag and trim previews owned by their initiating gesture, and refresh paused media when effective layer selections change.

- Updated dependencies [[`e26b3f6`](https://github.com/TechSquidTV/Canvas-Timeline/commit/e26b3f6f818a5f3ddbd8fe6b51c5dbff3003ae7b), [`3ed9794`](https://github.com/TechSquidTV/Canvas-Timeline/commit/3ed97949998bcc06f58223d830b1408c4170e9d2)]:
  - @techsquidtv/canvas-timeline-utils@0.2.0

## 0.1.0

### Minor Changes

- Publish the first public Canvas Timeline release.

  This initial release provides the framework-independent timeline engine,
  rational-time utilities, React hooks and accessible interaction primitives,
  canvas rendering, HTML media synchronization, Mediabunny media integration, and
  the batteries-included Canvas Timeline package.

  The `0.1.0` API includes grouped and policy-driven clip editing, undo and redo,
  selection and clipboard commands, snapping, markers, track locking, viewport and
  range controls, extensible scalar keyframes with Bezier interpolation, editorial
  ruler formats, worker-backed rendering, and frame-locked media playback.

  As the first public release, this version consolidates all previously unreleased
  changes. Earlier `0.0.1` package manifests were development placeholders and
  were never published.

### Patch Changes

- Updated dependencies []:
  - @techsquidtv/canvas-timeline-utils@0.1.0
