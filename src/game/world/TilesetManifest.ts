import { SOLID_TILES, T } from "../maps/tiles";
import type { TileDefinition } from "./LevelSpec";

const names: Partial<Record<number, string>> = {
  [T.GRASS]: "grass", [T.GRASS_FLOWER]: "grass_flower", [T.DIRT]: "dirt", [T.STONE]: "stone",
  [T.WATER]: "water", [T.SAND]: "sand", [T.WALL]: "wall", [T.ROOF]: "roof", [T.ROOF_EDGE]: "roof_edge",
  [T.DOOR]: "door", [T.WINDOW]: "window", [T.SIGN]: "sign", [T.BRIDGE]: "bridge", [T.DECK]: "deck",
  [T.CARPET]: "carpet", [T.SNOW]: "snow",
};

const autotileGroups: Partial<Record<number, string>> = {
  [T.GRASS]: "grass", [T.DIRT]: "dirt", [T.WATER]: "water", [T.SAND]: "sand", [T.METAL_FLOOR]: "floor",
  [T.CARPET]: "carpet", [T.PLANK]: "wood", [T.DECK]: "wood",
};

export const TILE_DEFINITIONS = new Map<number, TileDefinition>();
for (let gid = 1; gid <= 68; gid++) {
  const def: TileDefinition = {
    gid, name: names[gid] ?? `tile_${gid}`, blocking: SOLID_TILES.includes(gid), overhead: ([T.TREE_TL, T.TREE_TR, T.ROOF, T.ROOF_EDGE] as number[]).includes(gid),
    water: gid === T.WATER, lava: false, autotile: autotileGroups[gid] !== undefined,
    ...(autotileGroups[gid] ? { autotileGroup: autotileGroups[gid] } : {}),
    ...(gid === T.WATER ? { animationFrames: [T.WATER], frameRate: 8 } : {}),
  };
  TILE_DEFINITIONS.set(gid, def);
}

/** The real 47-tile art mapping can be filled without changing gameplay code. */
export const BITMASK_TO_GID: Record<string, Record<number, number>> = {
  grass: Object.fromEntries(Array.from({ length: 16 }, (_, mask) => [mask, T.GRASS])),
  dirt: Object.fromEntries(Array.from({ length: 16 }, (_, mask) => [mask, T.DIRT])),
  water: Object.fromEntries(Array.from({ length: 16 }, (_, mask) => [mask, T.WATER])),
  sand: Object.fromEntries(Array.from({ length: 16 }, (_, mask) => [mask, T.SAND])),
  floor: Object.fromEntries(Array.from({ length: 16 }, (_, mask) => [mask, T.METAL_FLOOR])),
  carpet: Object.fromEntries(Array.from({ length: 16 }, (_, mask) => [mask, T.CARPET])),
  wood: Object.fromEntries(Array.from({ length: 16 }, (_, mask) => [mask, T.PLANK])),
};
