import { MAP_COLS, MAP_ROWS, TILE, TILE_TYPE } from '../core/Constants.js';

// 시드 기반 난수 생성기 (mulberry32). 같은 시드면 같은 결과.
export function createRng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 맵 밖은 벽으로 취급한다
export function getTile(map, col, row) {
  if (col < 0 || row < 0 || col >= map.cols || row >= map.rows) return TILE_TYPE.WALL;
  return map.tiles[row * map.cols + col];
}

function setTile(map, col, row, type) {
  if (col < 0 || row < 0 || col >= map.cols || row >= map.rows) return;
  map.tiles[row * map.cols + col] = type;
}

// 통과할 수 없는 타일인가?
export function isSolidTile(map, col, row) {
  return getTile(map, col, row) !== TILE_TYPE.FLOOR;
}

function carveRoom(map, room) {
  for (let r = room.y; r < room.y + room.h; r++) {
    for (let c = room.x; c < room.x + room.w; c++) {
      setTile(map, c, r, TILE_TYPE.FLOOR);
    }
  }
}

// 두 방의 중심을 L자 복도(폭 2칸)로 연결한다
function carveCorridor(map, a, b) {
  const x1 = Math.min(a.cx, b.cx);
  const x2 = Math.max(a.cx, b.cx);
  for (let c = x1; c <= x2; c++) {
    setTile(map, c, a.cy, TILE_TYPE.FLOOR);
    setTile(map, c, a.cy + 1, TILE_TYPE.FLOOR);
  }
  const y1 = Math.min(a.cy, b.cy);
  const y2 = Math.max(a.cy, b.cy);
  for (let r = y1; r <= y2 + 1; r++) {
    setTile(map, b.cx, r, TILE_TYPE.FLOOR);
    setTile(map, b.cx + 1, r, TILE_TYPE.FLOOR);
  }
}

function overlaps(a, b, pad) {
  return (
    a.x < b.x + b.w + pad &&
    a.x + a.w + pad > b.x &&
    a.y < b.y + b.h + pad &&
    a.y + a.h + pad > b.y
  );
}

// 던전 맵 생성: 방 여러 개 + 복도 + 기둥 + 출입구
export function generateDungeon(seed, floor = 1) {
  const rng = createRng(seed);
  const map = {
    cols: MAP_COLS,
    seed, floor,
    rows: MAP_ROWS,
    tiles: new Uint8Array(MAP_COLS * MAP_ROWS), // 0 = 벽
    rooms: [],
    spawn: { x: 0, y: 0 },
    entrance: null,
  };

  // 1) 방 배치 (서로 겹치지 않게)
  const rooms = [];
  for (let attempt = 0; attempt < 500 && rooms.length < 8 + floor % 3; attempt++) {
    const w = 7 + Math.floor(rng() * 6); // 7~12
    const h = 6 + Math.floor(rng() * 5); // 6~10
    const x = 2 + Math.floor(rng() * (MAP_COLS - w - 4));
    const y = 3 + Math.floor(rng() * (MAP_ROWS - h - 6));
    const room = { x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) };
    if (rooms.some((other) => overlaps(room, other, attempt < 250 ? 3 : 1))) continue;
    rooms.push(room);
    carveRoom(map, room);
  }

  // 2) 왼쪽 방부터 차례로 복도로 연결 (모든 방이 이어지는 것이 보장됨)
  if (rooms.length < 7) return generateDungeon((seed + 1) >>> 0, floor);
  rooms.sort((a, b) => a.cx - b.cx);
  for (let i = 0; i < rooms.length - 1; i++) {
    if (rng() < .5) carveCorridor(map, rooms[i], rooms[i + 1]);
    else carveCorridor(map, rooms[i + 1], rooms[i]);
  }
  // 첫 방과 마지막 방도 이어 순환 경로를 만든다
  if (rooms.length > 2) {
    carveCorridor(map, rooms[rooms.length - 1], rooms[0]);
    if (floor % 2 === 0) carveCorridor(map, rooms[1], rooms[4]);
  }
  map.rooms = rooms;

  // 3) 던전 출입구: 시작 방의 윗벽에 문을 만든다
  const start = rooms[0];
  let gateCol = -1;
  for (let offset = 0; offset < start.w && gateCol < 0; offset++) {
    const candidates = offset === 0 ? [start.cx] : [start.cx - offset, start.cx + offset];
    for (const c of candidates) {
      if (c < start.x + 1 || c > start.x + start.w - 2) continue;
      const row = start.y - 1;
      const wallsOk =
        getTile(map, c - 1, row) === TILE_TYPE.WALL &&
        getTile(map, c, row) === TILE_TYPE.WALL &&
        getTile(map, c + 1, row) === TILE_TYPE.WALL;
      if (wallsOk) {
        gateCol = c;
        break;
      }
    }
  }
  if (gateCol < 0) gateCol = start.cx; // 매우 드문 예외: 중앙 벽을 문으로 사용
  setTile(map, gateCol, start.y - 1, TILE_TYPE.ENTRANCE);
  map.entrance = { col: gateCol, row: start.y - 1 };

  // 플레이어 시작 위치: 문 바로 앞 (발 중앙 좌표)
  map.spawn = {
    x: gateCol * TILE + TILE / 2,
    y: (start.y + 1) * TILE + TILE / 2,
  };

  // 4) 기둥 장애물: 큰 방 안에 3칸 간격으로 배치.
  //    주변 8칸이 모두 바닥일 때만 놓기 때문에 길이 막히지 않는다.
  const spawnCol = Math.floor(map.spawn.x / TILE);
  const spawnRow = Math.floor(map.spawn.y / TILE);
  for (const room of rooms) {
    if (room.w < 8 || room.h < 7) continue;
    for (let r = room.y + 2; r <= room.y + room.h - 3; r += 3) {
      for (let c = room.x + 2; c <= room.x + room.w - 3; c += 3) {
        if (rng() < 0.35) continue;
        if (Math.abs(c - spawnCol) < 3 && Math.abs(r - spawnRow) < 3) continue;
        let open = true;
        for (let dr = -1; dr <= 1 && open; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (getTile(map, c + dc, r + dr) !== TILE_TYPE.FLOOR) {
              open = false;
              break;
            }
          }
        }
        if (open) setTile(map, c, r, TILE_TYPE.PILLAR);
      }
    }
  }

  const middle = rooms.slice(1, -1);
  for (const kind of ['treasure', 'shop', 'rest', 'event']) {
    middle.splice(Math.floor(rng() * middle.length), 1)[0].kind = kind;
  }
  rooms[rooms.length - 1].kind = 'exit';
  map.sites = rooms.filter(room => room.kind).map(room => {
    setTile(map, room.cx, room.cy, TILE_TYPE.FLOOR);
    return { kind: room.kind, x: (room.cx + .5) * TILE, y: (room.cy + .5) * TILE + 5 };
  });
  return map;
}
