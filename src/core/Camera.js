import { VIEW_W, VIEW_H } from './Constants.js';
import { clamp } from '../utils/Math.js';

// 플레이어를 부드럽게 따라가는 카메라. x, y는 화면 왼쪽 위에 해당하는 월드 좌표.
export class Camera {
  constructor(worldW, worldH) {
    this.worldW = worldW;
    this.worldH = worldH;
    this.x = 0;
    this.y = 0;
  }

  goal(targetX, targetY) {
    return {
      x: clamp(targetX - VIEW_W / 2, 0, this.worldW - VIEW_W),
      y: clamp(targetY - VIEW_H / 2, 0, this.worldH - VIEW_H),
    };
  }

  // 즉시 이동 (시작할 때 사용)
  snapTo(targetX, targetY) {
    const g = this.goal(targetX, targetY);
    this.x = g.x;
    this.y = g.y;
  }

  // 프레임 속도와 무관하게 일정한 느낌으로 따라간다
  follow(targetX, targetY, dt) {
    const g = this.goal(targetX, targetY);
    const k = 1 - Math.exp(-12 * dt);
    this.x += (g.x - this.x) * k;
    this.y += (g.y - this.y) * k;
  }
}
