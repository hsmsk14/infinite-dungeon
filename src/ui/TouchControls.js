import { VIEW_W, VIEW_H, TOUCH } from '../core/Constants.js';
import { clamp } from '../utils/Math.js';

// 모바일 터치 조작: 화면 왼쪽 = 떠 있는 가상 조이스틱, 오른쪽 = 공격(누르고 있으면 연속 공격).
// PC에서는 마우스 왼쪽 클릭이 공격이다. 입력 결과는 Input 객체에 채워 넣는다.
export class TouchControls {
  constructor(canvas, input) {
    this.canvas = canvas;
    this.input = input;
    this.enabled = false; // 모바일 모드에서만 터치 UI를 보여 준다
    this.active = false; // 시작 화면에서 모드를 고르기 전에는 입력을 받지 않는다
    this.mode = null;
    this.stickId = null;
    this.attackId = null;
    this.dashId = null;
    this.base = { x: TOUCH.stickX, y: TOUCH.stickY };
    this.knob = { x: TOUCH.stickX, y: TOUCH.stickY };

    this.onDown = this.onDown.bind(this);
    this.onMove = this.onMove.bind(this);
    this.onUp = this.onUp.bind(this);
    this.reset = this.reset.bind(this);
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    window.addEventListener('blur', this.reset);
    document.addEventListener('visibilitychange', this.reset);
  }

  // 화면 좌표를 게임 논리 좌표(800x448)로 바꾼다
  toLocal(e) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * VIEW_W) / r.width,
      y: ((e.clientY - r.top) * VIEW_H) / r.height,
    };
  }

  setMode(mode) {
    this.mode = mode;
    this.enabled = mode === 'mobile';
    this.active = true;
    this.reset();
  }

  onDown(e) {
    if (!this.active || this.input.suspended) return;
    this.canvas.focus();
    if (!this.enabled && e.pointerType === 'mouse') {
      if (e.button === 0) {
        this.input.mouseAttack = true;
        this.input.queuePress();
      }
      return;
    }
    if (!this.enabled) return;
    e.preventDefault();
    const p = this.toLocal(e);
    if (Math.hypot(p.x - TOUCH.dashX, p.y - TOUCH.dashY) <= TOUCH.dashRadius + 10) {
      if (this.dashId !== null) return;
      this.dashId = e.pointerId;
      this.input.queueDash();
    } else if (p.x >= TOUCH.attackZoneX) {
      if (this.attackId !== null) return;
      this.attackId = e.pointerId;
      this.input.touchAttack = true;
      this.input.queuePress();
    } else {
      if (this.stickId !== null) return;
      this.stickId = e.pointerId;
      const R = TOUCH.stickRadius;
      this.base.x = clamp(p.x, R + 10, TOUCH.attackZoneX - 10);
      this.base.y = clamp(p.y, R + 10, VIEW_H - R - 10);
      this.updateStick(p);
    }
  }

  onMove(e) {
    if (e.pointerType === 'mouse' && !this.enabled) return;
    if (e.pointerId === this.stickId) {
      this.updateStick(this.toLocal(e));
    }
  }

  onUp(e) {
    if (e.pointerType === 'mouse' && !this.enabled) {
      this.input.mouseAttack = false;
      return;
    }
    if (e.pointerId === this.stickId) {
      this.stickId = null;
      this.input.touchAxis = { x: 0, y: 0 };
    }
    if (e.pointerId === this.attackId) {
      this.attackId = null;
      this.input.touchAttack = false;
    }
    if (e.pointerId === this.dashId) this.dashId = null;
  }

  // 창을 벗어나거나 탭이 숨겨지면 모든 터치 입력을 푼다
  reset() {
    this.stickId = null;
    this.attackId = null;
    this.dashId = null;
    this.input.touchAxis = { x: 0, y: 0 };
    this.input.touchAttack = false;
    this.input.mouseAttack = false;
  }

  updateStick(p) {
    const R = TOUCH.stickRadius;
    let dx = p.x - this.base.x;
    let dy = p.y - this.base.y;
    let len = Math.hypot(dx, dy);
    if (len > R) {
      // 엄지가 멀어지면 조이스틱 중심이 따라온다
      const k = (len - R) / len;
      this.base.x += dx * k;
      this.base.y += dy * k;
      dx = p.x - this.base.x;
      dy = p.y - this.base.y;
      len = Math.hypot(dx, dy);
    }
    this.knob.x = this.base.x + dx;
    this.knob.y = this.base.y + dy;

    const mag = Math.min(1, len / R);
    if (len === 0 || mag < TOUCH.deadzone) {
      this.input.touchAxis = { x: 0, y: 0 };
      return;
    }
    let ax = (dx / len) * mag;
    let ay = (dy / len) * mag;
    // 거의 직선에 가까우면 직선으로 보정 (복도에서 걷기 쉽게)
    if (Math.abs(ax) < Math.abs(ay) * 0.35) ax = 0;
    if (Math.abs(ay) < Math.abs(ax) * 0.35) ay = 0;
    this.input.touchAxis = { x: ax, y: ay };
  }

  // dashReady: 0(쿨다운 시작)~1(사용 가능)
  draw(ctx, dashReady = 1) {
    if (!this.enabled) return;
    const active = this.stickId !== null;
    const R = TOUCH.stickRadius;

    // 조이스틱 (안 쓸 때는 기본 위치에 흐리게)
    const bx = active ? this.base.x : TOUCH.stickX;
    const by = active ? this.base.y : TOUCH.stickY;
    ctx.save();
    ctx.globalAlpha = active ? 0.9 : 0.35;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.strokeStyle = 'rgba(232,200,96,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx, by, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? 'rgba(232,200,96,0.55)' : 'rgba(232,200,96,0.3)';
    ctx.beginPath();
    ctx.arc(active ? this.knob.x : bx, active ? this.knob.y : by, R * 0.45, 0, Math.PI * 2);
    ctx.fill();

    // 공격 버튼
    const pressed = this.attackId !== null || this.input.mouseAttack;
    ctx.globalAlpha = pressed ? 0.95 : 0.6;
    ctx.fillStyle = pressed ? 'rgba(220,70,70,0.85)' : 'rgba(181,42,42,0.55)';
    ctx.strokeStyle = '#e8c860';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(TOUCH.attackX, TOUCH.attackY, TOUCH.attackRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('공격', TOUCH.attackX, TOUCH.attackY + 1);

    // 대시 버튼 (쿨다운 중에는 어둡게 + 진행 호)
    const dp = this.dashId !== null;
    ctx.globalAlpha = dp ? 0.95 : 0.6;
    ctx.fillStyle = dp ? 'rgba(70,140,230,0.85)' : 'rgba(42,82,181,0.55)';
    ctx.strokeStyle = '#e8c860';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(TOUCH.dashX, TOUCH.dashY, TOUCH.dashRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (dashReady < 1) {
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(TOUCH.dashX, TOUCH.dashY, TOUCH.dashRadius - 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * dashReady);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('대시', TOUCH.dashX, TOUCH.dashY + 1);
    ctx.restore();
  }
}
