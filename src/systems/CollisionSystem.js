import { TILE, PLAYER } from '../core/Constants.js';
import { isSolidTile } from '../world/DungeonMap.js';

const EPS = 0.001; // 경계 판정 오차 보정
const SNAP = 0.01; // 벽에 닿았을 때 벽에서 떨어뜨릴 거리

// 상자(left, top, right, bottom)가 통과 불가 타일과 겹치는가?
function isBlocked(map, left, top, right, bottom) {
  const c0 = Math.floor(left / TILE);
  const c1 = Math.floor((right - EPS) / TILE);
  const r0 = Math.floor(top / TILE);
  const r1 = Math.floor((bottom - EPS) / TILE);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (isSolidTile(map, c, r)) return true;
    }
  }
  return false;
}

// entity(x, y = 발 중앙)를 (dx, dy)만큼 움직이되 벽과 장애물을 통과하지 않게 한다.
// X축과 Y축을 따로 처리하므로 벽에 비스듬히 부딪히면 벽을 따라 미끄러진다.
export function moveWithCollision(entity, dx, dy, map) {
  const hw = PLAYER.halfWidth;
  const h = PLAYER.hitHeight;

  if (dx !== 0) {
    let nx = entity.x + dx;
    if (isBlocked(map, nx - hw, entity.y - h, nx + hw, entity.y)) {
      if (dx > 0) nx = Math.floor((nx + hw) / TILE) * TILE - hw - SNAP;
      else nx = (Math.floor((nx - hw) / TILE) + 1) * TILE + hw + SNAP;
    }
    entity.x = nx;
  }

  if (dy !== 0) {
    let ny = entity.y + dy;
    if (isBlocked(map, entity.x - hw, ny - h, entity.x + hw, ny)) {
      if (dy > 0) ny = Math.floor(ny / TILE) * TILE - SNAP;
      else ny = (Math.floor((ny - h) / TILE) + 1) * TILE + h + SNAP;
    }
    entity.y = ny;
  }
}
