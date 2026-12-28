#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <dolphin/types.h>
#include <dolphin/ai.h>
#include <dolphin/ar.h>
#include <dolphin/os.h>
#include <dolphin/dvd.h>
#include "host.h"

#define ARAM_BYTES 0x1000000
#define ARAM_BASE 0x4000
#define GC_TIMER_HZ 40500000u
#define OUTPUT_HZ 32000u

static u8 aram[ARAM_BYTES];
static const u8 *rom;
static u32 rom_size;
static AIDCallback dma_callback;
static const s16 *dma_start;
static u64 frames_out;

void host_set_rom(const u8 *data, u32 size) {
    rom = data;
    rom_size = size;
}

const s16 *host_next_dma(void) {
    dma_callback();
    frames_out += HOST_DMA_FRAMES;
    return dma_start;
}

volatile OSHeapHandle __OSCurrHeap;

void *OSAllocFromHeap(OSHeapHandle heap, u32 size) { return aligned_alloc(32, (size + 31) & ~31u); }

s32 DVDConvertPathToEntrynum(const char *path) { return 0; }

BOOL DVDOpen(const char *path, DVDFileInfo *info) {
    memset(info, 0, sizeof(*info));
    info->length = rom_size;
    return TRUE;
}

BOOL DVDFastOpen(s32 entry, DVDFileInfo *info) { return DVDOpen("", info); }

BOOL DVDClose(DVDFileInfo *info) { return TRUE; }

s32 DVDReadPrio(DVDFileInfo *info, void *addr, s32 length, s32 offset, s32 prio) {
    u32 available = (u32)offset < rom_size ? rom_size - (u32)offset : 0;
    u32 count = (u32)length < available ? (u32)length : available;
    memcpy(addr, rom + offset, count);
    memset((u8 *)addr + count, 0, (u32)length - count);
    return length;
}

void AIInit(u8 *stack) {}
void AIStartDMA(void) {}
void AISetDSPSampleRate(u32 rate) {}

void AIInitDMA(uintptr_t addr, u32 length) { dma_start = (const s16 *)addr; }

AIDCallback AIRegisterDMACallback(AIDCallback callback) {
    AIDCallback old = dma_callback;
    dma_callback = callback;
    return old;
}

u32 ARGetBaseAddress(void) { return ARAM_BASE; }

void ARStartDMA(u32 type, uintptr_t mram, uintptr_t address, u32 length) {
    if (address + length > ARAM_BYTES)
        abort();
    if (type == ARAM_DIR_MRAM_TO_ARAM)
        memcpy(aram + address, (const void *)mram, length);
    else
        memcpy((void *)mram, aram + address, length);
}

void DCStoreRange(void *addr, u32 length) {}
void DCInvalidateRange(void *addr, u32 length) {}
void DCTouchRange(void *addr, u32 length) {}

OSTick OSGetTick(void) { return (OSTick)(frames_out * GC_TIMER_HZ / OUTPUT_HZ); }

BOOL OSDisableInterrupts(void) { return FALSE; }
BOOL OSRestoreInterrupts(BOOL level) { return FALSE; }
void OSInitFastCast(void) {}

void ts_audio_mixer_lock(void) {}
void ts_audio_mixer_unlock(void) {}
void ts_audio_set_audio_thread_locked(int locked) {}
float ts_audio_get_music_volume(void) { return 1.0f; }
float ts_audio_get_sfx_volume(void) { return 1.0f; }
void ts_boot_chime_start(const uint8_t *a, uint32_t b, const uint8_t *c, uint32_t d, const uint8_t *e, uint32_t f,
                         const uint8_t *g, uint32_t h) {}
void ts_boot_chime_mix(int16_t *stereo, int32_t frames) {}
