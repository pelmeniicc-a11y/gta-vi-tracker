/*
 * Offline raster builder for the Minecraft page.
 *
 * Build against Cubitect/cubiomes (MIT) and pass the exact signed Java seed
 * as text. The checked-in web assets are predictions, not block-level world
 * exports. This helper deliberately never parses the seed through a floating
 * point type.
 */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "biomes.h"
#include "generator.h"
#include "biomenoise.h"

typedef struct { unsigned char r, g, b; } Color;

static Color biome_color(int id)
{
    switch (id) {
        case ocean: return (Color){42, 82, 140};
        case deep_ocean: return (Color){28, 55, 108};
        case warm_ocean: return (Color){52, 132, 181};
        case lukewarm_ocean: return (Color){45, 111, 163};
        case cold_ocean: return (Color){50, 83, 130};
        case deep_lukewarm_ocean: return (Color){32, 82, 132};
        case deep_cold_ocean: return (Color){31, 62, 108};
        case frozen_ocean: case deep_frozen_ocean: return (Color){102, 143, 173};
        case river: return (Color){55, 106, 181};
        case frozen_river: return (Color){112, 164, 194};
        case plains: case sunflower_plains: return (Color){123, 167, 72};
        case forest: case flower_forest: return (Color){62, 123, 58};
        case birch_forest: case tall_birch_forest: return (Color){96, 145, 78};
        case dark_forest: return (Color){47, 85, 52};
        case taiga: case old_growth_pine_taiga: case old_growth_spruce_taiga: return (Color){68, 111, 92};
        case snowy_taiga: return (Color){122, 151, 145};
        case snowy_plains: case ice_spikes: return (Color){206, 221, 222};
        case desert: case desert_lakes: return (Color){215, 191, 103};
        case savanna: case savanna_plateau: case windswept_savanna: return (Color){176, 173, 77};
        case jungle: case sparse_jungle: case bamboo_jungle: return (Color){44, 139, 54};
        case swamp: case mangrove_swamp: return (Color){74, 105, 69};
        case badlands: case wooded_badlands: case eroded_badlands: return (Color){171, 92, 55};
        case mushroom_fields: return (Color){132, 76, 139};
        case beach: return (Color){222, 210, 139};
        case snowy_beach: return (Color){205, 216, 205};
        case stony_shore: return (Color){115, 119, 111};
        case meadow: return (Color){111, 175, 91};
        case grove: return (Color){133, 161, 126};
        case snowy_slopes: return (Color){190, 206, 201};
        case jagged_peaks: case frozen_peaks: return (Color){161, 172, 172};
        case stony_peaks: case windswept_hills: case windswept_forest: case windswept_gravelly_hills: return (Color){119, 129, 111};
        case cherry_grove: return (Color){222, 151, 176};
        case pale_garden: return (Color){142, 151, 136};
        case dripstone_caves: return (Color){111, 76, 55};
        case lush_caves: return (Color){71, 143, 73};
        case deep_dark: return (Color){20, 53, 56};
        case nether_wastes: return (Color){105, 45, 42};
        case soul_sand_valley: return (Color){89, 69, 59};
        case crimson_forest: return (Color){125, 38, 57};
        case warped_forest: return (Color){30, 115, 108};
        case basalt_deltas: return (Color){70, 68, 72};
        case the_end: return (Color){170, 168, 112};
        case end_highlands: return (Color){196, 194, 132};
        case end_midlands: return (Color){176, 174, 116};
        case end_barrens: return (Color){137, 134, 91};
        case small_end_islands: return (Color){92, 91, 67};
        case the_void: return (Color){19, 18, 23};
        default: return (Color){91, 124, 82};
    }
}

static unsigned char clamp_byte(double v)
{
    if (v < 0) return 0;
    if (v > 255) return 255;
    return (unsigned char)lrint(v);
}

int main(int argc, char **argv)
{
    if (argc != 11 && argc != 12) {
        fprintf(stderr, "usage: %s seed dim minX minZ step width height biomes.ppm terrain.ppm mc [biome-ids.bin]\n", argv[0]);
        return 2;
    }
    char *end = NULL;
    int64_t signed_seed = strtoll(argv[1], &end, 10);
    if (!end || *end != '\0') return 3;
    int dim = atoi(argv[2]);
    int min_x = atoi(argv[3]);
    int min_z = atoi(argv[4]);
    int step = atoi(argv[5]);
    int width = atoi(argv[6]);
    int height = atoi(argv[7]);
    int mc = strcmp(argv[10], "latest") == 0 ? MC_NEWEST : atoi(argv[10]);

    FILE *biomes_out = fopen(argv[8], "wb");
    FILE *terrain_out = strcmp(argv[9], "-") == 0 ? NULL : fopen(argv[9], "wb");
    FILE *ids_out = argc == 12 ? fopen(argv[11], "wb") : NULL;
    if (!biomes_out || (strcmp(argv[9], "-") != 0 && !terrain_out) || (argc == 12 && !ids_out)) return 4;
    fprintf(biomes_out, "P6\n%d %d\n255\n", width, height);
    if (terrain_out) fprintf(terrain_out, "P6\n%d %d\n255\n", width, height);

    Generator generator;
    setupGenerator(&generator, mc, 0);
    applySeed(&generator, dim, (uint64_t)signed_seed);
    SurfaceNoise surface_noise;
    initSurfaceNoise(&surface_noise, dim, (uint64_t)signed_seed);

    for (int row = 0; row < height; ++row) {
        for (int col = 0; col < width; ++col) {
            int block_x = min_x + col * step;
            int block_z = min_z + row * step;
            int id = none;
            float approx_height = dim == DIM_NETHER ? 64.0f : 0.0f;
            if (dim == DIM_NETHER || (dim == DIM_END && !terrain_out)) {
                id = getBiomeAt(&generator, 1, block_x, 64, block_z);
            } else {
                int cell_x = (int)floor(block_x / 4.0);
                int cell_z = (int)floor(block_z / 4.0);
                if (mapApproxHeight(&approx_height, &id, &generator, &surface_noise, cell_x, cell_z, 1, 1) != 0)
                    id = getBiomeAt(&generator, 1, block_x, 64, block_z);
                else if (dim == DIM_END)
                    id = getBiomeAt(&generator, 1, block_x, 64, block_z);
            }
            Color c = biome_color(id);
            if (ids_out) {
                if (id < 0 || id > 255) return 5;
                unsigned char biome_id = (unsigned char)id;
                fwrite(&biome_id, 1, 1, ids_out);
            }
            unsigned char biome_pixel[3] = { c.r, c.g, c.b };
            fwrite(biome_pixel, 1, 3, biomes_out);

            if (terrain_out) {
                double level = dim == DIM_END
                    ? 42.0 + fmax(-24.0, fmin(50.0, approx_height - 55.0)) * 2.5
                    : 68.0 + fmax(-36.0, fmin(60.0, approx_height - 62.0)) * 2.2;
                unsigned char g = clamp_byte(level);
                unsigned char terrain_pixel[3] = { g, g, g };
                fwrite(terrain_pixel, 1, 3, terrain_out);
            }
        }
        if ((row & 127) == 0) fprintf(stderr, "%d/%d\n", row, height);
    }
    fclose(biomes_out);
    if (terrain_out) fclose(terrain_out);
    if (ids_out) fclose(ids_out);
    return 0;
}
