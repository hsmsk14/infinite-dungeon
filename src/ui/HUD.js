import { VIEW_W, VIEW_H } from '../core/Constants.js';
import { requiredXp } from '../systems/Progression.js';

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

export function drawHUD(ctx, game) {
  const player = game.player;
  // 왼쪽 상단: 플레이어 정보
  panel(ctx, 8, 6, 190, 83);
  ctx.fillStyle = '#f0d890';
  ctx.font = FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(player.name + '  LV ' + player.level, 18, 20);
  ctx.textAlign = 'right';
  ctx.fillText(player.gold + ' G', 188, 20);
  bar(ctx, 16, 32, 174, 18, player.hp / player.maxHp, '#b52a2a', 'HP ' + player.hp + '/' + player.maxHp);
  bar(ctx, 16, 54, 174, 18, player.mp / player.maxMp, '#2a52b5', 'MP ' + Math.floor(player.mp) + '/' + player.maxMp);
  ctx.fillStyle = '#443450';
  ctx.fillRect(16, 77, 174, 5);
  ctx.fillStyle = '#d3acff';
  ctx.fillRect(16, 77, 174 * player.xp / requiredXp(player.level), 5);

  // 상단 중앙: 로고와 층수
  panel(ctx, VIEW_W / 2 - 100, 6, 200, 50);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8c860';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('INFINITE DUNGEON', VIEW_W / 2, 24);
  ctx.fillStyle = '#c9c4d8';
  ctx.font = FONT;
  ctx.fillText('FLOOR ' + game.floor, VIEW_W / 2, 43);

  // 오른쪽 상단: 미니맵 영역 (이번 단계는 빈 틀)
  panel(ctx, VIEW_W - 108, 6, 100, 76);
  ctx.fillStyle = '#05040a';
  ctx.fillRect(VIEW_W - 100, 14, 84, 60);
  ctx.fillStyle = '#6a6480';
  ctx.font = '10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MINIMAP', VIEW_W - 58, 44);

  const boss = game.boss;
  if (boss && game.bossSeen) {
    panel(ctx, 272, 86, 256, 31);
    bar(ctx, 278, 92, 244, 19, boss.hp / boss.maxHp, '#9e2549', `${boss.type.name}  P${boss.phase}  ${boss.hp}/${boss.maxHp}`);
  }
  game.notices.forEach(({text, color, time}, i) => {
    const y = 126 + i * 22;
    ctx.globalAlpha = Math.min(1, time * 3);
    ctx.fillStyle = '#0d091aea';
    ctx.fillRect(262, y - 5, 276, 21);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(text, 400, y + 6, 270);
    ctx.globalAlpha = 1;
  });
  if (game.saveFailed) {
    ctx.fillStyle = '#ff9a83';
    ctx.fillText('저장 실패', 400, 195);
  }
  if (game.touch.enabled) return;
  ctx.fillStyle = '#c9c4d8';
  ctx.font = FONT;
  ctx.textAlign = 'left';
  ctx.fillText('WASD / 방향키: 이동', 16, VIEW_H - 34);
}
