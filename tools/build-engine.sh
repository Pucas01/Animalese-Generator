#!/bin/sh
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
build="$root/build/engine"
township=${TOWNSHIP:-$root/external/township}
emcc=${EMCC:-$(command -v emcc || echo /usr/lib/emscripten/emcc)}
empp="$(dirname "$emcc")/em++"
mkdir -p "$build"
python3 "$root/tools/extract-voice.py" "$township" "$build/voice_gen.cpp"

compile() {
    "$@" -O2 -w -DPLATFORM_PC=1 -DPLATFORM_GCN=0 -DPLATFORM_WII=0 -DPLATFORM_SHIELD=0 \
        -DPLATFORM_IOS=0 -DPLATFORM_ANDROID=0 -DVERSION=0 -DGAME_LANGUAGE=0 -D_LANGUAGE_C=1 \
        -DF3DEX_GBI_2=1 -DPC_ENABLE_OS_REPORT=0 -I"$township/pc/include" -I"$township/include" \
        -I"$township/pc/external/rainfall/include" -I"$township/src" -I"$root/engine" -I"$build"
}
compile_c() {
    compile "$emcc" -std=gnu11 -funsigned-char -include ts/compat/pc_global.h -include stdbool.h \
        -Wno-incompatible-function-pointer-types -Wno-incompatible-pointer-types -Wno-implicit-int \
        -Wno-int-conversion "$@"
}
jaudio="$township/src/static/jaudio_NES/internal"

mkdir -p "$build/obj"
rm -f "$build"/obj/*.o
for source in "$jaudio"/*.c "$township"/pc/src/shims/game/audio/jaudio_bank_decode_pc.c \
    "$township"/src/static/jaudio_NES/game/dummyprobe.c \
    "$township"/src/static/jaudio_NES/game/audioheaders.c; do
    name=$(basename "$source" .c)
    case $name in
        jammain_2 | dsp_cardunlock | dsp_GBAKey) continue ;;
    esac
    compile_c -c "$source" -o "$build/obj/$name.o"
done
"$(dirname "$emcc")/emar" rcs "$build/libjaudio.a" "$build"/obj/*.o

compile "$empp" -std=gnu++20 -funsigned-char -c "$root/engine/api.cpp" -o "$build/api.o"
compile_c -c "$root/engine/host.c" -o "$build/host.o"
mkdir -p "$root/src/engine"
"$empp" -O2 "$build/api.o" "$build/host.o" "$build/libjaudio.a" \
    -sMODULARIZE -sEXPORT_ES6 -sENVIRONMENT=web,worker,node \
    -sINITIAL_MEMORY=64MB -sFILESYSTEM=0 \
    -sEXPORTED_FUNCTIONS=_al_init,_al_set_voice,_al_say,_al_game_frame,_al_audio_frame,_malloc \
    -sEXPORTED_RUNTIME_METHODS=HEAPU8,HEAP16 \
    -o "$root/src/engine/engine.js"
