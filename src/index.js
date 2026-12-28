import { findAudioRom } from "./rom.js";
import { loadEngine, SAMPLE_RATE } from "./engine.js";

export { encodeWav } from "./wav.js";

export const VOICES = {
  lazy: 2,
  jock: 2,
  tomNook: 2,
  cranky: 3,
  normal: 4,
  peppy: 4,
  snooty: 4,
  maleKeyboard: 5,
  femaleKeyboard: 6,
  timmyAndTommy: 7,
  joan: 8,
  farley: 9,
};

export async function createAnimalese(file) {
  const speak = await loadEngine(await findAudioRom(file));

  const render = (text, { type = VOICES.normal, mood = 0, speed = 1 } = {}) => ({
    samples: speak(text, type, mood, speed),
    channels: 2,
    sampleRate: SAMPLE_RATE,
  });

  const play = (context, text, options) => {
    const { samples, channels, sampleRate } = render(text, options);
    if (!samples.length) return null;
    const buffer = context.createBuffer(channels, samples.length / channels, sampleRate);
    for (let channel = 0; channel < channels; channel++) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < data.length; i++) data[i] = samples[i * channels + channel] / 32768;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start();
    return source;
  };

  return { render, play };
}
