import { TILE, VIEW_W, VIEW_H, TILE_TYPE } from '../core/Constants.js';
import { hash2 } from '../utils/Math.js';
import { getTile } from './DungeonMap.js';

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

// 바닥과 맞닿지 않은 벽 안쪽은 어두운 단색으로 처리
function drawDeepWall(ctx, x, y) {
  ctx.fillStyle = '#0b0910';
  ctx.fillRect(x, y, TILE, TILE);
}

// 기둥 장애물
function drawPillar(ctx, col, row, x, y) {
  drawFloorTile(ctx, col, row, x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(x + 4, y + 24, 24, 6);
  ctx.fillStyle = '#3d3a50';
  ctx.fillRect(x + 6, y + 4, 20, 24);
  ctx.fillStyle = '#55506b';
  ctx.fillRect(x + 6, y + 4, 6, 24);
  ctx.fillStyle = '#2a2638';
  ctx.fillRect(x + 22, y + 4, 4, 24);
  ctx.fillStyle = '#6a6484';
  ctx.fillRect(x + 4, y + 2, 24, 4);
  ctx.fillStyle = '#2a2638';
  ctx.fillRect(x + 4, y + 26, 24, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x + 14, y + 10, 2, 2);
  ctx.fillRect(x + 16, y + 12, 2, 2);
  ctx.fillRect(x + 16, y + 16, 2, 4);
}

// 던전 출입구: 벽에 박힌 아치형 문
function drawEntrance(ctx, col, row, x, y) {
  drawWallTile(ctx, col, row, x, y);
  ctx.fillStyle = '#6a6484';
  ctx.fillRect(x + 2, y, 28, TILE);
  ctx.fillStyle = '#3a3550';
  ctx.fillRect(x + 4, y + 2, 24, 30);
  ctx.fillStyle = '#05030a';
  ctx.fillRect(x + 7, y + 9, 18, 23);
  ctx.fillRect(x + 9, y + 6, 14, 3);
  ctx.fillRect(x + 11, y + 4, 10, 2);
  ctx.fillStyle = '#e8c860';
  ctx.fillRect(x + 14, y + 1, 4, 4);
  ctx.fillStyle = 'rgba(232,120,40,0.35)';
  ctx.fillRect(x + 9, y + 24, 14, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(x + 2, y, 2, TILE);
}

function isWallLike(t) {
  return t === TILE_TYPE.WALL || t === TILE_TYPE.ENTRANCE;
}

function isOpen(t) {
  return t === TILE_TYPE.FLOOR || t === TILE_TYPE.PILLAR;
}

function touchesOpen(map, col, row) {
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (isOpen(getTile(map, col + dc, row + dr))) return true;
    }
  }
  return false;
}

// 맵 전체를 한 번만 그려 두고, 매 프레임 카메라 영역만 복사한다 (성능)
export function createMapCanvas(map) {
  const canvas = document.createElement('canvas');
  canvas.width = map.cols * TILE;
  canvas.height = map.rows * TILE;
  const ctx = canvas.getContext('2d');

  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      const x = col * TILE;
      const y = row * TILE;
      const t = getTile(map, col, row);
      if (t === TILE_TYPE.FLOOR) drawFloorTile(ctx, col, row, x, y);
      else if (t === TILE_TYPE.PILLAR) drawPillar(ctx, col, row, x, y);
      else if (t === TILE_TYPE.ENTRANCE) drawEntrance(ctx, col, row, x, y);
      else if (touchesOpen(map, col, row)) drawWallTile(ctx, col, row, x, y);
      else drawDeepWall(ctx, x, y);
    }
  }

  // 벽 옆 바닥에 그림자
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      if (getTile(map, col, row) !== TILE_TYPE.FLOOR) continue;
      const x = col * TILE;
      const y = row * TILE;
      if (isWallLike(getTile(map, col, row - 1))) ctx.fillRect(x, y, TILE, 6);
      if (isWallLike(getTile(map, col - 1, row))) ctx.fillRect(x, y, 6, TILE);
    }
  }

  return canvas;
}

// 어두운 던전 분위기를 위한 화면 비네팅 (화면 고정, 한 번만 생성)
export function createVignetteCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 120, VIEW_W / 2, VIEW_H / 2, 460);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,10,0.65)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  return canvas;
}
