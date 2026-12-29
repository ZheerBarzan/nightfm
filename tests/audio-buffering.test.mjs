import assert from "node:assert/strict";
import { it } from "node:test";
import { createRequire } from "node:module";

const React = createRequire(import.meta.url)("react");

it("polls progress only while media is advancing and never duplicates the loop", async (t) => {
  globalThis.document = Object.assign(new EventTarget(), { hidden: false });
  const frames = new Map();
  let id = 0;
  globalThis.requestAnimationFrame = (tick) => {
    frames.set(++id, tick);
    return id;
  };
  globalThis.cancelAnimationFrame = (key) => frames.delete(key);
  t.after(() => {
    delete globalThis.document;
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });

  // Mount the hook against a synthetic audio element without a browser.
  const audio = Object.assign(new EventTarget(), {
    paused: false, currentTime: 0, duration: 60, readyState: 0, HAVE_FUTURE_DATA: 3,
    pause() {}, removeAttribute() {}, load() {},
  });
  let mount;
  t.mock.method(React, "useRef", (current) => ({ current }));
  t.mock.method(React, "useCallback", (callback) => callback);
  t.mock.method(React, "useState", (value) => [value, () => {}]);
  t.mock.method(React, "useEffect", (effect) => { mount = effect; });
  const engine = await import("../src/components/nightfm/use-audio-engine.ts");
  const player = engine.useAudioEngine();
  player.audioRef.current = audio;
  const cleanup = mount();
  const send = (event) => audio.dispatchEvent(new Event(event));

  send("play");
  assert.equal(frames.size, 0);
  send("waiting");
  assert.equal(frames.size, 0);
  audio.readyState = 4;
  send("playing");
  send("playing");
  assert.equal(frames.size, 1);
  const [[key, tick]] = frames;
  frames.delete(key);
  tick(120);
  assert.equal(frames.size, 1);
  send("stalled"); // Playback can continue from the existing buffer.
  assert.equal(frames.size, 1);
  audio.readyState = 2;
  send("waiting");
  player.seek(25);
  send("timeupdate");
  assert.equal(audio.currentTime, 25);
  assert.equal(frames.size, 0);
  audio.readyState = 4;
  send("playing");
  assert.equal(frames.size, 1);

  audio.paused = true;
  send("pause");
  send("playing"); // A queued notification must not restart a paused player.
  assert.equal(frames.size, 0);
  audio.paused = false;
  audio.readyState = 0;
  send("play");
  send("playing"); // A track switch invalidated the previous source.
  assert.equal(frames.size, 0);
  audio.readyState = 4;
  send("playing");
  assert.equal(frames.size, 1);
  send("waiting");
  audio.error = { code: 2 };
  send("playing"); // Ignore a late event while the resource has failed.
  assert.equal(frames.size, 0);
  audio.error = null;
  send("play");
  send("playing");
  assert.equal(frames.size, 1);
  cleanup();
  send("playing");
  assert.equal(frames.size, 0);
});
