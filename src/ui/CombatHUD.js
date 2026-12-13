import { VIEW_W, VIEW_H, COMBAT } from '../core/Constants.js';

const FONT = 'bold 11px monospace';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(12,9,20,0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

// 피격 시 화면이 붉게 번쩍인다 (HUD 아래에 그린다)
export function drawHurtFlash(ctx, combat, player) {
  if (player.hp <= 0 || combat.invuln <= 0 || combat.shake <= 0) return;
  const a = (0.3 * combat.invuln) / COMBAT.invuln;
  ctx.fillStyle = 'rgba(190,20,20,' + a.toFixed(3) + ')';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// 몬스터 수/처치 수, 조작 안내, 사망 화면 (HUD 위에 그린다)
export function drawCombatHUD(ctx, game) {
  const alive = game.monsters.aliveCount;
  panel(ctx, VIEW_W / 2 - 100, 60, 200, 22);
  ctx.font = FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (alive === 0) {
    ctx.fillStyle = '#8fe89a';
    ctx.fillText('ALL CLEAR!', VIEW_W / 2, 72);
  } else {
    ctx.fillStyle = '#f0d890';
    ctx.fillText('MONSTER ' + alive + '   KILL ' + game.combat.kills, VIEW_W / 2, 72);
  }

  if (!game.touch.enabled) {
    ctx.fillStyle = '#c9c4d8';
    ctx.textAlign = 'left';
    ctx.fillText('SPACE / J / K / 클릭: 공격', 16, VIEW_H - 20);
    ctx.textAlign = 'right';
    ctx.fillText('SHIFT / L: 대시', VIEW_W - 16, VIEW_H - 34);
    ctx.fillText('E: 사용   ESC: 일시정지', VIEW_W - 16, VIEW_H - 20);
  }

  if (game.state === 'dead') {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d83a3a';
    ctx.font = 'bold 36px monospace';
    ctx.fillText('YOU DIED', VIEW_W / 2, 110);
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#e8e0f0';
    ctx.fillText(`도달 ${game.floor}층   LV ${game.player.level}   처치 ${game.combat.kills}`, VIEW_W / 2, 158);
    const best = game.best;
    if (best) {
      ctx.font = 'bold 13px monospace';
      ctx.fillStyle = '#c9c4d8';
      ctx.fillText(`최고 기록  ${best.floor}층 · 처치 ${best.kills}`, VIEW_W / 2, 190);
    }
    if (game.newBest) {
      ctx.font = 'bold 18px monospace';
      ctx.fillStyle = '#ffd24a';
      ctx.fillText('신기록!', VIEW_W / 2, 222);
    }
    if (game.deadTime >= COMBAT.restartDelay) {
      ctx.fillStyle = '#f0d890';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(
        game.touch.enabled ? '오른쪽 화면을 터치해 다시 시작' : 'SPACE / J / 클릭: 다시 시작',
        VIEW_W / 2,
        276
      );
    }
  }
}
