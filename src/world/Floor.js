import { TILE, COLS, ROWS, VIEW_W, VIEW_H } from '../core/Constants.js';
import { hash2 } from '../utils/Math.js';

function isWall(col, row) {
  return col === 0 || col === COLS - 1 || row <= 1 || row >= ROWS - 2;
}

function shade(base, amount) {
  const c = base.map((v) => Math.max(0, Math.min(255, Math.round(v + amount))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function drawFloorTile(ctx, col, row, x, y) {
  const n = hash2(col, row, 1);
  ctx.fillStyle = shade([58, 60, 72], (n - 0.5) * 22);
  ctx.fillRect(x, y, TILE, TILE);
  // 타일 틈새
  ctx.fillStyle = 'rgba(10,8,16,0.55)';
  ctx.fillRect(x, y, TILE, 1);
  ctx.fillRect(x, y, 1, TILE);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(x + 1, y + 1, TILE - 1, 1);
  // 잔 얼룩
  for (let i = 0; i < 6; i++) {
    const px = Math.floor(hash2(col, row, 10 + i) * (TILE - 4)) + 2;
    const py = Math.floor(hash2(col, row, 20 + i) * (TILE - 4)) + 2;
    const dark = hash2(col, row, 30 + i) > 0.5;
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(x + px, y + py, 2, 2);
  }
  // 가끔 금이 간 타일
  if (hash2(col, row, 99) > 0.82) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    const sx = x + 6 + Math.floor(hash2(col, row, 5) * 10);
    ctx.fillRect(sx, y + 6, 2, 2);
    ctx.fillRect(sx + 2, y + 8, 2, 2);
    ctx.fillRect(sx + 4, y + 10, 2, 2);
    ctx.fillRect(sx + 4, y + 12, 2, 4);
  }
  // 가끔 이끼
  if (hash2(col, row, 77) > 0.9) {
    ctx.fillStyle = 'rgba(60,110,60,0.45)';
    ctx.fillRect(x + 4, y + 20, 6, 4);
    ctx.fillRect(x + 8, y + 18, 4, 3);
  }
}

function drawWallTile(ctx, col, row, x, y) {
  const n = hash2(col, row, 2);
  ctx.fillStyle = shade([34, 30, 44], (n - 0.5) * 14);
  ctx.fillRect(x, y, TILE, TILE);
  // 벽돌 줄눈
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, y + 15, TILE, 2);
  ctx.fillRect(x, y, TILE, 1);
  const off = (row % 2) * 8;
  ctx.fillRect(x + 8 + off, y, 2, 15);
  ctx.fillRect(x + 24 + off - (off ? 32 : 0), y + 17, 2, 15);
  // 윗면 하이라이트
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(x, y + 1, TILE, 2);
  ctx.fillRect(x, y + 17, TILE, 2);
}

// 정적인 배경은 한 번만 그려 두고 매 프레임 복사한다 (성능)
export function createFloorCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const x = col * TILE;
      const y = row * TILE;
      if (isWall(col, row)) drawWallTile(ctx, col, row, x, y);
      else drawFloorTile(ctx, col, row, x, y);
    }
  }

  // 벽 안쪽 그림자
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(TILE, TILE * 2, VIEW_W - TILE * 2, 6);
  ctx.fillRect(TILE, TILE * 2, 6, VIEW_H - TILE * 4);

  // 어두운 던전 분위기를 위한 비네팅
  const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 120, VIEW_W / 2, VIEW_H / 2, 460);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,10,0.65)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  return canvas;
}
