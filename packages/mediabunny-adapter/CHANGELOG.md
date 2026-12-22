# @techsquidtv/canvas-timeline-mediabunny-adapter

## 0.9.0

### Patch Changes

- Updated dependencies [[`d1c9525`](https://github.com/TechSquidTV/Canvas-Timeline/commit/d1c9525acf430485f84a72260e25eebcb27c3e90), [`1188f5e`](https://github.com/TechSquidTV/Canvas-Timeline/commit/1188f5ee3b70792aa4840cddc34f50d7f1268e7b)]:
  - @techsquidtv/canvas-timeline-core@0.9.0
  - @techsquidtv/canvas-timeline-react@0.9.0
  - @techsquidtv/canvas-timeline-utils@0.9.0

## 0.8.1

### Patch Changes

- Updated dependencies [[`f0c414a`](https://github.com/TechSquidTV/Canvas-Timeline/commit/f0c414aab74ec974a2c7d73f70a9d7cde0a8c8f8), [`f8a7ad4`](https://github.com/TechSquidTV/Canvas-Timeline/commit/f8a7ad42d00c4daa70cb8a53eb8ff51e2382f810)]:
  - @techsquidtv/canvas-timeline-core@0.8.1
  - @techsquidtv/canvas-timeline-react@0.8.1
  - @techsquidtv/canvas-timeline-utils@0.8.1

## 0.8.0

### Patch Changes

- Updated dependencies [[`e7b14d9`](https://github.com/TechSquidTV/Canvas-Timeline/commit/e7b14d90bcf11659c11e36396af4b8caed02d999), [`923f225`](https://github.com/TechSquidTV/Canvas-Timeline/commit/923f225ba77ae2714bb520df4d77007c8ca5bb1d), [`a0e98e5`](https://github.com/TechSquidTV/Canvas-Timeline/commit/a0e98e523c46f2a79fea5f20af5faeaf86c7f635), [`737c69c`](https://github.com/TechSquidTV/Canvas-Timeline/commit/737c69c7d6379d8d34f22270d6f27428187e137a), [`0856cec`](https://github.com/TechSquidTV/Canvas-Timeline/commit/0856cec84069dcb9aa0ccc55f5e2bd7e31041fd9), [`34e788e`](https://github.com/TechSquidTV/Canvas-Timeline/commit/34e788ea61e91fc1ec2260c431d4fa3d6ada6768), [`571aed8`](https://github.com/TechSquidTV/Canvas-Timeline/commit/571aed89cf668ba4ebd3ad7327eddf149a6a4a16)]:
  - @techsquidtv/canvas-timeline-core@0.8.0
  - @techsquidtv/canvas-timeline-react@0.8.0
  - @techsquidtv/canvas-timeline-utils@0.8.0

## 0.7.0

### Patch Changes

- Updated dependencies [[`2076768`](https://github.com/TechSquidTV/Canvas-Timeline/commit/207676815064f0560939f749473f79e931a4d078)]:
  - @techsquidtv/canvas-timeline-core@0.7.0
  - @techsquidtv/canvas-timeline-react@0.7.0
  - @techsquidtv/canvas-timeline-utils@0.7.0

## 0.6.0

### Patch Changes

- [#211](https://github.com/TechSquidTV/Canvas-Timeline/pull/211) [`a6e289b`](https://github.com/TechSquidTV/Canvas-Timeline/commit/a6e289b5034b3420dd4f143d085ecb78f360d06d) Thanks [@KyleTryon](https://github.com/KyleTryon)! - Fix the Mediabunny transport clock so a mid-playback `AudioContext` suspend no longer silently degrades to wall-clock time and jumps backward on resume. The adapter now listens for context `statechange` events, reports the suspension through `audioStatus`, and re-anchors `timelineTimeAtStart`/`audioContextStartTime` when the context resumes, keeping `getClockTime()` monotonic across suspend/resume. The controller clock writer now shares one implementation with `MediabunnyTransportClock` instead of diverging on `wallClockStartTime`.
- Updated dependencies [[`97907cb`](https://github.com/TechSquidTV/Canvas-Timeline/commit/97907cb4ce2547b10b3894f4646b80ad6fd88d8d), [`1b15dbc`](https://github.com/TechSquidTV/Canvas-Timeline/commit/1b15dbc427d2431a9dcd4192111799bdb5bb107c), [`62983c5`](https://github.com/TechSquidTV/Canvas-Timeline/commit/62983c52ac6506f4cb5e2803031327f2c72f2592), [`434e765`](https://github.com/TechSquidTV/Canvas-Timeline/commit/434e765b7544fc5c70431a687188c0b8d4a52b81), [`c2df09f`](https://github.com/TechSquidTV/Canvas-Timeline/commit/c2df09f528d6ea00ab35d41621a0835e57418a16), [`90ab8ef`](https://github.com/TechSquidTV/Canvas-Timeline/commit/90ab8ef65fcbb772b865a985a505664bb6360192), [`293fc1d`](https://github.com/TechSquidTV/Canvas-Timeline/commit/293fc1d6c30082b245884216f96ed2d5db1b2151), [`083949c`](https://github.com/TechSquidTV/Canvas-Timeline/commit/083949c2223c42c4bf66700562a84b765bdc4f32), [`90e3b56`](https://github.com/TechSquidTV/Canvas-Timeline/commit/90e3b569e8543da2f67ced607710a8e7825d6347), [`f5b6fa4`](https://github.com/TechSquidTV/Canvas-Timeline/commit/f5b6fa4e199b01db8984f850bd54cfbc592958da)]:
  - @techsquidtv/canvas-timeline-react@0.6.0
  - @techsquidtv/canvas-timeline-core@0.6.0
  - @techsquidtv/canvas-timeline-utils@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [[`36469c3`](https://github.com/TechSquidTV/Canvas-Timeline/commit/36469c333f9aa33e1f7d1f4f33ae4295f26f4f8f), [`646e5d7`](https://github.com/TechSquidTV/Canvas-Timeline/commit/646e5d70b5308a8de802d06ebe4b8851206d46c3), [`4df36d6`](https://github.com/TechSquidTV/Canvas-Timeline/commit/4df36d6a8849f845fa07e395b6ec7c03853051e6), [`f1e58f4`](https://github.com/TechSquidTV/Canvas-Timeline/commit/f1e58f496b86db6ee7ddb192de500bb3f329752a), [`7e287d3`](https://github.com/TechSquidTV/Canvas-Timeline/commit/7e287d3aa5182e0e1fb512c55a33344d4a01dd66), [`e083792`](https://github.com/TechSquidTV/Canvas-Timeline/commit/e083792cb045f89272b23d15465f42cb1cbe377e), [`a7dc9ac`](https://github.com/TechSquidTV/Canvas-Timeline/commit/a7dc9ac139e385e45f202022695a645a35a487f9)]:
  - @techsquidtv/canvas-timeline-react@0.5.0
  - @techsquidtv/canvas-timeline-core@0.5.0
  - @techsquidtv/canvas-timeline-utils@0.5.0

## 0.4.0

### Minor Changes

- [#101](https://github.com/TechSquidTV/Canvas-Timeline/pull/101) [`c2a7243`](https://github.com/TechSquidTV/Canvas-Timeline/commit/c2a7243e21ae5a7586f7339b5e0ae555b6415f9d) Thanks [@KyleTryon](https://github.com/KyleTryon)! - **BREAKING:** Require `mediabunny@^1.56.0`. Upgrade the Mediabunny peer alongside
  Canvas Timeline. This minor release follows the suite's fixed pre-1.0 release group.

  Route background URL and Blob read failures through existing source recovery and
  equivalent fallbacks, preserving the original terminal error and ignoring stale
  callbacks after disposal. Custom URL error callbacks remain observers; supplied
  inputs and factories retain responsibility for their source callbacks.

  Validate negative timestamp mapping and Matroska presentation duration against
  Mediabunny 1.56.0, and remove the obsolete BlobSource compatibility check.

### Patch Changes

- Updated dependencies []:
  - @techsquidtv/canvas-timeline-utils@0.4.0
  - @techsquidtv/canvas-timeline-core@0.4.0
  - @techsquidtv/canvas-timeline-react@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [[`473ada4`](https://github.com/TechSquidTV/Canvas-Timeline/commit/473ada4bbc520ed135336aa7aee3620dc332f930)]:
  - @techsquidtv/canvas-timeline-core@0.3.0
  - @techsquidtv/canvas-timeline-react@0.3.0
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

- [#60](https://github.com/TechSquidTV/Canvas-Timeline/pull/60) [`ceb3dd4`](https://github.com/TechSquidTV/Canvas-Timeline/commit/ceb3dd494a3c3cadc102630803f810dfe3e75b05) Thanks [@KyleTryon](https://github.com/KyleTryon)! - **BREAKING:** Redesign Mediabunny sources and controller lifecycle around concise app-resolved inputs, lazy loading, explicit recovery, and the shared Core media contract.

  Migrate `{ id, url | blob | createInput }` sources to `{ sourceId, input, fallbacks?, timing? }`. Plain URL, `URL`, `Request`, `Blob`, and `File` values can be passed directly; object inputs provide custom formats, `UrlSource` options, supplied inputs, or input factories. The adapter no longer owns original/proxy selection. Applications should resolve the representation they want and reserve `fallbacks` for equivalent delivery alternatives.

  `MediabunnyAdapter` now implements `TimelineMediaSyncAdapter` directly, so pass the adapter instead of the removed nested `syncAdapter` facade. Replace `durationBySourceId` with immutable `sourceStateById` metadata and attempt diagnostics. The high-level React hook returns its owned `canvasRef`; the low-level hook accepts a resolved canvas element. Sources load when active, with `preloadSource()`, `unloadSource()`, `retrySource()`, and `replaceSource()` available for explicit lifecycle control. Audio graphs are created only for decodable audio tracks, and caller-provided `AudioContext` instances remain caller-owned.

  Runtime decoder recovery is coordinated with active output work. Synchronization waits for a recoverable fallback to commit, while terminal recovery failure uses the existing `sync-failed` result and pauses high-level playback. Later seek, render, source, canvas, and disposal operations supersede stale output without allowing late frames, audio, status, errors, or notifications to publish.

  Terminal failures remain visible to ticks, seeks, and preloads until an explicit retry, replacement, unload, or changed source definition resets the source. Equivalent inline React source registries preserve pending and completed imperative replacements; semantic registry changes still reconcile the complete source registry.

  **BREAKING:** Mediabunny adapter disposal is terminal. New loading, decoding, rendering, or mutating work requested after `dispose()` throws or rejects; read-only state and repeated teardown calls remain safe. In-flight operations release staged resources and cannot publish after disposal.

  See the [media adapter migration guide](https://canvastimeline.com/docs/media-adapter-migration) for complete examples.

### Patch Changes

- Updated dependencies [[`e26b3f6`](https://github.com/TechSquidTV/Canvas-Timeline/commit/e26b3f6f818a5f3ddbd8fe6b51c5dbff3003ae7b), [`ceb3dd4`](https://github.com/TechSquidTV/Canvas-Timeline/commit/ceb3dd494a3c3cadc102630803f810dfe3e75b05), [`a961752`](https://github.com/TechSquidTV/Canvas-Timeline/commit/a9617526544f823d787dc23f2e025d52d8c49f40), [`94bd617`](https://github.com/TechSquidTV/Canvas-Timeline/commit/94bd61774e8f508a584277622899ee6ded2de709), [`46cfa6d`](https://github.com/TechSquidTV/Canvas-Timeline/commit/46cfa6dcd2bf9400e2aeb847b5e8ea5bdc2fc48d), [`91f1c26`](https://github.com/TechSquidTV/Canvas-Timeline/commit/91f1c26a251e6f613d1762f760283ee38f848173), [`706989f`](https://github.com/TechSquidTV/Canvas-Timeline/commit/706989fccae05c8b22cade17d24ceb584edfe737), [`210c46d`](https://github.com/TechSquidTV/Canvas-Timeline/commit/210c46d148aff9aa3ffeacc56a94b00e9242675f), [`3ed9794`](https://github.com/TechSquidTV/Canvas-Timeline/commit/3ed97949998bcc06f58223d830b1408c4170e9d2)]:
  - @techsquidtv/canvas-timeline-utils@0.2.0
  - @techsquidtv/canvas-timeline-core@0.2.0
  - @techsquidtv/canvas-timeline-react@0.2.0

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
  - @techsquidtv/canvas-timeline-core@0.1.0
  - @techsquidtv/canvas-timeline-react@0.1.0
  - @techsquidtv/canvas-timeline-utils@0.1.0
