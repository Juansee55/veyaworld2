import * as Phaser from "phaser";
import { layerByName, type GraalLayerName, type LevelSpec } from "./LevelSpec";
import { TILE } from "../maps/tiles";

export class GraalTilemap extends Phaser.GameObjects.Container {
  private tilemap?: Phaser.Tilemaps.Tilemap;
  private layers = new Map<GraalLayerName, Phaser.Tilemaps.TilemapLayer>();
  private spec?: LevelSpec;

  constructor(scene: Phaser.Scene) { super(scene); scene.add.existing(this); }

  init(spec: LevelSpec, tilesetKey = "tileset", tilesetName = "veya-tiles") {
    this.spec = spec;
    this.tilemap = this.scene.make.tilemap({ tileWidth: TILE, tileHeight: TILE, width: spec.width, height: spec.height });
    const tileset = this.tilemap.addTilesetImage(tilesetName, tilesetKey, TILE, TILE, 0, 0);
    if (!tileset) throw new Error(`Missing tileset texture '${tilesetKey}'`);
    for (const name of ["ground", "fringe", "overhead"] as const) {
      const layer = this.tilemap.createBlankLayer(name, tileset);
      if (!layer) continue;
      const data = layerByName(spec, name)?.data ?? new Uint16Array(spec.width * spec.height);
      const rows = Array.from({ length: spec.height }, (_, y) => Array.from(data.slice(y * spec.width, (y + 1) * spec.width), (gid) => gid === 0 ? -1 : gid));
      layer.putTilesAt(rows, 0, 0).setDepth(name === "overhead" ? 100000 : name === "fringe" ? 2 : 0);
      this.layers.set(name, layer);
    }
    return this;
  }

  putTileAt(gid: number, x: number, y: number, layerName: GraalLayerName = "ground") {
    const layer = this.layers.get(layerName); if (!layer || !this.spec) return;
    layer.putTileAt(gid === 0 ? -1 : gid, x, y);
    const data = layerByName(this.spec, layerName)?.data;
    if (data && x >= 0 && y >= 0 && x < this.spec.width && y < this.spec.height) data[y * this.spec.width + x] = gid;
  }

  getCollisionLayer() { return this.layers.get("fringe"); }
  worldToTile(px: number, py: number) { return { x: Math.floor(px / TILE), y: Math.floor(py / TILE) }; }
  tileToWorld(x: number, y: number) { return { x: x * TILE + TILE / 2, y: y * TILE + TILE / 2 }; }
  setOverheadAlpha(alpha: number) { this.layers.get("overhead")?.setAlpha(alpha); }
  override destroy(fromScene?: boolean) { this.layers.clear(); this.tilemap?.destroy(); super.destroy(fromScene); }
}
