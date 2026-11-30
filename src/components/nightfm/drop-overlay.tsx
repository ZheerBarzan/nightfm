import { Icon } from "./icon";

type DropOverlayProps = {
  isDragging: boolean;
  isLoading: boolean;
  onBrowse: () => void;
  onPlayDemo: () => void;
  onOpenLibrary: () => void;
  trackCount: number;
};

export function DropOverlay({ isDragging, isLoading, onBrowse, onPlayDemo, onOpenLibrary, trackCount }: DropOverlayProps) {
  return (
    <section className={`drop-overlay${isDragging ? " is-dragging" : ""}`} aria-label="Load your music">
      <div className="welcome">
        <div className="welcome-symbol"><Icon name={isDragging ? "upload" : "music"} /></div>
        <h1 className="wordmark">night<span>FM</span></h1>
        <p className="welcome-description">{isDragging ? "Drop your track to begin" : "Choose a song or drop an audio file to bring the building to life"}</p>
        <div className="welcome-actions" aria-hidden={isDragging} inert={isDragging}>
          <button type="button" className="browse-button" onClick={onOpenLibrary} aria-haspopup="dialog">Choose a song{trackCount > 0 ? <span className="song-count">{trackCount}</span> : null}</button>
          <button type="button" className="demo-button" onClick={onBrowse}><span>Browse files</span><Icon name="upload" /></button>
        </div>
        <div className="welcome-demo" aria-hidden={isDragging} inert={isDragging}><button type="button" className="demo-button" onClick={onPlayDemo} disabled={isLoading}>{isLoading ? "Loading demo…" : "Or try the demo"}<Icon name="arrow" /></button></div>
      </div>
      <span className="corner corner-top-left" aria-hidden="true" />
      <span className="corner corner-top-right" aria-hidden="true" />
      <span className="corner corner-bottom-left" aria-hidden="true" />
      <span className="corner corner-bottom-right" aria-hidden="true" />
    </section>
  );
}
