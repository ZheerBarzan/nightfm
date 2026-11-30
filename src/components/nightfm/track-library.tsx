"use client";

import { useEffect, useId, useRef, type MouseEvent } from "react";
import { Icon } from "./icon";
import { formatTime } from "./player-utils";

export type LibraryTrack = {
  id: string;
  title: string;
  artist: string;
  durationSeconds?: number;
  genre?: string;
  src: string;
  sourceUrl?: string;
  licenseUrl?: string;
};

type TrackLibraryProps = {
  tracks: readonly LibraryTrack[];
  playingTrackId?: string | null;
  isPlaying?: boolean;
  onSelect: (track: LibraryTrack) => void;
  onClose: () => void;
};

export function TrackLibrary({ tracks, playingTrackId, isPlaying = false, onSelect, onClose }: TrackLibraryProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement;
    dialog.showModal();
    closeRef.current?.focus({ preventScroll: true });

    return () => {
      dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  function closeFromBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
      onClose();
    }
  }

  return (
    <dialog ref={dialogRef} className="track-library" aria-labelledby={titleId} aria-describedby={descriptionId} onClick={closeFromBackdrop} onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div className="library-inner">
        <header className="library-header">
          <div>
            <p className="library-eyebrow">THE NIGHT SHIFT · {String(tracks.length).padStart(2, "0")} TRACKS</p>
            <h2 id={titleId}>{tracks.length ? "A little music for the night." : "Your library is waiting"}</h2>
            <p id={descriptionId} className="library-description">{tracks.length ? "Choose a track. Watch the windows come alive." : "Add songs to start listening."}</p>
          </div>
          <button ref={closeRef} type="button" className="library-close" aria-label="Close track library" onClick={onClose}><Icon name="close" /></button>
        </header>
        <ol className="library-tracks" aria-label="Built-in tracks">
          {tracks.map((track, index) => {
            const selected = playingTrackId === track.id;
            return (
              <li key={track.id} className={`library-track${selected ? " is-current" : ""}`}>
                <button type="button" className="library-track-button" aria-label={`Play ${track.title}${track.artist ? ` by ${track.artist}` : ""}`} aria-current={selected ? "true" : undefined} onClick={() => onSelect(track)}>
                  <span className="library-track-number" aria-hidden="true">{selected && isPlaying ? <span className="library-playing"><i /><i /><i /></span> : String(index + 1).padStart(2, "0")}</span>
                  <span className="library-track-info"><span className="library-track-title">{track.title}</span>{track.artist ? <span className="library-track-artist">{track.artist}</span> : null}</span>
                  <span className="library-track-genre">{track.genre}</span>
                  <span className="library-track-duration">{typeof track.durationSeconds === "number" ? formatTime(track.durationSeconds) : ""}</span>
                  <Icon name={selected && isPlaying ? "volume" : "play"} className="library-track-action" />
                </button>
                {track.sourceUrl || track.licenseUrl ? <div className="library-track-credit">{track.sourceUrl ? <a href={track.sourceUrl} target="_blank" rel="noreferrer">Artist &amp; source</a> : null}{track.sourceUrl && track.licenseUrl ? <span aria-hidden="true">·</span> : null}{track.licenseUrl ? <a href={track.licenseUrl} target="_blank" rel="noreferrer">License</a> : null}</div> : null}
              </li>
            );
          })}
        </ol>
        <footer className="library-footer"><Icon name="music" /><p>Your own soundtrack. One window at a time.</p></footer>
      </div>
    </dialog>
  );
}
