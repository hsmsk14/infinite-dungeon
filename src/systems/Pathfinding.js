import { TILE } from '../core/Constants.js';
import { isSolidTile } from '../world/DungeonMap.js';

const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// 플레이어 타일에서 시작하는 거리 지도(BFS).
// 몬스터가 벽과 기둥을 돌아서 플레이어에게 가는 길을 찾는 데 쓴다.
export class FlowField {
  constructor(map) {
    this.map = map;
    this.dist = new Int16Array(map.cols * map.rows).fill(-1);
    this.queue = new Int32Array(map.cols * map.rows);
    this.col = -999;
    this.row = -999;
  }

  // (x, y) 월드 좌표가 속한 타일이 바뀔 때만 다시 계산한다
  update(x, y) {
    const col = Math.floor(x / TILE);
    const row = Math.floor(y / TILE);
    if (col === this.col && row === this.row) return;
    this.col = col;
    this.row = row;

    const { cols, rows } = this.map;
    const dist = this.dist;
    dist.fill(-1);
    if (col < 0 || row < 0 || col >= cols || row >= rows) return;
    if (isSolidTile(this.map, col, row)) return;

    const queue = this.queue;
    let head = 0;
    let tail = 0;
    queue[tail++] = row * cols + col;
    dist[row * cols + col] = 0;
    while (head < tail) {
      const i = queue[head++];
      const c = i % cols;
      const r = (i - c) / cols;
      const d = dist[i] + 1;
      for (const [dc, dr] of NB) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        const ni = nr * cols + nc;
        if (dist[ni] !== -1 || isSolidTile(this.map, nc, nr)) continue;
        dist[ni] = d;
        queue[tail++] = ni;
      }
    }
  }

  // (col, row)에서 플레이어에게 한 칸 더 가까운 이웃 타일. 없으면 null.
  nextStep(col, row) {
    const { cols, rows } = this.map;
    if (col < 0 || row < 0 || col >= cols || row >= rows) return null;
    const here = this.dist[row * cols + col];
    if (here <= 0) return null;
    let best = null;
    let bestD = here;
    for (const [dc, dr] of NB) {
      const c = col + dc;
      const r = row + dr;
      if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
      const d = this.dist[r * cols + c];
      if (d >= 0 && d < bestD) {
        bestD = d;
        best = { col: c, row: r };
      }
    }
    return best;
  }
}

// 두 점 사이에 벽이 없는가? 몸 폭을 고려해 평행한 광선 3개를 검사한다.
export function hasLineOfSight(map, x1, y1, x2, y2, margin = 7) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len === 0) return true;
  const nx = -dy / len;
  const ny = dx / len;
  const steps = Math.max(1, Math.ceil(len / 8));
  for (const off of margin ? [0, -margin, margin] : [0]) {
    const ax = x1 + nx * off;
    const ay = y1 + ny * off;
    const bx = x2 + nx * off;
    const by = y2 + ny * off;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const c = Math.floor((ax + (bx - ax) * t) / TILE);
      const r = Math.floor((ay + (by - ay) * t) / TILE);
      if (isSolidTile(map, c, r)) return false;
    }
  }
  return true;
}
