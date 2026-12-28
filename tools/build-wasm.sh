#!/bin/sh
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
deps="$root/build/deps"
emcc=${EMCC:-$(command -v emcc || echo /usr/lib/emscripten/emcc)}

fetch() {
    [ -d "$deps/$1" ] && return
    git init -q "$deps/$1"
    git -C "$deps/$1" fetch -q --depth 1 "$2" "$3"
    git -C "$deps/$1" checkout -q FETCH_HEAD
}

fetch confluence https://github.com/Linifadomra/Confluence b2b77930801dfe3fad4b05f2744f0573f592b615
fetch zstd https://github.com/facebook/zstd v1.5.7

siphon="$root/external/siphon"
"$emcc" -O3 -flto -w \
    -I "$siphon/include" -I "$siphon/src" -I "$siphon/src/disc" -I "$siphon/src/util" \
    -I "$deps/confluence/include" -I "$deps/zstd/lib" \
    -DZSTD_DISABLE_ASM \
    "$root/wasm/glue.c" \
    "$siphon"/src/disc/*.c "$siphon"/src/util/siphon_log.c "$siphon"/src/encrypt/*.c \
    "$deps"/zstd/lib/common/*.c "$deps"/zstd/lib/decompress/*.c \
    -sUSE_ZLIB=1 -sMODULARIZE -sEXPORT_ES6 -sENVIRONMENT=web,worker,node \
    -sALLOW_MEMORY_GROWTH -sFORCE_FILESYSTEM \
    -sEXPORTED_FUNCTIONS=_disc_read_file,_disc_file_data,_disc_file_size,_disc_file_free \
    -sEXPORTED_RUNTIME_METHODS=FS,ccall,HEAPU8 \
    -o "$root/src/siphon/siphon.js"
