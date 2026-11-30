import type { ReactNode } from "react";

type IconName = "music" | "upload" | "arrow" | "play" | "pause" | "volume" | "muted" | "close" | "library" | "previous" | "next";

const paths: Record<IconName, ReactNode> = {
  music: <><path d="M9 18V5l12-2v13M9 9l12-2" /><ellipse cx="6" cy="18" rx="3" ry="3" /><ellipse cx="18" cy="16" rx="3" ry="3" /></>,
  upload: <path d="M12 16V3m-5 5 5-5 5 5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  play: <path d="m9 5 11 7-11 7Z" fill="currentColor" strokeLinejoin="round" />,
  pause: <path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor" strokeWidth="1" />,
  volume: <path d="m11 4-6 5H2v6h3l6 5V4ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" />,
  muted: <path d="m11 4-6 5H2v6h3l6 5V4Zm5 5 6 6m0-6-6 6" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  library: <path d="M4 6h16M4 12h16M4 18h10" />,
  previous: <path d="M5 5v14m14-14L8 12l11 7Z" fill="currentColor" />,
  next: <path d="M19 5v14M5 5l11 7-11 7Z" fill="currentColor" />,
};

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={`icon ${className}`}>{paths[name]}</svg>;
}
