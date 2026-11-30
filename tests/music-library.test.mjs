import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { getLibraryTracks, trackFromFilename } from "../src/lib/music-library.ts";

describe("song library", () => {
  it("turns filenames into readable titles and safely encoded audio URLs", () => {
    const filename = "01 - Björk - Night #1 & 100%.MP3";
    const track = trackFromFilename(filename);
    assert.equal(track.title, "Night #1 & 100%");
    assert.equal(track.artist, "Björk");
    assert.equal(decodeURIComponent(track.src.slice("/nightfm/tracks/".length)), filename);
    assert.ok(!track.src.includes("#"));
    assert.equal(trackFromFilename("A song.with.dots.wav").title, "A song.with.dots");
    assert.equal(trackFromFilename("A song.with.dots.wav").artist, "");
    assert.equal(trackFromFilename("02 - Artist — Song – Part Two.m4a").title, "Song - Part Two");
  });

  it("discovers regular audio files in numeric order and tolerates an empty or missing folder", () => {
    const project = mkdtempSync(join(tmpdir(), "nightfm-library-"));
    const originalCwd = process.cwd();
    const directory = join(project, "public", "nightfm", "tracks");
    try {
      process.chdir(project);
      assert.deepEqual(getLibraryTracks(), []);
      mkdirSync(directory, { recursive: true });
      assert.deepEqual(getLibraryTracks(), []);
      for (const filename of ["10 - Artist - Tenth.MP3", "02 - Artist - Second.wav", "01 - First.m4a", "credits.txt", ".hidden.mp3"]) {
        writeFileSync(join(directory, filename), "fixture");
      }
      mkdirSync(join(directory, "nested.mp3"));
      symlinkSync(join(directory, "01 - First.m4a"), join(directory, "linked.mp3"));
      assert.deepEqual(getLibraryTracks().map(({ title }) => title), ["First", "Second", "Tenth"]);
      rmSync(directory, { recursive: true });
      writeFileSync(directory, "not a folder");
      assert.throws(() => getLibraryTracks(), { code: "ENOTDIR" });
    } finally {
      process.chdir(originalCwd);
      rmSync(project, { recursive: true, force: true });
    }
  });
});
