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

// ---- 3주 차: 몬스터 / 전투 / 터치 조작 ----

// 몬스터 종류별 능력치 (speed: 초당 픽셀, windup: 공격 준비 시간(초), cooldown: 공격 후 대기(초))
export const MONSTER_TYPES = {
  shade: { name: '망령', hp: 32, speed: 63, damage: 9, aggroRange: 230, attackRange: 155, windup: .85, cooldown: 1.55, barY: 38 },
  guardian: { name: '잿빛 파수꾼', hp: 310, speed: 64, damage: 17, aggroRange: 280, attackRange: 140, windup: 1, cooldown: 1.35, barY: 56 },
  oracle: { name: '심연의 예언자', hp: 290, speed: 60, damage: 16, aggroRange: 290, attackRange: 205, windup: .95, cooldown: 1.2, barY: 56 },
  slime: { name: 'SLIME', hp: 30, speed: 52, damage: 6, aggroRange: 150, attackRange: 22, windup: 0.45, cooldown: 1.2, barY: 26 },
  goblin: { name: 'GOBLIN', hp: 45, speed: 78, damage: 10, aggroRange: 190, attackRange: 24, windup: 0.35, cooldown: 1.0, barY: 38 },
};

export const MONSTER = {
  loseRangeMul: 1.7, // 인식 범위의 몇 배 멀어지면 추적을 포기할지
  deathTime: 0.45, // 사망 연출 시간(초)
  hitFlash: 0.12, // 피격 시 하얗게 번쩍이는 시간(초)
  knockback: 170, // 피격 시 밀려나는 초기 속도
  stun: 0.18, // 피격 시 멈칫하는 시간(초)
  wanderRadius: 96, // 배회 반경(px)
  minSpawnDist: 200, // 시작 위치와 최소 거리(px)
  separation: 14, // 몬스터끼리 겹치지 않게 유지할 거리(px)
};

export const COMBAT = {
  attackRange: 52, // 플레이어 공격 사거리(px)
  attackArcCos: 0.3, // 공격 방향 기준 부채꼴 (cos 값, 작을수록 넓음)
  cooldown: 0.4, // 공격 간격(초)
  damageMin: 10,
  damageMax: 16,
  invuln: 0.7, // 피격 후 무적 시간(초)
  bufferTime: 0.15, // 공격 입력 선입력 허용 시간(초)
  slashTime: 0.16, // 공격 이펙트 시간(초)
  restartDelay: 1.0, // 사망 후 다시 시작이 가능해지기까지(초)
};

// 모바일 터치 조작 (화면 왼쪽 = 가상 조이스틱, 오른쪽 = 공격)
export const TOUCH = {
  stickX: 90, // 조이스틱 기본 위치
  stickY: VIEW_H - 96,
  stickRadius: 44,
  deadzone: 0.2,
  attackX: VIEW_W - 72, // 공격 버튼 그림 위치
  attackY: VIEW_H - 72,
  attackRadius: 34,
  attackZoneX: VIEW_W * 0.55, // 이 x보다 오른쪽을 터치하면 공격
  dashX: VIEW_W - 152, // 대시 버튼 그림 위치
  dashY: VIEW_H - 52,
  dashRadius: 30,
};

// 대시: 짧은 시간 빠르게 이동하며 그동안 무적
// 효과음 (Web Audio API로 코드에서 생성)
export const AUDIO = {
  volume: 0.35, // 전체 음량 (0~1)
  minGap: 0.035, // 같은 효과음이 겹쳐 울리지 않게 하는 최소 간격(초)
};

export const DASH = {
  speed: 420,
  time: 0.16,
  cooldown: 0.8,
};
