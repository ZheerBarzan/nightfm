"use client";

import { useRef, useState, type DragEvent } from "react";
import { BuildingCanvas } from "./building-canvas";
import { DropOverlay } from "./drop-overlay";
import { Icon } from "./icon";
import { PlayerBar } from "./player-bar";
import { isAudioFile } from "./player-utils";
import { useAudioEngine } from "./use-audio-engine";

export function NightFM() {
  const fileRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [isDragging, setDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [seekGeneration, setSeekGeneration] = useState(0);
  const {
    audioRef, analyserRef, audioUrl, trackName, isPlaying, progress, duration,
    volume, error: playbackError, isLoading, loadAudio, togglePlay, seek,
    setVolume, clearError,
  } = useAudioEngine();
  const error = fileError || playbackError;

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
      <BuildingCanvas analyserRef={analyserRef} isPlaying={isPlaying} resetKey={`${audioUrl ?? ""}:${seekGeneration}`} />
      <input ref={fileRef} type="file" accept="audio/*,.mp3,.wav" hidden aria-label="Choose an audio file" onChange={(event) => {
        loadFile(event.target.files?.[0]);
        event.target.value = "";
      }} />
      {!audioUrl || isDragging ? <DropOverlay isDragging={isDragging} isLoading={isLoading} onBrowse={browse} onPlayDemo={() => {
        setFileError(null);
        void loadAudio("/nightfm/demo.mp3", "After Hours — nightFM");
      }} /> : null}
      {audioUrl && !isDragging ? <PlayerBar trackName={trackName} isPlaying={isPlaying} isLoading={isLoading} progress={progress} duration={duration} volume={volume} forceVisible={!isPlaying || isLoading || Boolean(error)} onTogglePlay={() => void togglePlay()} onSeek={(time) => { seek(time); setSeekGeneration((value) => value + 1); }} onVolume={setVolume} onLoadNew={browse} /> : null}
      {error ? <div className="error-toast" role="alert"><p>{error}</p><button type="button" aria-label="Dismiss error" onClick={() => { setFileError(null); clearError(); }}><Icon name="close" /></button></div> : null}
      <audio ref={audioRef} preload="metadata" />
    </main>
  );
}
