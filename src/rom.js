import { ROM_SIZE } from "./tables.js";

const ROM_NAME = "audiorom.img";

export async function findAudioRom(buffer) {
  if (buffer.byteLength === ROM_SIZE) return new Uint8Array(buffer);
  const { readDiscFile } = await import("./disc.js");
  const rom = await readDiscFile(buffer, ROM_NAME);
  if (rom.length !== ROM_SIZE) throw new Error("This disc's audiorom.img is from an unsupported region.");
  return rom;
}
