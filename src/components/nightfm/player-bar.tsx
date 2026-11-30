import type { CSSProperties, Ref } from "react";
import { Icon } from "./icon";
import { formatTime } from "./player-utils";

type PlayerBarProps = {
  trackName: string;
  isPlaying: boolean;
  isLoading: boolean;
  progress: number;
  duration: number;
  volume: number;
  forceVisible: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onVolume: (volume: number) => void;
  onLoadNew: () => void;
  onOpenLibrary: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  libraryButtonRef?: Ref<HTMLButtonElement>;
};

function rangeStyle(value: number): CSSProperties {
  return { "--range-progress": `${Math.max(0, Math.min(100, value))}%` } as CSSProperties;
}

export function PlayerBar({ trackName, isPlaying, isLoading, progress, duration, volume, forceVisible, onTogglePlay, onSeek, onVolume, onLoadNew, onOpenLibrary, onPrevious, onNext, libraryButtonRef }: PlayerBarProps) {
  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const safeProgress = Math.min(Math.max(0, progress), safeDuration);

  return (
    <section className={`player-bar${forceVisible ? " is-visible" : ""}`} aria-label="Music player">
      <div className="player-inner">
        <div className="track-row">
          <div className="track-info">
            <h2 title={trackName}>{trackName}</h2>
            <p>{isLoading ? "Loading track…" : `${formatTime(safeProgress)} / ${formatTime(safeDuration)}`}</p>
          </div>
          <div className="track-actions">
            <button ref={libraryButtonRef} type="button" className="load-button" aria-label="Choose a song" aria-haspopup="dialog" onClick={onOpenLibrary}><Icon name="library" /><span>Songs</span></button>
            <button type="button" className="load-button" aria-label="Load track" onClick={onLoadNew}><Icon name="upload" /><span>Load track</span></button>
          </div>
        </div>
        <input type="range" className="range seek-range" aria-label="Seek" aria-valuetext={`${formatTime(safeProgress)} of ${formatTime(safeDuration)}`} min={0} max={safeDuration || 1} step={0.1} value={safeProgress} disabled={!safeDuration} onChange={(event) => onSeek(Number(event.target.value))} style={rangeStyle(safeDuration ? safeProgress / safeDuration * 100 : 0)} />
        <div className="playback-row">
          <div className="volume-control">
            <Icon name={volume === 0 ? "muted" : "volume"} />
            <input type="range" className="range volume-range" aria-label="Volume" aria-valuetext={`${Math.round(volume * 100)} percent`} min={0} max={1} step={0.01} value={volume} onChange={(event) => onVolume(Number(event.target.value))} style={rangeStyle(volume * 100)} />
          </div>
          <div className="transport-controls">
            <button type="button" className="skip-button" aria-label="Previous song" disabled={!onPrevious} onClick={onPrevious}><Icon name="previous" /></button>
            <button type="button" className="play-button" aria-label={isPlaying ? "Pause" : "Play"} aria-busy={isLoading} onClick={onTogglePlay}><Icon name={isPlaying ? "pause" : "play"} className={isPlaying ? "" : "play-icon"} /></button>
            <button type="button" className="skip-button" aria-label="Next song" disabled={!onNext} onClick={onNext}><Icon name="next" /></button>
          </div>
          <p className="player-signature"><span>nightFM</span><span>V.01</span></p>
        </div>
      </div>
    </section>
  );
}
