import { readdirSync } from "node:fs";
import { join, parse } from "node:path";
import type { LibraryTrack } from "@/components/nightfm/track-library";

const AUDIO_EXTENSION = /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|webm)$/i;

export function trackFromFilename(filename: string): LibraryTrack {
  const label = parse(filename).name.replace(/^\d{1,3}[._\s-]+/, "").trim();
  const [first, ...rest] = label.split(/\s[-–—]\s/);

  return {
    id: filename,
    title: rest.length ? rest.join(" - ") : label,
    artist: rest.length ? first : "",
    src: `/nightfm/tracks/${encodeURIComponent(filename)}`,
  };
}

// This small, deployment-owned directory is read during server rendering.
// Synchronous local I/O remains prerenderable with Next.js Cache Components.
export function getLibraryTracks(): LibraryTrack[] {
  try {
    return readdirSync(join(process.cwd(), "public", "nightfm", "tracks"), { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith(".") && AUDIO_EXTENSION.test(entry.name))
      .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true, sensitivity: "base" }))
      .map((entry) => trackFromFilename(entry.name));
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return [];
    throw error;
  }
}
