import { TILE, TILE_TYPE, MINIMAP } from '../core/Constants.js';
import { getTile } from '../world/DungeonMap.js';
import { clamp } from '../utils/Math.js';

const COLORS = {
  [TILE_TYPE.WALL]: '#241f33',
  [TILE_TYPE.FLOOR]: '#5b5878',
  [TILE_TYPE.PILLAR]: '#3a3650',
  [TILE_TYPE.ENTRANCE]: '#e8c860',
};

// 플레이어 주변을 따라가며 탐험한 곳을 기록하는 미니맵.
// HUD.js가 그려 둔 빈 미니맵 틀 안쪽에 그린다.
export class Minimap {
  constructor(map) {
    this.map = map;
    this.s = MINIMAP.scale;
    this.explored = new Uint8Array(map.cols * map.rows);
    this.canvas = document.createElement('canvas');
    this.canvas.width = map.cols * this.s;
    this.canvas.height = map.rows * this.s;
    this.mctx = this.canvas.getContext('2d');
    this.lastCol = -999;
    this.lastRow = -999;
    this.time = 0;
  }

  // 플레이어가 타일을 옮길 때만 주변을 기록한다
  update(player, dt) {
    this.time += dt;
    const col = Math.floor(player.x / TILE);
    const row = Math.floor((player.y - 1) / TILE);
    if (col === this.lastCol && row === this.lastRow) return;
    this.lastCol = col;
    this.lastRow = row;

    const R = MINIMAP.revealRadius;
    for (let dr = -R; dr <= R; dr++) {
      for (let dc = -R; dc <= R; dc++) {
        if (dc * dc + dr * dr > R * R) continue;
        const c = col + dc;
        const r = row + dr;
        if (c < 0 || r < 0 || c >= this.map.cols || r >= this.map.rows) continue;
        const idx = r * this.map.cols + c;
        if (this.explored[idx]) continue;
        this.explored[idx] = 1;
        this.mctx.fillStyle = COLORS[getTile(this.map, c, r)];
        this.mctx.fillRect(c * this.s, r * this.s, this.s, this.s);
      }
    }
  }

  draw(ctx, player) {
    const { x, y, w, h } = MINIMAP;
    ctx.fillStyle = '#05040a';
    ctx.fillRect(x, y, w, h);

    // 플레이어가 미니맵 중앙에 오도록 원본에서 잘라 온다
    const px = (player.x / TILE) * this.s;
    const py = ((player.y - 8) / TILE) * this.s;
    const sx = clamp(Math.round(px - w / 2), 0, this.canvas.width - w);
    const sy = clamp(Math.round(py - h / 2), 0, this.canvas.height - h);
    ctx.drawImage(this.canvas, sx, sy, w, h, x, y, w, h);

    // 실시간 플레이어 위치 (깜빡이는 점)
    const dx = Math.round(x + px - sx);
    const dy = Math.round(y + py - sy);
    ctx.fillStyle = this.time % 0.8 < 0.5 ? '#ffffff' : '#ffd24a';
    ctx.fillRect(dx - 1, dy - 1, 3, 3);
  }
}
