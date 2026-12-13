import { TILE, MONSTER, MONSTER_TYPES } from '../core/Constants.js';
import { moveWithCollision } from '../systems/CollisionSystem.js';
import { hasLineOfSight } from '../systems/Pathfinding.js';

// 몬스터: 위치(x, y)는 발 중앙 기준 (플레이어와 같음)
// 상태: idle(배회) -> chase(추적) -> windup(공격 준비) -> chase ... / dying(사망 연출)
export class Monster {
  constructor(id, typeId, x, y, floor = 1, elite = false) {
    this.id = id;
    this.typeId = typeId;
    this.elite = elite;
    this.boss = typeId === 'guardian' || typeId === 'oracle';
    this.turn = 0;
    this.burst = 0;
    this.zones = [];
    this.type = { ...MONSTER_TYPES[typeId] };
    this.type.hp = Math.round(this.type.hp * (1 + .18 * (floor - 1)) * (elite ? 1.8 : 1));
    this.type.damage = Math.round((this.type.damage + (floor - 1) * 1.15) * (elite ? 1.4 : 1));
    this.type.speed *= 1 + Math.min(.35, (floor - 1) * .025);
    this.x = x;
    this.y = y;
    this.homeX = x;
    this.homeY = y;
    this.hp = this.type.hp;
    this.maxHp = this.type.hp;
    this.state = 'idle';
    this.facing = 1; // 1 = 오른쪽, -1 = 왼쪽
    this.moving = false;
    this.animTime = Math.random() * 10;
    this.hitFlash = 0;
    this.stun = 0;
    this.kx = 0; // 넉백 속도
    this.ky = 0;
    this.attackCd = 0;
    this.windupTimer = 0;
    this.deathTime = 0;
    this.wanderTimer = Math.random() * 2;
    this.wx = 0;
    this.wy = 0;
  }

  // 피해를 입힌다. 죽으면 true.
  takeDamage(dmg, fromX, fromY) {
    if (this.state === 'dying') return false;
    this.hp = Math.max(0, this.hp - dmg);
    this.hitFlash = MONSTER.hitFlash;
    const dx = this.x - fromX;
    const dy = this.y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    this.kx = (dx / d) * MONSTER.knockback;
    this.ky = (dy / d) * MONSTER.knockback;
    this.stun = MONSTER.stun;
    if (this.hp <= 0) {
      this.state = 'dying';
      this.deathTime = 0;
      return true;
    }
    if (this.boss || this.elite) {
      this.stun = this.kx = this.ky = 0;
      if (this.state === 'idle') this.state = 'chase';
    } else if (this.state !== 'windup') this.state = 'chase';
    return false;
  }

  get phase() { return this.boss && this.hp <= this.maxHp / 2 ? 2 : 1; }

  // 경고 표시와 실제 판정에 같은 영역을 사용한다.
  prepare(p) {
    const circle = (x, y, r) => ({ x, y, r });
    const at = r => circle(p.x, p.y, r);
    const self = r => circle(this.x, this.y, r);
    const enraged = this.phase === 2;
    this.turn++;
    this.windupTimer = this.type.windup * (enraged ? .82 : 1);
    switch (this.typeId) {
      case 'oracle': {
        this.zones = [at(42)];
        const count = enraged ? 8 : 4;
        for (let i = 0; i < count; i++) {
          const a = (i / count + this.turn / 16) * Math.PI * 2;
          this.zones.push(circle(p.x + 90 * Math.cos(a), p.y + 90 * Math.sin(a), 31));
        }
        break;
      }
      case 'guardian': {
        if (this.turn % 2 === 0) this.zones = [self(enraged ? 112 : 78)];
        else {
          const a = Math.atan2(p.y - this.y, p.x - this.x);
          this.zones = Array.from({ length: enraged ? 8 : 6 }, (_, i) =>
            circle(this.x + i * 29 * Math.cos(a), this.y + i * 29 * Math.sin(a), enraged ? 48 : 35));
        }
        break;
      }
      case 'shade': this.zones = [at(35)]; break;
      case 'slime': this.zones = [self(36)]; break;
      default: this.zones = [at(24)];
    }
  }

  // w = { player, map, flow, onHitPlayer }
  update(dt, w) {
    this.animTime += dt;
    this.burst = Math.max(0, this.burst - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.state === 'dying') {
      this.deathTime += dt;
      return;
    }
    this.attackCd = Math.max(0, this.attackCd - dt);
    const x0 = this.x;
    const y0 = this.y;

    // 넉백
    if (this.kx !== 0 || this.ky !== 0) {
      moveWithCollision(this, this.kx * dt, this.ky * dt, w.map);
      const decay = Math.exp(-10 * dt);
      this.kx *= decay;
      this.ky *= decay;
      if (Math.abs(this.kx) < 5 && Math.abs(this.ky) < 5) {
        this.kx = 0;
        this.ky = 0;
      }
    }
    if (this.stun > 0) {
      this.stun -= dt;
      this.moving = false;
      return;
    }

    const p = w.player;
    const alive = p.hp > 0;
    const dx = p.x - this.x;
    const dy = p.y - this.y;
    const dist = Math.hypot(dx, dy);
    const t = this.type;

    if (this.state === 'idle') {
      if (alive && dist <= t.aggroRange && hasLineOfSight(w.map, this.x, this.y - 5, p.x, p.y - 5)) {
        this.state = 'chase';
      } else {
        this.wander(dt, w.map);
      }
    } else if (this.state === 'chase') {
      if (!alive || dist > t.aggroRange * MONSTER.loseRangeMul) {
        this.state = 'idle';
      } else if (dist <= t.attackRange && this.attackCd <= 0 && hasLineOfSight(w.map, this.x, this.y - 5, p.x, p.y - 5, 0)) {
        this.state = 'windup';
        this.prepare(p);
        this.facing = dx < 0 ? -1 : 1;
      } else if (this.typeId === 'shade' && dist < 74 && this.attackCd > 0) {
        this.step(-dx / (dist || 1), -dy / (dist || 1), t.speed * dt, w.map);
      } else if (dist > t.attackRange * 0.7 || !hasLineOfSight(w.map, this.x, this.y - 5, p.x, p.y - 5, 0)) {
        this.chaseMove(dt, w, dx, dy);
      }
    } else if (this.state === 'windup') {
      this.windupTimer -= dt;
      if (Math.abs(dx) > 1) this.facing = dx < 0 ? -1 : 1;
      if (this.windupTimer <= 0) {
        // 준비 동안 플레이어가 멀리 피했으면 헛스윙
        if (alive && this.zones.some(z => Math.hypot(p.x - z.x, p.y - z.y) <= z.r) &&
            hasLineOfSight(w.map, this.x, this.y - 5, p.x, p.y - 5, 0)) w.onHitPlayer(this);
        this.attackCd = t.cooldown * (this.phase === 2 ? .58 : 1);
        this.burst = .18;
        this.state = 'chase';
      }
    }

    this.moving = Math.hypot(this.x - x0, this.y - y0) > 0.05;
  }

  // 시야가 트이면 직선으로, 벽에 막히면 BFS 거리 지도를 따라 돌아서 추적한다
  chaseMove(dt, w, dx, dy) {
    const p = w.player;
    let tx = p.x;
    let ty = p.y;
    if (!hasLineOfSight(w.map, this.x, this.y - 5, p.x, p.y - 5)) {
      const col = Math.floor(this.x / TILE);
      const row = Math.floor((this.y - 5) / TILE);
      const next = w.flow.nextStep(col, row);
      if (next) {
        tx = next.col * TILE + TILE / 2;
        ty = next.row * TILE + TILE / 2 + 5;
      }
    }
    const mx = tx - this.x;
    const my = ty - this.y;
    const d = Math.hypot(mx, my);
    if (d < 0.5) return;
    this.step(mx / d, my / d, Math.min(this.type.speed * dt, d), w.map);
  }

  // 단위 방향(dirX, dirY)으로 distance만큼 이동 (벽 충돌 적용)
  step(dirX, dirY, distance, map) {
    moveWithCollision(this, dirX * distance, dirY * distance, map);
    if (Math.abs(dirX) > 0.2) this.facing = dirX < 0 ? -1 : 1;
  }

  // 평소에는 시작 위치 근처를 천천히 어슬렁거린다
  wander(dt, map) {
    this.wanderTimer -= dt;
    if (this.wanderTimer <= 0) {
      this.wanderTimer = 1 + Math.random() * 2;
      const hx = this.homeX - this.x;
      const hy = this.homeY - this.y;
      const away = Math.hypot(hx, hy);
      const a = away > MONSTER.wanderRadius ? Math.atan2(hy, hx) : Math.random() * Math.PI * 2;
      const stand = away <= MONSTER.wanderRadius && Math.random() < 0.4;
      this.wx = stand ? 0 : Math.cos(a);
      this.wy = stand ? 0 : Math.sin(a);
    }
    if (this.wx !== 0 || this.wy !== 0) {
      this.step(this.wx, this.wy, this.type.speed * 0.35 * dt, map);
    }
  }

  // 임시 픽셀 아트를 코드로 그린다. (플레이어와 같은 16x16 도트, 1도트 = 2픽셀)
  draw(ctx) {
    const u = this.boss ? 3 : 2;
    const dying = this.state === 'dying';
    const ox = Math.round(this.x) - 8 * u;
    let oy = Math.round(this.y) - 16 * u;

    ctx.save();
    if (dying) {
      const k = Math.min(1, this.deathTime / MONSTER.deathTime);
      ctx.globalAlpha = 1 - k;
      oy += Math.round(k * 8);
    }

    // 공격 준비: 바닥에 붉은 경고 범위가 점점 진해진다
    if (this.state === 'windup' || this.burst > 0) {
      ctx.strokeStyle = this.burst > 0 ? '#ffe8bc' : '#ff655c';
      ctx.fillStyle = this.burst > 0 ? '#ffad524d' : '#ed333322';
      for (const z of this.zones) {
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    const flash = this.hitFlash > 0;
    const face = this.facing;
    const rect = (px, py, w, h, color) => {
      const x0 = face < 0 ? 16 - px - w : px;
      ctx.fillStyle = flash ? '#ffffff' : color;
      ctx.fillRect(ox + x0 * u, oy + py * u, w * u, h * u);
    };

    // 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(ox + 4 * u, oy + 15 * u, 8 * u, u);

    if (this.typeId === 'slime') this.drawSlime(rect);
    else if (this.typeId === 'goblin') this.drawGoblin(rect);
    else {
      const color = this.typeId === 'guardian' ? '#c86535' : this.boss ? '#984ae3' : '#538bb6';
      rect(3, 6, 10, 8, '#211930');
      rect(4, 3, 8, 9, color);
      rect(5, 5, 6, 4, '#161424');
      rect(6, 6, 4, 1, this.phase === 2 ? '#ff5035' : '#89fff7');
      for (const x of [2, 11]) rect(x, 9, 3, 5, color);
      if (this.boss) for (const x of [3, 7, 11]) rect(x, 0, 2, 4, '#f6c459');
    }
    if (this.elite) {
      rect(6, -2, 4, 2, '#ffc440');
      rect(7, -3, 2, 4, '#fff9b3');
    }
    ctx.restore();
  }

  drawSlime(rect) {
    const windup = this.state === 'windup';
    const squash = windup ? -1 : Math.round(Math.sin(this.animTime * 5));
    const top = 9 - squash;
    const body = windup ? '#d0603a' : '#4fbf5a';
    const light = windup ? '#f0a070' : '#8fe89a';
    const dark = windup ? '#8a3a20' : '#2e7a3a';
    rect(5, top - 1, 6, 1, body);
    rect(4, top, 8, 2, body);
    rect(3, top + 2, 10, 14 - (top + 2), body);
    rect(3, 14, 10, 1, dark);
    rect(5, top, 2, 1, light);
    rect(5, top + 2, 2, 2, '#10151a');
    rect(9, top + 2, 2, 2, '#10151a');
  }

  drawGoblin(rect) {
    const windup = this.state === 'windup';
    const f = this.moving ? Math.floor(this.animTime / 0.15) % 2 : 0;
    // 다리
    rect(5, 12 + (f ? 1 : 0), 2, 3 - (f ? 1 : 0), '#3a2a1a');
    rect(9, 12 + (f ? 0 : 1), 2, 3 - (f ? 0 : 1), '#3a2a1a');
    // 몸통
    rect(4, 7, 8, 5, '#7a4a2a');
    rect(5, 8, 6, 3, '#9a6a3a');
    rect(4, 11, 8, 1, '#4a2a14');
    // 머리와 귀
    rect(4, 1, 8, 6, '#6fae3f');
    rect(2, 2, 2, 2, '#6fae3f');
    rect(12, 2, 2, 2, '#6fae3f');
    const eye = windup ? '#ff4a4a' : '#ffe14a';
    rect(5, 3, 2, 1, eye);
    rect(9, 3, 2, 1, eye);
    rect(6, 5, 4, 1, '#2a1a10');
    // 단검: 공격 준비 때는 위로 치켜든다
    if (windup) {
      rect(12, 2, 1, 6, '#cfd3dc');
      rect(11, 8, 3, 1, '#8a6d2f');
    } else {
      rect(12, 9, 1, 4, '#cfd3dc');
      rect(11, 8, 3, 1, '#8a6d2f');
    }
  }

  // 머리 위 HP 바 (맞았거나 전투 중일 때만 표시)
  drawBar(ctx) {
    if (this.state === 'dying') return;
    const show = this.hp < this.maxHp || this.state === 'chase' || this.state === 'windup';
    if (!show) return;
    const w = 26;
    const h = 5;
    const bx = Math.round(this.x - w / 2);
    const by = Math.round(this.y - this.type.barY);
    const fill = Math.round(w * (this.hp / this.maxHp));
    ctx.fillStyle = '#05040a';
    ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
    ctx.fillStyle = '#5a1818';
    ctx.fillRect(bx, by, w, h);
    ctx.fillStyle = this.elite ? '#ffc440' : '#d83a3a';
    ctx.fillRect(bx, by, fill, h);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(bx, by, fill, 1);
    if (this.state === 'windup') {
      ctx.fillStyle = '#ffd24a';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', Math.round(this.x), by - 8);
    }
  }
}
