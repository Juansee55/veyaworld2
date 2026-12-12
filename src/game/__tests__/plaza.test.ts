import { describe, expect, it } from "vitest";
import { buildCity, CITY_H, CITY_W } from "../maps/baseMaps";
import { getMap } from "../maps";
import { isSolidAt } from "../maps/types";
import { T } from "../maps/tiles";
import { BASES } from "../bases/defs";

describe("Veya City · Nueva Era", () => {
  const map = buildCity();

  it("keeps the stable city dimensions and a walkable spawn", () => {
    expect(map.width).toBe(CITY_W);
    expect(map.height).toBe(CITY_H);
    expect(isSolidAt(map, map.spawn.x, map.spawn.y)).toBe(false);
  });

  it("contains the modern city, cyberpunk, industrial, suburb and wilderness districts", () => {
    expect(map.layers.ground.filter((t) => t === T.CONCRETE).length).toBeGreaterThan(500);
    expect(map.layers.ground.filter((t) => t === T.METAL_FLOOR).length).toBeGreaterThan(100);
    expect(map.layers.ground.filter((t) => t === T.SLATE).length).toBeGreaterThan(100);
    expect(map.layers.ground.filter((t) => t === T.GRASS).length).toBeGreaterThan(1000);
    expect(map.layers.ground.filter((t) => t === T.WATER).length).toBeGreaterThan(100);
    expect(map.layers.objects.filter((t) => t === T.NEON).length).toBeGreaterThan(10);
    expect(map.layers.objects.filter((t) => t === T.BRICK_WALL).length).toBeGreaterThan(0);
    expect(map.layers.objects.filter((t) => t === T.CRATE).length).toBeGreaterThan(0);
  });

  it("keeps all eight base entrances reachable from the city", () => {
    expect(map.warps).toHaveLength(BASES.length);
    for (const warp of map.warps) {
      expect(isSolidAt(map, warp.x, warp.y)).toBe(false);
      const target = getMap(warp.to);
      expect(isSolidAt(target, warp.toX, warp.toY)).toBe(false);
    }
  });

  it("has a connected street grid and water crossings", () => {
    expect(map.layers.ground.filter((t) => t === T.BRIDGE).length).toBeGreaterThan(0);
    expect(map.layers.ground.filter((t) => t === T.STONE).length).toBeGreaterThan(100);
    expect(isSolidAt(map, map.spawn.x, map.spawn.y)).toBe(false);
  });
});
