// 키보드 입력 상태를 관리한다.
const MOVE_KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

export class Input {
  constructor() {
    this.pressed = new Set(); // 현재 눌린 방향 이름들
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.clear = this.clear.bind(this);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clear);
  }

  onKeyDown(e) {
    const dir = MOVE_KEYS[e.code];
    if (!dir) return;
    e.preventDefault(); // 방향키로 페이지가 스크롤되는 것을 막는다
    this.pressed.add(dir);
  }

  onKeyUp(e) {
    const dir = MOVE_KEYS[e.code];
    if (!dir) return;
    e.preventDefault();
    this.pressed.delete(dir);
  }

  // 창 포커스를 잃으면 모든 키를 해제해 캐릭터가 계속 걷는 것을 막는다
  clear() {
    this.pressed.clear();
  }

  // 이동 축 값: x(-1~1), y(-1~1). 반대 키를 같이 누르면 상쇄된다.
  getAxis() {
    const p = this.pressed;
    return {
      x: (p.has('right') ? 1 : 0) - (p.has('left') ? 1 : 0),
      y: (p.has('down') ? 1 : 0) - (p.has('up') ? 1 : 0),
    };
  }
}
