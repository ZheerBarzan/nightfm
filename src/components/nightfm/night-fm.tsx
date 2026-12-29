"use client";

import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { BuildingCanvas } from "./building-canvas";
import { DropOverlay } from "./drop-overlay";
import { Icon } from "./icon";
import { PlayerBar } from "./player-bar";
import { isAudioFile } from "./player-utils";
import { useAudioEngine } from "./use-audio-engine";
import { TrackLibrary, type LibraryTrack } from "./track-library";

function trackLabel(track: LibraryTrack) {
  return track.artist ? `${track.title} — ${track.artist}` : track.title;
}

export function NightFM({ tracks }: { tracks: readonly LibraryTrack[] }) {
  const defaultTrack = tracks[0];
  const fileRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const libraryButtonRef = useRef<HTMLButtonElement>(null);
  const focusPlayerRef = useRef(false);
  const [isDragging, setDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [seekGeneration, setSeekGeneration] = useState(0);
  const [isLibraryOpen, setLibraryOpen] = useState(false);
  const {
    audioRef, analyserRef, audioUrl, trackName, isPlaying, progress, duration,
    volume, error: playbackError, isLoading, loadAudio, togglePlay, seek,
    setVolume, clearError,
  } = useAudioEngine(defaultTrack ? { src: defaultTrack.src, name: trackLabel(defaultTrack) } : undefined);
  const error = fileError || playbackError;
  // Memoizing just the number lets React Compiler repeat the scan on progress updates.
  const { trackIndex, activeTrack } = useMemo(() => {
    const trackIndex = tracks.findIndex((track) => track.src === audioUrl);
    return { trackIndex, activeTrack: tracks[trackIndex] };
  }, [tracks, audioUrl]);

  useEffect(() => {
    if (!isLibraryOpen && focusPlayerRef.current) {
      libraryButtonRef.current?.focus({ preventScroll: true });
      focusPlayerRef.current = false;
    }
  }, [audioUrl, isLibraryOpen]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || trackIndex < 0) return;
    const nextTrack = tracks[trackIndex + 1];
    if (!nextTrack) return;
    const playNext = () => {
      setFileError(null);
      void loadAudio(nextTrack.src, trackLabel(nextTrack));
    };
    audio.addEventListener("ended", playNext);
    return () => audio.removeEventListener("ended", playNext);
  }, [audioRef, trackIndex, tracks, loadAudio]);

  function playTrack(track: LibraryTrack) {
    focusPlayerRef.current = isLibraryOpen;
    setFileError(null);
    setLibraryOpen(false);
    void loadAudio(track.src, trackLabel(track));
  }

  function browse() { fileRef.current?.click(); }

  function loadFile(file: File | undefined) {
    if (!file) return;
    if (!isAudioFile(file)) {
      setFileError("Please choose a valid audio file, such as MP3 or WAV.");
      return;
    }
    setFileError(null);
    void loadAudio(file, file.name);
  }

  function hasFiles(event: DragEvent) {
    return Array.from(event.dataTransfer.types).includes("Files");
  }

  return (
    <main className="nightfm" onDragEnter={(event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth.current += 1;
      setDragging(true);
    }} onDragOver={(event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    }} onDragLeave={(event) => {
      event.preventDefault();
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) setDragging(false);
    }} onDrop={(event) => {
      event.preventDefault();
      dragDepth.current = 0;
      setDragging(false);
      loadFile(event.dataTransfer.files[0]);
    }}>
      <BuildingCanvas analyserRef={analyserRef} isPlaying={isPlaying && !isLoading} resetKey={`${audioUrl ?? ""}:${seekGeneration}`} />
      <input ref={fileRef} type="file" accept="audio/*,.mp3,.wav" hidden aria-label="Choose an audio file" onChange={(event) => {
        loadFile(event.target.files?.[0]);
        event.target.value = "";
      }} />
      {!audioUrl || isDragging ? <DropOverlay isDragging={isDragging} isLoading={isLoading} onBrowse={browse} onPlayDemo={() => {
        setFileError(null);
        void loadAudio("/nightfm/demo.mp3", "After Hours — nightFM");
      }} onOpenLibrary={() => setLibraryOpen(true)} trackCount={tracks.length} /> : null}
      {audioUrl && !isDragging ? <PlayerBar trackName={trackName} isPlaying={isPlaying} isLoading={isLoading} progress={progress} duration={duration} volume={volume} forceVisible={!isPlaying || isLoading || Boolean(error) || isLibraryOpen} onTogglePlay={() => void togglePlay()} onSeek={(time) => { seek(time); setSeekGeneration((value) => value + 1); }} onVolume={setVolume} onLoadNew={browse} onOpenLibrary={() => setLibraryOpen(true)} libraryButtonRef={libraryButtonRef} onPrevious={trackIndex > 0 ? () => playTrack(tracks[trackIndex - 1]) : undefined} onNext={trackIndex >= 0 && trackIndex < tracks.length - 1 ? () => playTrack(tracks[trackIndex + 1]) : undefined} /> : null}
      {isLibraryOpen ? <TrackLibrary tracks={tracks} playingTrackId={activeTrack?.id} isPlaying={isPlaying} onSelect={playTrack} onClose={() => setLibraryOpen(false)} /> : null}
      {error ? <div className="error-toast" role="alert"><p>{error}</p><button type="button" aria-label="Dismiss error" onClick={() => { setFileError(null); clearError(); }}><Icon name="close" /></button></div> : null}
      <audio ref={audioRef} preload="metadata" />
    </main>
  );
}
