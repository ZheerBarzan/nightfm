import { Icon } from "./icon";

type DropOverlayProps = {
  isDragging: boolean;
  isLoading: boolean;
  onBrowse: () => void;
  onPlayDemo: () => void;
};

export function DropOverlay({ isDragging, isLoading, onBrowse, onPlayDemo }: DropOverlayProps) {
  return (
    <section className={`drop-overlay${isDragging ? " is-dragging" : ""}`} aria-label="Load your music">
      <div className="welcome">
        <div className="welcome-symbol"><Icon name={isDragging ? "upload" : "music"} /></div>
        <h1 className="wordmark">night<span>FM</span></h1>
        <p className="welcome-description">{isDragging ? "Drop your track to begin" : "Drop an audio file to bring the building to life"}</p>
        <div className="welcome-actions" aria-hidden={isDragging} inert={isDragging}>
          <button type="button" className="browse-button" onClick={onBrowse}>Browse files</button>
          <button type="button" className="demo-button" onClick={onPlayDemo} disabled={isLoading}>
            <span>{isLoading ? "Loading demo…" : "Play demo track"}</span><Icon name="arrow" />
          </button>
        </div>
      </div>
      <span className="corner corner-top-left" aria-hidden="true" />
      <span className="corner corner-top-right" aria-hidden="true" />
      <span className="corner corner-bottom-left" aria-hidden="true" />
      <span className="corner corner-bottom-right" aria-hidden="true" />
    </section>
  );
}
