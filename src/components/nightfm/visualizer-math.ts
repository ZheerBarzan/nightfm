export const MAX_CELLS = 288;
export const CELL_ASPECT = 361 / 332;
export const FRAME_MS = 1000 / 60;
export const LIT_THRESHOLD = 0.35;

export const BANDS = [
  { from: 0, to: 0.08, burst: 26, threshold: 1.35, floor: 0.28 },
  { from: 0.05, to: 0.45, burst: 18, threshold: 1.18, floor: 0.12 },
  { from: 0.4, to: 0.85, burst: 8, threshold: 1.35, floor: 0.12 },
] as const;

export type GridLayout = {
  cols: number;
  rows: number;
  cellCount: number;
  gap: number;
  cellW: number;
  cellH: number;
  x: number;
  y: number;
};

export function getGridLayout(width: number, height: number): GridLayout {
  const cols = height > width ? 9 : 24;
  const rows = height > width ? 20 : 12;
  const gap = Math.max(2, Math.floor(width * 0.005));
  const maxWidth = width * 0.9;
  const maxHeight = height * 0.85;
  let cellW = Math.max(0, (maxWidth - (cols - 1) * gap) / cols);
  let cellH = cellW / CELL_ASPECT;

  if (cellH * rows + (rows - 1) * gap > maxHeight) {
    cellH = Math.max(0, (maxHeight - (rows - 1) * gap) / rows);
    cellW = cellH * CELL_ASPECT;
  }

  return {
    cols,
    rows,
    cellCount: cols * rows,
    gap,
    cellW,
    cellH,
    x: (width - (cellW * cols + (cols - 1) * gap)) / 2,
    y: (height - (cellH * rows + (rows - 1) * gap)) / 2,
  };
}

export function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function getDecay(elapsedMs: number, reducedMotion = false) {
  return Math.pow(reducedMotion ? 0.985 : 0.955, elapsedMs / FRAME_MS);
}

export function getReducedMotionBurst(requested: number, activeWindows: number) {
  return Math.max(0, Math.min(requested, 2, 8 - activeWindows));
}

/** Updates the recent band averages and returns the total transient burst. */
export function getBeatBurst(
  bins: Uint8Array,
  averages: Float32Array,
  cellCount: number,
  elapsedMs: number,
) {
  const usable = Math.floor(bins.length * 0.85);
  if (!usable) return 0;

  const memory = Math.pow(0.9, elapsedMs / FRAME_MS);
  let burst = 0;

  BANDS.forEach((band, index) => {
    const start = Math.floor(usable * band.from);
    const end = Math.min(bins.length, Math.max(start + 1, Math.floor(usable * band.to)));
    let total = 0;
    for (let bin = start; bin < end; bin++) total += bins[bin];
    const level = total / (end - start) / 255;
    const previous = averages[index];

    if (level > band.floor && level > previous * band.threshold) {
      const intensity = Math.min(1, level * 1.2);
      burst += Math.max(
        1,
        Math.round(band.burst * (cellCount / MAX_CELLS) * intensity * intensity * 2),
      );
    }
    averages[index] = previous * memory + level * (1 - memory);
  });

  return burst;
}
