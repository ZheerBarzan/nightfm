import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { it } from "node:test";

const React = createRequire(import.meta.url)("react");

it("skips hidden time updates and catches up as soon as the tab is visible", async (t) => {
  globalThis.document = Object.assign(new EventTarget(), { hidden: false });
  globalThis.cancelAnimationFrame = () => {};
  t.after(() => {
    delete globalThis.document;
    delete globalThis.cancelAnimationFrame;
  });

  let mount;
  const writes = [];
  t.mock.method(React, "useRef", (current) => ({ current }));
  t.mock.method(React, "useCallback", (callback) => callback);
  t.mock.method(React, "useState", (value) => [value, (next) => writes.push(next)]);
  t.mock.method(React, "useEffect", (effect) => { mount = effect; });
  const { useAudioEngine } = await import("../src/components/nightfm/use-audio-engine.ts");
  const engine = useAudioEngine();
  const audio = Object.assign(new EventTarget(), {
    currentTime: 1, duration: 300, pause() {}, removeAttribute() {}, load() {},
  });
  engine.audioRef.current = audio;
  const cleanup = mount();
  const visibility = (hidden) => {
    document.hidden = hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  };

  audio.dispatchEvent(new Event("timeupdate"));
  visibility(true);
  for (let i = 0; i < 240; i++) {
    audio.currentTime += 0.25;
    audio.dispatchEvent(new Event("timeupdate"));
  }
  assert.deepEqual(writes, [1]);
  visibility(false);
  assert.deepEqual(writes, [1, 61]);

  visibility(true);
  engine.seek(120);
  assert.deepEqual(writes, [1, 61, 120]);
  cleanup();
  visibility(false);
  audio.dispatchEvent(new Event("timeupdate"));
  assert.deepEqual(writes, [1, 61, 120]);
});
