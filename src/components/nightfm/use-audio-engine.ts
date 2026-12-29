"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

type AudioContextWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

type InitialTrack = { src: string; name: string };

export interface AudioEngine {
  audioRef: RefObject<HTMLAudioElement | null>;
  analyserRef: RefObject<AnalyserNode | null>;
  audioUrl: string | null;
  trackName: string;
  isPlaying: boolean;
  progress: number;
  duration: number;
  volume: number;
  error: string | null;
  isLoading: boolean;
  loadAudio: (fileOrUrl: File | string, name: string) => Promise<void>;
  togglePlay: () => Promise<void>;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  clearError: () => void;
}

function playbackMessage(error: unknown): string | null {
  if (error instanceof DOMException) {
    if (error.name === "AbortError") return null;
    if (error.name === "NotAllowedError") {
      return "Press play to start your track.";
    }
    if (error.name === "NotSupportedError") {
      return "This track could not be played. Try another MP3 or WAV file.";
    }
  }

  return error instanceof Error
    ? error.message
    : "Something interrupted playback. Please try again.";
}

export function useAudioEngine(initialTrack?: InitialTrack): AudioEngine {
  const audioRef = useRef<HTMLAudioElement>(null);
  const initialTrackRef = useRef(initialTrack);
  const analyserRef = useRef<AnalyserNode>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const urlRef = useRef<string | null>(initialTrack?.src ?? null);
  const volumeRef = useRef(1);
  const requestRef = useRef(0);
  const mountedRef = useRef(false);

  const [audioUrl, setAudioUrl] = useState<string | null>(initialTrack?.src ?? null);
  const [trackName, setTrackName] = useState(initialTrack?.name ?? "");
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const initializeAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) throw new Error("The audio player is not ready yet.");

    if (!contextRef.current) {
      const AudioContextConstructor =
        window.AudioContext || (window as AudioContextWindow).webkitAudioContext;
      if (!AudioContextConstructor) {
        throw new Error("Your browser does not support audio visualization.");
      }

      const context = new AudioContextConstructor();
      const analyser = context.createAnalyser();
      const gain = context.createGain();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.5;
      gain.gain.value = volumeRef.current;

      // The element stays mounted across tracks: create its source only once.
      const source = context.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(gain);
      gain.connect(context.destination);
      contextRef.current = context;
      analyserRef.current = analyser;
      sourceRef.current = source;
      gainRef.current = gain;
    }

    return contextRef.current;
  }, []);

  const startPlayback = useCallback(
    async (request: number) => {
      const audio = audioRef.current;
      if (!audio) return;

      try {
        const context = initializeAudio();
        // Both calls happen before yielding, preserving the user's activation.
        const resume =
          context.state === "suspended" ? context.resume() : Promise.resolve();
        void resume.catch(() => undefined);
        const play = audio.play();
        await Promise.all([resume, play]);
      } catch (cause) {
        if (!mountedRef.current || request !== requestRef.current) return;
        const message = playbackMessage(cause);
        if (message) setError(message);
        setIsPlaying(!audio.paused);
        setIsLoading(false);
      }
    },
    [initializeAudio],
  );

  const loadAudio = useCallback(
    async (fileOrUrl: File | string, name: string) => {
      const audio = audioRef.current;
      if (!audio) return;
      if (typeof fileOrUrl !== "string" && fileOrUrl.size === 0) {
        setError("This file is empty. Please choose another audio file.");
        return;
      }

      const request = ++requestRef.current;
      const previousUrl = urlRef.current;
      const nextUrl =
        typeof fileOrUrl === "string"
          ? fileOrUrl
          : URL.createObjectURL(fileOrUrl);

      audio.pause();
      setError(null);
      setProgress(0);
      setDuration(0);
      setIsPlaying(false);
      setIsLoading(true);
      setTrackName(name);
      setAudioUrl(nextUrl);
      urlRef.current = nextUrl;
      audio.src = nextUrl;
      audio.load();

      if (previousUrl?.startsWith("blob:") && previousUrl !== nextUrl) {
        URL.revokeObjectURL(previousUrl);
      }

      await startPlayback(request);
    },
    [startPlayback],
  );

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !urlRef.current) return;
    const request = ++requestRef.current;

    if (audio.error) {
      // A failed resource stays in its error state until explicitly reloaded.
      audio.load();
      setProgress(0);
      setDuration(0);
      setIsPlaying(false);
    } else if (!audio.paused) {
      audio.pause();
      return;
    }

    setError(null);
    setIsLoading(true);
    await startPlayback(request);
  }, [startPlayback]);

  const seek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(time) || !Number.isFinite(audio.duration)) {
      return;
    }
    const next = Math.min(Math.max(0, time), Math.max(0, audio.duration));
    audio.currentTime = next;
    setProgress(next);
  }, []);

  const setVolume = useCallback((nextVolume: number) => {
    if (!Number.isFinite(nextVolume)) return;
    const next = Math.min(1, Math.max(0, nextVolume));
    volumeRef.current = next;
    setVolumeState(next);
    const gain = gainRef.current;
    const context = contextRef.current;
    if (gain && context && context.state !== "closed") {
      gain.gain.setTargetAtTime(next, context.currentTime, 0.015);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    mountedRef.current = true;
    let frame = 0;
    let lastProgressUpdate = 0;

    const updateProgress = () => {
      setProgress(Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
    };
    // Media events can continue while a hidden tab's animation frames stop.
    const updateVisibleProgress = () => {
      if (!document.hidden) updateProgress();
    };
    const tick = (time: number) => {
      if (time - lastProgressUpdate >= 100) {
        updateVisibleProgress();
        lastProgressUpdate = time;
      }
      frame = requestAnimationFrame(tick);
    };
    // "play" means the user can pause, but media time may still be frozen.
    const handlePlay = () => {
      if (audio.paused) return;
      setIsPlaying(true);
      setIsLoading(true);
      cancelAnimationFrame(frame);
    };
    const handlePlaying = () => {
      // A queued event can arrive after a pause or source change.
      if (audio.paused || audio.error || audio.readyState < audio.HAVE_FUTURE_DATA) return;
      setIsPlaying(true);
      setIsLoading(false);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tick);
    };
    const handlePause = () => {
      setIsPlaying(false);
      setIsLoading(false);
      cancelAnimationFrame(frame);
      updateProgress();
    };
    const handleMetadata = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    const handleWaiting = () => {
      cancelAnimationFrame(frame);
      setIsLoading(!audio.paused);
      updateProgress();
    };
    const handleError = () => {
      const mediaError = audio.error;
      if (!mediaError || mediaError.code === MediaError.MEDIA_ERR_ABORTED) return;
      audio.pause();
      setError(
        mediaError.code === MediaError.MEDIA_ERR_NETWORK
          ? "The track could not be loaded. Please try again."
          : "This track could not be decoded. Try another MP3 or WAV file.",
      );
      handlePause();
    };

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("playing", handlePlaying);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handlePause);
    audio.addEventListener("loadedmetadata", handleMetadata);
    audio.addEventListener("durationchange", handleMetadata);
    audio.addEventListener("timeupdate", updateVisibleProgress);
    document.addEventListener("visibilitychange", updateVisibleProgress);
    audio.addEventListener("waiting", handleWaiting);
    audio.addEventListener("error", handleError);

    // Prepare the default track's metadata without creating an AudioContext or
    // playing sound. This also restores the source after Strict Mode cleanup.
    const initial = initialTrackRef.current;
    if (initial) {
      urlRef.current = initial.src;
      audio.src = initial.src;
      audio.load();
    }

    return () => {
      mountedRef.current = false;
      requestRef.current += 1;
      cancelAnimationFrame(frame);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("playing", handlePlaying);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handlePause);
      audio.removeEventListener("loadedmetadata", handleMetadata);
      audio.removeEventListener("durationchange", handleMetadata);
      audio.removeEventListener("timeupdate", updateVisibleProgress);
      document.removeEventListener("visibilitychange", updateVisibleProgress);
      audio.removeEventListener("waiting", handleWaiting);
      audio.removeEventListener("error", handleError);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      if (urlRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(urlRef.current);
      }
      urlRef.current = null;
      sourceRef.current?.disconnect();
      analyserRef.current?.disconnect();
      gainRef.current?.disconnect();
      const context = contextRef.current;
      if (context && context.state !== "closed") {
        void context.close().catch(() => undefined);
      }
      sourceRef.current = null;
      analyserRef.current = null;
      gainRef.current = null;
      contextRef.current = null;
    };
  }, []);

  return {
    audioRef,
    analyserRef,
    audioUrl,
    trackName,
    isPlaying,
    progress,
    duration,
    volume,
    error,
    isLoading,
    loadAudio,
    togglePlay,
    seek,
    setVolume,
    clearError,
  };
}
