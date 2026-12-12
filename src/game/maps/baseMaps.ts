import { BASES, FRONTIER, roomMapId, roomSpawnTile, type BaseSpec, type RoomSpec, type Side } from "../bases/defs";
import { T } from "./tiles";
import { MapBuilder, type MapDef, type Warp } from "./types";

function doorway(room: RoomSpec, side: Side, pos: number, inside = false): [number, number] {
  const inset = inside ? 1 : 0;
  if (side === "n") return [pos, inset];
  if (side === "s") return [pos, room.h - 1 - inset];
  if (side === "w") return [inset, pos];
  return [room.w - 1 - inset, pos];
}

export function buildBaseRoom(base: BaseSpec, room: RoomSpec): MapDef {
  const m = new MapBuilder(room.w, room.h, 42);
  m.rect("ground", 0, 0, room.w, room.h, base.floor);
  m.rect("objects", 0, 0, room.w, 1, base.wall);
  m.rect("objects", 0, room.h - 1, room.w, 1, base.wall);
  m.rect("objects", 0, 0, 1, room.h, base.wall);
  m.rect("objects", room.w - 1, 0, 1, room.h, base.wall);
  for (const [tile, x, y, w, h] of room.floors ?? []) m.rect("ground", x, y, w, h, tile);
  for (const [tile, x, y, w, h] of room.decor) m.rect("objects", x, y, w ?? 1, h ?? 1, tile);
  const warps: Warp[] = [];
  const carve = (side: Side, pos: number, to: string, arrival: [number, number]) => {
    const [x, y] = doorway(room, side, pos);
    const [ix, iy] = doorway(room, side, pos, true);
    m.set("objects", x, y, T.DOORWAY);
    m.set("ground", x, y, base.floor);
    m.set("objects", ix, iy, 0);
    m.set("ground", ix, iy, base.floor);
    warps.push({ x, y, w: 1, h: 1, to, toX: arrival[0], toY: arrival[1] });
  };
  for (const d of base.doors) {
    const fromA = d.a === room.key;
    if (!fromA && d.b !== room.key) continue;
    const target = base.rooms.find((r) => r.key === (fromA ? d.b : d.a));
    if (!target) continue;
    carve(fromA ? d.aSide : d.bSide, fromA ? d.aPos : d.bPos, roomMapId(base.id, target.key), doorway(target, fromA ? d.bSide : d.aSide, fromA ? d.bPos : d.aPos, true));
  }
  if (room.type === "entrance") carve("s", base.exitPos, FRONTIER, [base.facade.x + Math.floor(base.facade.w / 2), base.facade.y + 4]);
  const [x, y] = roomSpawnTile(room);
  m.set("objects", x, y, 0);
  return m.build(roomMapId(base.id, room.key), `${base.name} · ${room.name}`, { x, y }, warps);
}

/**
 * Veya City · Nueva Era.
 * A modern overworld assembled from five connected districts: the spawn plaza,
 * cyberpunk downtown, an industrial port, residential suburbs and a wilderness
 * reserve. Base facades stay at their stable coordinates so existing interiors,
 * captures and database seeds remain compatible.
 */
export const CITY_W = 128, CITY_H = 176;

export function buildCity(): MapDef {
  const m = new MapBuilder(CITY_W, CITY_H, 2027);

  // --- waterfront and terrain ---
  m.rect("ground", 0, 0, CITY_W, CITY_H, T.GRASS);
  m.rect("ground", 0, 0, CITY_W, 5, T.WATER);
  m.rect("ground", 0, CITY_H - 5, CITY_W, 5, T.WATER);
  m.rect("ground", 0, 0, 5, CITY_H, T.WATER);
  m.rect("ground", CITY_W - 5, 0, 5, CITY_H, T.WATER);
  m.rect("ground", 5, 5, CITY_W - 10, 2, T.SAND);
  m.rect("ground", 5, CITY_H - 7, CITY_W - 10, 2, T.SAND);

  // East river with three crossings.
  m.rect("ground", 101, 7, 10, CITY_H - 14, T.SAND);
  m.rect("ground", 103, 7, 6, CITY_H - 14, T.WATER);
  for (const y of [30, 78, 132]) m.rect("ground", 101, y, 10, 4, T.BRIDGE);
  m.scatter("ground", T.GRASS_DARK, 0.04, T.GRASS);
  m.scatter("ground", T.GRASS_FLOWER, 0.03, T.GRASS);

  // --- street grid ---
  const avenue = (x: number, y: number, w: number, h: number) => {
    m.rect("ground", x - 1, y - 1, w + 2, h + 2, T.STONE);
    m.rect("ground", x, y, w, h, T.CONCRETE);
  };
  for (const x of [12, 26, 40, 54, 68, 82, 96]) avenue(x, 8, 2, 160);
  for (const y of [18, 34, 50, 66, 82, 118, 134, 150]) avenue(6, y, 116, 2);

  // --- modern spawn plaza ---
  m.rect("ground", 58, 32, 38, 20, T.STONE);
  m.rect("ground", 60, 34, 34, 16, T.METAL_FLOOR);
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
    if (i * i + j * j <= 7) m.set("ground", 76 + i, 39 + j, i * i + j * j <= 3 ? T.WATER : T.STONE);
  }
  m.set("objects", 76, 39, T.WELL);
  for (const [x, y] of [[60, 33], [93, 33], [60, 50], [93, 50], [68, 33], [84, 33]] as const) m.set("objects", x, y, T.LAMP);
  for (const [x, y] of [[66, 50], [86, 50], [58, 42], [95, 42]] as const) m.set("objects", x, y, T.NEON);
  m.set("objects", 74, 45, T.SIGN);
  m.rect("objects", 72, 46, 5, 2, 0);

  // --- cyberpunk downtown ---
  m.rect("ground", 56, 52, 44, 34, T.SLATE);
  m.rect("ground", 58, 54, 40, 2, T.CONCRETE);
  m.rect("ground", 58, 78, 40, 2, T.CONCRETE);
  for (const [x, y, w] of [[58, 54, 8], [70, 54, 6], [82, 54, 8], [58, 80, 8], [82, 80, 8]] as const) m.rect("objects", x, y, w, 1, T.BRICK_WALL);
  for (const [x, y] of [[60, 56], [68, 56], [80, 56], [90, 56], [60, 76], [78, 76], [90, 76]] as const) m.set("objects", x, y, T.NEON);
  m.set("objects", 64, 64, T.LAMP); m.set("objects", 88, 64, T.LAMP);
  m.set("objects", 76, 58, T.GEAR); m.set("objects", 76, 74, T.CRATE);

  // --- industrial port ---
  m.rect("ground", 8, 116, 54, 52, T.CONCRETE);
  m.rect("ground", 8, 150, 54, 18, T.WATER);
  m.rect("ground", 8, 148, 54, 2, T.DECK);
  for (const x of [16, 28, 40, 52]) m.rect("ground", x, 150, 5, 18, T.DECK);
  m.house(10, 120, 9); m.house(24, 120, 9); m.house(10, 132, 9); m.house(52, 132, 7);
  for (const [x, y] of [[8, 145], [18, 145], [30, 145], [52, 145]] as const) m.set("objects", x, y, T.WARN_LAMP);
  for (const [x, y] of [[20, 142], [26, 142], [36, 142], [50, 142]] as const) m.set("objects", x, y, T.CRATE);
  for (const [x, y] of [[12, 126], [16, 126], [20, 126], [12, 138], [16, 138], [20, 138], [46, 126], [50, 126]] as const) m.set("objects", x, y, T.CRATE);
  for (const [x, y] of [[14, 127], [18, 127], [48, 127], [24, 139]] as const) m.set("objects", x, y, T.BARREL);
  m.rect("objects", 34, 128, 1, 7, T.PIPE);
  m.set("objects", 34, 128, T.GEAR);

  // --- residential suburbs ---
  for (const [x, y] of [[8, 8], [20, 8], [34, 8], [8, 22], [20, 22], [34, 22], [8, 36], [20, 36], [34, 36]] as const) m.house(x, y, 5);
  for (const [x, y] of [[88, 8], [110, 8], [88, 22], [110, 22], [88, 36], [110, 36]] as const) m.house(x, y, 5);
  for (const [x, y] of [[14, 16], [28, 16], [42, 16], [14, 30], [28, 30], [42, 30], [94, 16], [116, 16], [94, 30], [116, 30]] as const) m.set("objects", x, y, T.FENCE);
  for (const [x, y] of [[6, 14], [44, 14], [6, 28], [44, 28], [90, 14], [120, 14], [90, 28], [120, 28]] as const) m.tree(x, y);

  // --- downtown office blocks ---
  for (const [x, y] of [[56, 8], [70, 8], [84, 8], [56, 20], [70, 20], [84, 20]] as const) {
    m.rect("ground", x, y, 8, 5, T.CONCRETE);
    m.rect("objects", x, y, 8, 1, T.METAL_WALL);
    m.rect("objects", x, y + 1, 1, 3, T.METAL_WALL);
    m.rect("objects", x + 7, y + 1, 1, 3, T.METAL_WALL);
    m.set("objects", x + 3, y + 4, T.DOORWAY);
    m.set("objects", x + 1, y + 1, T.WINDOW);
    m.set("objects", x + 6, y + 1, T.WINDOW);
    m.set("objects", x + 2, y - 1, T.NEON);
  }
  for (const [x, y] of [[50, 24], [84, 24], [50, 56], [84, 56]] as const) m.rect("ground", x, y, 10, 6, T.STONE);

  // --- cyberpunk arcade buildings ---
  for (const [x, y] of [[58, 58], [70, 58], [82, 58], [58, 68], [82, 68]] as const) {
    m.rect("ground", x, y, 8, 6, T.CONCRETE);
    m.rect("objects", x, y, 8, 1, T.BRICK_WALL);
    m.set("objects", x + 4, y + 5, T.DOORWAY);
    m.set("objects", x + 1, y + 1, T.NEON);
    m.set("objects", x + 6, y + 1, T.NEON);
  }

  // --- wilderness reserve ---
  m.rect("ground", 80, 92, 42, 76, T.GRASS);
  m.rect("ground", 84, 104, 32, 18, T.STONE);
  for (const [x, y] of [[82, 96], [90, 98], [100, 96], [110, 98], [118, 96], [84, 120], [92, 122], [108, 122], [116, 120], [84, 150], [96, 152], [112, 150]] as const) m.tree(x, y);
  m.rect("ground", 96, 132, 10, 8, T.SAND);
  m.rect("ground", 98, 134, 6, 4, T.WATER);
  for (const [x, y] of [[84, 106], [88, 106], [92, 106], [96, 106], [100, 106], [104, 106], [108, 106], [112, 106]] as const) m.set("objects", x, y, T.ROCK);
  m.rect("objects", 84, 112, 32, 1, T.CRAG_WALL);
  m.rect("objects", 84, 124, 32, 1, T.CRAG_WALL);
  m.rect("objects", 86, 140, 20, 1, T.CRAG_WALL);
  m.set("objects", 118, 142, T.ROCK); m.set("objects", 82, 142, T.ROCK);

  // --- base facades (kept at their stable coordinates) ---
  const warps: Warp[] = [];
  for (const b of BASES) {
    const f = b.facade;
    m.rect("ground", f.x - 1, f.y - 2, f.w + 2, 8, b.floor);
    m.rect("objects", f.x - 1, f.y - 2, f.w + 2, 8, 0);
    m.rect("objects", f.x, f.y, f.w, 4, b.wall);
    m.rect("objects", f.x + 1, f.y, f.w - 2, 1, T.ROOF_EDGE);
    const dx = f.x + Math.floor(f.w / 2), dy = f.y + 3;
    m.set("objects", dx, dy, T.DOORWAY);
    m.rect("ground", dx, dy + 1, 1, 4, T.STONE);
    m.set("objects", f.x - 1, dy + 1, T.FLAG);
    const entrance = b.rooms.find((r) => r.type === "entrance");
    if (entrance) warps.push({ x: dx, y: dy, w: 1, h: 1, to: roomMapId(b.id, entrance.key), toX: b.exitPos, toY: entrance.h - 2 });
  }

  return m.build(FRONTIER, "Veya City · Nueva Era", { x: 74, y: 46 }, warps);
}
