import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CELL_ASPECT,
  FRAME_MS,
  LIT_THRESHOLD,
  MAX_CELLS,
  createSeededRandom,
  getBeatBurst,
  getDecay,
  getGridLayout,
  getReducedMotionBurst,
} from "../src/components/nightfm/visualizer-math.ts";
import { formatTime, isAudioFile } from "../src/components/nightfm/player-utils.ts";

const closeTo = (actual, expected, tolerance = 1e-8) => {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} should be within ${tolerance} of ${expected}`);
};

describe("building geometry", () => {
  for (const [width, height, cols, rows] of [
    [1440, 900, 24, 12],
    [2560, 1440, 24, 12],
    [844, 390, 24, 12],
    [320, 320, 24, 12],
    [390, 844, 9, 20],
    [320, 568, 9, 20],
    [280, 653, 9, 20],
    [160, 900, 9, 20],
  ]) {
    it(`centres and fits the ${cols}×${rows} grid at ${width}×${height}`, () => {
      const layout = getGridLayout(width, height);
      const gridWidth = layout.cellW * layout.cols + layout.gap * (layout.cols - 1);
      const gridHeight = layout.cellH * layout.rows + layout.gap * (layout.rows - 1);

      assert.equal(layout.cols, cols);
      assert.equal(layout.rows, rows);
      assert.equal(layout.cellCount, cols * rows);
      assert.ok(layout.cellCount <= MAX_CELLS);
      assert.ok(layout.cellW > 0 && layout.cellH > 0);
      assert.ok(layout.gap >= 2);
      closeTo(layout.cellW / layout.cellH, CELL_ASPECT);
      assert.ok(gridWidth <= width * 0.9 + 1e-8);
      assert.ok(gridHeight <= height * 0.85 + 1e-8);
      closeTo(layout.x, (width - gridWidth) / 2);
      closeTo(layout.y, (height - gridHeight) / 2);
    });
  }
});

describe("audio transients", () => {
  it("does not light windows for silence, empty spectra, or levels below the floors", () => {
    for (const bins of [new Uint8Array(0), new Uint8Array(1024), new Uint8Array(1024).fill(10)]) {
      assert.equal(getBeatBurst(bins, new Float32Array(3), 288, FRAME_MS), 0);
    }
  });

  it("responds more strongly to louder transients and scales bursts to the portrait grid", () => {
    const loud = new Uint8Array(1024).fill(255);
    const quieter = new Uint8Array(1024).fill(128);
    const loudBurst = getBeatBurst(loud, new Float32Array(3), 288, FRAME_MS);
    const quietBurst = getBeatBurst(quieter, new Float32Array(3), 288, FRAME_MS);
    const portraitBurst = getBeatBurst(loud, new Float32Array(3), 180, FRAME_MS);

    assert.ok(loudBurst > quietBurst && quietBurst > 0);
    assert.ok(portraitBurst > 0 && portraitBurst < loudBurst);
  });

  it("gives isolated bass hits larger bursts than mids and highs", () => {
    const isolated = (from, to) => {
      const bins = new Uint8Array(1024);
      bins.fill(255, from, to);
      return getBeatBurst(bins, new Float32Array(3), 288, FRAME_MS);
    };
    const bass = isolated(0, 40);
    const mids = isolated(100, 300);
    const highs = isolated(500, 700);

    assert.ok(bass > mids && mids > highs && highs > 0);
  });

  it("settles during a sustained signal and responds again after silence", () => {
    const bins = new Uint8Array(1024).fill(255);
    const averages = new Float32Array(3);
    assert.ok(getBeatBurst(bins, averages, 288, FRAME_MS) > 0);
    for (let frame = 0; frame < 100; frame++) getBeatBurst(bins, averages, 288, FRAME_MS);
    assert.equal(getBeatBurst(bins, averages, 288, FRAME_MS), 0);

    const silence = new Uint8Array(1024);
    for (let frame = 0; frame < 100; frame++) getBeatBurst(silence, averages, 288, FRAME_MS);
    assert.ok(getBeatBurst(bins, averages, 288, FRAME_MS) > 0);
  });

  it("keeps band averages consistent across different frame durations", () => {
    const bins = new Uint8Array(1024).fill(180);
    const oneStep = new Float32Array(3);
    const twoSteps = new Float32Array(3);
    getBeatBurst(bins, oneStep, 288, FRAME_MS * 2);
    getBeatBurst(bins, twoSteps, 288, FRAME_MS);
    getBeatBurst(bins, twoSteps, 288, FRAME_MS);
    oneStep.forEach((value, index) => closeTo(value, twoSteps[index], 1e-7));
  });
});

describe("illumination decay", () => {
  it("has the same decay over one second at 60 Hz, 120 Hz, and 144 Hz", () => {
    const overSecond = (fps) => Math.pow(getDecay(1000 / fps), fps);
    closeTo(overSecond(60), overSecond(120), 1e-12);
    closeTo(overSecond(60), overSecond(144), 1e-12);
    assert.equal(getDecay(0), 1);
  });

  it("turns ordinary windows off near 0.4 seconds and keeps reduced-motion windows on longer", () => {
    assert.ok(getDecay(350) > LIT_THRESHOLD);
    assert.ok(getDecay(400) < LIT_THRESHOLD);
    assert.ok(getDecay(400, true) > LIT_THRESHOLD);
    assert.ok(getDecay(400, true) > getDecay(400));
  });

  it("limits reduced-motion bursts to two windows without exceeding eight active windows", () => {
    for (let active = 0; active <= 10; active++) {
      for (const requested of [0, 1, 2, 5, 104]) {
        const burst = getReducedMotionBurst(requested, active);
        assert.ok(burst >= 0 && burst <= 2);
        assert.ok(burst <= requested);
        assert.ok(burst <= Math.max(0, 8 - active));
      }
    }
    assert.equal(getReducedMotionBurst(104, 7), 1);
    assert.equal(getReducedMotionBurst(104, 8), 0);
    assert.equal(getReducedMotionBurst(1, 0), 1);
  });
});

describe("stable room selection", () => {
  it("repeats the same random sequence for the same seed", () => {
    const first = createSeededRandom(1911);
    const second = createSeededRandom(1911);
    const different = createSeededRandom(1912);
    const samples = Array.from({ length: 288 }, () => first());
    assert.deepEqual(samples, Array.from({ length: 288 }, () => second()));
    assert.notEqual(samples[0], different());
    assert.ok(samples.every((value) => value >= 0 && value < 1));
    assert.ok(new Set(samples).size > 1);
  });
});

describe("player utilities", () => {
  it("formats elapsed time and floors fractional seconds", () => {
    for (const [seconds, expected] of [[0, "0:00"], [9, "0:09"], [59.99, "0:59"], [60, "1:00"], [195, "3:15"], [3600, "60:00"]]) {
      assert.equal(formatTime(seconds), expected);
    }
  });

  it("handles unavailable and invalid media durations", () => {
    for (const seconds of [NaN, Infinity, -Infinity, -1]) assert.equal(formatTime(seconds), "0:00");
  });

  it("accepts audio MIME types and MP3/WAV extensions even when MIME is missing", () => {
    for (const file of [
      { name: "track.mp3", type: "audio/mpeg", size: 1200 },
      { name: "recording", type: "audio/flac", size: 1200 },
      { name: "recording", type: "audio/ogg; codecs=opus", size: 1200 },
      { name: "TRACK.MP3", type: "", size: 1200 },
      { name: "Track.WaV", type: "", size: 1200 },
      { name: "track.mp3", type: "application/octet-stream", size: 1200 },
    ]) assert.equal(isAudioFile(file), true, file.name);
  });

  it("rejects empty audio files and non-audio files", () => {
    for (const file of [
      { name: "empty.mp3", type: "audio/mpeg", size: 0 },
      { name: "empty.WAV", type: "", size: 0 },
      { name: "invalid.mp3", type: "audio/mpeg", size: NaN },
      { name: "photo.jpg", type: "image/jpeg", size: 1200 },
      { name: "document.mp3", type: "text/html", size: 1200 },
      { name: "document.wav", type: "application/pdf", size: 1200 },
      { name: "recording", type: "audio/", size: 1200 },
      { name: "track.mp3.exe", type: "application/octet-stream", size: 1200 },
      { name: "unknown", type: "", size: 1200 },
    ]) assert.equal(isAudioFile(file), false, file.name);
  });

  it("rejects playlists even when identified as audio or given a track extension", () => {
    for (const [name, type] of [
      ["stream.m3u8", "audio/mpeg"],
      ["radio.PLS", "audio/x-scpls"],
      ["radio.mp3", "audio/x-mpegurl"],
      ["radio.wav", "audio/mpegurl; charset=UTF-8"],
    ]) assert.equal(isAudioFile({ name, type, size: 1200 }), false, name);
  });
});
