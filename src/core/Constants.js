// 게임 전체에서 쓰는 상수 모음
export const TILE = 32;
export const COLS = 25;
export const ROWS = 14;
export const VIEW_W = TILE * COLS; // 800
export const VIEW_H = TILE * ROWS; // 448

// 플레이어가 움직일 수 있는 바닥 영역 (벽 안쪽)
// 위/아래는 HUD 공간 때문에 벽이 2칸 두께
export const BOUNDS = {
  minX: TILE,
  maxX: VIEW_W - TILE,
  minY: TILE * 2,
  maxY: VIEW_H - TILE * 2,
};

export const PLAYER = {
  name: 'HERO',
  speed: 150, // 초당 픽셀
  halfWidth: 8, // 좌우 충돌 반경
  headroom: 14, // 발 위쪽 충돌 높이
  walkFrameTime: 0.14, // 걷기 프레임 전환 시간(초)
};
