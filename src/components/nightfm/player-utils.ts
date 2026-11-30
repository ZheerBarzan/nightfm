export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const wholeSeconds = Math.floor(seconds);
  return `${Math.floor(wholeSeconds / 60)}:${String(wholeSeconds % 60).padStart(2, "0")}`;
}

export function isAudioFile(file: Pick<File, "type" | "name" | "size">): boolean {
  return file.size > 0 && (file.type.startsWith("audio/") || /\.(mp3|wav)$/i.test(file.name));
}
