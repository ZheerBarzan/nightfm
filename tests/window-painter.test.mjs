import assert from "node:assert/strict";
import { it } from "node:test";
import { createWindowPainter } from "../src/components/nightfm/window-painter.ts";
import { getGridLayout } from "../src/components/nightfm/visualizer-math.ts";

const tile = (image) => ({ image, sx: 1, sy: 2, sw: 32, sh: 24 });
const assets = { dark: tile("dark"), lit: [tile("amber"), tile("blue")] };
const layout = { cols: 2, rows: 2, cellCount: 4, x: 2.5, y: 1.5, cellW: 7, cellH: 5, gap: 2 };

function setup(ratio = 1.25) {
  const draws = [];
  const fills = [];
  const context = {
    canvas: { width: 30, height: 20 },
    drawImage: (...args) => draws.push(args),
    fillRect: (...args) => fills.push(args),
  };
  const create = () => createWindowPainter(context, assets, [0, 1, 3, 2], layout, ratio);
  return { draws, fills, create };
}

it("paints only threshold crossings and clears fractional edges before replacing a tile", () => {
  const { draws, fills, create } = setup();
  const paint = create();
  const levels = new Float32Array([0, 0, 0.5, 1]);
  paint(levels, 0.5);
  assert.deepEqual(draws.map(([image]) => image), ["dark", "dark", "dark", "amber"]);
  levels[3] = 0.75;
  paint(levels, 0.5);
  assert.equal(draws.length, 4);
  assert.equal(fills.length, 1);

  levels[2] = 1;
  paint(levels, 0.5);
  assert.deepEqual(draws[4], ["blue", 1, 2, 32, 24, 11.5, 1.5, 7, 5]);
  assert.deepEqual(fills[1], [14 / 1.25, 1 / 1.25, 10 / 1.25, 8 / 1.25]);

  levels.fill(0);
  paint(levels, 0.5);
  assert.deepEqual(draws.slice(5).map(([image]) => image), ["dark", "dark"]);
  // A fresh canvas backing store needs all rooms even with identical levels.
  create()(levels, 0.5);
  assert.equal(draws.length, 11);
});

it("redraws the whole grid if zoom puts two windows in a single device pixel", () => {
  const { draws, fills, create } = setup(0.4);
  const paint = create();
  const levels = new Float32Array(4);
  paint(levels, 0.5);
  levels[0] = 1;
  paint(levels, 0.5);
  assert.equal(draws.length, 8);
  assert.deepEqual(fills, [[0, 0, 75, 50], [0, 0, 75, 50]]);
});

it("clears dense grids without erasing adjacent rooms at fractional scales", () => {
  for (const [width, height, ratio] of [[390, 844, 0.5], [643, 421, 1.25], [1440, 900, 2]]) {
    const grid = getGridLayout(width, height);
    const levels = new Float32Array(grid.cellCount);
    const fills = [];
    const draws = [];
    const context = {
      canvas: { width: Math.round(width * ratio), height: Math.round(height * ratio) },
      drawImage: (...args) => draws.push(args),
      fillRect: (...args) => fills.push(args),
    };
    const paint = createWindowPainter(context, assets, Array(grid.cellCount).fill(0), grid, ratio);
    paint(levels, 0.5);
    draws.length = fills.length = 0;
    paint(levels.fill(1), 0.5);
    paint(levels, 0.5);
    assert.equal(draws.length, grid.cellCount);
    assert.equal(fills.length, grid.cellCount);
    for (const [i, [, , , , , x, y, w, h]] of draws.entries()) {
      const [left, top, fw, fh] = fills[i].map((n) => Math.round(n * ratio));
      assert.equal(left, Math.floor(x * ratio));
      assert.equal(top, Math.floor(y * ratio));
      assert.equal(left + fw, Math.ceil((x + w) * ratio));
      assert.equal(top + fh, Math.ceil((y + h) * ratio));
      if (i >= grid.rows) assert.ok(left >= Math.ceil((draws[i - grid.rows][5] + w) * ratio));
      if (i % grid.rows) assert.ok(top >= Math.ceil((draws[i - 1][6] + h) * ratio));
    }
  }
});
