import type { LevelSpec } from "./LevelSpec";
import { layerByName } from "./LevelSpec";
import { BITMASK_TO_GID } from "./TilesetManifest";

const OFFSETS = [[0, -1, 1], [0, 1, 2], [-1, 0, 4], [1, 0, 8]] as const;

function inBounds(spec: LevelSpec, x: number, y: number) { return x >= 0 && y >= 0 && x < spec.width && y < spec.height; }

export function bitmaskAt(spec: LevelSpec, x: number, y: number, group: string) {
  const ground = layerByName(spec, "ground")?.data;
  if (!ground) return 0;
  let mask = 0;
  for (const [dx, dy, bit] of OFFSETS) {
    const nx = x + dx, ny = y + dy;
    if (!inBounds(spec, nx, ny)) continue;
    const gid = ground[ny * spec.width + nx] ?? 0;
    if (spec.tilesetTileProps.get(gid)?.autotileGroup === group) mask |= bit;
  }
  return mask;
}

export function updateAutotile(spec: LevelSpec, x: number, y: number, group: string) {
  const ground = layerByName(spec, "ground")?.data;
  const mapping = BITMASK_TO_GID[group];
  if (!ground || !mapping || !inBounds(spec, x, y)) return [] as { x: number; y: number; gid: number }[];
  const changed: { x: number; y: number; gid: number }[] = [];
  for (const [dx, dy] of [[0, 0], ...OFFSETS.map(([ox, oy]) => [ox, oy] as const)]) {
    const tx = x + dx, ty = y + dy;
    if (!inBounds(spec, tx, ty)) continue;
    const current = ground[ty * spec.width + tx] ?? 0;
    if (spec.tilesetTileProps.get(current)?.autotileGroup !== group && !(tx === x && ty === y)) continue;
    const gid = mapping[bitmaskAt(spec, tx, ty, group)] ?? current;
    ground[ty * spec.width + tx] = gid;
    changed.push({ x: tx, y: ty, gid });
  }
  return changed;
}
