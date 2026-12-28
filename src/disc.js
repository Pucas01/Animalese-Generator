import createSiphon from "./siphon/siphon.js";

const IMAGE_PATH = "/disc-image";

export async function readDiscFile(buffer, name) {
  const siphon = await createSiphon({ print: () => {}, printErr: () => {} });
  siphon.FS.writeFile(IMAGE_PATH, new Uint8Array(buffer), { canOwn: true });
  const opened = siphon.ccall("disc_read_file", "number", ["string", "string"], [IMAGE_PATH, name]);
  if (!opened) throw new Error("Not a GameCube disc image or audiorom.img.");
  const size = siphon._disc_file_size();
  if (!size) throw new Error(`This disc image has no ${name}.`);
  const start = siphon._disc_file_data();
  const data = siphon.HEAPU8.slice(start, start + size);
  siphon._disc_file_free();
  return data;
}
