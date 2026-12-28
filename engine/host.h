#include <dolphin/types.h>

#define HOST_DMA_FRAMES 560

#ifdef __cplusplus
extern "C" {
#endif

void host_set_rom(const u8 *data, u32 size);
const s16 *host_next_dma(void);

#ifdef __cplusplus
}
#endif
