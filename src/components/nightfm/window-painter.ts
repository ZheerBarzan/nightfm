import type { WindowAssets } from "./use-window-assets";
import type { GridLayout } from "./visualizer-math";

// Each window has a fixed lit image. Its brightness only determines which
// side of the threshold it is on, so unchanged windows can stay on the canvas.
export function createWindowPainter(
  context: CanvasRenderingContext2D,
  assets: WindowAssets,
  roomSeeds: readonly number[],
  layout: GridLayout,
  pixelRatio: number,
) {
  const { rows, cellCount, cellW, cellH, gap } = layout;
  const painted = new Uint8Array(cellCount);
  // At extreme zoom two rooms may share a device pixel. Paint those grids
  // from scratch to avoid clearing the edge of a neighbouring room.
  const incremental = gap * pixelRatio >= 1;
  let firstFrame = true;
  context.fillStyle = "#000";

  return (brightness: Float32Array, threshold: number) => {
    const repaintAll = firstFrame || !incremental;
    if (repaintAll) {
      context.fillRect(0, 0, context.canvas.width / pixelRatio, context.canvas.height / pixelRatio);
      firstFrame = false;
    }

    for (let index = 0; index < cellCount; index++) {
      const lit = brightness[index] > threshold ? 1 : 0;
      if (!repaintAll && painted[index] === lit) continue;
      painted[index] = lit;

      const x = layout.x + Math.floor(index / rows) * (cellW + gap);
      const y = layout.y + (index % rows) * (cellH + gap);
      if (!repaintAll) {
        // Clear the entire antialiased footprint, including fractional edges.
        const left = Math.floor(x * pixelRatio);
        const top = Math.floor(y * pixelRatio);
        const right = Math.ceil((x + cellW) * pixelRatio);
        const bottom = Math.ceil((y + cellH) * pixelRatio);
        context.fillRect(left / pixelRatio, top / pixelRatio, (right - left) / pixelRatio, (bottom - top) / pixelRatio);
      }
      const tile = lit ? assets.lit[roomSeeds[index] % assets.lit.length] ?? assets.dark : assets.dark;
      context.drawImage(tile.image, tile.sx, tile.sy, tile.sw, tile.sh, x, y, cellW, cellH);
    }
  };
}
