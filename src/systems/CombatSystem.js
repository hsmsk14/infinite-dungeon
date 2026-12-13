import { COMBAT } from '../core/Constants.js';
import { hasLineOfSight } from './Pathfinding.js';
import { sound } from './Audio.js';

export const skills = [
  { name: '회전참', cost: 12, cd: 3, radius: 92, color: '#ffc36b', text: '주변 적 전체에 피해' },
  { name: '낙뢰', cost: 18, cd: 5, radius: 230, color: '#86dfff', text: '가장 가까운 적에게 강한 피해' },
  { name: '치유', cost: 24, cd: 12, radius: 42, color: '#91edaf', text: '최대 체력의 일부 회복' },
];

function reachable(p, m, monsters, radius) {
  return m.state !== 'dying' && Math.hypot(m.x - p.x, m.y - p.y) <= radius &&
    hasLineOfSight(monsters.map, p.x, p.y - 5, m.x, m.y - 5, 0);
}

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
  constructor(onKill) {
    this.onKill = onKill;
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
    this.effects = [];
    this.timers = [0, 0, 0];
  }

  // pressed: 이번 프레임에 공격을 새로 눌렀는가, held: 공격을 누르고 있는가
  update(dt, player, monsters, held, pressed) {
    for (let i = 0; i < this.timers.length; i++) this.timers[i] = Math.max(0, this.timers[i] - dt);
    for (const effect of this.effects) effect.t += dt;
    this.effects = this.effects.filter(effect => effect.t < .32);
    if (player.hp > 0) player.mp = Math.min(player.maxMp, player.mp + dt * 2.5);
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
      if (d < best && reachable(player, m, monsters, range)) {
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
      if (!reachable(player, m, monsters, range)) continue;
      if (d > 14) {
        const dot = (dx * dir.x + dy * dir.y) / d;
        if (dot < COMBAT.attackArcCos) continue;
      }
      this.hit(player, m, player.atk - 3 + Math.floor(Math.random() * 7));
    }

    this.swing = { x: player.x, y: player.y - 12, angle: Math.atan2(dir.y, dir.x), t: 0 };
    sound.play('attack');
    return true;
  }

  hit(p, m, dmg) {
    const killed = m.takeDamage(dmg, p.x, p.y);
    sound.play('hit');
    this.addText(m.x, m.y - m.type.barY, '-' + dmg, killed ? '#ffd24a' : '#ffffff');
    if (killed) {
      this.effects.push({ x: m.x, y: m.y - 12, radius: 24, color: '#ffcf68', t: 0 });
      this.kills++;
      this.onKill(m);
    }
  }

  cast(i, p, monsters) {
    const skill = skills[i];
    if (this.timers[i] > 0) return '재사용 대기 중';
    if (p.mp < skill.cost) return '마나 부족';
    const rank = p.ranks[i];
    let targets = [];
    if (i === 2) {
      if (p.hp >= p.maxHp) return '체력이 가득 찼습니다';
    } else {
      targets = monsters.list.filter(m => reachable(p, m, monsters, skill.radius));
      if (!targets.length) return '사거리 안에 적이 없습니다';
      if (i === 1) {
        const distance = m => Math.hypot(m.x - p.x, m.y - p.y);
        targets = [targets.sort((a, b) => distance(a) - distance(b))[0]];
      }
    }
    p.mp -= skill.cost;
    this.timers[i] = skill.cd;
    if (i === 2) {
      const heal = Math.min(p.maxHp - p.hp, Math.ceil(p.maxHp * (.22 + .04 * rank)));
      p.hp += heal;
      this.addText(p.x, p.y - 36, '+' + heal, skill.color);
    }
    const center = i === 1 ? targets[0] : p;
    this.effects.push({ x: center.x, y: center.y - 8, radius: i === 1 ? 32 : skill.radius, color: skill.color, t: 0, bolt: i === 1 });
    sound.play('skill' + i);
    const damage = Math.round(p.atk * (i === 0 ? 1.5 : 2.9) * (1 + .2 * rank));
    for (const m of targets) this.hit(p, m, damage);
  }

  // 몬스터에게 맞았을 때. 실제로 피해가 들어가면 true.
  hurtPlayer(player, dmg) {
    if (this.invuln > 0 || player.hp <= 0) return false;
    dmg = Math.max(1, Math.round(dmg * 20 / (20 + player.def)));
    player.hp = Math.max(0, player.hp - dmg);
    this.invuln = COMBAT.invuln;
    this.shake = 0.2;
    this.addText(player.x, player.y - 40, '-' + dmg, '#ff5a5a');
    sound.play('hurt');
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
    ctx.save();
    for (const e of this.effects) {
      const k = e.t / .32;
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = e.color;
      if (e.bolt) ctx.fillRect(e.x - 3, e.y - 140, 6, 140);
      for (let i = 0; i < 28; i++) {
        const a = i * Math.PI / 14;
        ctx.fillRect(Math.round(e.x + k * e.radius * Math.cos(a)), Math.round(e.y + k * e.radius * Math.sin(a)), 5, 5);
      }
    }
    ctx.restore();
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
