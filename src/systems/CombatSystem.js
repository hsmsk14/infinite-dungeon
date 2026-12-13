import { COMBAT } from '../core/Constants.js';

const FACE = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

function dirName(dx, dy) {
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
}

// 플레이어 공격, 피격 처리, 데미지 숫자, 화면 흔들림을 담당한다
export class CombatSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.cooldown = 0;
    this.buffer = 0; // 선입력 남은 시간
    this.invuln = 0; // 플레이어 무적 남은 시간
    this.shake = 0;
    this.swing = null; // 공격 이펙트
    this.texts = []; // 떠오르는 데미지 숫자
    this.kills = 0;
  }

  // pressed: 이번 프레임에 공격을 새로 눌렀는가, held: 공격을 누르고 있는가
  update(dt, player, monsters, held, pressed) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.shake = Math.max(0, this.shake - dt);
    this.buffer = pressed ? COMBAT.bufferTime : Math.max(0, this.buffer - dt);

    if (player.hp > 0 && (held || this.buffer > 0)) {
      if (this.tryAttack(player, monsters)) this.buffer = 0;
    }

    if (this.swing) {
      this.swing.t += dt;
      if (this.swing.t >= COMBAT.slashTime) this.swing = null;
    }
    for (const t of this.texts) t.age += dt;
    this.texts = this.texts.filter((t) => t.age < t.life);
  }

  // 공격 실행: 가장 가까운 몬스터를 자동 조준하고, 앞쪽 부채꼴 안의 몬스터를 모두 때린다
  tryAttack(player, monsters) {
    if (this.cooldown > 0) return false;
    this.cooldown = COMBAT.cooldown;

    const range = COMBAT.attackRange;
    let target = null;
    let best = Infinity;
    for (const m of monsters.list) {
      if (m.state === 'dying') continue;
      const d = Math.hypot(m.x - player.x, m.y - player.y);
      if (d <= range && d < best) {
        best = d;
        target = m;
      }
    }

    let dir = FACE[player.dir];
    if (target && best > 0.001) {
      dir = { x: (target.x - player.x) / best, y: (target.y - player.y) / best };
      player.dir = dirName(dir.x, dir.y);
    }

    for (const m of monsters.list) {
      if (m.state === 'dying') continue;
      const dx = m.x - player.x;
      const dy = m.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d > range) continue;
      if (d > 14) {
        const dot = (dx * dir.x + dy * dir.y) / d;
        if (dot < COMBAT.attackArcCos) continue;
      }
      const dmg = COMBAT.damageMin + Math.floor(Math.random() * (COMBAT.damageMax - COMBAT.damageMin + 1));
      const killed = m.takeDamage(dmg, player.x, player.y);
      this.addText(m.x, m.y - m.type.barY, '-' + dmg, killed ? '#ffd24a' : '#ffffff');
      if (killed) this.kills++;
    }

    this.swing = { x: player.x, y: player.y - 12, angle: Math.atan2(dir.y, dir.x), t: 0 };
    return true;
  }

  // 몬스터에게 맞았을 때. 실제로 피해가 들어가면 true.
  hurtPlayer(player, dmg) {
    if (this.invuln > 0 || player.hp <= 0) return false;
    player.hp = Math.max(0, player.hp - dmg);
    this.invuln = COMBAT.invuln;
    this.shake = 0.2;
    this.addText(player.x, player.y - 40, '-' + dmg, '#ff5a5a');
    return true;
  }

  addText(x, y, text, color) {
    this.texts.push({ x, y, text, color, age: 0, life: 0.7 });
  }

  // 화면 흔들림 (정수 픽셀)
  shakeOffset() {
    if (this.shake <= 0) return { x: 0, y: 0 };
    return {
      x: Math.round((Math.random() * 2 - 1) * 2),
      y: Math.round((Math.random() * 2 - 1) * 2),
    };
  }

  // 월드 좌표계(카메라 이동이 적용된 상태)에서 그린다
  drawWorld(ctx) {
    if (this.swing) {
      const s = this.swing;
      const k = s.t / COMBAT.slashTime;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = '#fff6d0';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 38, s.angle - 1.0, s.angle - 1.0 + 2.0 * Math.min(1, k * 1.6 + 0.2));
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#000000';
    for (const t of this.texts) {
      const k = t.age / t.life;
      ctx.globalAlpha = 1 - k * k;
      const tx = Math.round(t.x);
      const ty = Math.round(t.y - 24 * k);
      ctx.strokeText(t.text, tx, ty);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, tx, ty);
    }
    ctx.restore();
  }
}
