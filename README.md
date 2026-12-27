# nightFM

A single-screen music visualizer: apartment windows light up to the bass, vocals, and percussion in your music.

## Run locally

```sh
pnpm install
pnpm dev
```

Open [localhost:3000](http://localhost:3000). **Loser — Tame Impala** is selected by default. Press play to begin. Choose **Songs** for the library, browse for an audio file, or drop one anywhere on the screen. If the library is empty, the welcome screen offers a demo track.

Files you browse or drop play locally in your browser and are never uploaded. The player rejects playlists such as M3U and PLS because they can reference remote tracks.

Move over the bottom of the building to reveal playback controls. Controls also appear on keyboard focus, on touch devices, and while paused. Use the seek and volume sliders with the mouse or keyboard; press Space or Enter on the play/pause button.

## Add your songs

Put your audio files directly in `public/nightfm/tracks/`. The song picker discovers them automatically; no playlist file or code changes are needed. Ten tracks works, and there is no fixed limit.

```text
public/nightfm/tracks/
  01 - Artist - Song Title.mp3
  02 - Another Artist - Another Song.mp3
```

MP3 and WAV are the safest choices. M4A, AAC, OGG, Opus, FLAC, and WebM files are also listed; playback depends on the browser's codec support. Titles and artists come from filenames: `Artist - Song Title.mp3` displays **Song Title** by **Artist**. A leading number is optional and controls playback order; a filename without an artist displays just its title. Embedded audio tags are not read. Folders, hidden files, and non-audio files are ignored.

Refresh the page after adding songs locally. For a deployed app, rebuild and redeploy with the audio files included. The first song in filename order is selected on page load, paused until you press play. Library songs use the same reactive windows, seek and volume controls as local files. Previous/next buttons switch songs, and playback advances to the next song until the end of the library.

The current library contains six user-supplied tracks: **Loser**, **Do I Wanna Know**, **Dracula**, **Have a Cigar**, **Knee Socks**, and **Losing My Religion**. Files in this folder are public when deployed, so include songs you have permission to share.

## Checks

```sh
pnpm test
pnpm lint
pnpm exec next typegen
pnpm exec tsc --noEmit
pnpm build
```

The focused tests use Node's built-in test runner and require Node 24 or later. They cover grid geometry, beat detection, frame-rate-independent decay, reduced-motion limits, stable room selection, time formatting, audio-file validation, library discovery, and browser security headers. Run `next typegen` before the first standalone type check to generate the route types used by the layout.

## Assets

- `public/nightfm/windows.webp`: original AI-generated room atlas, made with the built-in imagegen tool. Its first seven rows contain 56 lit rooms; its last row contains dark windows. The prompt is preserved in `scripts/window-atlas.prompt.txt`. If the atlas cannot load, the app draws seeded procedural rooms instead.
- `public/nightfm/demo.mp3`: **After Hours — nightFM**, an original, sample-free, 60-second instrumental at 96 BPM. Regenerate it with `python3 scripts/generate-demo.py` (Python 3 and ffmpeg required).
- `src/app/icon.svg`: original window favicon.

The reference app's images and audio are not used. Audio playback uses one persistent media element and a lazily initialized Web Audio graph. The visualizer uses a 2D canvas with a retina backing buffer, suspends work in hidden tabs, and reduces window bursts for `prefers-reduced-motion`.

Built with Next.js 16, React 19, TypeScript, and Tailwind CSS 4. No server, account, or API key is required.
