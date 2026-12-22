import { TimelineEngine } from '#core/engine';
import type { ClipCreatedEvent, ClipMoveEvent, ClipRemovedEvent } from '#core/events';
import { createTimelineScalarKeyframeProperty } from '#core/keyframes';
import type { Clip, Track } from '#core/types';
import { expectDefined } from '#test-utils/assertions';
import {
  assertValidRationalTime,
  fromSeconds,
  toSeconds,
} from '@techsquidtv/canvas-timeline-utils';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
const opacityKeyframeProperty = createTimelineScalarKeyframeProperty({
  id: 'opacity',
  label: 'Opacity',
  min: 0,
  max: 1,
  defaultValue: 1,
  formatValue: (value) => `${Math.round(value * 100)}%`,
  getBaseValue: (clip) => clip.opacity ?? 1,
});

describe('TimelineEngine editing', () => {
  let engine: TimelineEngine;
  let mockTrack: Track;
  let mockClip: Clip;

  beforeEach(() => {
    mockClip = {
      id: 'clip1',
      sourceId: 'src1',
      timelineStart: fromSeconds(1),
      timelineEnd: fromSeconds(5),
      sourceStart: fromSeconds(0),
      selected: false,
    };

    mockTrack = {
      id: 'track1',
      kind: 'visual',
      clips: [mockClip],
      selected: false,
      locked: false,
      muted: false,
      visible: true,
    };

    engine = new TimelineEngine({
      tracks: [mockTrack],
      playheadTime: fromSeconds(0),
    });
  });

  describe('Edit command layer', () => {
    function createEditClip(id: string, start: number, end: number): Clip {
      return {
        id,
        sourceId: `${id}-source`,
        timelineStart: fromSeconds(start),
        timelineEnd: fromSeconds(end),
        sourceStart: fromSeconds(0),
        selected: false,
      };
    }

    function createEditTrack(
      id: string,
      clips: Clip[],
      options: { locked?: boolean; kind?: string } = {}
    ): Track {
      return {
        id,
        kind: options.kind ?? 'visual',
        clips,
        selected: false,
        locked: options.locked ?? false,
        muted: false,
        visible: true,
      };
    }

    it('previews commands without mutating state and clears previews on cancel', () => {
      const preview = engine.previewEdit({
        type: 'trim',
        clipId: 'clip1',
        edge: 'end',
        newTime: fromSeconds(3),
        snap: false,
      });

      expect(preview.valid).toBe(true);
      expect(preview.changedClips[0].id).toBe('clip1');
      expect(toSeconds(preview.changedClips[0].timelineEnd)).toBe(3);
      expect(toSeconds(engine.geometry.getClip('clip1')?.clip.timelineEnd ?? fromSeconds(0))).toBe(
        5
      );
      expect(engine.getEditPreview()).toBe(preview);
      expect(engine.getEditImpacts()?.operation).toBe('trim');

      engine.cancelEdit();

      expect(engine.getEditPreview()).toBeNull();
      expect(engine.getEditImpacts()).toBeNull();
    });

    it('commits move commands as one undoable history entry', () => {
      const moveEvents: ClipMoveEvent[] = [];
      engine.on('clip:move', (event) => moveEvents.push(event));

      const result = engine.commitEdit({
        type: 'move',
        clipId: 'clip1',
        startTime: fromSeconds(2),
        snap: false,
      });

      expect(result.committed).toBe(true);
      expect(
        toSeconds(engine.geometry.getClip('clip1')?.clip.timelineStart ?? fromSeconds(0))
      ).toBe(2);
      expect(moveEvents).toHaveLength(1);
      expect(moveEvents[0].phase).toBe('commit');
      expect(toSeconds(moveEvents[0].startTime)).toBe(2);

      engine.undo();

      expect(
        toSeconds(engine.geometry.getClip('clip1')?.clip.timelineStart ?? fromSeconds(0))
      ).toBe(1);
    });

    it('rejects invalid commands before policy and app policy can reject valid commands', () => {
      expect(
        engine.validateEdit({
          type: 'move',
          clipId: 'missing',
          startTime: fromSeconds(2),
        }).reason
      ).toBe('not-found');

      engine.setEditPolicy({
        canPlaceClip: () => ({ valid: false, reason: 'policy-rejected' }),
      });

      expect(
        engine.commitEdit({
          type: 'move',
          clipId: 'clip1',
          startTime: fromSeconds(2),
        }).preview.reason
      ).toBe('policy-rejected');
      expect(
        toSeconds(engine.geometry.getClip('clip1')?.clip.timelineStart ?? fromSeconds(0))
      ).toBe(1);
    });

    it.each(['insert', 'insert-clip-group'] as const)(
      'splits straddling clips for %s with stable previews, keyframes, lineage, and history',
      (type) => {
        const original = {
          ...createEditClip('a', 0, 10),
          sourceStart: fromSeconds(3),
          keyframes: [
            { id: 'start', property: 'opacity', time: fromSeconds(0), value: 0 },
            { id: 'end', property: 'opacity', time: fromSeconds(10), value: 1 },
          ],
        };
        const insertEngine = new TimelineEngine({
          tracks: [
            createEditTrack('track1', [original, createEditClip('later', 10, 12)]),
            createEditTrack('track2', []),
          ],
          keyframeProperties: [opacityKeyframeProperty],
        });
        const placement = {
          clip: createEditClip('inserted', 0, 2),
          targetTrackId: 'track1',
          startTime: fromSeconds(4),
        };
        const command =
          type === 'insert'
            ? { type, ...placement, snap: false as const }
            : {
                type,
                placements: [
                  placement,
                  {
                    ...placement,
                    clip: createEditClip('companion', 0, 2),
                    targetTrackId: 'track2',
                  },
                ],
                snap: false as const,
              };
        const created: ClipCreatedEvent[] = [];
        insertEngine.on('clip:created', (event) => created.push(event));
        const preview = insertEngine.previewEdit(command);
        const right = expectDefined(
          preview.createdClips.find((clip) => clip.id !== 'inserted' && clip.id !== 'companion'),
          'split clip'
        );
        expect(preview.changedClips.map((clip) => clip.id)).toContain(right.id);
        expect(preview.changedClips.map((clip) => clip.id)).toContain('a');
        expect(preview.impacts).toMatchObject([{ clipId: 'a', effect: 'split' }]);
        expect(insertEngine.tracks[0].clips).toEqual([original, createEditClip('later', 10, 12)]);
        expect(created).toHaveLength(0);

        expect(insertEngine.commitEdit(command).committed).toBe(true);
        expect(
          insertEngine.tracks[0].clips.map((clip) => [
            clip.id,
            toSeconds(clip.timelineStart),
            toSeconds(clip.timelineEnd),
            toSeconds(clip.sourceStart),
          ])
        ).toEqual([
          ['a', 0, 4, 3],
          ['inserted', 4, 6, 0],
          [right.id, 6, 12, 7],
          ['later', 12, 14, 0],
        ]);
        const left = expectDefined(insertEngine.geometry.getClip('a'), 'left clip').clip;
        const committedRight = expectDefined(
          insertEngine.geometry.getClip(right.id),
          'right clip'
        ).clip;
        expect(left.keyframes?.map((key) => [toSeconds(key.time), key.value])).toEqual([
          [0, 0],
          [4, 0.4],
        ]);
        expect(committedRight.keyframes?.map((key) => [toSeconds(key.time), key.value])).toEqual([
          [6, 0.4],
          [12, 1],
        ]);
        expect(created).toMatchObject([
          { reason: 'insert', clip: { id: 'inserted' } },
          ...(type === 'insert-clip-group'
            ? [{ reason: 'insert', clip: { id: 'companion' } }]
            : []),
          { reason: 'insert-split', originClipId: 'a', clip: { id: right.id } },
        ]);
        const committedTracks = insertEngine.tracks;
        insertEngine.undo();
        expect(insertEngine.tracks[0].clips).toEqual([original, createEditClip('later', 10, 12)]);
        insertEngine.redo();
        expect(insertEngine.tracks).toEqual(committedTracks);
      }
    );

    it.each(['insert', 'insert-clip-group'] as const)(
      'keeps exact clip edges as shift-only boundaries for %s',
      (type) => {
        const insertEngine = new TimelineEngine({
          tracks: [
            createEditTrack('track1', [createEditClip('a', 0, 4), createEditClip('b', 4, 8)]),
            createEditTrack('track2', []),
          ],
        });
        const placement = {
          clip: createEditClip('inserted', 0, 2),
          targetTrackId: 'track1',
          startTime: fromSeconds(4),
        };
        const result = insertEngine.commitEdit(
          type === 'insert'
            ? { type, ...placement, snap: false }
            : {
                type,
                placements: [
                  placement,
                  {
                    ...placement,
                    clip: createEditClip('companion', 0, 2),
                    targetTrackId: 'track2',
                  },
                ],
                snap: false,
              }
        );
        expect(result.committed).toBe(true);
        expect(result.preview.createdClips.map((clip) => clip.id)).toEqual(
          type === 'insert' ? ['inserted'] : ['inserted', 'companion']
        );
        expect(result.preview.impacts).toEqual([]);
        expect(
          insertEngine.tracks[0].clips.map((clip) => [
            clip.id,
            toSeconds(clip.timelineStart),
            toSeconds(clip.timelineEnd),
          ])
        ).toEqual([
          ['a', 0, 4],
          ['inserted', 4, 6],
          ['b', 6, 10],
        ]);
      }
    );

    it('accumulates grouped insert ripples on split segments in placement order per track', () => {
      const insertEngine = new TimelineEngine({
        tracks: [
          createEditTrack('video', [createEditClip('a', 0, 10)]),
          createEditTrack('audio', [createEditClip('b', 0, 10)], { kind: 'audio' }),
        ],
      });
      const result = insertEngine.commitEdit({
        type: 'insert-clip-group',
        groupId: 'drops',
        snap: false,
        placements: [
          {
            clip: createEditClip('second', 0, 2),
            targetTrackId: 'video',
            startTime: fromSeconds(8),
          },
          {
            clip: createEditClip('first', 0, 2),
            targetTrackId: 'video',
            startTime: fromSeconds(4),
          },
          {
            clip: createEditClip('sound', 0, 2),
            targetTrackId: 'audio',
            startTime: fromSeconds(4),
          },
        ],
      });
      expect(result.committed).toBe(true);
      expect(
        insertEngine.tracks[0].clips.map((clip) => [
          toSeconds(clip.timelineStart),
          toSeconds(clip.timelineEnd),
          toSeconds(clip.sourceStart),
        ])
      ).toEqual([
        [0, 4, 0],
        [4, 6, 0],
        [6, 8, 4],
        [8, 10, 0],
        [10, 14, 6],
      ]);
      expect(
        insertEngine.tracks[1].clips.map((clip) => [
          toSeconds(clip.timelineStart),
          toSeconds(clip.timelineEnd),
        ])
      ).toEqual([
        [0, 4],
        [4, 6],
        [6, 12],
      ]);
      expect(result.preview.impacts.map((impact) => impact.effect)).toEqual([
        'split',
        'split',
        'split',
      ]);
      for (const clip of result.preview.createdClips) {
        expect(insertEngine.geometry.getClip(clip.id)?.clip).toEqual(clip);
      }
      expect(insertEngine.getClipGroup('drops')?.clipIds).toEqual(['second', 'first', 'sound']);
    });

    it('commits insert, overwrite, and range removal commands', () => {
      const commandEngine = new TimelineEngine({
        tracks: [
          createEditTrack('track1', [
            createEditClip('a', 0, 2),
            createEditClip('b', 4, 6),
            createEditClip('c', 8, 10),
          ]),
        ],
      });

      commandEngine.commitEdit({
        type: 'insert',
        clip: createEditClip('inserted', 0, 1),
        targetTrackId: 'track1',
        startTime: fromSeconds(4),
        snap: false,
      });

      expect(
        commandEngine.tracks[0].clips.map((clip) => [clip.id, toSeconds(clip.timelineStart)])
      ).toEqual([
        ['a', 0],
        ['inserted', 4],
        ['b', 5],
        ['c', 9],
      ]);

      const overwriteResult = commandEngine.commitEdit({
        type: 'overwrite',
        clip: createEditClip('winner', 0, 3),
        targetTrackId: 'track1',
        startTime: fromSeconds(4.5),
        snap: false,
      });

      expect(overwriteResult.preview.removedClips.map((clip) => clip.id)).toContain('b');
      expect(commandEngine.geometry.getClip('winner')).toBeDefined();

      const overwritePreviewEngine = new TimelineEngine({
        tracks: [createEditTrack('track1', [createEditClip('victim', 0, 10)])],
      });

      overwritePreviewEngine.previewEdit({
        type: 'overwrite',
        clip: createEditClip('preview-winner', 0, 2),
        targetTrackId: 'track1',
        startTime: fromSeconds(3),
        snap: false,
      });

      expect(overwritePreviewEngine.getEditImpacts()).toMatchObject({
        operation: 'overwrite',
        sourceClipId: 'preview-winner',
        sourceTrackId: 'track1',
      });

      commandEngine.commitEdit({
        type: 'delete-range',
        startTime: fromSeconds(4),
        endTime: fromSeconds(6),
        trackIds: ['track1'],
      });

      const remainingWinner = expectDefined(
        commandEngine.geometry.getClip('winner'),
        'winner clip'
      ).clip;
      expect(toSeconds(remainingWinner.timelineStart)).toBe(4);
      expect(toSeconds(remainingWinner.timelineEnd)).toBe(5.5);
      expect(
        commandEngine.tracks[0].clips.every((clip) => toSeconds(clip.timelineStart) <= 7)
      ).toBe(true);
    });

    it('previews and commits delete-clips through the command layer', () => {
      const deleteEngine = new TimelineEngine({
        clipGroups: [{ id: 'linked-group', clipIds: ['b', 'linked'] }],
        tracks: [
          createEditTrack('track1', [createEditClip('a', 0, 2), createEditClip('b', 4, 6)]),
          createEditTrack('track2', [createEditClip('linked', 4, 6)]),
        ],
      });
      const removed: ClipRemovedEvent[] = [];
      deleteEngine.on('clip:removed', (event) => removed.push(event));

      const preview = deleteEngine.previewEdit({ type: 'delete-clips', clipIds: ['b'] });

      expect(preview.valid).toBe(true);
      expect(preview.removedClips.map((clip) => clip.id).sort()).toEqual(['b', 'linked']);
      expect(deleteEngine.geometry.getClip('b')).toBeDefined();
      expect(deleteEngine.getEditImpacts()).toMatchObject({
        operation: 'delete-clips',
        sourceClipId: 'b',
        sourceTrackId: 'track1',
      });
      expect(deleteEngine.getEditImpacts()?.impacts).toHaveLength(2);

      const result = deleteEngine.commitEdit({ type: 'delete-clips', clipIds: ['b'] });

      expect(result.committed).toBe(true);
      expect(deleteEngine.geometry.getClip('b')).toBeUndefined();
      expect(deleteEngine.geometry.getClip('linked')).toBeUndefined();
      expect(deleteEngine.clipGroups).toEqual([]);
      expect(removed.map((event) => event.clip.id).sort()).toEqual(['b', 'linked']);
      expect(removed.every((event) => event.reason === 'delete')).toBe(true);

      deleteEngine.undo();

      expect(deleteEngine.geometry.getClip('b')).toBeDefined();
      expect(deleteEngine.geometry.getClip('linked')).toBeDefined();
      expect(deleteEngine.clipGroups[0]?.clipIds).toEqual(['b', 'linked']);
    });

    it('rejects delete-clips for locked tracks and policy rejections', () => {
      const lockedEngine = new TimelineEngine({
        tracks: [
          createEditTrack('locked-track', [createEditClip('locked-clip', 0, 2)], { locked: true }),
        ],
      });

      expect(
        lockedEngine.validateEdit({ type: 'delete-clips', clipIds: ['locked-clip'] }).reason
      ).toBe('locked');

      engine.setEditPolicy({
        validateCommand: ({ command }) =>
          command.type === 'delete-clips' ? { valid: false, reason: 'policy-rejected' } : undefined,
      });

      const result = engine.commitEdit({ type: 'delete-clips', clipIds: ['clip1'] });

      expect(result.committed).toBe(false);
      expect(result.preview.reason).toBe('policy-rejected');
      expect(engine.geometry.getClip('clip1')).toBeDefined();
    });

    it('supports ripple trim and roll trim command resolution', () => {
      const trimEngine = new TimelineEngine({
        tracks: [
          createEditTrack('track1', [
            createEditClip('left', 0, 4),
            createEditClip('right', 4, 8),
            createEditClip('later', 10, 12),
          ]),
        ],
      });

      trimEngine.commitEdit({
        type: 'roll-trim',
        leftClipId: 'left',
        rightClipId: 'right',
        boundaryTime: fromSeconds(5),
        snap: false,
      });

      expect(
        toSeconds(trimEngine.geometry.getClip('left')?.clip.timelineEnd ?? fromSeconds(0))
      ).toBe(5);
      expect(
        toSeconds(trimEngine.geometry.getClip('right')?.clip.timelineStart ?? fromSeconds(0))
      ).toBe(5);

      trimEngine.commitEdit({
        type: 'ripple-trim',
        clipId: 'right',
        edge: 'end',
        newTime: fromSeconds(7),
        snap: false,
      });

      expect(
        toSeconds(trimEngine.geometry.getClip('later')?.clip.timelineStart ?? fromSeconds(0))
      ).toBe(9);
    });

    it('commits the active preview resolution so split clip ids stay stable', () => {
      const previewEngine = new TimelineEngine({
        tracks: [createEditTrack('track1', [createEditClip('victim', 0, 10)])],
      });
      const command = {
        type: 'overwrite' as const,
        clip: createEditClip('winner', 0, 2),
        targetTrackId: 'track1',
        startTime: fromSeconds(3),
        snap: false,
      };
      const preview = previewEngine.previewEdit(command);
      const previewSplitClip = expectDefined(
        preview.createdClips.find((clip) => clip.id !== 'winner'),
        'preview split clip'
      );

      previewEngine.commitEdit(command);

      expect(previewEngine.geometry.getClip(previewSplitClip.id)).toBeDefined();
    });

    it('commits active grouped overwrite previews so split clip ids stay stable', () => {
      const previewEngine = new TimelineEngine({
        tracks: [
          createEditTrack('track1', [createEditClip('video-victim', 0, 10)]),
          createEditTrack('track2', []),
        ],
      });
      const command = {
        type: 'overwrite-clip-group' as const,
        groupId: 'preview-group',
        placements: [
          {
            clip: createEditClip('video-winner', 0, 2),
            targetTrackId: 'track1',
            startTime: fromSeconds(3),
          },
          {
            clip: createEditClip('audio-winner', 0, 2),
            targetTrackId: 'track2',
            startTime: fromSeconds(3),
          },
        ],
        snap: false,
      };
      const preview = previewEngine.previewEdit(command);
      const previewSplitClip = expectDefined(
        preview.createdClips.find(
          (clip) => clip.id !== 'video-winner' && clip.id !== 'audio-winner'
        ),
        'preview split clip'
      );

      previewEngine.commitEdit(command);

      expect(previewEngine.geometry.getClip(previewSplitClip.id)).toBeDefined();
      expect(previewEngine.getClipGroup('preview-group')?.clipIds).toEqual([
        'video-winner',
        'audio-winner',
      ]);
    });

    it('rejects grouped placement commands through edit policy without mutation', () => {
      const policyEngine = new TimelineEngine({
        tracks: [createEditTrack('track1', []), createEditTrack('track2', [])],
      });
      policyEngine.setEditPolicy({
        canEditRange: (context) =>
          context.range?.trackId === 'track2'
            ? { valid: false, reason: 'policy-rejected' }
            : undefined,
      });
      const beforeTracks = JSON.stringify(policyEngine.tracks);
      const beforeGroups = JSON.stringify(policyEngine.clipGroups);

      const result = policyEngine.commitEdit({
        type: 'insert-clip-group',
        groupId: 'policy-group',
        placements: [
          {
            clip: createEditClip('video-drop', 0, 2),
            targetTrackId: 'track1',
            startTime: fromSeconds(1),
          },
          {
            clip: createEditClip('audio-drop', 0, 2),
            targetTrackId: 'track2',
            startTime: fromSeconds(1),
          },
        ],
        snap: false,
      });

      expect(result.committed).toBe(false);
      expect(result.preview.reason).toBe('policy-rejected');
      expect(JSON.stringify(policyEngine.tracks)).toBe(beforeTracks);
      expect(JSON.stringify(policyEngine.clipGroups)).toBe(beforeGroups);
    });

    it('emits lifecycle events and restores clip groups for grouped overwrite undo and redo', () => {
      const lifecycleEngine = new TimelineEngine({
        tracks: [
          createEditTrack('track1', [createEditClip('video-victim', 2, 4)]),
          createEditTrack('track2', [createEditClip('audio-victim', 2, 4)]),
        ],
      });
      const created: ClipCreatedEvent[] = [];
      const removed: ClipRemovedEvent[] = [];
      lifecycleEngine.on('clip:created', (event) => created.push(event));
      lifecycleEngine.on('clip:removed', (event) => removed.push(event));

      const result = lifecycleEngine.commitEdit({
        type: 'overwrite-clip-group',
        groupId: 'lifecycle-group',
        placements: [
          {
            clip: createEditClip('video-drop', 0, 2),
            targetTrackId: 'track1',
            startTime: fromSeconds(2),
          },
          {
            clip: createEditClip('audio-drop', 0, 2),
            targetTrackId: 'track2',
            startTime: fromSeconds(2),
          },
        ],
        snap: false,
      });

      expect(result.committed).toBe(true);
      expect(created.map((event) => [event.reason, event.clip.id])).toEqual([
        ['overwrite', 'video-drop'],
        ['overwrite', 'audio-drop'],
      ]);
      expect(removed.map((event) => [event.reason, event.clip.id])).toEqual([
        ['overwrite', 'video-victim'],
        ['overwrite', 'audio-victim'],
      ]);
      expect(lifecycleEngine.getClipGroup('lifecycle-group')?.clipIds).toEqual([
        'video-drop',
        'audio-drop',
      ]);

      lifecycleEngine.undo();

      expect(lifecycleEngine.getClipGroup('lifecycle-group')).toBeUndefined();
      expect(lifecycleEngine.geometry.getClip('video-drop')).toBeUndefined();
      expect(lifecycleEngine.geometry.getClip('audio-drop')).toBeUndefined();
      expect(lifecycleEngine.geometry.getClip('video-victim')).toBeDefined();
      expect(lifecycleEngine.geometry.getClip('audio-victim')).toBeDefined();

      lifecycleEngine.redo();

      expect(lifecycleEngine.getClipGroup('lifecycle-group')?.clipIds).toEqual([
        'video-drop',
        'audio-drop',
      ]);
      expect(lifecycleEngine.geometry.getClip('video-victim')).toBeUndefined();
      expect(lifecycleEngine.geometry.getClip('audio-victim')).toBeUndefined();
    });

    it('groups arbitrary clips, expands selection, and moves linked clips together', () => {
      const groupedEngine = new TimelineEngine({
        tracks: [
          {
            id: 'video',
            kind: 'visual',
            clips: [
              {
                id: 'video-clip',
                sourceId: 'source',
                timelineStart: fromSeconds(1),
                timelineEnd: fromSeconds(5),
                sourceStart: fromSeconds(0),
                selected: false,
              },
            ],
            selected: false,
            locked: false,
            muted: false,
            visible: true,
          },
          {
            id: 'audio',
            kind: 'audio',
            clips: [
              {
                id: 'audio-clip',
                sourceId: 'source',
                timelineStart: fromSeconds(2),
                timelineEnd: fromSeconds(6),
                sourceStart: fromSeconds(0),
                selected: false,
              },
            ],
            selected: false,
            locked: false,
            muted: false,
            visible: true,
          },
        ],
      });

      const group = expectDefined(
        groupedEngine.createClipGroup({ id: 'linked-av', clipIds: ['video-clip', 'audio-clip'] }),
        'created clip group'
      );
      expect(group.clipIds).toEqual(['video-clip', 'audio-clip']);

      groupedEngine.selectClip('video-clip');
      expect(groupedEngine.geometry.getClip('video-clip')?.clip.selected).toBe(true);
      expect(groupedEngine.geometry.getClip('audio-clip')?.clip.selected).toBe(true);

      const move = groupedEngine.commitEdit({
        type: 'move',
        clipId: 'video-clip',
        startTime: fromSeconds(4),
      });
      expect(move.committed).toBe(true);
      expect(move.preview.changedClips.map((clip) => clip.id).sort()).toEqual([
        'audio-clip',
        'video-clip',
      ]);
      expect(
        toSeconds(
          groupedEngine.geometry.getClip('video-clip')?.clip.timelineStart ?? fromSeconds(0)
        )
      ).toBeCloseTo(4);
      expect(
        toSeconds(
          groupedEngine.geometry.getClip('audio-clip')?.clip.timelineStart ?? fromSeconds(0)
        )
      ).toBeCloseTo(5);
    });

    it('returns independently owned clip group memberships', () => {
      const editor = new TimelineEngine({
        tracks: [createEditTrack('v', [createEditClip('a', 0, 2), createEditClip('b', 2, 4)])],
      });
      const group = expectDefined(
        editor.createClipGroup({ id: 'group', clipIds: ['a', 'b'] }),
        'group'
      );
      group.clipIds.pop();
      editor.getClipGroup('group')?.clipIds.pop();
      editor.getClipGroupForClip('a')?.clipIds.pop();
      expect(editor.getClipGroup('group')?.clipIds).toEqual(['a', 'b']);
      expect(editor.clipGroups[0].clipIds).toEqual(['a', 'b']);
    });

    it('rejects duplicate group ids in initial clip group state', () => {
      expect(
        () =>
          new TimelineEngine({
            tracks: [
              createEditTrack('video', [
                createEditClip('clip-a', 0, 2),
                createEditClip('clip-b', 3, 5),
                createEditClip('clip-c', 6, 8),
                createEditClip('clip-d', 9, 11),
              ]),
            ],
            clipGroups: [
              { id: 'duplicate-group', clipIds: ['clip-a', 'clip-b'] },
              { id: 'duplicate-group', clipIds: ['clip-c', 'clip-d'] },
            ],
          })
      ).toThrow('duplicate clip group id "duplicate-group".');
    });

    it('rejects clips assigned to more than one initial clip group', () => {
      expect(
        () =>
          new TimelineEngine({
            tracks: [
              createEditTrack('video', [
                createEditClip('clip-a', 0, 2),
                createEditClip('clip-b', 3, 5),
                createEditClip('clip-c', 6, 8),
              ]),
            ],
            clipGroups: [
              { id: 'group-a', clipIds: ['clip-a', 'clip-b'] },
              { id: 'group-b', clipIds: ['clip-b', 'clip-c'] },
            ],
          })
      ).toThrow('clip "clip-b" belongs to more than one clip group.');
    });

    it('inserts clip groups atomically and shifts placed keyframes', () => {
      const groupedEngine = new TimelineEngine({
        tracks: [createEditTrack('video', []), createEditTrack('audio', [], { kind: 'audio' })],
        keyframeProperties: [opacityKeyframeProperty],
      });
      const group = groupedEngine.insertClipGroup({
        groupId: 'import-group',
        placements: [
          {
            clip: {
              ...createEditClip('video-clip', 0, 2),
              keyframes: [
                { id: 'video-opacity', property: 'opacity', time: fromSeconds(1), value: 1 },
              ],
            },
            targetTrackId: 'video',
            startTime: fromSeconds(5),
          },
          {
            clip: createEditClip('audio-clip', 0, 2),
            targetTrackId: 'audio',
            startTime: fromSeconds(5),
          },
        ],
      });

      expect(group?.clipIds).toEqual(['video-clip', 'audio-clip']);
      expect(
        toSeconds(
          groupedEngine.geometry.getClip('video-clip')?.clip.timelineStart ?? fromSeconds(0)
        )
      ).toBe(5);
      expect(
        groupedEngine.geometry
          .getClip('video-clip')
          ?.clip.keyframes?.map((keyframe) => toSeconds(keyframe.time))
      ).toEqual([6]);

      const failed = groupedEngine.insertClipGroup({
        placements: [
          {
            clip: createEditClip('valid-clip', 0, 2),
            targetTrackId: 'video',
            startTime: fromSeconds(8),
          },
          {
            clip: {
              ...createEditClip('invalid-clip', 0, 2),
              timelineStart: { v: 0.5, r: 60000 },
            },
            targetTrackId: 'audio',
            startTime: fromSeconds(8),
          },
        ],
      });

      expect(failed).toBeNull();
      expect(groupedEngine.geometry.getClip('valid-clip')).toBeUndefined();
      expect(groupedEngine.geometry.getClip('invalid-clip')).toBeUndefined();
      expect(groupedEngine.clipGroups).toHaveLength(1);
    });

    it('commits grouped insert commands atomically and ripples affected target tracks', () => {
      const groupedEngine = new TimelineEngine({
        tracks: [
          createEditTrack('video', [createEditClip('video-after', 5, 7)]),
          createEditTrack('audio', [createEditClip('audio-after', 6, 8)], { kind: 'audio' }),
        ],
      });
      groupedEngine.setSnappingEnabled(false);

      const result = groupedEngine.commitEdit({
        type: 'insert-clip-group',
        groupId: 'dropped-av',
        label: 'Dropped AV',
        placements: [
          {
            clip: createEditClip('video-drop', 0, 2),
            targetTrackId: 'video',
            startTime: fromSeconds(3),
          },
          {
            clip: createEditClip('audio-drop', 0, 3),
            targetTrackId: 'audio',
            startTime: fromSeconds(4),
          },
        ],
        snap: false,
      });

      expect(result.committed).toBe(true);
      expect(result.preview.createdClips.map((clip) => clip.id)).toEqual([
        'video-drop',
        'audio-drop',
      ]);
      expect(result.preview.changedClips.map((clip) => clip.id).sort()).toEqual([
        'audio-after',
        'video-after',
      ]);
      expect(groupedEngine.getClipGroup('dropped-av')).toMatchObject({
        id: 'dropped-av',
        label: 'Dropped AV',
        clipIds: ['video-drop', 'audio-drop'],
      });
      expect(
        toSeconds(
          groupedEngine.geometry.getClip('video-after')?.clip.timelineStart ?? fromSeconds(0)
        )
      ).toBe(7);
      expect(
        toSeconds(
          groupedEngine.geometry.getClip('audio-after')?.clip.timelineStart ?? fromSeconds(0)
        )
      ).toBe(9);
    });

    it('snaps grouped insert commands with one shared delta to preserve relative offsets', () => {
      const groupedEngine = new TimelineEngine({
        markers: [
          { id: 'primary-marker', time: fromSeconds(3), label: 'Primary' },
          { id: 'secondary-marker', time: fromSeconds(6.9), label: 'Secondary' },
        ],
        tracks: [createEditTrack('video', []), createEditTrack('audio', [], { kind: 'audio' })],
        zoomScale: 100,
      });
      groupedEngine.prepareSnapping();

      const result = groupedEngine.commitEdit({
        type: 'insert-clip-group',
        groupId: 'snapped-av',
        placements: [
          {
            clip: createEditClip('video-drop', 0, 2),
            targetTrackId: 'video',
            startTime: fromSeconds(3.05),
          },
          {
            clip: createEditClip('audio-drop', 0, 2),
            targetTrackId: 'audio',
            startTime: fromSeconds(6.86),
          },
        ],
      });

      expect(result.committed).toBe(true);
      expect(
        toSeconds(
          groupedEngine.geometry.getClip('video-drop')?.clip.timelineStart ?? fromSeconds(0)
        )
      ).toBeCloseTo(3);
      expect(
        toSeconds(
          groupedEngine.geometry.getClip('audio-drop')?.clip.timelineStart ?? fromSeconds(0)
        )
      ).toBeCloseTo(6.81);
    });

    it('commits grouped overwrite commands atomically and trims overlaps per target track', () => {
      const groupedEngine = new TimelineEngine({
        tracks: [
          createEditTrack('video', [createEditClip('video-victim', 1, 6)]),
          createEditTrack('audio', [createEditClip('audio-victim', 2, 8)], { kind: 'audio' }),
        ],
      });
      groupedEngine.setSnappingEnabled(false);

      const result = groupedEngine.commitEdit({
        type: 'overwrite-clip-group',
        groupId: 'overwrite-av',
        placements: [
          {
            clip: createEditClip('video-drop', 0, 2),
            targetTrackId: 'video',
            startTime: fromSeconds(3),
          },
          {
            clip: createEditClip('audio-drop', 0, 3),
            targetTrackId: 'audio',
            startTime: fromSeconds(4),
          },
        ],
        snap: false,
      });

      expect(result.committed).toBe(true);
      expect(groupedEngine.getClipGroup('overwrite-av')?.clipIds).toEqual([
        'video-drop',
        'audio-drop',
      ]);
      expect(result.preview.impacts.map((impact) => impact.clipId).sort()).toEqual([
        'audio-victim',
        'video-victim',
      ]);
      expect(groupedEngine.geometry.getClip('video-victim')).toBeDefined();
      expect(groupedEngine.geometry.getClip('audio-victim')).toBeDefined();
      expect(groupedEngine.tracks[0].clips.map((clip) => clip.id)).toHaveLength(3);
      expect(groupedEngine.tracks[1].clips.map((clip) => clip.id)).toHaveLength(3);
    });

    it('rejects invalid grouped placement commands without mutating tracks or groups', () => {
      const groupedEngine = new TimelineEngine({
        tracks: [createEditTrack('video', [createEditClip('existing', 0, 2)])],
      });
      const beforeTracks = JSON.stringify(groupedEngine.tracks);
      const beforeGroups = JSON.stringify(groupedEngine.clipGroups);

      const result = groupedEngine.commitEdit({
        type: 'insert-clip-group',
        placements: [
          {
            clip: createEditClip('new-a', 0, 2),
            targetTrackId: 'video',
            startTime: fromSeconds(3),
          },
          {
            clip: createEditClip('new-a', 0, 2),
            targetTrackId: 'missing',
            startTime: fromSeconds(3),
          },
        ],
        snap: false,
      });

      expect(result.committed).toBe(false);
      expect(result.preview.reason).toBe('duplicate-id');
      expect(JSON.stringify(groupedEngine.tracks)).toBe(beforeTracks);
      expect(JSON.stringify(groupedEngine.clipGroups)).toBe(beforeGroups);
    });

    it('applies overwrite cleanup for every grouped member during drag preview', () => {
      const groupedEngine = new TimelineEngine({
        tracks: [
          createEditTrack('video', [createEditClip('video-clip', 0, 2)]),
          createEditTrack(
            'audio',
            [createEditClip('audio-clip', 0, 2), createEditClip('audio-victim', 4, 6)],
            { kind: 'audio' }
          ),
        ],
      });
      groupedEngine.createClipGroup({ id: 'linked-av', clipIds: ['video-clip', 'audio-clip'] });

      expect(
        groupedEngine.previewEdit({
          type: 'move',
          overwrite: true,
          clipId: 'video-clip',
          startTime: fromSeconds(4),
          snap: false,
        }).valid
      ).toBe(true);

      expect(
        groupedEngine
          .getRenderState()
          .tracks.flatMap((track) => track.clips)
          .find((clip) => clip.id === 'audio-victim')
      ).toBeUndefined();
      groupedEngine.cancelEdit();
    });

    it('splits selected grouped clips and repartitions the group at the blade time', () => {
      const groupedEngine = new TimelineEngine({
        tracks: [
          {
            id: 'video',
            kind: 'visual',
            clips: [
              {
                id: 'video-clip',
                sourceId: 'source',
                timelineStart: fromSeconds(0),
                timelineEnd: fromSeconds(10),
                sourceStart: fromSeconds(0),
                selected: false,
              },
            ],
            selected: false,
            locked: false,
            muted: false,
            visible: true,
          },
          {
            id: 'audio',
            kind: 'audio',
            clips: [
              {
                id: 'audio-clip',
                sourceId: 'source',
                timelineStart: fromSeconds(0),
                timelineEnd: fromSeconds(10),
                sourceStart: fromSeconds(0),
                selected: false,
              },
            ],
            selected: false,
            locked: false,
            muted: false,
            visible: true,
          },
        ],
      });
      groupedEngine.createClipGroup({ id: 'linked-av', clipIds: ['video-clip', 'audio-clip'] });
      groupedEngine.selectClip('video-clip');

      const split = groupedEngine.commitEdit({
        type: 'split',
        clipIds: ['video-clip', 'audio-clip'],
        time: fromSeconds(4),
      });

      expect(split.committed).toBe(true);
      expect(split.preview.createdClips).toHaveLength(2);
      expect(groupedEngine.clipGroups).toHaveLength(2);
      expect(groupedEngine.getClipGroup('linked-av')?.clipIds).toEqual([
        'video-clip',
        'audio-clip',
      ]);
      const rightGroup = expectDefined(
        groupedEngine.clipGroups.find((group) => group.id !== 'linked-av'),
        'right-side group'
      );
      expect(rightGroup.clipIds).toHaveLength(2);
      expect(
        rightGroup.clipIds.every((clipId) => groupedEngine.geometry.getClip(clipId) !== undefined)
      ).toBe(true);
    });

    it('keeps grouped split pieces valid across repeated mixed-rate moves', () => {
      const groupedEngine = new TimelineEngine({
        tracks: [
          {
            id: 'video',
            kind: 'visual',
            clips: [
              {
                id: 'video-clip',
                sourceId: 'source',
                timelineStart: fromSeconds(3),
                timelineEnd: fromSeconds(9),
                sourceStart: fromSeconds(0),
                selected: false,
              },
            ],
            selected: false,
            locked: false,
            muted: false,
            visible: true,
          },
          {
            id: 'audio',
            kind: 'audio',
            clips: [
              {
                id: 'audio-clip',
                sourceId: 'source',
                timelineStart: fromSeconds(3),
                timelineEnd: fromSeconds(9),
                sourceStart: fromSeconds(0),
                selected: false,
              },
            ],
            selected: false,
            locked: false,
            muted: false,
            visible: true,
          },
        ],
      });
      groupedEngine.createClipGroup({ id: 'linked-av', clipIds: ['video-clip', 'audio-clip'] });
      groupedEngine.selectClip('video-clip');
      groupedEngine.commitEdit({
        type: 'split',
        clipIds: ['video-clip', 'audio-clip'],
        time: fromSeconds(6.5),
      });

      for (let index = 0; index < 8; index += 1) {
        expect(
          groupedEngine.commitEdit({
            type: 'move',
            clipId: 'video-clip',
            startTime: fromSeconds(4 + index * 0.01, 24e3),
          }).committed
        ).toBe(true);
      }

      const videoClip = expectDefined(
        groupedEngine.geometry.getClip('video-clip')?.clip,
        'video clip'
      );
      const audioClip = expectDefined(
        groupedEngine.geometry.getClip('audio-clip')?.clip,
        'audio clip'
      );
      assertValidRationalTime(videoClip.timelineStart, 'videoClip.timelineStart');
      assertValidRationalTime(audioClip.timelineStart, 'audioClip.timelineStart');
      expect(videoClip.timelineStart.r).toBeLessThanOrEqual(120000);
      expect(audioClip.timelineStart.r).toBeLessThanOrEqual(120000);
      expect(toSeconds(audioClip.timelineStart)).toBeCloseTo(toSeconds(videoClip.timelineStart));
    });

    it('rejects grouped splits when an overlapping linked member cannot be split', () => {
      const groupedEngine = new TimelineEngine({
        tracks: [
          createEditTrack('video', [createEditClip('video-clip', 0, 10)]),
          createEditTrack(
            'audio',
            [
              {
                ...createEditClip('audio-clip', 0, 10),
                resizable: false,
              },
            ],
            { kind: 'audio' }
          ),
        ],
      });
      groupedEngine.createClipGroup({ id: 'linked-av', clipIds: ['video-clip', 'audio-clip'] });

      const split = groupedEngine.commitEdit({
        type: 'split',
        clipIds: ['video-clip'],
        time: fromSeconds(4),
      });

      expect(split.committed).toBe(false);
      expect(split.preview.reason).toBe('locked');
      expect(groupedEngine.geometry.getClip('video-clip')?.track.clips).toHaveLength(1);
      expect(groupedEngine.geometry.getClip('audio-clip')?.track.clips).toHaveLength(1);
      expect(groupedEngine.getClipGroup('linked-av')?.clipIds).toEqual([
        'video-clip',
        'audio-clip',
      ]);
    });

    it('skips non-overlapping selected clips when splitting at a blade time', () => {
      const splitEngine = new TimelineEngine({
        tracks: [
          createEditTrack('track1', [
            createEditClip('selected-overlap', 0, 10),
            {
              ...createEditClip('selected-later', 20, 30),
              resizable: false,
            },
          ]),
        ],
      });

      const split = splitEngine.commitEdit({
        type: 'split',
        clipIds: ['selected-overlap', 'selected-later'],
        time: fromSeconds(4),
      });

      expect(split.committed).toBe(true);
      expect(split.preview.createdClips).toHaveLength(1);
      expect(splitEngine.geometry.getClip('selected-overlap')?.track.clips).toHaveLength(3);
    });

    it.each([true, false])('preserves overlapping multi-track paste (grouped=%s)', (grouped) => {
      const editor = new TimelineEngine({
        tracks: [
          createEditTrack('v', [createEditClip('video', 0, 2)]),
          createEditTrack('a', [createEditClip('audio', 0, 2)], { kind: 'audio' }),
          createEditTrack('v2', []),
          createEditTrack('a2', [], { kind: 'audio' }),
        ],
      });
      if (grouped) {
        editor.createClipGroup({ id: 'av', clipIds: ['video', 'audio'] });
      } else {
        editor.selectClips(['video', 'audio']);
      }
      editor.copySelection();
      for (const target of [undefined, 'v2']) {
        expect(
          editor.pasteSelection(fromSeconds(6), target)?.every((result) => result.committed)
        ).toBe(true);
        const offset = target === undefined ? 0 : 2;
        for (const [i, source] of ['video-source', 'audio-source'].entries()) {
          expect(editor.tracks[offset + i].clips.at(-1)).toMatchObject({
            sourceId: source,
            timelineStart: fromSeconds(6),
          });
        }
        editor.undo();
      }
      expect(editor.pasteSelection(fromSeconds(6), 'a2')).toBeUndefined();
      expect(editor.tracks.flatMap((track) => track.clips)).toHaveLength(2);
    });

    it('preserves copied group membership on paste and restores groups through history', () => {
      const groupedEngine = new TimelineEngine({
        tracks: [
          {
            id: 'track1',
            kind: 'visual',
            clips: [
              {
                id: 'clip-a',
                sourceId: 'source-a',
                timelineStart: fromSeconds(0),
                timelineEnd: fromSeconds(2),
                sourceStart: fromSeconds(0),
                selected: false,
              },
              {
                id: 'clip-b',
                sourceId: 'source-b',
                timelineStart: fromSeconds(3),
                timelineEnd: fromSeconds(5),
                sourceStart: fromSeconds(0),
                selected: false,
              },
            ],
            selected: false,
            locked: false,
            muted: false,
            visible: true,
          },
        ],
      });

      groupedEngine.createClipGroup({ id: 'copy-group', clipIds: ['clip-a', 'clip-b'] });
      groupedEngine.undo();
      expect(groupedEngine.clipGroups).toEqual([]);
      groupedEngine.redo();
      expect(groupedEngine.getClipGroup('copy-group')?.clipIds).toEqual(['clip-a', 'clip-b']);

      groupedEngine.selectClip('clip-a');
      groupedEngine.copySelection();
      groupedEngine.pasteSelection(fromSeconds(10));

      expect(groupedEngine.clipGroups).toHaveLength(2);
      const pastedGroup = expectDefined(
        groupedEngine.clipGroups.find((group) => group.id !== 'copy-group'),
        'pasted group'
      );
      expect(pastedGroup.clipIds).toHaveLength(2);
    });

    it('preserves created clip lineage for overwrite and range split commands', () => {
      const lineageEngine = new TimelineEngine({
        tracks: [createEditTrack('track1', [createEditClip('victim', 0, 10)])],
      });
      const created: ClipCreatedEvent[] = [];
      lineageEngine.on('clip:created', (event) => created.push(event));

      lineageEngine.commitEdit({
        type: 'overwrite',
        clip: createEditClip('winner', 0, 2),
        targetTrackId: 'track1',
        startTime: fromSeconds(3),
        snap: false,
      });

      expect(
        created.some((event) => event.reason === 'overwrite' && event.clip.id === 'winner')
      ).toBe(true);
      const splitEvent = expectDefined(
        created.find((event) => event.reason === 'overwrite-split'),
        'overwrite split event'
      );
      expect(splitEvent.originClipId).toBe('victim');

      const rangeEngine = new TimelineEngine({
        tracks: [createEditTrack('track1', [createEditClip('range-victim', 0, 10)])],
      });
      const rangeCreated: ClipCreatedEvent[] = [];
      rangeEngine.on('clip:created', (event) => rangeCreated.push(event));

      rangeEngine.commitEdit({
        type: 'lift-range',
        startTime: fromSeconds(3),
        endTime: fromSeconds(5),
        trackIds: ['track1'],
      });

      const rangeSplitEvent = expectDefined(
        rangeCreated.find((event) => event.reason === 'range-split'),
        'range split event'
      );
      expect(rangeSplitEvent.originClipId).toBe('range-victim');
    });

    it('clears snap guides after command commits', () => {
      const snapEngine = new TimelineEngine({
        markers: [{ id: 'marker-1', time: fromSeconds(2), label: 'Marker' }],
        tracks: [createEditTrack('track1', [createEditClip('snap-clip', 0, 1)])],
      });

      snapEngine.prepareSnapping('snap-clip');
      snapEngine.previewEdit({
        type: 'move',
        clipId: 'snap-clip',
        startTime: fromSeconds(2.05),
      });

      expect(snapEngine.getState().snapFeedback.target?.kind).toBe('marker');

      snapEngine.commitEdit({
        type: 'move',
        clipId: 'snap-clip',
        startTime: fromSeconds(2.05),
      });

      expect(snapEngine.getState().snapFeedback.target).toBeNull();
      expect(snapEngine.getState().snapFeedback.lines).toEqual([]);
    });

    it('rejects roll trims when snapping would violate minimum clip duration', () => {
      const rollEngine = new TimelineEngine({
        tracks: [
          createEditTrack('track1', [createEditClip('left', 0, 1), createEditClip('right', 1, 2)]),
        ],
        zoomScale: 10,
      });
      rollEngine.prepareSnapping();

      const validation = rollEngine.validateEdit({
        type: 'roll-trim',
        leftClipId: 'left',
        rightClipId: 'right',
        boundaryTime: fromSeconds(0.04),
      });

      expect(validation).toEqual({ valid: false, reason: 'invalid-duration' });
      expect(
        rollEngine.commitEdit({
          type: 'roll-trim',
          leftClipId: 'left',
          rightClipId: 'right',
          boundaryTime: fromSeconds(0.04),
        }).committed
      ).toBe(false);
      expect(
        toSeconds(rollEngine.geometry.getClip('left')?.clip.timelineEnd ?? fromSeconds(0))
      ).toBe(1);
    });

    function getClipRanges(target: TimelineEngine) {
      return Object.fromEntries(
        target.tracks.flatMap((track) =>
          track.clips.map((clip) => [
            clip.id,
            [clip.timelineStart, clip.timelineEnd, clip.sourceStart].map(toSeconds),
          ])
        )
      );
    }

    it.each([
      { newTime: 6, trimmed: [5, 9, 4], later: [9, 11, 0], keyframe: 7 },
      { newTime: 4, trimmed: [5, 11, 2], later: [11, 13, 0], keyframe: 9 },
    ])(
      'keeps a start ripple in place and closes the later edit point (trim to $newTime)',
      ({ newTime, trimmed, later, keyframe }) => {
        const rippleEngine = new TimelineEngine({
          tracks: [
            createEditTrack('track1', [
              createEditClip('earlier', 0, 4),
              {
                ...createEditClip('trimmed', 5, 10),
                sourceStart: fromSeconds(3),
                keyframes: [{ id: 'fade', property: 'opacity', time: fromSeconds(8), value: 0.5 }],
              },
              createEditClip('later', 10, 12),
            ]),
          ],
          keyframeProperties: [opacityKeyframeProperty],
        });

        const result = rippleEngine.commitEdit({
          type: 'ripple-trim',
          clipId: 'trimmed',
          edge: 'start',
          newTime: fromSeconds(newTime),
          snap: false,
        });

        expect(result.committed).toBe(true);
        expect(getClipRanges(rippleEngine)).toEqual({ earlier: [0, 4, 0], trimmed, later });
        const keyframes = rippleEngine.geometry.getClip('trimmed')?.clip.keyframes ?? [];
        expect(
          toSeconds(
            expectDefined(
              keyframes.find(({ id }) => id === 'fade'),
              'fade'
            ).time
          )
        ).toBe(keyframe);
      }
    );

    it('rejects a start ripple that would extend a clip past its maxEnd', () => {
      const rippleEngine = new TimelineEngine({
        tracks: [
          createEditTrack('track1', [
            { ...createEditClip('bounded', 5, 10), maxEnd: fromSeconds(10) },
          ]),
        ],
      });
      const command = {
        type: 'ripple-trim',
        clipId: 'bounded',
        edge: 'start',
        newTime: fromSeconds(4),
        snap: false,
      } as const;

      expect(rippleEngine.validateEdit(command).reason).toBe('source-bounds');
      expect(rippleEngine.commitEdit(command).committed).toBe(false);
    });

    it('stops moves, slides, and placements at timeline zero', () => {
      const createEngine = () =>
        new TimelineEngine({ tracks: [createEditTrack('track1', [createEditClip('a', 1, 4)])] });

      const moveEngine = createEngine();
      moveEngine.commitEdit({ type: 'move', clipId: 'a', startTime: fromSeconds(-3), snap: false });
      expect(getClipRanges(moveEngine).a).toEqual([0, 3, 0]);

      const slideEngine = createEngine();
      slideEngine.commitEdit({
        type: 'slide',
        clipId: 'a',
        deltaTime: fromSeconds(-5),
        snap: false,
      });
      expect(getClipRanges(slideEngine).a).toEqual([0, 3, 0]);

      for (const type of ['insert', 'overwrite'] as const) {
        const placeEngine = new TimelineEngine({ tracks: [createEditTrack('track1', [])] });
        placeEngine.commitEdit({
          type,
          clip: createEditClip('placed', 0, 2),
          targetTrackId: 'track1',
          startTime: fromSeconds(-1),
          snap: false,
        });
        expect(getClipRanges(placeEngine).placed).toEqual([0, 2, 0]);
      }
    });

    it('keeps linked and grouped offsets when the earliest clip reaches timeline zero', () => {
      const linkedEngine = new TimelineEngine({
        tracks: [
          createEditTrack('track1', [createEditClip('early', 1, 4)]),
          createEditTrack('track2', [createEditClip('late', 3, 6)]),
        ],
      });
      linkedEngine.createClipGroup({ clipIds: ['early', 'late'] });
      linkedEngine.commitEdit({
        type: 'move',
        clipId: 'late',
        startTime: fromSeconds(0),
        snap: false,
      });
      expect(getClipRanges(linkedEngine)).toEqual({ early: [0, 3, 0], late: [2, 5, 0] });

      const placedEngine = new TimelineEngine({
        tracks: [createEditTrack('track1', []), createEditTrack('track2', [])],
      });
      placedEngine.commitEdit({
        type: 'overwrite-clip-group',
        snap: false,
        placements: [
          {
            clip: createEditClip('first', 0, 2),
            targetTrackId: 'track1',
            startTime: fromSeconds(1),
          },
          {
            clip: createEditClip('second', 0, 2),
            targetTrackId: 'track2',
            startTime: fromSeconds(-1),
          },
        ],
      });
      expect(getClipRanges(placedEngine)).toEqual({ first: [2, 4, 0], second: [0, 2, 0] });
    });

    it('rejects sliding a clip whose linked partner is locked', () => {
      const slideEngine = new TimelineEngine({
        tracks: [
          createEditTrack('track1', [createEditClip('video', 1, 4)]),
          createEditTrack('track2', [createEditClip('audio', 1, 4)]),
        ],
      });
      slideEngine.createClipGroup({ clipIds: ['video', 'audio'] });
      slideEngine.toggleLockTrack('track2', true);

      const result = slideEngine.commitEdit({
        type: 'slide',
        clipId: 'video',
        deltaTime: fromSeconds(2),
        snap: false,
      });

      expect(result.preview.reason).toBe('locked');
      expect(getClipRanges(slideEngine)).toEqual({ video: [1, 4, 0], audio: [1, 4, 0] });
    });

    it.each(['insert', 'overwrite'] as const)(
      'reports the end-edge snap that positioned a single %s',
      (type) => {
        const snapEngine = new TimelineEngine({
          tracks: [
            createEditTrack('track1', []),
            createEditTrack('track2', [createEditClip('target', 10, 14)]),
          ],
          zoomScale: 100,
        });
        snapEngine.prepareSnapping();

        const preview = snapEngine.previewEdit({
          type,
          clip: createEditClip('placed', 0, 4),
          targetTrackId: 'track1',
          startTime: fromSeconds(6.03),
        });

        expect(toSeconds(preview.createdClips[0].timelineStart)).toBe(6);
        expect(preview.snap?.target?.id).toBe('clip-start:target');
        expect(snapEngine.getState().snapFeedback.lines).toEqual([10]);
      }
    );

    it('does not snap a linked clip to its own partner while moving', () => {
      const snapEngine = new TimelineEngine({
        tracks: [
          createEditTrack('track1', [createEditClip('video', 5, 9)]),
          createEditTrack('track2', [createEditClip('audio', 5, 9)]),
        ],
        zoomScale: 100,
      });
      snapEngine.createClipGroup({ clipIds: ['video', 'audio'] });

      snapEngine.prepareSnapping({ ignoreClipId: 'video', operation: 'move' });
      expect(snapEngine.resolveSnap(fromSeconds(5.08))).toBeNull();

      snapEngine.prepareSnapping({ ignoreClipId: 'video', operation: 'trim' });
      expect(snapEngine.resolveSnap(fromSeconds(5.08))?.target?.id).toBe('clip-start:audio');
    });

    it.each(['insert-clip-group', 'overwrite-clip-group'] as const)(
      'rejects %s placements outside a clip position lock',
      (type) => {
        const groupEngine = new TimelineEngine({
          tracks: [createEditTrack('track1', []), createEditTrack('track2', [])],
        });

        const result = groupEngine.commitEdit({
          type,
          snap: false,
          placements: [
            {
              clip: { ...createEditClip('bounded', 0, 4), minStart: fromSeconds(5) },
              targetTrackId: 'track1',
              startTime: fromSeconds(1),
            },
            {
              clip: createEditClip('free', 0, 4),
              targetTrackId: 'track2',
              startTime: fromSeconds(1),
            },
          ],
        });

        expect(result.preview.reason).toBe('source-bounds');
        expect(groupEngine.tracks.every((track) => track.clips.length === 0)).toBe(true);
      }
    );

    it.each(['insert', 'overwrite'] as const)(
      'leaves the clip split off by an %s unselected',
      (type) => {
        const splitEngine = new TimelineEngine({
          tracks: [
            createEditTrack('track1', [{ ...createEditClip('victim', 0, 10), selected: true }]),
          ],
        });

        splitEngine.commitEdit({
          type,
          clip: createEditClip('winner', 0, 2),
          targetTrackId: 'track1',
          startTime: fromSeconds(3),
          snap: false,
        });

        expect(splitEngine.tracks[0].clips.map((clip) => clip.selected)).toEqual([
          true,
          false,
          false,
        ]);
      }
    );

    it('drops an active preview when a track is removed', () => {
      const previewEngine = new TimelineEngine({
        tracks: [
          createEditTrack('track1', [createEditClip('dragged', 0, 10)]),
          createEditTrack('track2', []),
        ],
      });
      previewEngine.previewEdit({
        type: 'move',
        clipId: 'dragged',
        startTime: fromSeconds(2),
        snap: false,
      });

      previewEngine.removeTrack('track1');

      expect(previewEngine.getEditPreview()).toBeNull();
      expect(previewEngine.getRenderState().tracks.map((track) => track.id)).toEqual(['track2']);
    });
  });
});
