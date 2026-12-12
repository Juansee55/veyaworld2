import * as Phaser from "phaser";
import type { LevelSpec } from "./LevelSpec";
import { layerByName } from "./LevelSpec";

const COLORS: Record<string, number> = { water: 0x3b7dd8, grass: 0x64a957, sand: 0xd8b86a, dirt: 0x9b6b45, floor: 0x777b86, default: 0x4f5361 };

export class Minimap {
  readonly image: Phaser.GameObjects.Image;
  private readonly textureKey: string;
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly scale: number;

  constructor(private readonly scene: Phaser.Scene, private readonly spec: LevelSpec, x = 0, y = 0) {
    this.textureKey = `minimap-${spec.mapId}-${Date.now()}`;
    this.scale = Math.max(1, Math.min(2, Math.floor(256 / Math.max(spec.width, spec.height))));
    this.graphics = scene.add.graphics();
    this.image = scene.add.image(x, y, this.textureKey).setOrigin(1, 0).setScrollFactor(0).setDepth(300000);
    this.bake();
  }

  bake() {
    const ground = layerByName(this.spec, "ground")?.data;
    if (!ground) return;
    const canvas = document.createElement("canvas");
    canvas.width = this.spec.width * this.scale; canvas.height = this.spec.height * this.scale;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    for (let y = 0; y < this.spec.height; y++) for (let x = 0; x < this.spec.width; x++) {
      const gid = ground[y * this.spec.width + x] ?? 0;
      const group = this.spec.tilesetTileProps.get(gid)?.autotileGroup ?? "default";
      const color = COLORS[group] ?? COLORS["default"] ?? 0x4f5361;
      ctx.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
      ctx.fillRect(x * this.scale, y * this.scale, this.scale, this.scale);
    }
    if (this.scene.textures.exists(this.textureKey)) this.scene.textures.remove(this.textureKey);
    this.scene.textures.addCanvas(this.textureKey, canvas);
    this.image.setTexture(this.textureKey);
  }

  updatePlayers(players: { x: number; y: number; color?: number }[], local: { x: number; y: number }) {
    this.graphics.clear();
    this.graphics.setScrollFactor(0).setDepth(300001);
    for (const player of players) this.graphics.fillStyle(player.color ?? 0x66b7ff, 1).fillCircle(player.x / 16 * this.scale, player.y / 16 * this.scale, 2);
    this.graphics.fillStyle(0xff4b58, 1).fillCircle(local.x / 16 * this.scale, local.y / 16 * this.scale, 2);
    this.graphics.setPosition(this.image.x - this.spec.width * this.scale, this.image.y);
  }

  destroy() { this.graphics.destroy(); this.image.destroy(); if (this.scene.textures.exists(this.textureKey)) this.scene.textures.remove(this.textureKey); }
}
