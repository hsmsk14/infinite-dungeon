import { VIEW_W, VIEW_H } from './Constants.js';
import { Input } from './Input.js';
import { Player } from '../entities/Player.js';
import { createFloorCanvas } from '../world/Floor.js';
import { drawHUD } from '../ui/HUD.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input();
    this.player = new Player();
    this.floor = createFloorCanvas();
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
    this.player.update(dt, this.input);
  }

  render() {
    const ctx = this.ctx;
    ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    ctx.drawImage(this.floor, 0, 0);
    this.player.draw(ctx);
    drawHUD(ctx, this.player);
  }
}
