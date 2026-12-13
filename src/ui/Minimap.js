import { TILE, TILE_TYPE, MINIMAP } from '../core/Constants.js';
import { getTile } from '../world/DungeonMap.js';
import { sites } from './Sites.js';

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

  restore(seen) {
    this.explored.set(seen);
    seen.forEach((visited, i) => {
      if (!visited) return;
      this.mctx.fillStyle = COLORS[this.map.tiles[i]];
      this.mctx.fillRect((i % this.map.cols) * this.s, Math.floor(i / this.map.cols) * this.s, this.s, this.s);
    });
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

  draw(ctx, player, game) {
    const { x, y, w, h } = MINIMAP;
    ctx.fillStyle = '#05040a';
    ctx.fillRect(x, y, w, h);

    ctx.drawImage(this.canvas, x, y, w, h);
    const px = obj => Math.round(x + w * obj.x / (TILE * this.map.cols));
    const py = obj => Math.round(y + h * (obj.y - 5) / (TILE * this.map.rows));
    for (const site of this.map.sites) {
      if (game.done.includes(site.kind)) continue;
      ctx.fillStyle = sites[site.kind][1];
      ctx.fillRect(px(site) - 2, py(site) - 2, 4, 4);
    }
    for (const m of game.monsters.list) {
      if (m.hp <= 0 || Math.hypot(m.x - player.x, m.y - player.y) > 210) continue;
      ctx.fillStyle = '#ff6060';
      ctx.fillRect(px(m) - 1, py(m) - 1, 2, 2);
    }
    const dx = px(player), dy = py(player);
    ctx.fillStyle = '#10101b';
    ctx.fillRect(dx - 2, dy - 2, 5, 5);
    ctx.fillStyle = this.time % 0.8 < 0.5 ? '#ffffff' : '#ffd24a';
    ctx.fillRect(dx - 1, dy - 1, 3, 3);
  }
}
