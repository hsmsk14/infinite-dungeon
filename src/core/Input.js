// 키보드 입력 상태를 관리한다. (터치/마우스 입력은 TouchControls가 이 객체에 채워 넣는다)
const MOVE_KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};
const ATTACK_KEYS = new Set(['Space', 'KeyJ', 'KeyK']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyL']);

export class Input {
  constructor() {
    this.pressed = new Set(); // 현재 눌린 방향 이름들
    this.attackKeys = new Set(); // 현재 눌린 공격 키들
    this.touchAxis = { x: 0, y: 0 }; // 가상 조이스틱 값 (-1~1)
    this.touchAttack = false; // 터치 공격 중인가
    this.mouseAttack = false; // 마우스 왼쪽 버튼을 누르고 있는가
    this.pressQueued = false; // 새로 눌린 공격 입력 (한 번만 소비됨)
    this.dashQueued = false; // 새로 눌린 대시 입력 (한 번만 소비됨)
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.clear = this.clear.bind(this);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clear);
  }

  onKeyDown(e) {
    if (this.suspended || e.target?.tagName === 'BUTTON') return;
    if (DASH_KEYS.has(e.code)) {
      e.preventDefault();
      if (!e.repeat) this.dashQueued = true;
      return;
    }
    if (ATTACK_KEYS.has(e.code)) {
      e.preventDefault();
      if (!e.repeat) this.pressQueued = true;
      this.attackKeys.add(e.code);
      return;
    }
    const dir = MOVE_KEYS[e.code];
    if (!dir) return;
    e.preventDefault(); // 방향키로 페이지가 스크롤되는 것을 막는다
    this.pressed.add(dir);
  }

  onKeyUp(e) {
    // 포커스가 HUD로 이동한 뒤에도 이전에 누른 키는 반드시 해제한다.
    if (this.suspended) return;
    if (ATTACK_KEYS.has(e.code)) {
      if (this.attackKeys.has(e.code)) e.preventDefault();
      this.attackKeys.delete(e.code);
      return;
    }
    const dir = MOVE_KEYS[e.code];
    if (!dir) return;
    e.preventDefault();
    this.pressed.delete(dir);
  }

  // 창 포커스를 잃으면 모든 키를 해제해 캐릭터가 계속 걷는 것을 막는다
  clear() {
    this.pressed.clear();
    this.attackKeys.clear();
    this.touchAxis = { x: 0, y: 0 };
    this.touchAttack = false;
    this.mouseAttack = false;
    this.pressQueued = false;
    this.dashQueued = false;
  }

  queueDash() {
    this.dashQueued = true;
  }

  consumeDash() {
    const v = this.dashQueued;
    this.dashQueued = false;
    return v;
  }

  // 키보드 이동 축 값 (x, y: -1~1). 반대 키를 같이 누르면 상쇄된다.
  keyboardAxis() {
    const p = this.pressed;
    return {
      x: (p.has('right') ? 1 : 0) - (p.has('left') ? 1 : 0),
      y: (p.has('down') ? 1 : 0) - (p.has('up') ? 1 : 0),
    };
  }

  // 이동 축 값: 키보드 입력이 있으면 키보드, 없으면 터치 조이스틱을 사용한다.
  getAxis() {
    const k = this.keyboardAxis();
    if (k.x !== 0 || k.y !== 0) return k;
    return { x: this.touchAxis.x, y: this.touchAxis.y };
  }

  // 지금 이동이 터치 조이스틱에서 오는가?
  isTouchSteering() {
    const k = this.keyboardAxis();
    if (k.x !== 0 || k.y !== 0) return false;
    return this.touchAxis.x !== 0 || this.touchAxis.y !== 0;
  }

  // 공격 입력을 새로 눌렀음을 기록한다 (터치/마우스용)
  queuePress() {
    this.pressQueued = true;
  }

  // 새로 눌린 공격 입력을 한 번만 돌려준다
  consumePress() {
    const v = this.pressQueued;
    this.pressQueued = false;
    return v;
  }

  // 공격 키/버튼을 누르고 있는가 (누르고 있으면 자동 연속 공격)
  isAttackHeld() {
    return this.attackKeys.size > 0 || this.touchAttack || this.mouseAttack;
  }
}
