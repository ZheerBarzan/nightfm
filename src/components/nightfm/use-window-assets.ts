"use client";

import { useEffect, useState } from "react";
import { makeWindowImages } from "./procedural-windows";

export type WindowTile = {
  image: CanvasImageSource;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
};

export type WindowAssets = {
  dark: WindowTile;
  lit: WindowTile[];
};

export function useWindowAssets() {
  const [assets, setAssets] = useState<WindowAssets | null>(null);

  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    image.decoding = "async";

    image.onload = () => {
      if (cancelled) return;
      const width = image.naturalWidth / 8;
      const height = image.naturalHeight / 8;
      const tile = (column: number, row: number): WindowTile => ({
        image,
        sx: column * width + 1,
        sy: row * height + 1,
        sw: Math.max(1, width - 2),
        sh: Math.max(1, height - 2),
      });
      setAssets({
        dark: tile(0, 7),
        lit: Array.from({ length: 56 }, (_, index) => tile(index % 8, Math.floor(index / 8))),
      });
    };

    image.onerror = () => {
      if (cancelled) return;
      const fallback = makeWindowImages();
      const tile = (canvas: HTMLCanvasElement): WindowTile => ({
        image: canvas,
        sx: 0,
        sy: 0,
        sw: canvas.width,
        sh: canvas.height,
      });
      setAssets({ dark: tile(fallback.dark), lit: fallback.lit.map(tile) });
    };

    image.src = "/nightfm/windows.webp";

    return () => {
      cancelled = true;
      image.onload = null;
      image.onerror = null;
    };
  }, []);

  return assets;
}
