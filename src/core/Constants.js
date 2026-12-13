// 게임 전체에서 쓰는 상수 모음
export const TILE = 32;
export const COLS = 25;
export const ROWS = 14;
export const VIEW_W = TILE * COLS; // 800 (화면 논리 해상도)
export const VIEW_H = TILE * ROWS; // 448

// 던전 맵 크기 (타일 단위 / 픽셀 단위)
export const MAP_COLS = 60;
export const MAP_ROWS = 40;
export const MAP_W = MAP_COLS * TILE; // 1920
export const MAP_H = MAP_ROWS * TILE; // 1280

// 던전 생성 시드 (같은 값이면 항상 같은 던전이 만들어진다)
export const DUNGEON_SEED = 20261213;

// 타일 종류
export const TILE_TYPE = {
  WALL: 0, // 벽 (통과 불가)
  FLOOR: 1, // 바닥
  PILLAR: 2, // 기둥 장애물 (통과 불가)
  ENTRANCE: 3, // 던전 출입구 (벽에 박힌 문, 통과 불가)
};

// 플레이어가 움직일 수 있는 최대 영역 (이제 맵 전체). 실제 벽 판정은 CollisionSystem이 한다.
export const BOUNDS = {
  minX: 0,
  maxX: MAP_W,
  minY: 0,
  maxY: MAP_H,
};

export const PLAYER = {
  name: 'HERO',
  speed: 150, // 초당 픽셀
  halfWidth: 8, // 좌우 충돌 반경
  headroom: 14, // 발 위쪽 높이 (맵 경계 보호용)
  hitHeight: 10, // 발 기준 충돌 상자 높이 (벽 충돌용)
  walkFrameTime: 0.14, // 걷기 프레임 전환 시간(초)
};

// 미니맵이 그려질 HUD 영역 (HUD.js의 빈 미니맵 틀 안쪽)
export const MINIMAP = {
  x: VIEW_W - 100,
  y: 14,
  w: 84,
  h: 60,
  scale: 2, // 타일 1칸 = 미니맵 2픽셀
  revealRadius: 7, // 플레이어 주변 몇 칸까지 지도에 기록할지
};
