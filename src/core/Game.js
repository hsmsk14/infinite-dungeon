import { VIEW_W, VIEW_H, MAP_W, MAP_H, DUNGEON_SEED, COMBAT, DASH, PLAYER } from './Constants.js';
import { Input } from './Input.js';
import { Camera } from './Camera.js';
import { Player } from '../entities/Player.js';
import { generateDungeon } from '../world/DungeonMap.js';
import { createMapCanvas, createVignetteCanvas } from '../world/Floor.js';
import { moveWithCollision } from '../systems/CollisionSystem.js';
import { FlowField } from '../systems/Pathfinding.js';
import { MonsterSystem } from '../systems/MonsterSystem.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { Minimap } from '../ui/Minimap.js';
import { TouchControls } from '../ui/TouchControls.js';
import { drawHUD } from '../ui/HUD.js';
import { drawHurtFlash, drawCombatHUD } from '../ui/CombatHUD.js';
import { clamp, normalize } from '../utils/Math.js';

const FACE = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input();

    // 던전 맵과 렌더링용 캔버스 (한 번만 생성)
    this.map = generateDungeon(DUNGEON_SEED);
    this.mapCanvas = createMapCanvas(this.map);
    this.vignette = createVignetteCanvas();

    // 플레이어는 출입구 바로 앞에서 시작
    this.player = new Player();
    this.player.x = this.map.spawn.x;
    this.player.y = this.map.spawn.y;
    this.player.dir = 'down';

    this.camera = new Camera(MAP_W, MAP_H);
    this.camera.snapTo(this.player.x, this.player.y - 16);
    this.minimap = new Minimap(this.map);
    this.minimap.update(this.player, 0);

    // 3주 차: 몬스터, 전투, 터치 조작
    this.state = 'playing'; // playing | dead
    this.deadTime = 0;
    this.flow = new FlowField(this.map);
    this.monsters = new MonsterSystem(this.map);
    this.combat = new CombatSystem();
    this.touch = new TouchControls(canvas, this.input);

    // 4주 차: 대시, 모바일/PC 모드 선택
    this.mode = null; // 'mobile' | 'pc'
    this.dash = { t: 0, cd: 0, x: 0, y: 1 };

    this.lastTime = 0;
    this.loop = this.loop.bind(this);

    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  // 시작 화면에서 고른 조작 모드를 적용한다
  setMode(mode) {
    this.mode = mode === 'mobile' ? 'mobile' : 'pc';
    this.touch.setMode(this.mode);
    this.input.clear();
  }

  start() {
    requestAnimationFrame((t) => {
      this.lastTime = t;
      requestAnimationFrame(this.loop);
    });
  }

  // 창 크기에 맞춰 화면 비율(800x448)을 유지하며 고해상도에서도 선명하게 맞춘다
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
    const cssW = Math.floor(VIEW_W * scale);
    const cssH = Math.floor(VIEW_H * scale);
    this.canvas.style.width = cssW + 'px';
    this.canvas.style.height = cssH + 'px';
    this.canvas.width = Math.max(1, Math.round(cssW * dpr));
    this.canvas.height = Math.max(1, Math.round(cssH * dpr));
    this.renderScale = this.canvas.width / VIEW_W;
  }

  loop(time) {
    const dt = Math.min((time - this.lastTime) / 1000, 0.05); // 탭 전환 후 순간이동 방지
    this.lastTime = time;
    this.update(dt);
    this.render();
    requestAnimationFrame(this.loop);
  }

  // 몬스터 갱신에 넘기는 정보
  worldInfo() {
    return {
      player: this.player,
      map: this.map,
      flow: this.flow,
      onHitPlayer: (m) => this.combat.hurtPlayer(this.player, m.type.damage),
    };
  }

  update(dt) {
    if (this.state === 'dead') {
      this.updateDead(dt);
      return;
    }

    const p = this.player;
    const prevX = p.x;
    const prevY = p.y;

    // 대시 쿨다운/입력 처리
    this.dash.cd = Math.max(0, this.dash.cd - dt);
    if (this.input.consumeDash()) this.startDash();

    if (this.dash.t > 0) {
      // 대시 중: 입력과 상관없이 대시 방향으로 빠르게 이동한다
      this.dash.t = Math.max(0, this.dash.t - dt);
      p.x += this.dash.x * DASH.speed * dt;
      p.y += this.dash.y * DASH.speed * dt;
      p.moving = true;
      p.animTime += dt;
      p.frame = Math.floor(p.animTime / PLAYER.walkFrameTime) % 2;
      p.dir = Math.abs(this.dash.x) > Math.abs(this.dash.y)
        ? (this.dash.x > 0 ? 'right' : 'left')
        : this.dash.y > 0 ? 'down' : 'up';
    } else {
      // 기존 이동 로직(입력, 대각선 보정, 방향, 애니메이션)을 그대로 사용한다
      p.update(dt, this.input);

      // 터치 조이스틱은 아날로그 값이라, 방향은 더 큰 축 기준으로 정한다
      if (p.moving && this.input.isTouchSteering()) {
        const a = this.input.touchAxis;
        p.dir = Math.abs(a.x) > Math.abs(a.y) ? (a.x > 0 ? 'right' : 'left') : a.y > 0 ? 'down' : 'up';
      }
    }

    // 이동량을 벽/장애물 충돌 판정으로 다시 적용한다
    const dx = p.x - prevX;
    const dy = p.y - prevY;
    p.x = prevX;
    p.y = prevY;
    moveWithCollision(p, dx, dy, this.map);

    // 전투: 플레이어 공격 -> 몬스터 AI/공격
    const pressed = this.input.consumePress();
    const held = this.input.isAttackHeld();
    this.flow.update(p.x, p.y - 5);
    this.combat.update(dt, p, this.monsters, held, pressed);
    this.monsters.update(dt, this.worldInfo());

    if (p.hp <= 0) {
      this.state = 'dead';
      this.deadTime = 0;
      p.moving = false;
      p.frame = 0;
    }

    this.camera.follow(p.x, p.y - 16, dt);
    this.minimap.update(p, dt);
  }

  // 대시 시작: 입력 방향(없으면 바라보는 방향)으로 짧게 돌진하며 무적
  startDash() {
    if (this.dash.cd > 0 || this.dash.t > 0) return;
    const axis = this.input.getAxis();
    const v = normalize(axis.x, axis.y);
    let dx = v.x;
    let dy = v.y;
    if (dx === 0 && dy === 0) {
      const f = FACE[this.player.dir] || FACE.down;
      dx = f.x;
      dy = f.y;
    }
    this.dash.x = dx;
    this.dash.y = dy;
    this.dash.t = DASH.time;
    this.dash.cd = DASH.cooldown;
    this.combat.invuln = Math.max(this.combat.invuln, DASH.time + 0.06);
  }

  // 사망 상태: 플레이어는 움직이지 못하고, 잠시 뒤 공격 입력으로 다시 시작한다
  updateDead(dt) {
    this.deadTime += dt;
    const pressed = this.input.consumePress();
    const dashPressed = this.input.consumeDash();
    this.combat.update(dt, this.player, this.monsters, false, false);
    this.monsters.update(dt, this.worldInfo()); // 플레이어가 죽으면 몬스터는 배회로 돌아간다
    this.camera.follow(this.player.x, this.player.y - 16, dt);
    if ((pressed || dashPressed) && this.deadTime >= COMBAT.restartDelay) this.restart();
  }

  restart() {
    const p = this.player;
    p.hp = p.maxHp;
    p.mp = p.maxMp;
    p.x = this.map.spawn.x;
    p.y = this.map.spawn.y;
    p.dir = 'down';
    p.moving = false;
    this.monsters = new MonsterSystem(this.map);
    this.flow = new FlowField(this.map);
    this.combat.reset();
    this.dash.t = 0;
    this.dash.cd = 0;
    this.state = 'playing';
    this.camera.snapTo(p.x, p.y - 16);
    this.minimap.update(p, 0);
  }

  render() {
    const ctx = this.ctx;
    const p = this.player;
    ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    // 픽셀이 흐려지지 않도록 카메라 좌표는 정수로 맞춘다 (피격 시 살짝 흔들림)
    const shake = this.combat.shakeOffset();
    const cx = clamp(Math.round(this.camera.x) + shake.x, 0, MAP_W - VIEW_W);
    const cy = clamp(Math.round(this.camera.y) + shake.y, 0, MAP_H - VIEW_H);

    // 월드: 맵 + 플레이어 + 몬스터
    ctx.drawImage(this.mapCanvas, cx, cy, VIEW_W, VIEW_H, 0, 0, VIEW_W, VIEW_H);
    ctx.save();
    ctx.translate(-cx, -cy);

    // 발 위치(y) 순서로 그려 앞뒤 관계를 맞춘다. 화면 밖 몬스터는 건너뛴다.
    const visible = this.monsters.list.filter(
      (m) => m.x > cx - 40 && m.x < cx + VIEW_W + 40 && m.y > cy - 40 && m.y < cy + VIEW_H + 80
    );
    const drawList = [];
    drawList.push({
      y: p.y,
      draw: () => {
        const dead = this.state === 'dead';
        const blink = this.combat.invuln > 0 && Math.floor(this.combat.invuln * 20) % 2 === 0;
        ctx.globalAlpha = dead ? 0.5 : blink ? 0.45 : 1;
        p.draw(ctx);
        ctx.globalAlpha = 1;
      },
    });
    for (const m of visible) drawList.push({ y: m.y, draw: () => m.draw(ctx) });
    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();
    for (const m of visible) m.drawBar(ctx);
    this.combat.drawWorld(ctx);
    ctx.restore();

    // 화면 고정 요소: 비네팅, 피격 효과, HUD, 미니맵, 전투 HUD, 터치 UI
    ctx.drawImage(this.vignette, 0, 0);
    drawHurtFlash(ctx, this.combat, p);
    drawHUD(ctx, this.player);
    this.minimap.draw(ctx, this.player);
    this.touch.draw(ctx, this.dash.cd > 0 ? 1 - this.dash.cd / DASH.cooldown : 1);
    drawCombatHUD(ctx, this);
  }
}
