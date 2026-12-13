import { VIEW_W, VIEW_H, MAP_W, MAP_H, DUNGEON_SEED } from './Constants.js';
import { Input } from './Input.js';
import { Camera } from './Camera.js';
import { Player } from '../entities/Player.js';
import { generateDungeon } from '../world/DungeonMap.js';
import { createMapCanvas, createVignetteCanvas } from '../world/Floor.js';
import { moveWithCollision } from '../systems/CollisionSystem.js';
import { Minimap } from '../ui/Minimap.js';
import { drawHUD } from '../ui/HUD.js';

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

    this.lastTime = 0;
    this.loop = this.loop.bind(this);

    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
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

  update(dt) {
    const p = this.player;
    const prevX = p.x;
    const prevY = p.y;

    // 기존 이동 로직(입력, 대각선 보정, 방향, 애니메이션)을 그대로 사용한다
    p.update(dt, this.input);

    // 이동량을 벽/장애물 충돌 판정으로 다시 적용한다
    const dx = p.x - prevX;
    const dy = p.y - prevY;
    p.x = prevX;
    p.y = prevY;
    moveWithCollision(p, dx, dy, this.map);

    this.camera.follow(p.x, p.y - 16, dt);
    this.minimap.update(p, dt);
  }

  render() {
    const ctx = this.ctx;
    ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    // 픽셀이 흐려지지 않도록 카메라 좌표는 정수로 맞춘다
    const cx = Math.round(this.camera.x);
    const cy = Math.round(this.camera.y);

    // 월드: 맵 + 플레이어
    ctx.drawImage(this.mapCanvas, cx, cy, VIEW_W, VIEW_H, 0, 0, VIEW_W, VIEW_H);
    ctx.save();
    ctx.translate(-cx, -cy);
    this.player.draw(ctx);
    ctx.restore();

    // 화면 고정 요소: 비네팅, HUD, 미니맵
    ctx.drawImage(this.vignette, 0, 0);
    drawHUD(ctx, this.player);
    this.minimap.draw(ctx, this.player);
  }
}
