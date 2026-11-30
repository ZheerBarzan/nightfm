"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useWindowAssets, type WindowTile } from "./use-window-assets";
import {
  createSeededRandom,
  FRAME_MS,
  getBeatBurst,
  getDecay,
  getGridLayout,
  getReducedMotionBurst,
  LIT_THRESHOLD,
  MAX_CELLS,
} from "./visualizer-math";

type BuildingCanvasProps = {
  analyserRef: RefObject<AnalyserNode | null>;
  isPlaying: boolean;
  resetKey?: string | null;
};

export function BuildingCanvas({ analyserRef, isPlaying, resetKey }: BuildingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(isPlaying);
  const controlsRef = useRef<{ start: () => void; reset: () => void } | null>(null);
  const assets = useWindowAssets();

  useEffect(() => {
    playingRef.current = isPlaying;
    controlsRef.current?.start();
  }, [isPlaying]);

  useEffect(() => {
    controlsRef.current?.reset();
  }, [resetKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !assets) return;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return;

    const brightness = new Float32Array(MAX_CELLS);
    const averages = new Float32Array(3);
    const random = createSeededRandom(20261129);
    const roomSeeds = Array.from({ length: MAX_CELLS }, () => Math.floor(random() * 10000));
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionQuery.matches;
    let frame = 0;
    let width = 0;
    let height = 0;
    let previousTime = 0;
    let previousSample = 0;
    let bins = new Uint8Array(0);
    let layout = getGridLayout(0, 0);

    const drawTile = (tile: WindowTile, x: number, y: number) => {
      context.drawImage(tile.image, tile.sx, tile.sy, tile.sw, tile.sh, x, y, layout.cellW, layout.cellH);
    };

    const lightRandom = (count: number) => {
      for (let burst = 0; burst < count; burst++) {
        let index = Math.floor(Math.random() * layout.cellCount);
        for (let attempt = 0; attempt < 4 && brightness[index] > LIT_THRESHOLD; attempt++) {
          index = Math.floor(Math.random() * layout.cellCount);
        }
        brightness[index] = 1;
      }
    };

    const render = (now: number) => {
      frame = 0;
      if (document.hidden) return;

      const elapsed = previousTime ? Math.min(100, now - previousTime) : FRAME_MS;
      previousTime = now;
      const analyser = analyserRef.current;

      if (playingRef.current && analyser && now - previousSample >= FRAME_MS - 0.5) {
        if (bins.length !== analyser.frequencyBinCount) bins = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(bins);
        const sampleElapsed = previousSample ? Math.min(100, now - previousSample) : FRAME_MS;
        previousSample = now;
        let burst = getBeatBurst(bins, averages, layout.cellCount, sampleElapsed);

        if (reducedMotion) {
          let active = 0;
          for (let cell = 0; cell < layout.cellCount; cell++) {
            if (brightness[cell] > LIT_THRESHOLD) active++;
          }
          burst = getReducedMotionBurst(burst, active);
        }
        lightRandom(burst);
      }

      context.fillStyle = "#000";
      context.fillRect(0, 0, width, height);
      const decay = getDecay(elapsed, reducedMotion);
      let active = false;

      for (let column = 0; column < layout.cols; column++) {
        for (let row = 0; row < layout.rows; row++) {
          const index = column * layout.rows + row;
          brightness[index] *= decay;
          const lit = brightness[index] > LIT_THRESHOLD;
          active ||= lit;
          const tile = lit ? assets.lit[roomSeeds[index] % assets.lit.length] ?? assets.dark : assets.dark;
          drawTile(tile, layout.x + column * (layout.cellW + layout.gap), layout.y + row * (layout.cellH + layout.gap));
        }
      }

      if (playingRef.current || active) frame = window.requestAnimationFrame(render);
    };

    const start = () => {
      if (!frame && !document.hidden) {
        previousTime = 0;
        frame = window.requestAnimationFrame(render);
      }
    };

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.imageSmoothingEnabled = true;
      layout = getGridLayout(width, height);
      start();
    };

    const visibility = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(frame);
        frame = 0;
        previousSample = 0;
      } else {
        brightness.fill(0);
        averages.fill(0);
        start();
      }
    };

    const motion = () => {
      reducedMotion = motionQuery.matches;
      brightness.fill(0);
      start();
    };

    controlsRef.current = {
      start,
      reset: () => {
        averages.fill(0);
        brightness.fill(0);
        previousSample = 0;
        start();
      },
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", visibility);
    motionQuery.addEventListener("change", motion);
    resize();

    return () => {
      controlsRef.current = null;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", visibility);
      motionQuery.removeEventListener("change", motion);
    };
  }, [analyserRef, assets]);

  return (
    <div className="absolute inset-0 z-0 overflow-hidden bg-black" aria-hidden="true">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
