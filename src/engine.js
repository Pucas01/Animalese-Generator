import createModule from "./engine/engine.js";
import { scriptFrames } from "./script.js";

export const SAMPLE_RATE = 32000;

const CHANNELS = 2;
const DMA_FRAMES = 560;
const GAME_FRAMES_PER_SECOND = 60;
const VOICE_LOAD_FRAMES = 30;
const SETTLE_FRAMES = 30;
const TAIL_FRAMES = 60;
const END_OF_MESSAGE = [0x84, 0xff, 0xff];

export async function loadEngine(rom) {
  const module = await createModule();
  const pointer = module._malloc(rom.length);
  module.HEAPU8.set(rom, pointer);
  module._al_init(pointer, rom.length);

  let clock = 0;
  let blocks = null;
  let speed = 1;

  function frame() {
    module._al_game_frame();
    clock += SAMPLE_RATE / speed;
    while (clock > 0) {
      const at = module._al_audio_frame() >> 1;
      blocks?.push(module.HEAP16.slice(at, at + DMA_FRAMES * CHANNELS));
      clock -= DMA_FRAMES * GAME_FRAMES_PER_SECOND;
    }
  }

  const wait = (frames) => {
    for (let i = 0; i < frames; i++) frame();
  };

  return function speak(text, type, mood, rate) {
    if (!(rate > 0)) throw new RangeError("speed must be above 0");
    module._al_set_voice(type, mood);
    wait(VOICE_LOAD_FRAMES);
    module._al_say(...END_OF_MESSAGE);
    wait(SETTLE_FRAMES);

    const { calls, frames } = scriptFrames(text);
    blocks = [];
    speed = rate;
    for (let i = 0; i < frames; i++) {
      const call = calls.get(i);
      if (call) module._al_say(...call);
      frame();
    }
    module._al_say(...END_OF_MESSAGE);
    wait(TAIL_FRAMES);
    const output = join(blocks);
    blocks = null;
    speed = 1;
    return output;
  };
}

function join(blocks) {
  const samples = new Int16Array(blocks.length * DMA_FRAMES * CHANNELS);
  blocks.forEach((block, i) => samples.set(block, i * DMA_FRAMES * CHANNELS));
  let end = samples.length;
  while (end > 0 && samples[end - 1] === 0) end--;
  return samples.slice(0, Math.ceil(end / CHANNELS) * CHANNELS);
}
