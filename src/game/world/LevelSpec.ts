import { SOLID_TILES, T, TILE } from "../maps/tiles";
import type { LayerName, MapDef } from "../maps/types";

export type GraalLayerName = "ground" | "fringe" | "overhead";

export interface LayerData {
  name: GraalLayerName;
  data: Uint16Array;
  visible: boolean;
  opacity: number;
}

export interface TileProp {
  type: "sign" | "warp" | "npc" | "chest" | "board" | "horse" | "water" | "lava";
  payload: Record<string, unknown>;
}

export interface TileDefinition {
  gid: number;
  name: string;
  blocking: boolean;
  overhead: boolean;
  water: boolean;
  lava: boolean;
  autotile: boolean;
  autotileGroup?: string;
  frameOffset?: number;
  animationFrames?: number[];
  frameRate?: number;
}

export interface LevelSpec {
  name: string;
  mapId: string;
  width: number;
  height: number;
  tileWidth: 16;
  tileHeight: 16;
  layers: LayerData[];
  collisionGrid: Uint8Array;
  tileProps: Map<string, TileProp>;
  tilesetName: string;
  tilesetImageUrl: string;
  tilesetTileProps: Map<number, TileDefinition>;
}

export function layerByName(spec: LevelSpec, name: GraalLayerName) {
  return spec.layers.find((layer) => layer.name === name);
}

export function tileKey(x: number, y: number) { return `${x},${y}`; }

export function tileAt(spec: LevelSpec, x: number, y: number, layer: GraalLayerName = "ground") {
  const data = layerByName(spec, layer)?.data;
  return x >= 0 && y >= 0 && x < spec.width && y < spec.height && data ? data[y * spec.width + x] ?? 0 : 0;
}

export function isBlocked(spec: LevelSpec, x: number, y: number) {
  if (x < 0 || y < 0 || x >= spec.width || y >= spec.height) return true;
  return spec.collisionGrid[y * spec.width + x] === 1;
}

/** Canonical client/server representation for the project's existing map registry. */
export function levelSpecFromMap(map: MapDef, definitions: Map<number, TileDefinition>, tilesetImageUrl = "") : LevelSpec {
  const ground = Uint16Array.from(map.layers.ground);
  const fringe = Uint16Array.from(map.layers.decor.map((tile, i) => tile || map.layers.objects[i] || 0));
  const overhead = Uint16Array.from(map.layers.above);
  const collisionGrid = new Uint8Array(map.width * map.height);
  for (let i = 0; i < collisionGrid.length; i++) {
    const groundTile = map.layers.ground[i] ?? 0;
    const fringeTile = map.layers.decor[i] || map.layers.objects[i] || 0;
    collisionGrid[i] = SOLID_TILES.includes(groundTile) || SOLID_TILES.includes(fringeTile) ? 1 : 0;
  }
  const tileProps = new Map<string, TileProp>();
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    const gid = ground[y * map.width + x] ?? 0;
    const def = definitions.get(gid);
    if (gid === T.WATER || def?.water) tileProps.set(tileKey(x, y), { type: "water", payload: { gid } });
    if (def?.lava) tileProps.set(tileKey(x, y), { type: "lava", payload: { gid } });
  }
  return {
    name: `${map.id}.nw`, mapId: map.id, width: map.width, height: map.height,
    tileWidth: TILE, tileHeight: TILE, layers: [
      { name: "ground", data: ground, visible: true, opacity: 1 },
      { name: "fringe", data: fringe, visible: true, opacity: 1 },
      { name: "overhead", data: overhead, visible: true, opacity: 1 },
    ], collisionGrid, tileProps, tilesetName: "veya-city-cc0", tilesetImageUrl: tilesetImageUrl || "/assets/web-tileset/veya-city-cc0.png",
    tilesetTileProps: definitions,
  };
}
