export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const wholeSeconds = Math.floor(seconds);
  return `${Math.floor(wholeSeconds / 60)}:${String(wholeSeconds % 60).padStart(2, "0")}`;
}

export function isAudioFile(file: Pick<File, "type" | "name" | "size">): boolean {
  if (!Number.isFinite(file.size) || file.size <= 0) return false;
  const type = file.type.split(";", 1)[0].trim().toLowerCase();
  // Playlists can reference remote media even when their MIME type is audio/*.
  if (/\.(m3u8?|pls|xspf|asx)$/i.test(file.name) || /^audio\/(x-)?(mpegurl|scpls|m3u8?)$/.test(type)) {
    return false;
  }
  if (!type || type === "application/octet-stream") return /\.(mp3|wav)$/i.test(file.name);
  return /^audio\/[^\s/]+$/.test(type);
}
