#include "voice_gen.cpp"
#include "jaudio_NES/audiothread.h"
#include "host.h"
#include <emscripten/emscripten.h>

#define AUDIO_HEAP_BYTES 0x90000
#define AUDIO_ARAM_BYTES 0x810000
#define SCENE_IN_GAME 1
#define TEXT_SCALE_NORMAL 32

static u8 heap[AUDIO_HEAP_BYTES] ATTRIBUTE_ALIGN(32);

void Na_MelodyVoice(s16 voice) {}
void Na_SysTrgStart(u16 id) {}

extern "C" {

EMSCRIPTEN_KEEPALIVE void al_init(const u8 *rom, u32 size) {
    host_set_rom(rom, size);
    StartAudioThread(heap, sizeof(heap), AUDIO_ARAM_BYTES,
                     AUDIO_THREAD_FLAG_DVD | AUDIO_THREAD_FLAG_AUDIO | AUDIO_THREAD_FLAG_NEOS);
    for (int i = 0; i < ARRAY_COUNT(sou_voice_se); i++) {
        sou_voice_se[i] = sou_voice_se_init;
    }
    sou_scene_mode = SCENE_IN_GAME;
    Nap_SendStart();
}

EMSCRIPTEN_KEEPALIVE void al_set_voice(int type, int mood) {
    Na_SpecChange(type);
    Na_MessageStatus(mood);
}

EMSCRIPTEN_KEEPALIVE void al_say(int first, int second, int third) {
    Na_VoiceSe(first, second, third, 0, TEXT_SCALE_NORMAL, 0);
}

EMSCRIPTEN_KEEPALIVE void al_game_frame(void) {
    for (int i = 0; i < ARRAY_COUNT(sou_voice_se); i++) {
        Sou_VoiceMake(i);
    }
    Sou_SpecialRoutine10();
    Nap_SendStart();
}

EMSCRIPTEN_KEEPALIVE const s16 *al_audio_frame(void) { return host_next_dma(); }
}
