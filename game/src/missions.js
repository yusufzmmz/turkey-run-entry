// The Great Escape Plan: the mission book. One mission runs per stage, its kind drawn
// from the seeded rotation in config, so the errands of one escape differ from the
// next. The world reports deeds (corn grabbed, rings flown, dangers grazed); this
// book counts them, calls a mission done and remembers what the whole run achieved.

import { MISSIONS } from './config.js';

export function createMissionBook(seed) {
  // Rotate the three kinds by the seed: stage s of this run takes kind (seed + s) % 3,
  // so every stage still holds a different errand, but not always the same one.
  const rotation = MISSIONS.kinds.map((_, i) => MISSIONS.kinds[(seed + i) % MISSIONS.kinds.length]);
  const progress = rotation.map(() => 0);
  const done = rotation.map(() => false);

  return {
    /** The mission of one stage: its kind, deeds counted and whether it is finished. */
    forStage(stageIndex) {
      const kind = rotation[stageIndex];
      return { kind, progress: progress[stageIndex], done: done[stageIndex] };
    },

    /**
     * Count one deed of `unit` ('corn' | 'rings' | 'shaves') against the mission of
     * `stageIndex`. Returns 'done' on the deed that finishes it, else null.
     */
    record(stageIndex, unit) {
      const kind = rotation[stageIndex];
      if (!kind || kind.unit !== unit || done[stageIndex]) return null;
      progress[stageIndex] += 1;
      if (progress[stageIndex] >= kind.target) {
        done[stageIndex] = true;
        return 'done';
      }
      return null;
    },

    /** How many of the run's three missions are finished. */
    get completedCount() {
      return done.filter(Boolean).length;
    },

    /** The kind finished in `stageIndex`, or null while that mission is still open. */
    completedKind(stageIndex) {
      return done[stageIndex] ? rotation[stageIndex] : null;
    },
  };
}

/** A run's parting grade, from its score: the title the end screen stamps on it. */
export function escapeGrade(score, escaped) {
  if (!escaped) return score >= 1200 ? 'SO CLOSE, SO SEASONED' : 'OVEN READY';
  if (score >= 2600) return 'FREE BIRD — LEGEND OF THE FARM';
  if (score >= 2000) return 'FREE BIRD';
  return 'FREE BIRD — BY A FEATHER';
}
