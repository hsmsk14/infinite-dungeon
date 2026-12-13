import { VIEW_W, VIEW_H } from '../core/Constants.js';

const FONT = 'bold 11px monospace';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(12,9,20,0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.strokeStyle = '#2a2036';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
}

function bar(ctx, x, y, w, h, ratio, color, label) {
  ctx.fillStyle = '#05040a';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * ratio), h - 2);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * ratio), 2);
  ctx.fillStyle = '#fff';
  ctx.font = FONT;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h / 2 + 1);
}

export function drawHUD(ctx, player) {
  // 왼쪽 상단: 플레이어 정보
  panel(ctx, 8, 6, 190, 76);
  ctx.fillStyle = '#f0d890';
  ctx.font = FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(player.name + '  LV ' + player.level, 18, 20);
  bar(ctx, 16, 32, 174, 18, player.hp / player.maxHp, '#b52a2a', 'HP ' + player.hp + '/' + player.maxHp);
  bar(ctx, 16, 54, 174, 18, player.mp / player.maxMp, '#2a52b5', 'MP ' + player.mp + '/' + player.maxMp);

  // 상단 중앙: 로고와 층수
  panel(ctx, VIEW_W / 2 - 100, 6, 200, 50);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8c860';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('INFINITE DUNGEON', VIEW_W / 2, 24);
  ctx.fillStyle = '#c9c4d8';
  ctx.font = FONT;
  ctx.fillText('FLOOR 1', VIEW_W / 2, 43);

  // 오른쪽 상단: 미니맵 영역 (이번 단계는 빈 틀)
  panel(ctx, VIEW_W - 108, 6, 100, 76);
  ctx.fillStyle = '#05040a';
  ctx.fillRect(VIEW_W - 100, 14, 84, 60);
  ctx.fillStyle = '#6a6480';
  ctx.font = '10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MINIMAP', VIEW_W - 58, 44);

  // 하단: 조작 안내와 스킬 슬롯 자리
  const slotSize = 36;
  const gap = 8;
  const count = 5;
  const totalW = count * slotSize + (count - 1) * gap;
  const startX = VIEW_W / 2 - totalW / 2;
  const slotY = VIEW_H - 52;
  for (let i = 0; i < count; i++) {
    const sx = startX + i * (slotSize + gap);
    panel(ctx, sx, slotY, slotSize, slotSize);
    ctx.fillStyle = '#6a6480';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), sx + slotSize / 2, slotY + slotSize / 2);
  }
  ctx.fillStyle = '#c9c4d8';
  ctx.font = FONT;
  ctx.textAlign = 'left';
  ctx.fillText('WASD / 방향키: 이동', 16, VIEW_H - 34);
}
