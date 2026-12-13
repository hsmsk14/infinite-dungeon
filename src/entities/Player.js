import { BOUNDS, PLAYER, VIEW_W, VIEW_H } from '../core/Constants.js';
import { clamp, normalize } from '../utils/Math.js';

// 플레이어: 위치(x, y)는 발 중앙 기준
export class Player {
  constructor() {
    this.name = PLAYER.name;
    this.level = 1;
    this.hp = 100;
    this.maxHp = 100;
    this.mp = 50;
    this.maxMp = 50;

    this.x = VIEW_W / 2;
    this.y = VIEW_H / 2 + 16;
    this.dir = 'down'; // up, down, left, right
    this.moving = false;
    this.animTime = 0;
    this.frame = 0; // 걷기 프레임 (0 또는 1)
  }

  update(dt, input) {
    const axis = input.getAxis();
    const v = normalize(axis.x, axis.y); // 대각선도 속도 1
    this.moving = v.x !== 0 || v.y !== 0;

    if (this.moving) {
      this.x += v.x * PLAYER.speed * dt;
      this.y += v.y * PLAYER.speed * dt;

      // 방향 결정: 가로 입력이 있으면 가로 우선, 아니면 세로
      if (axis.x !== 0) this.dir = axis.x > 0 ? 'right' : 'left';
      else this.dir = axis.y > 0 ? 'down' : 'up';

      this.animTime += dt;
      this.frame = Math.floor(this.animTime / PLAYER.walkFrameTime) % 2;
    } else {
      this.animTime += dt; // 대기 상태에서도 숨쉬기 애니메이션용으로 누적
      this.frame = 0;
    }

    // 벽 밖으로 나가지 못하게 제한
    this.x = clamp(this.x, BOUNDS.minX + PLAYER.halfWidth, BOUNDS.maxX - PLAYER.halfWidth);
    this.y = clamp(this.y, BOUNDS.minY + PLAYER.headroom, BOUNDS.maxY);
  }

  // 임시 픽셀 아트 캐릭터를 코드로 그린다. 추후 스프라이트 시트로 교체 가능.
  draw(ctx) {
    const u = 2; // 1 픽셀 아트 점 = 2 화면 픽셀
    const ox = Math.round(this.x) - 16;
    const oy = Math.round(this.y) - 32;
    const rect = (px, py, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(ox + px * u, oy + py * u, w * u, h * u);
    };

    // 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(ox + 5 * u, oy + 15 * u, 6 * u, 1 * u);
    ctx.fillRect(ox + 4 * u, oy + 15 * u + 1, 8 * u, u - 1);

    const bob = !this.moving && Math.floor(this.animTime * 2) % 2 === 1 ? 1 : 0; // 대기 숨쉬기
    const step = this.moving ? (this.frame === 0 ? 1 : -1) : 0;
    const d = this.dir;

    // 다리 (걷기 중에는 번갈아 움직임)
    const legL = step === 1 ? 0 : 1;
    const legR = step === -1 ? 0 : 1;
    if (d === 'left' || d === 'right') {
      rect(6, 12 + (this.frame === 0 ? 0 : 1) * (this.moving ? 1 : 0), 2, 3 - (this.moving && this.frame === 1 ? 1 : 0), '#3a3040');
      rect(8, 12 + (this.frame === 1 ? 0 : 1) * (this.moving ? 1 : 0), 2, 3 - (this.moving && this.frame === 0 ? 1 : 0), '#2a2230');
      rect(6, 15, 2, 1, '#14101a');
      rect(8, 15, 2, 1, '#14101a');
    } else {
      rect(5, 12 + legL, 2, 3 - legL, '#3a3040');
      rect(9, 12 + legR, 2, 3 - legR, '#3a3040');
      rect(5, 15, 2, 1, '#14101a');
      rect(9, 15, 2, 1, '#14101a');
    }

    // 몸통(망토/갑옷)
    rect(4, 6 + bob, 8, 6 - bob, '#5a2e7a');
    rect(5, 7 + bob, 6, 4 - bob, '#7a46a0');
    rect(4, 11, 8, 1, '#3c1d54');
    // 벨트
    rect(5, 10, 6, 1, '#c9a44c');

    // 팔
    if (d === 'left' || d === 'right') {
      rect(7, 7 + bob, 2, 4, '#9a60c0');
    } else {
      rect(3, 7 + bob, 1, 4, '#9a60c0');
      rect(12, 7 + bob, 1, 4, '#9a60c0');
    }

    // 머리
    rect(5, 1 + bob, 6, 5, '#e8c39e');
    // 머리카락/투구
    rect(4, 0 + bob, 8, 2, '#3b3f55');
    rect(5, -1 + bob, 6, 1, '#4d5370');
    if (d === 'up') {
      rect(4, 0 + bob, 8, 5, '#3b3f55');
    } else if (d === 'down') {
      rect(6, 3 + bob, 1, 1, '#14101a');
      rect(9, 3 + bob, 1, 1, '#14101a');
    } else if (d === 'left') {
      rect(4, 2 + bob, 3, 3, '#3b3f55');
      rect(6, 3 + bob, 1, 1, '#14101a');
    } else {
      rect(9, 2 + bob, 3, 3, '#3b3f55');
      rect(9, 3 + bob, 1, 1, '#14101a');
    }
  }
}
