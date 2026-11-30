#!/usr/bin/env python3
"""Render After Hours — nightFM, an original, sample-free instrumental.

All composition and sound synthesis are original to this project. No recordings,
samples, or external music are used. Requires Python 3 and ffmpeg; no Python
packages. Regenerate with: python3 scripts/generate-demo.py
"""

from array import array
import math
from pathlib import Path
import random
import shutil
import subprocess
import tempfile
import wave


SR = 32000
DURATION = 60
BPM = 96
BEAT = 60 / BPM
TAU = math.tau
N = SR * DURATION
RNG = random.Random(271191)
LEFT = array("f", [0.0]) * N
RIGHT = array("f", [0.0]) * N


def frequency(note):
    return 440 * 2 ** ((note - 69) / 12)


def place(start, samples, gain=1.0, pan=0.0):
    offset = round(start * SR)
    left_gain = gain * math.sqrt((1 - pan) / 2)
    right_gain = gain * math.sqrt((1 + pan) / 2)
    for j, value in enumerate(samples):
        i = offset + j
        if 0 <= i < N:
            LEFT[i] += value * left_gain
            RIGHT[i] += value * right_gain


def kick():
    phase = 0.0
    result = array("f")
    for i in range(round(SR * 0.48)):
        t = i / SR
        phase += TAU * (46 + 112 * math.exp(-t * 43)) / SR
        body = math.sin(phase) * math.exp(-t * 10)
        click = RNG.uniform(-1, 1) * math.exp(-t * 350) * 0.23
        result.append((body + click) * min(1, t * 1200))
    return result


def snare():
    result = array("f")
    filtered = 0.0
    for i in range(round(SR * 0.27)):
        t = i / SR
        white = RNG.uniform(-1, 1)
        filtered = filtered * 0.43 + white * 0.57
        snap = (white - filtered * 0.42) * math.exp(-t * 24)
        body = math.sin(TAU * 176 * t) * math.exp(-t * 32) * 0.45
        result.append((snap + body) * min(1, t * 1700))
    return result


def hat(open_hat=False):
    duration = 0.16 if open_hat else 0.058
    previous = 0.0
    result = array("f")
    for i in range(round(SR * duration)):
        t = i / SR
        white = RNG.uniform(-1, 1)
        noise = (white - previous) * 0.5
        previous = white
        envelope = math.exp(-t * (25 if open_hat else 82))
        result.append(noise * envelope * min(1, t * 3000))
    return result


def tone(note, duration, kind="pad"):
    hz = frequency(note)
    result = array("f")
    for i in range(round((duration + (0.7 if kind == "pad" else 0.22)) * SR)):
        t = i / SR
        if kind == "pad":
            envelope = min(1, t / 0.22) * min(1, max(0, (duration + 0.7 - t) / 0.7))
            envelope *= 0.88 + 0.12 * math.sin(TAU * 0.37 * t)
            value = (
                math.sin(TAU * hz * t)
                + 0.30 * math.sin(TAU * hz * 1.003 * t)
                + 0.19 * math.sin(TAU * hz * 2 * t)
                + 0.055 * math.sin(TAU * hz * 3 * t)
            )
            # Small offbeat swell keeps the sustained chords breathing.
            envelope *= 0.77 + 0.23 * min(1, (t % BEAT) / 0.17)
        elif kind == "bass":
            envelope = min(1, t / 0.012) * min(1, max(0, (duration + 0.1 - t) / 0.13))
            envelope *= math.exp(-t * 0.65)
            value = math.sin(TAU * hz * t) + 0.21 * math.sin(TAU * hz * 2 * t)
        else:
            envelope = min(1, t / 0.006) * math.exp(-t * 4.8)
            envelope *= min(1, max(0, (duration + 0.22 - t) / 0.15))
            value = (
                math.sin(TAU * hz * t)
                + 0.22 * math.sin(TAU * hz * 2.001 * t) * math.exp(-t * 4)
                + 0.08 * math.sin(TAU * hz * 3.99 * t) * math.exp(-t * 8)
            )
        result.append(value * envelope)
    return result


def main():
    # Four extended jazz voicings: Cm9, Abmaj7, Ebmaj9, Bbsus2.
    chords = [(48, 55, 58, 62, 67), (44, 55, 60, 63, 67),
              (51, 58, 62, 65, 67), (46, 53, 60, 65, 70)]
    roots = [36, 32, 39, 34]
    melody = [(0.75, 79), (1.5, 74), (2.75, 75), (3.5, 70)]
    kick_sound, snare_sound = kick(), snare()
    closed_hat, open_hat = hat(), hat(True)

    for bar in range(24):
        start = bar * 4 * BEAT
        chord_index = (bar // 2) % 4
        chord = chords[chord_index]
        # Long chords every two bars, spread across a spacious stereo field.
        if bar % 2 == 0:
            for j, note in enumerate(chord):
                place(start, tone(note, 7.7 * BEAT), 0.052, -0.7 + j * 0.35)

        # Intro begins sparse; middle bars build the complete rhythm section.
        if bar >= 2:
            for beat in [0, 1.75, 2.5] if bar % 2 == 0 else [0, 2, 3.25]:
                place(start + beat * BEAT, kick_sound, 0.66)
            for beat in [1, 3]:
                place(start + beat * BEAT, snare_sound, 0.24, -0.07)
            for eighth in range(8):
                if bar < 4 and eighth % 2:
                    continue
                swing = 0.025 if eighth % 2 else 0
                sound = open_hat if eighth == 7 and bar % 2 else closed_hat
                place(start + eighth * BEAT / 2 + swing, sound,
                      0.065 if eighth % 2 else 0.085, 0.32 if eighth % 2 else -0.25)
            root = roots[chord_index]
            for beat, length, note in [(0, 0.85, root), (1.5, 0.55, root),
                                      (2.5, 0.75, root + 7), (3.5, 0.35, root)]:
                place(start + beat * BEAT, tone(note, length * BEAT, "bass"), 0.17)

        # Bell-like electric keys: a restrained phrase with answering variations.
        if 4 <= bar < 22 and bar % 2 == 0:
            shift = [0, -4, -2, -5][chord_index]
            for index, (beat, note) in enumerate(melody):
                start_note = start + beat * BEAT
                samples = tone(note + shift, 0.8 * BEAT, "keys")
                pan = -0.2 if index % 2 else 0.25
                place(start_note, samples, 0.095, pan)
                place(start_note + 0.75 * BEAT, samples, 0.028, -pan)
                place(start_note + 1.5 * BEAT, samples, 0.012, pan)
        if bar in [7, 15, 19]:
            for j, note in enumerate([72, 74, 75, 79]):
                place(start + (2 + j / 2) * BEAT,
                      tone(note, BEAT / 2, "keys"), 0.052, -0.4 + j * 0.25)

    # A subtle room tail shared by the mix; reverse iteration prevents feedback.
    for delay, wet in [(0.137, 0.055), (0.219, 0.044), (0.367, 0.03)]:
        count = round(delay * SR)
        for i in range(N - 1, count - 1, -1):
            LEFT[i] += RIGHT[i - count] * wet
            RIGHT[i] += LEFT[i - count] * wet

    peak = max(max(abs(x) for x in LEFT), max(abs(x) for x in RIGHT))
    normalization = 0.88 / max(peak, 0.001)
    pcm = array("h")
    for i in range(N):
        t = i / SR
        fade = min(1, t / 1.2) * min(1, (DURATION - t) / 3.5)
        for channel in (LEFT, RIGHT):
            value = math.tanh(channel[i] * normalization * 1.18) * 0.94 * fade
            pcm.append(round(max(-1, min(1, value)) * 32767))

    project = Path(__file__).resolve().parents[1]
    output = project / "public" / "nightfm" / "demo.mp3"
    output.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg = shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"
    with tempfile.TemporaryDirectory(prefix="nightfm-audio-") as temp:
        wav_path = Path(temp) / "after-hours.wav"
        with wave.open(str(wav_path), "wb") as wav:
            wav.setnchannels(2)
            wav.setsampwidth(2)
            wav.setframerate(SR)
            wav.writeframes(pcm.tobytes())
        subprocess.run([
            ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav_path),
            "-af", "loudnorm=I=-16:TP=-1.5:LRA=8", "-ar", "44100",
            "-codec:a", "libmp3lame", "-b:a", "192k",
            "-metadata", "title=After Hours", "-metadata", "artist=nightFM",
            "-metadata", "comment=Original sample-free composition for nightFM.",
            str(output),
        ], check=True)
    print(f"Rendered {output} ({output.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
