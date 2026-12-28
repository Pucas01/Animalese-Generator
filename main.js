import { createAnimalese, encodeWav } from "./src/index.js";

const $ = (id) => document.getElementById(id);
let animalese = null;
let context = null;
let playing = null;

const settings = () => ({
  type: Number($("type").value),
  mood: Number($("mood").value),
  speed: Number($("speed").value),
});

function report(error) {
  $("status").textContent = error.message;
}

$("rom").addEventListener("change", async () => {
  const file = $("rom").files[0];
  if (!file) return;
  animalese = null;
  $("play").disabled = $("save").disabled = true;
  $("status").textContent = `Reading ${file.name}...`;
  try {
    const loaded = await createAnimalese(await file.arrayBuffer());
    loaded.render("a");
    animalese = loaded;
    $("play").disabled = $("save").disabled = false;
    $("status").textContent = `Loaded ${file.name}.`;
  } catch (error) {
    report(error);
  }
});

$("form").addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    context ??= new AudioContext();
    context.resume();
    playing?.stop();
    playing = animalese.play(context, $("text").value, settings());
    $("status").textContent = playing ? "Playing." : "Nothing to say. Type some letters or numbers.";
  } catch (error) {
    report(error);
  }
});

$("speed").addEventListener("input", () => {
  $("speed-value").textContent = $("speed").value;
});

$("save").addEventListener("click", () => {
  try {
    const wav = encodeWav(animalese.render($("text").value, settings()));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
    link.download = "animalese.wav";
    link.click();
    URL.revokeObjectURL(link.href);
  } catch (error) {
    report(error);
  }
});
