import { levelSpecFromMap, type LayerData, type LevelSpec } from "./LevelSpec";
import { TILE_DEFINITIONS } from "./TilesetManifest";
import type { MapDef } from "../maps/types";
import { T } from "../maps/tiles";

type TiledLayer = { name?: string; type?: string; data?: number[] | string; encoding?: string; compression?: string; width?: number; height?: number };
export type TiledJson = { width: number; height: number; layers: TiledLayer[]; tilesets?: { firstgid?: number; source?: string; tiles?: { id: number; properties?: { name: string; value: unknown }[] }[] }[]; infinite?: boolean };

function decodeBase64(value: string) {
  const binary = typeof atob === "function" ? atob(value) : Buffer.from(value, "base64").toString("binary");
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function decodeUncompressedGids(value: string) {
  const bytes = decodeBase64(value);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const gids: number[] = [];
  for (let offset = 0; offset + 4 <= view.byteLength; offset += 4) gids.push(view.getUint32(offset, true) & 0x1fffffff);
  return gids;
}

async function decodeLayerData(layer: TiledLayer): Promise<number[]> {
  if (Array.isArray(layer.data)) return layer.data.map((gid) => gid & 0x1fffffff);
  if (!layer.data || layer.encoding !== "base64") throw new Error("Tiled layer must use array or base64 data");
  if (!layer.compression) return decodeUncompressedGids(layer.data);
  if (layer.compression !== "gzip") throw new Error(`Tiled compression '${layer.compression}' requires a server-side zlib decoder`);
  if (typeof DecompressionStream === "undefined") throw new Error("gzip Tiled maps require DecompressionStream");
  const stream = new Blob([decodeBase64(layer.data)]).stream().pipeThrough(new DecompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const gids: number[] = [];
  for (let offset = 0; offset + 4 <= view.byteLength; offset += 4) gids.push(view.getUint32(offset, true) & 0x1fffffff);
  return gids;
}

export async function parseTiled(json: TiledJson, mapId = "tiled-level"): Promise<LevelSpec> {
  if (json.infinite) throw new Error("Infinite Tiled maps are not supported; export with infinite=false");
  if (!Number.isInteger(json.width) || !Number.isInteger(json.height) || json.width <= 0 || json.height <= 0) throw new Error("Invalid Tiled dimensions");
  const n = json.width * json.height;
  const byName = new Map<string, number[]>();
  for (const layer of json.layers) {
    if (layer.type !== undefined && layer.type !== "tilelayer") continue;
    const data = await decodeLayerData(layer);
    if (data.length !== n) throw new Error(`Layer '${layer.name ?? "unknown"}' has ${data.length} tiles; expected ${n}`);
    byName.set((layer.name ?? "ground").toLowerCase(), data);
  }
  const ground = byName.get("ground") ?? new Array(n).fill(T.GRASS);
  const fringe = byName.get("fringe") ?? byName.get("objects") ?? new Array(n).fill(0);
  const overhead = byName.get("overhead") ?? byName.get("above") ?? new Array(n).fill(0);
  const map: MapDef = { id: mapId, name: `${mapId}.json`, width: json.width, height: json.height, layers: { ground, decor: byName.get("decor") ?? new Array(n).fill(0), objects: fringe, above: overhead }, spawn: { x: 1, y: 1 }, warps: [] };
  return levelSpecFromMap(map, TILE_DEFINITIONS);
}

export function parseClient(json: TiledJson, mapId?: string) { return parseTiled(json, mapId); }

export function serializeLevel(spec: LevelSpec) {
  return {
    ...spec,
    layers: spec.layers.map((layer: LayerData) => ({ ...layer, data: Array.from(layer.data) })),
    collisionGrid: Array.from(spec.collisionGrid),
    tileProps: Object.fromEntries(spec.tileProps),
    tilesetTileProps: Object.fromEntries(spec.tilesetTileProps),
  };
}
