import { expectDefined } from '#test-utils/assertions';
import { describe, expect, it } from 'vite-plus/test';
import { TimelineEngine } from '#core/engine';
import type { Clip, Track } from '#core/types';
import { fromSeconds, toSeconds } from '@techsquidtv/canvas-timeline-utils';
function clip(id: string, start = 1, end = 3): Clip {
  return {
    id,
    sourceId: id,
    timelineStart: fromSeconds(start),
    timelineEnd: fromSeconds(end),
    sourceStart: fromSeconds(0),
    selected: false,
  };
}
function track(id: string, clips: Clip[] = []): Track {
  return { id, clips, kind: 'visual', selected: false, locked: false, muted: false, visible: true };
}

describe('document transaction boundaries', () => {
  it('undo and redo clear previews before notifying document subscribers', () => {
    const engine = new TimelineEngine({ tracks: [track('a', [clip('clip')])] });
    const move = (seconds: number) =>
      ({ type: 'move', clipId: 'clip', startTime: fromSeconds(seconds), snap: false }) as const;
    engine.commitEdit(move(4));
    for (const restore of [() => engine.undo(), () => engine.redo()]) {
      engine.previewEdit(move(7));
      const unsubscribe = engine.on('content:change', () => {
        expect(engine.getEditPreview()).toBeNull();
        expect(engine.getRenderState().tracks).toBe(engine.getState().tracks);
      });
      restore();
      unsubscribe();
      expect(engine.getEditPreview()).toBeNull();
    }
    expect(toSeconds(engine.tracks[0].clips[0].timelineStart)).toBe(4);
  });

  it('clamps the playhead before publishing a shorter undo or redo document', () => {
    const engine = new TimelineEngine({ tracks: [track('short', [clip('s', 0, 2)])] });
    engine.addTrack(track('long', [clip('l', 0, 20)]));
    engine.setTime(fromSeconds(15));
    const observed: number[] = [];
    engine.on('content:change', () => observed.push(toSeconds(engine.getState().playheadTime)));
    engine.undo();
    expect(observed).toEqual([2]);
    engine.redo();
    engine.removeTrack('long');
    engine.undo();
    engine.setTime(fromSeconds(15));
    engine.redo();
    expect(observed.at(-1)).toBe(2);
    expect(toSeconds(engine.getTime())).toBe(2);
  });

  it('reconciles both viewport axes when history restores smaller content', () => {
    const engine = new TimelineEngine({ tracks: [track('a', [clip('clip')])] });
    engine.setViewportWidth(100);
    engine.addTrack({ ...track('tall', [clip('late', 40, 50)]), height: 2000 });
    engine.setScrollTop(1000);
    engine.setScrollLeft(1000);
    let scrollChanges = 0;
    engine.on('scroll:change', () => scrollChanges++);
    engine.undo();
    expect(engine.scrollTop).toBe(0);
    expect(engine.scrollLeft).toBeLessThanOrEqual(engine.maxScrollLeft);
    expect(scrollChanges).toBe(1);
    engine.redo();
    expect(engine.scrollTop).toBeLessThanOrEqual(engine.maxScrollTop);
  });

  it.each([2, 4])('rejects a roll boundary outside clip bounds at %ss', (boundary) => {
    const engine = new TimelineEngine({
      tracks: [
        track('a', [
          { ...clip('left', 0, 3), maxEnd: fromSeconds(3) },
          { ...clip('right', 3, 6), minStart: fromSeconds(3) },
        ]),
      ],
    });
    const command = {
      type: 'roll-trim',
      leftClipId: 'left',
      rightClipId: 'right',
      boundaryTime: fromSeconds(boundary),
      snap: false,
    } as const;
    expect(engine.validateEdit(command)).toMatchObject({ valid: false, reason: 'source-bounds' });
    expect(engine.commitEdit(command).committed).toBe(false);
    expect(engine.canUndo).toBe(false);
  });

  it('owns marker results, event payloads, and nested snap updates', () => {
    const engine = new TimelineEngine({ tracks: [] });
    engine.on('marker:add', ({ marker }) => {
      marker.label = 'event mutation';
    });
    engine.on('marker:update', ({ marker }) => {
      marker.description = 'event mutation';
    });
    const added = engine.addMarker(fromSeconds(1), 'Original');
    expect(added.label).toBe('Original');
    added.label = 'return mutation';
    const snap = { priority: 5 };
    const updated = expectDefined(
      engine.updateMarker(added.id, { snap, description: 'Updated' }),
      'updated marker'
    );
    snap.priority = 100;
    updated.description = 'return mutation';
    if (typeof updated.snap === 'object') {
      updated.snap.priority = 200;
    }
    engine.invalidateContent();
    expect(engine.markers[0]).toMatchObject({
      label: 'Original',
      description: 'Updated',
      snap: { priority: 5 },
    });
    engine.undo();
    expect(engine.markers[0]).toMatchObject({ label: 'Original' });
    expect(engine.markers[0].description).toBeUndefined();
  });

  it('shares untouched rows across move previews and isolates overwrite victims', () => {
    const editor = new TimelineEngine({
      tracks: [
        track('src', [clip('mover', 0, 1)]),
        track('dst', [clip('victim', 3, 8)]),
        track('other', [clip('sibling')]),
      ],
    });
    const before = editor.getState();
    editor.previewEdit({
      type: 'move',
      clipId: 'mover',
      targetTrackId: 'dst',
      startTime: fromSeconds(4),
      overwrite: true,
      snap: false,
    });
    const preview = editor.getRenderState();
    expect(preview.tracks[2]).toBe(before.tracks[2]);
    expect(preview.tracks[1].clips).toHaveLength(3);
    expect(editor.getState().tracks).toBe(before.tracks);
    editor.renameTrack('other', 'renamed');
    expect(preview.tracks[2].name).toBeUndefined();
    editor.cancelEdit();
    expect(editor.getRenderState().tracks[1].clips).toHaveLength(1);
  });

  it('commits against current content after a preview', () => {
    const engine = new TimelineEngine({ tracks: [track('a', [clip('clip')])] });
    const command = {
      type: 'move',
      clipId: 'clip',
      startTime: fromSeconds(4),
      snap: false,
    } as const;
    engine.previewEdit(command);
    engine.addTrack(track('b'));
    expect(engine.commitEdit(command).committed).toBe(true);
    expect(engine.tracks.map(({ id }) => id)).toEqual(['a', 'b']);
    engine.undo();
    expect(engine.tracks.map(({ id }) => id)).toEqual(['a', 'b']);
    expect(
      toSeconds(expectDefined(engine.geometry.getClip('clip'), 'clip').clip.timelineStart)
    ).toBe(1);
  });

  it('rechecks current locks and edit policy before committing', () => {
    const engine = new TimelineEngine({ tracks: [track('a', [clip('clip')])] });
    const command = {
      type: 'trim',
      clipId: 'clip',
      edge: 'end',
      newTime: fromSeconds(4),
      snap: false,
    } as const;
    engine.previewEdit(command);
    engine.toggleLockTrack('a', true);
    expect(engine.commitEdit(command).preview.reason).toBe('locked');
    engine.toggleLockTrack('a', false);
    engine.previewEdit(command);
    engine.setEditPolicy({ validateCommand: () => ({ valid: false, reason: 'policy-rejected' }) });
    expect(engine.commitEdit(command).committed).toBe(false);
    expect(toSeconds(expectDefined(engine.geometry.getClip('clip'), 'clip').clip.timelineEnd)).toBe(
      3
    );
  });

  it('discards overwrite previews without history or content changes', () => {
    const engine = new TimelineEngine({
      tracks: [track('a', [clip('victim', 0, 10), clip('winner', 11, 13)])],
    });
    const before = engine.getState();
    const preview = engine.previewEdit({
      type: 'move',
      clipId: 'winner',
      startTime: fromSeconds(3),
      overwrite: true,
      snap: false,
    });
    expect(preview.createdClips).toHaveLength(1);
    expect(engine.getState().tracks).toBe(before.tracks);
    expect(engine.getRenderState().tracks[0].clips).toHaveLength(3);
    engine.cancelEdit();
    expect(engine.getState().tracks).toBe(before.tracks);
    expect(engine.canUndo).toBe(false);
  });

  it('rejects a whole batch when a later edit fails', () => {
    const engine = new TimelineEngine({ tracks: [track('a', [clip('clip')])] });
    const results = engine.commitEdits([
      { type: 'move', clipId: 'clip', startTime: fromSeconds(4) },
      { type: 'delete-clips', clipIds: ['missing'] },
    ]);
    expect(results.every((result) => !result.committed)).toBe(true);
    expect(
      toSeconds(expectDefined(engine.geometry.getClip('clip'), 'clip').clip.timelineStart)
    ).toBe(1);
    expect(engine.canUndo).toBe(false);
  });

  it('checks initial track ids and globally unique clip ids', () => {
    expect(() => new TimelineEngine({ tracks: [track('a'), track('a')] })).toThrow(
      'duplicate track id "a"'
    );
    expect(() => new TimelineEngine({ tracks: [track('a', [clip('x'), clip('x')])] })).toThrow(
      'duplicate clip id "x"'
    );
    expect(
      () => new TimelineEngine({ tracks: [track('a', [clip('x')]), track('b', [clip('x')])] })
    ).toThrow('duplicate clip id "x"');
    expect(() => new TimelineEngine({ tracks: [track('a', [clip('a')])] })).not.toThrow();
  });

  it('owns incoming time values and freezes read snapshots', () => {
    const time = { v: 60, r: 60 };
    const markerTime = { v: 120, r: 60 };
    const engine = new TimelineEngine({
      tracks: [track('a', [{ ...clip('clip'), timelineStart: time }])],
      markers: [{ id: 'marker', time: markerTime }],
    });
    time.v = 0;
    markerTime.v = 0;
    const snapshot = engine.getState();
    expect(toSeconds(snapshot.tracks[0].clips[0].timelineStart)).toBe(1);
    expect(toSeconds(expectDefined(snapshot.markers, 'markers')[0].time)).toBe(2);
    expect(() => Object.assign(snapshot.tracks[0].clips[0].timelineStart, { v: 0 })).toThrow(
      TypeError
    );
    engine.setScrollLeft(4);
    expect(engine.getState().tracks).toBe(snapshot.tracks);
  });

  it('bounds history, skips duplicate checkpoints, and truncates redo after an edit', () => {
    const engine = new TimelineEngine({
      tracks: [track('a', [clip('clip')])],
      history: { maxEntries: 3, maxBytes: 1_000_000 },
    });
    for (let index = 0; index < 6; index++) {
      engine.updateClipProperties('clip', { label: String(index) });
    }
    engine.snapshot();
    engine.undo();
    expect(engine.geometry.getClip('clip')?.clip.label).toBe('4');
    engine.undo();
    expect(engine.geometry.getClip('clip')?.clip.label).toBe('3');
    expect(engine.canUndo).toBe(false);
    engine.updateClipProperties('clip', { label: 'branch' });
    expect(engine.canRedo).toBe(false);
  });

  it('keeps only the current state when one document exceeds the byte budget', () => {
    const engine = new TimelineEngine({
      tracks: [track('a', [clip('clip')])],
      history: { maxBytes: 1 },
    });
    engine.updateClipProperties('clip', { label: 'large' });
    expect(engine.canUndo).toBe(false);
    expect(engine.geometry.getClip('clip')?.clip.label).toBe('large');
  });

  it('owns the active-query time independently of the caller', () => {
    const engine = new TimelineEngine({
      tracks: [track('a', [clip('first', 0, 2), clip('second', 3, 5)])],
    });
    const time = { v: 1, r: 1 };
    const initial = engine.media.getActiveClips(time);
    time.v = 4;
    expect(initial[0].timelineTime).toEqual({ v: 1, r: 1 });
    expect(engine.media.getActiveClips(time).map(({ clip }) => clip.id)).toEqual(['second']);
  });

  it('keeps returned arrays and derived timing out of its active-media cache', () => {
    const engine = new TimelineEngine({ tracks: [track('a', [clip('first', 0, 2)])] });
    const active = engine.media.getActiveClips(fromSeconds(1));
    const entry = expectDefined(active[0], 'active clip');
    entry.sourceTime = fromSeconds(100);
    Object.assign(entry.sourceRange.start, { v: 999 });
    Object.assign(entry.timelineTime, { v: 999 });
    active.pop();
    const again = engine.media.getActiveClips(fromSeconds(1));
    expect(again.map(({ clip }) => clip.id)).toEqual(['first']);
    expect(toSeconds(again[0].sourceTime)).toBe(1);
    expect(toSeconds(again[0].sourceRange.start)).toBe(0);
    expect(toSeconds(again[0].timelineTime)).toBe(1);
  });

  it('finds overlapping half-open intervals and evaluates live selector predicates', () => {
    const engine = new TimelineEngine({
      tracks: [track('a', [clip('long', 0, 100), clip('short', 5, 6), clip('next', 6, 7)])],
    });
    expect(engine.media.getActiveClips(fromSeconds(6)).map(({ clip }) => clip.id)).toEqual([
      'long',
      'next',
    ]);
    let allowed = false;
    const layers = { visual: { predicate: () => allowed } };
    expect(engine.media.getActiveLayers({ time: fromSeconds(6), layers }).all).toHaveLength(0);
    allowed = true;
    expect(engine.media.getActiveLayers({ time: fromSeconds(6), layers }).all).toHaveLength(2);
  });
});

describe('viewport and range bounds', () => {
  function createScrolledEngine() {
    const engine = new TimelineEngine({
      tracks: [track('short', [clip('s', 0, 10)]), track('long', [clip('l', 0, 100)])],
      zoomScale: 100,
    });
    engine.setViewportWidth(1000);
    engine.setScrollLeft(9000);
    const scrolls: number[] = [];
    engine.on('scroll:change', ({ scrollLeft }) => scrolls.push(scrollLeft));
    return { engine, scrolls };
  }

  it.each([
    [
      'an edit',
      (engine: TimelineEngine) => engine.commitEdit({ type: 'delete-clips', clipIds: ['l'] }),
    ],
    ['removing a track', (engine: TimelineEngine) => engine.removeTrack('long')],
  ])('keeps horizontal scroll within content shortened by %s', (_name, shorten) => {
    const { engine, scrolls } = createScrolledEngine();
    shorten(engine);
    expect(engine.maxScrollLeft).toBe(0);
    expect(engine.scrollLeft).toBe(0);
    expect(scrolls).toEqual([0]);
  });

  it('leaves scroll alone when an edit keeps it in range', () => {
    const { engine, scrolls } = createScrolledEngine();
    engine.commitEdit({ type: 'delete-clips', clipIds: ['s'] });
    expect(engine.scrollLeft).toBe(9000);
    expect(scrolls).toEqual([]);
  });

  it('clamps and repaints horizontal scroll when the viewport widens', () => {
    const { engine, scrolls } = createScrolledEngine();
    let renders = 0;
    engine.on('render', () => renders++);
    engine.setViewportWidth(2000);
    expect(engine.scrollLeft).toBe(8000);
    expect(scrolls).toEqual([8000]);
    expect(renders).toBe(1);
  });

  it('keeps horizontal scroll while the viewport is hidden', () => {
    const { engine, scrolls } = createScrolledEngine();
    engine.setViewportWidth(500);
    engine.setScrollLeft(9500);
    scrolls.length = 0;
    engine.setViewportWidth(0);
    engine.setViewportWidth(500);
    expect(engine.scrollLeft).toBe(9500);
    expect(scrolls).toEqual([]);
  });

  it('repaints when a taller viewport moves vertical scroll', () => {
    const engine = new TimelineEngine({ tracks: [{ ...track('tall'), height: 2000 }] });
    engine.setViewportHeight(500);
    engine.setScrollTop(engine.maxScrollTop);
    let renders = 0;
    engine.on('render', () => renders++);
    engine.setViewportHeight(900);
    expect(engine.scrollTop).toBe(engine.maxScrollTop);
    expect(renders).toBe(1);
  });

  it('stops individual In and Out points at timeline zero', () => {
    const engine = new TimelineEngine({ tracks: [track('a', [clip('clip')])] });
    engine.setInPoint(fromSeconds(-5));
    engine.setOutPoint(fromSeconds(4));
    expect(toSeconds(expectDefined(engine.getState().inPoint, 'in point'))).toBe(0);
    expect(toSeconds(expectDefined(engine.getState().outPoint, 'out point'))).toBe(4);
    engine.clearInOutPoints();
    engine.setOutPoint(fromSeconds(-5));
    expect(toSeconds(expectDefined(engine.getState().outPoint, 'out point'))).toBe(0);
  });

  it('stops restored In and Out points at timeline zero', () => {
    const engine = new TimelineEngine({
      tracks: [],
      inPoint: fromSeconds(-5),
      outPoint: fromSeconds(4),
    });
    expect(toSeconds(expectDefined(engine.getState().inPoint, 'in point'))).toBe(0);
    expect(toSeconds(expectDefined(engine.getState().outPoint, 'out point'))).toBe(4);
  });
});

describe('cut transactions', () => {
  it('keeps the clipboard when a cut is rejected', () => {
    const engine = new TimelineEngine({
      tracks: [track('open', [clip('a', 0, 2)]), { ...track('locked', [clip('b')]), locked: true }],
    });
    engine.selectClip('a');
    engine.copySelection();
    let clipboardChanges = 0;
    engine.on('clipboard:change', () => clipboardChanges++);

    engine.selectClip('b');
    expect(engine.cutSelection().committed).toBe(false);
    engine.selectClip(null);
    expect(engine.cutSelection().committed).toBe(false);

    expect(clipboardChanges).toBe(0);
    expect(engine.clipboardCount).toBe(1);
    engine.pasteSelection(fromSeconds(6), 'open');
    expect(engine.tracks[0].clips.map(({ sourceId }) => sourceId)).toEqual(['a', 'a']);
  });
});
