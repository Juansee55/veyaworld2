import { describe, expect, it } from "vitest";
import { updateAutotile } from "../Autotiler";
import { parseTiled } from "../LevelLoader";
import { levelSpecFromMap, isBlocked } from "../LevelSpec";
import { TILE_DEFINITIONS } from "../TilesetManifest";
import { MapBuilder } from "../../maps/types";
import { T } from "../../maps/tiles";

describe("Graal world system", () => {
  it("builds a shared binary collision grid from logical tiles", () => {
    const map = new MapBuilder(3, 2, 1);
    map.set("objects", 1, 0, T.WALL);
    const spec = levelSpecFromMap(map.build("test", "Test", { x: 0, y: 0 }, []), TILE_DEFINITIONS);
    expect(isBlocked(spec, 1, 0)).toBe(true);
    expect(isBlocked(spec, 0, 0)).toBe(false);
    expect(spec.collisionGrid).toHaveLength(6);
  });

  it("recalculates the changed autotile and its cardinal neighbors", () => {
    const map = new MapBuilder(3, 3, 1);
    const spec = levelSpecFromMap(map.build("test", "Test", { x: 0, y: 0 }, []), TILE_DEFINITIONS);
    const ground = spec.layers[0]!.data;
    ground[1 * 3 + 1] = T.WATER;
    const changed = updateAutotile(spec, 1, 1, "water");
    expect(changed.map(({ x, y }) => `${x},${y}`)).toEqual(expect.arrayContaining(["1,1"]));
    expect(ground[4]).toBe(T.WATER);
  });

  it("loads finite Tiled layers and rejects mismatched dimensions", async () => {
    const spec = await parseTiled({
      width: 2,
      height: 2,
      layers: [
        { name: "Ground", type: "tilelayer", data: [T.GRASS, T.GRASS, T.WATER, T.GRASS] },
        { name: "Overhead", type: "tilelayer", data: [0, 0, 0, 0] },
      ],
    });
    expect(spec.width).toBe(2);
    expect(spec.layers[0]!.data[2]).toBe(T.WATER);
    await expect(
      parseTiled({ width: 2, height: 2, layers: [{ name: "Ground", data: [1] }] }),
    ).rejects.toThrow(/expected 4/);
  });
});
