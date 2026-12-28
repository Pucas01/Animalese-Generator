import { CHAR_CODES } from "./tables.js";

const NONE = 0xff;
const SILENT = 0x85;
const SPACE = 0x81;
const FRAMES_PER_CHAR = 2;

function charCode(char) {
  const point = char.codePointAt(0);
  return point < 128 ? CHAR_CODES[point] : SILENT;
}

export function scriptFrames(text) {
  const codes = Array.from(text.replace(/\s*\n\s*/g, "\n"), (char) => (char === "\n" ? null : charCode(char)));
  const calls = new Map();
  let held = null;
  let frame = 0;
  for (let i = 0; i < codes.length; i++) {
    if (codes[i] === null) continue;
    const next = codes[i + 1] ?? NONE;
    if (held === null) {
      if (codes[i] !== SPACE) held = codes[i];
    } else {
      calls.set(frame, [held, codes[i], next]);
      held = null;
    }
    frame += FRAMES_PER_CHAR;
  }
  if (held !== null) calls.set(frame, [held, NONE, NONE]);
  return { calls, frames: frame + FRAMES_PER_CHAR };
}
