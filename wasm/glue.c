#include <stdlib.h>
#include "gc_disc_internal.h"

static void *file_data;
static int file_size;

int disc_read_file(const char *image, const char *name) {
    file_data = NULL;
    file_size = 0;
    GCDisc *disc = gc_disc_open(image);
    if (!disc)
        return 0;
    size_t size = 0;
    if (gc_disc_read_file(disc, gc_disc_find_file(disc, name), &file_data, &size) == 0) {
        file_size = (int)size;
    }
    gc_disc_close(disc);
    return 1;
}

void *disc_file_data(void) { return file_data; }
int disc_file_size(void) { return file_size; }
void disc_file_free(void) {
    free(file_data);
    file_data = NULL;
}
